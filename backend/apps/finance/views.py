from django.core.exceptions import ValidationError as DjangoValidationError
from django.db.models import Q
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import serializers, status
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.finance.models import Expense, Payment, Receipt, RentCharge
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
