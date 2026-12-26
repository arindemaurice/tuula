import hashlib
import uuid
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework import permissions, serializers, status
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.finance.gateway import initiate_gateway_collection, is_gateway_configured, verify_webhook_signature
from apps.finance.models import Expense, Payment, PaymentAttempt, ProviderWebhookEvent, Receipt, RentCharge
from apps.finance.services import compute_tenancy_balance, record_manual_payment, reverse_payment
from apps.organisations.services import get_accessible_properties, user_has_property_permission
from apps.properties.models import Property
from apps.tenancies.models import Tenancy


class RentChargeSerializer(serializers.ModelSerializer):
    class Meta:
        model = RentCharge
        fields = ["id", "tenancy", "period_start", "period_end", "due_date", "amount", "currency", "status"]
        read_only_fields = ["id", "tenancy", "currency", "status"]


class PaymentSerializer(serializers.ModelSerializer):
    receipt_number = serializers.CharField(source="receipt.receipt_number", read_only=True)
    is_efris_fiscal = serializers.BooleanField(source="receipt.is_efris_fiscal", read_only=True)

    class Meta:
        model = Payment
        fields = [
            "id",
            "tenancy",
            "amount",
            "currency",
            "method",
            "reference",
            "received_at",
            "verification_source",
            "receipt_number",
            "is_efris_fiscal",
        ]


class ExpenseSerializer(serializers.ModelSerializer):
    class Meta:
        model = Expense
        fields = ["id", "property", "unit", "category", "amount", "currency", "incurred_on", "payee", "notes"]
        read_only_fields = ["id", "property", "currency"]


def _require_tenancy_read(user, tenancy_id):
    tenancy = get_object_or_404(Tenancy, id=tenancy_id)
    is_tenant = tenancy.parties.filter(user=user).exists()
    is_manager = get_accessible_properties(user).filter(id=tenancy.unit.property_id).exists()
    if not (is_tenant or is_manager):
        raise PermissionDenied("Not authorised to view this tenancy's financial records.")
    return tenancy, is_manager


class TenancyChargesView(APIView):
    @extend_schema(responses={200: RentChargeSerializer(many=True)})
    def get(self, request, tenancy_id):
        tenancy, _ = _require_tenancy_read(request.user, tenancy_id)
        return Response(RentChargeSerializer(tenancy.rent_charges.all().order_by("due_date"), many=True).data)

    @extend_schema(request=RentChargeSerializer, responses={201: RentChargeSerializer})
    def post(self, request, tenancy_id):
        tenancy, _ = _require_tenancy_read(request.user, tenancy_id)
        if not user_has_property_permission(request.user, tenancy.unit.property, "finance.record"):
            raise PermissionDenied("Only authorised landlords/managers can create rent charges.")
        serializer = RentChargeSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        charge = serializer.save(tenancy=tenancy, currency="UGX")
        return Response(RentChargeSerializer(charge).data, status=status.HTTP_201_CREATED)


class TenancyBalanceView(APIView):
    @extend_schema(responses={200: dict})
    def get(self, request, tenancy_id):
        tenancy, _ = _require_tenancy_read(request.user, tenancy_id)
        return Response(compute_tenancy_balance(tenancy))


class ManualPaymentCreateView(APIView):
    @extend_schema(request=dict, responses={201: PaymentSerializer})
    def post(self, request, tenancy_id):
        tenancy, _ = _require_tenancy_read(request.user, tenancy_id)
        if not user_has_property_permission(request.user, tenancy.unit.property, "finance.record"):
            raise PermissionDenied("Only authorised landlords/managers can record manual payments.")
        idem_key = request.headers.get("Idempotency-Key") or request.data.get("idempotency_key")
        if not idem_key:
            raise ValidationError({"idempotency_key": "Idempotency-Key header or field is required."})
        try:
            amount = int(request.data.get("amount"))
        except (TypeError, ValueError):
            raise ValidationError({"amount": "Amount must be an integer in UGX."})

        primary_party = tenancy.parties.filter(role="primary_tenant").first()
        try:
            payment = record_manual_payment(
                tenancy=tenancy,
                payer=primary_party.user if primary_party else None,
                amount=amount,
                method=request.data.get("method", Payment.Method.CASH),
                reference=request.data.get("reference", ""),
                idempotency_key=idem_key,
                recorded_by=request.user,
            )
        except DjangoValidationError as exc:
            raise ValidationError(exc.messages[0])
        return Response(PaymentSerializer(payment).data, status=status.HTTP_201_CREATED)


class ReversePaymentView(APIView):
    @extend_schema(request=dict, responses={200: dict})
    def post(self, request, payment_id):
        payment = get_object_or_404(Payment, id=payment_id)
        if not user_has_property_permission(request.user, payment.tenancy.unit.property, "finance.reverse"):
            raise PermissionDenied("Not authorised to reverse this payment.")
        try:
            rev = reverse_payment(
                payment=payment, actor=request.user, reason=request.data.get("reason", "")
            )
        except DjangoValidationError as exc:
            raise ValidationError(exc.messages[0])
        return Response({"reversal_event_id": str(rev.id), "signed_amount": rev.signed_amount})


class PropertyExpenseView(APIView):
    @extend_schema(responses={200: ExpenseSerializer(many=True)})
    def get(self, request, property_id):
        prop = get_object_or_404(get_accessible_properties(request.user), id=property_id)
        return Response(ExpenseSerializer(prop.expenses.all().order_by("-incurred_on"), many=True).data)

    @extend_schema(request=ExpenseSerializer, responses={201: ExpenseSerializer})
    def post(self, request, property_id):
        prop = get_object_or_404(get_accessible_properties(request.user), id=property_id)
        if not user_has_property_permission(request.user, prop, "expense.manage"):
            raise PermissionDenied("Not authorised to record expenses on this property.")
        serializer = ExpenseSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        exp = serializer.save(property=prop, recorded_by=request.user, currency="UGX")
        return Response(ExpenseSerializer(exp).data, status=status.HTTP_201_CREATED)


class InitiatePaymentView(APIView):
    """Initiate an online UGX payment collection using the configured gateway key."""

    @extend_schema(request=dict, responses={201: dict})
    @transaction.atomic
    def post(self, request, tenancy_id):
        tenancy, _ = _require_tenancy_read(request.user, tenancy_id)
        idem_key = request.headers.get("Idempotency-Key") or request.data.get("idempotency_key")
        if not idem_key:
            raise ValidationError({"idempotency_key": "Idempotency-Key header or field is required."})
        try:
            amount = int(request.data.get("amount"))
        except (TypeError, ValueError):
            raise ValidationError({"amount": "Amount must be an integer in UGX."})
        if amount <= 0:
            raise ValidationError({"amount": "Amount must be positive."})

        existing = PaymentAttempt.objects.filter(payer=request.user, idempotency_key=idem_key).first()
        if existing:
            return Response(
                {
                    "attempt_id": str(existing.id),
                    "reference": existing.provider_reference,
                    "state": existing.state,
                    "amount": existing.amount,
                    "currency": existing.currency,
                },
                status=status.HTTP_200_OK,
            )

        if not is_gateway_configured():
            return Response(
                {"detail": "Online payment gateway is not configured."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        ref = f"TULPAY-{uuid.uuid4().hex[:12].upper()}"
        attempt = PaymentAttempt.objects.create(
            payer=request.user,
            tenancy=tenancy,
            provider="configured_gateway",
            amount=amount,
            currency="UGX",
            idempotency_key=idem_key,
            provider_reference=ref,
            state=PaymentAttempt.State.INITIATED,
        )

        result = initiate_gateway_collection(
            amount=amount,
            currency="UGX",
            reference=ref,
            phone_number=str(request.data.get("phone_number") or getattr(request.user, "phone_number", "") or ""),
            email=str(getattr(request.user, "email", "") or ""),
            description=f"Rent payment for {tenancy.unit.property.title} ({tenancy.unit.unit_code})",
        )
        if not result.get("ok"):
            attempt.state = PaymentAttempt.State.FAILED
            attempt.save(update_fields=["state", "updated_at"])
            return Response(
                {
                    "attempt_id": str(attempt.id),
                    "reference": ref,
                    "state": attempt.state,
                    "detail": "Gateway declined or could not initiate collection.",
                },
                status=status.HTTP_502_BAD_GATEWAY,
            )

        ext_ref = (
            (result.get("data") or {}).get("reference")
            or (result.get("data") or {}).get("id")
            or ref
        )
        attempt.provider_reference = str(ext_ref)[:160]
        attempt.save(update_fields=["provider_reference", "updated_at"])
        return Response(
            {
                "attempt_id": str(attempt.id),
                "reference": attempt.provider_reference,
                "state": attempt.state,
                "amount": attempt.amount,
                "currency": attempt.currency,
            },
            status=status.HTTP_201_CREATED,
        )


class PaymentWebhookView(APIView):
    """Receive deduplicated, signature-verified callbacks from the configured payment gateway."""

    permission_classes = [permissions.AllowAny]

    @extend_schema(request=dict, responses={200: dict})
    @transaction.atomic
    def post(self, request):
        raw_body = request.body or b""
        sig = request.headers.get("X-Signature") or request.headers.get("X-Webhook-Signature") or ""
        sig_valid = verify_webhook_signature(raw_body, sig)
        if not sig_valid:
            return Response({"detail": "Invalid webhook signature."}, status=status.HTTP_401_UNAUTHORIZED)

        event_id = str(request.data.get("event_id") or request.data.get("id") or "")
        reference = str(request.data.get("reference") or "")
        event_status = str(request.data.get("status") or "").lower()
        if not event_id or not reference:
            raise ValidationError("event_id and reference are required.")

        payload_hash = hashlib.sha256(raw_body).hexdigest()
        webhook_event, created = ProviderWebhookEvent.objects.get_or_create(
            provider="configured_gateway",
            provider_event_id=event_id,
            defaults={"signature_valid": True, "payload_hash": payload_hash, "processing_state": "received"},
        )
        if not created:
            return Response({"status": "duplicate_ignored", "event_id": event_id})

        attempt = PaymentAttempt.objects.select_for_update().filter(provider_reference=reference).first()
        if not attempt:
            webhook_event.processing_state = "unmatched"
            webhook_event.processed_at = timezone.now()
            webhook_event.save(update_fields=["processing_state", "processed_at", "updated_at"])
            return Response({"status": "unmatched_reference"})

        if event_status in ("succeeded", "success", "paid", "completed"):
            attempt.state = PaymentAttempt.State.SUCCEEDED
            attempt.save(update_fields=["state", "updated_at"])
            payment = record_manual_payment(
                tenancy=attempt.tenancy,
                payer=attempt.payer,
                amount=attempt.amount,
                method=Payment.Method.MTN_MOMO,
                reference=attempt.provider_reference,
                idempotency_key=f"wh-{event_id}",
                recorded_by=attempt.payer,
            )
            payment.verification_source = Payment.VerificationSource.PROVIDER_CALLBACK
            payment.save(update_fields=["verification_source", "updated_at"])
        elif event_status in ("failed", "cancelled", "expired"):
            attempt.state = PaymentAttempt.State.FAILED
            attempt.save(update_fields=["state", "updated_at"])

        webhook_event.processing_state = "processed"
        webhook_event.processed_at = timezone.now()
        webhook_event.save(update_fields=["processing_state", "processed_at", "updated_at"])
        return Response({"status": "processed", "attempt_state": attempt.state})
