from pathlib import Path
from django.conf import settings
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from django.db.models import Q
from django.http import FileResponse, HttpResponseRedirect
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.utils.dateparse import parse_date
from drf_spectacular.utils import extend_schema
from rest_framework import generics, serializers, status
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.parsers import MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import User
from apps.common.storage import get_private_download_url, store_private_document
from apps.enquiries.models import Application
from apps.finance.models import DepositRecord, FinancialEvent
from apps.operations.models import AuditEvent
from apps.organisations.services import get_accessible_properties, user_has_property_permission
from apps.properties.models import Unit
from apps.tenancies.models import Agreement, Inspection, InspectionItem, Tenancy
from apps.tenancies.services import TenancyOverlapError, activate_tenancy


class AgreementSerializer(serializers.ModelSerializer):
    class Meta:
        model = Agreement
        fields = ["id", "tenancy", "version", "storage_key", "status", "is_legally_reviewed_template", "created_at"]
        read_only_fields = ["id", "tenancy", "version", "storage_key", "is_legally_reviewed_template", "created_at"]


class TenancySerializer(serializers.ModelSerializer):
    agreements = AgreementSerializer(many=True, read_only=True)
    unit_code = serializers.CharField(source="unit.unit_code", read_only=True)
    property_title = serializers.CharField(source="unit.property.title", read_only=True)

    class Meta:
        model = Tenancy
        fields = [
            "id",
            "unit",
            "unit_code",
            "property_title",
            "application",
            "lessor_organisation",
            "start_date",
            "end_date",
            "rent_amount",
            "deposit_amount",
            "currency",
            "rent_frequency",
            "due_day",
            "status",
            "agreements",
            "created_at",
        ]


def _get_accessible_tenancies(user):
    accessible_props = get_accessible_properties(user)
    return Tenancy.objects.filter(
        Q(parties__user=user) | Q(unit__property__in=accessible_props)
    ).distinct()


class TenancyListView(generics.ListAPIView):
    serializer_class = TenancySerializer

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Tenancy.objects.none()
        return _get_accessible_tenancies(self.request.user)

    @extend_schema(request=dict, responses={201: TenancySerializer})
    def post(self, request, *args, **kwargs):
        unit_id = request.data.get("unit")
        tenant_email = (request.data.get("tenant_email") or "").strip().lower()
        raw_start_date = request.data.get("start_date")
        raw_end_date = request.data.get("end_date")

        if not unit_id or not tenant_email or not raw_start_date:
            raise ValidationError("unit, tenant_email, and start_date are required.")

        unit = get_object_or_404(Unit.objects.select_related("property"), id=unit_id)
        if not user_has_property_permission(request.user, unit.property, "tenancy.manage"):
            raise PermissionDenied("Not authorised to create a tenancy for this property.")

        tenant = User.objects.filter(email__iexact=tenant_email, is_active=True).first()
        if not tenant:
            raise ValidationError({"tenant_email": "No active registered user found with that email address."})

        start_date = parse_date(str(raw_start_date))
        if start_date is None:
            raise ValidationError({"start_date": "Invalid date format. Use YYYY-MM-DD."})

        parsed_end_date = None
        if raw_end_date:
            parsed_end_date = parse_date(str(raw_end_date))
            if parsed_end_date is None:
                raise ValidationError({"end_date": "Invalid date format. Use YYYY-MM-DD."})

        try:
            rent_amount = int(request.data.get("rent_amount", unit.default_rent_amount))
            deposit_amount = int(request.data.get("deposit_amount", unit.default_deposit_amount))
            due_day = int(request.data.get("due_day", 1))
        except (TypeError, ValueError):
            raise ValidationError("rent_amount, deposit_amount, and due_day must be integers.")

        if rent_amount < 0 or deposit_amount < 0 or not (1 <= due_day <= 31):
            raise ValidationError("Amounts must be non-negative and due_day must be between 1 and 31.")

        try:
            tenancy = activate_tenancy(
                unit=unit,
                lessor_organisation=unit.property.organisation,
                primary_tenant=tenant,
                start_date=start_date,
                end_date=parsed_end_date,
                rent_amount=rent_amount,
                deposit_amount=deposit_amount,
                rent_frequency=unit.rent_frequency,
                due_day=due_day,
                created_by=request.user,
            )
        except TenancyOverlapError as exc:
            return Response({"detail": exc.messages[0]}, status=status.HTTP_409_CONFLICT)
        except DjangoValidationError as exc:
            raise ValidationError(exc.messages[0])

        return Response(TenancySerializer(tenancy).data, status=status.HTTP_201_CREATED)


class AcceptApplicationToTenancyView(APIView):
    @extend_schema(request=dict, responses={201: TenancySerializer})
    def post(self, request, application_id):
        app = get_object_or_404(Application, id=application_id)
        if not user_has_property_permission(request.user, app.unit.property, "tenancy.manage"):
            raise PermissionDenied("Not authorised to create a tenancy for this property.")
        if app.status != Application.Status.APPROVED:
            raise ValidationError("Application must be approved before activating a tenancy.")

        raw_end_date = request.data.get("end_date")
        parsed_end_date = None
        if raw_end_date:
            parsed_end_date = parse_date(str(raw_end_date))
            if parsed_end_date is None:
                raise ValidationError({"end_date": "Invalid date format. Use YYYY-MM-DD."})

        try:
            rent_amount = int(request.data.get("rent_amount", app.unit.default_rent_amount))
            deposit_amount = int(request.data.get("deposit_amount", app.unit.default_deposit_amount))
            due_day = int(request.data.get("due_day", 1))
        except (TypeError, ValueError):
            raise ValidationError("rent_amount, deposit_amount, and due_day must be integers.")

        if rent_amount < 0 or deposit_amount < 0 or not (1 <= due_day <= 31):
            raise ValidationError("Amounts must be non-negative and due_day must be between 1 and 31.")

        try:
            tenancy = activate_tenancy(
                unit=app.unit,
                lessor_organisation=app.unit.property.organisation,
                primary_tenant=app.applicant,
                start_date=app.preferred_move_in,
                end_date=parsed_end_date,
                rent_amount=rent_amount,
                deposit_amount=deposit_amount,
                rent_frequency=app.unit.rent_frequency,
                due_day=due_day,
                created_by=request.user,
                application=app,
            )
        except TenancyOverlapError as exc:
            return Response({"detail": exc.messages[0]}, status=status.HTTP_409_CONFLICT)
        except DjangoValidationError as exc:
            raise ValidationError(exc.messages[0])

        return Response(TenancySerializer(tenancy).data, status=status.HTTP_201_CREATED)


class AgreementUploadView(APIView):
    parser_classes = [MultiPartParser]

    @extend_schema(request=dict, responses={201: AgreementSerializer})
    def post(self, request, tenancy_id):
        tenancy = get_object_or_404(Tenancy, id=tenancy_id)
        if not user_has_property_permission(request.user, tenancy.unit.property, "tenancy.manage"):
            raise PermissionDenied("Only authorised property managers/landlords can upload agreements.")
        file_obj = request.FILES.get("file")
        if not file_obj:
            raise ValidationError({"file": "Agreement document file is required."})
        try:
            meta = store_private_document(file_obj, prefix=f"agreements/{tenancy.id}")
        except DjangoValidationError as exc:
            raise ValidationError({"file": exc.messages[0]})

        next_ver = (tenancy.agreements.order_by("-version").values_list("version", flat=True).first() or 0) + 1
        Agreement.objects.filter(tenancy=tenancy, status=Agreement.Status.ACTIVE).update(
            status=Agreement.Status.SUPERSEDED
        )
        ag = Agreement.objects.create(
            tenancy=tenancy,
            version=next_ver,
            storage_key=meta["storage_key"],
            status=Agreement.Status.DRAFT,
            is_legally_reviewed_template=False,
            uploaded_by=request.user,
        )
        return Response(AgreementSerializer(ag).data, status=status.HTTP_201_CREATED)


class AgreementDownloadView(APIView):
    @extend_schema(responses={200: bytes})
    def get(self, request, tenancy_id, ag_id):
        tenancy = get_object_or_404(Tenancy, id=tenancy_id)
        is_party = tenancy.parties.filter(user=request.user).exists()
        is_mgr = user_has_property_permission(request.user, tenancy.unit.property, "tenancy.manage")
        if not (is_party or is_mgr):
            raise PermissionDenied("Not authorised to download this agreement.")
        ag = get_object_or_404(Agreement, id=ag_id, tenancy=tenancy)
        presigned = get_private_download_url(ag.storage_key)
        if presigned:
            AuditEvent.objects.create(
                actor=request.user,
                action="agreement.downloaded",
                resource_type="agreement",
                resource_id=str(ag.id),
                organisation_id=tenancy.lessor_organisation_id,
            )
            return HttpResponseRedirect(presigned)
        file_path = (Path(settings.PRIVATE_MEDIA_ROOT) / ag.storage_key).resolve()
        root_path = Path(settings.PRIVATE_MEDIA_ROOT).resolve()
        if not file_path.is_relative_to(root_path) or not file_path.exists():
            return Response({"detail": "Agreement file not found."}, status=status.HTTP_404_NOT_FOUND)
        AuditEvent.objects.create(
            actor=request.user,
            action="agreement.downloaded",
            resource_type="agreement",
            resource_id=str(ag.id),
            organisation_id=tenancy.lessor_organisation_id,
        )
        return FileResponse(open(file_path, "rb"), as_attachment=True, filename=file_path.name)


class TenancyRenewView(APIView):
    @extend_schema(request=dict, responses={200: TenancySerializer})
    @transaction.atomic
    def post(self, request, tenancy_id):
        tenancy = get_object_or_404(Tenancy, id=tenancy_id)
        if not user_has_property_permission(request.user, tenancy.unit.property, "tenancy.manage"):
            raise PermissionDenied("Not authorised to renew this tenancy.")
        if tenancy.status not in (Tenancy.Status.ACTIVE, Tenancy.Status.RENEWED):
            return Response({"detail": "Only active tenancies can be renewed."}, status=status.HTTP_409_CONFLICT)

        raw_end = request.data.get("new_end_date")
        new_end = parse_date(str(raw_end)) if raw_end else None
        if not new_end:
            raise ValidationError({"new_end_date": "Valid YYYY-MM-DD new_end_date is required."})
        if tenancy.end_date and new_end <= tenancy.end_date:
            raise ValidationError({"new_end_date": "new_end_date must be after current end_date."})

        if "rent_amount" in request.data:
            try:
                new_rent = int(request.data["rent_amount"])
            except (TypeError, ValueError):
                raise ValidationError({"rent_amount": "rent_amount must be an integer."})
            if new_rent < 0:
                raise ValidationError({"rent_amount": "rent_amount cannot be negative."})
            tenancy.rent_amount = new_rent

        tenancy.end_date = new_end
        tenancy.status = Tenancy.Status.RENEWED
        tenancy.save(update_fields=["end_date", "rent_amount", "status", "updated_at"])
        AuditEvent.objects.create(
            actor=request.user,
            action="tenancy.renewed",
            resource_type="tenancy",
            resource_id=str(tenancy.id),
            organisation_id=tenancy.lessor_organisation_id,
            metadata={"new_end_date": str(new_end), "rent_amount_ugx": tenancy.rent_amount},
        )
        return Response(TenancySerializer(tenancy).data)


class TenancyTerminateView(APIView):
    @extend_schema(request=dict, responses={200: TenancySerializer})
    @transaction.atomic
    def post(self, request, tenancy_id):
        tenancy = get_object_or_404(Tenancy, id=tenancy_id)
        if not user_has_property_permission(request.user, tenancy.unit.property, "tenancy.manage"):
            raise PermissionDenied("Not authorised to terminate this tenancy.")
        if tenancy.status in (Tenancy.Status.ENDED, Tenancy.Status.TERMINATED):
            return Response({"detail": "Tenancy is already closed."}, status=status.HTTP_409_CONFLICT)

        try:
            deducted = int(request.data.get("deducted_amount", 0))
            refunded = int(request.data.get("refunded_amount", 0))
        except (TypeError, ValueError):
            raise ValidationError("Deposit settlement amounts must be integers.")
        if deducted < 0 or refunded < 0:
            raise ValidationError("Deposit settlement amounts cannot be negative.")

        reason = (request.data.get("reason") or "Move-out and deposit settlement").strip()
        dep, _ = DepositRecord.objects.get_or_create(
            tenancy=tenancy,
            defaults={"agreed_amount": tenancy.deposit_amount, "held_amount": tenancy.deposit_amount},
        )
        dep.deducted_amount = deducted
        dep.refunded_amount = refunded
        dep.save(update_fields=["deducted_amount", "refunded_amount", "updated_at"])

        if deducted > 0:
            FinancialEvent.objects.create(
                tenancy=tenancy,
                event_type=FinancialEvent.EventType.DEPOSIT_DEDUCTION,
                signed_amount=-deducted,
                reason=reason,
                actor=request.user,
            )
        if refunded > 0:
            FinancialEvent.objects.create(
                tenancy=tenancy,
                event_type=FinancialEvent.EventType.DEPOSIT_REFUND,
                signed_amount=-refunded,
                reason=reason,
                actor=request.user,
            )

        tenancy.status = Tenancy.Status.TERMINATED
        tenancy.save(update_fields=["status", "updated_at"])
        tenancy.unit.occupancy_status = Unit.OccupancyStatus.VACANT
        tenancy.unit.save(update_fields=["occupancy_status", "updated_at"])

        AuditEvent.objects.create(
            actor=request.user,
            action="tenancy.terminated",
            resource_type="tenancy",
            resource_id=str(tenancy.id),
            organisation_id=tenancy.lessor_organisation_id,
            metadata={"deducted_ugx": deducted, "refunded_ugx": refunded},
        )
        return Response(TenancySerializer(tenancy).data)


class TenancyInspectionsView(APIView):
    @extend_schema(responses={200: list})
    def get(self, request, tenancy_id):
        tenancy = get_object_or_404(Tenancy, id=tenancy_id)
        is_party = tenancy.parties.filter(user=request.user).exists()
        is_staff = user_has_property_permission(request.user, tenancy.unit.property, "maintenance.manage")
        if not (is_party or is_staff):
            raise PermissionDenied("Not authorised to view inspections for this tenancy.")
        data = [
            {
                "id": str(insp.id),
                "inspection_type": insp.inspection_type,
                "inspected_at": insp.inspected_at,
                "summary": insp.summary,
                "items": list(insp.items.values("area", "condition", "notes")),
            }
            for insp in tenancy.inspections.prefetch_related("items").order_by("-inspected_at")
        ]
        return Response(data)

    @extend_schema(request=dict, responses={201: dict})
    @transaction.atomic
    def post(self, request, tenancy_id):
        tenancy = get_object_or_404(Tenancy, id=tenancy_id)
        if not user_has_property_permission(request.user, tenancy.unit.property, "maintenance.manage"):
            raise PermissionDenied("Only authorised staff/landlords can record inspections.")
        insp_type = request.data.get("inspection_type", Inspection.InspectionType.MOVE_IN)
        if insp_type not in Inspection.InspectionType.values:
            raise ValidationError({"inspection_type": "Invalid inspection_type."})
        insp = Inspection.objects.create(
            tenancy=tenancy,
            unit=tenancy.unit,
            inspection_type=insp_type,
            inspected_at=timezone.now(),
            inspector=request.user,
            summary=(request.data.get("summary") or "")[:500],
        )
        for item in request.data.get("items") or []:
            InspectionItem.objects.create(
                inspection=insp,
                area=(item.get("area") or "General")[:80],
                condition=(item.get("condition") or "Good")[:32],
                notes=item.get("notes") or "",
            )
        return Response({"id": str(insp.id), "inspection_type": insp.inspection_type}, status=status.HTTP_201_CREATED)
