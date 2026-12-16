from django.core.exceptions import ValidationError as DjangoValidationError
from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils.dateparse import parse_date
from drf_spectacular.utils import extend_schema
from rest_framework import generics, serializers, status
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.parsers import MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.storage import store_private_document
from apps.enquiries.models import Application
from apps.organisations.services import get_accessible_properties, user_has_property_permission
from apps.tenancies.models import Agreement, Inspection, Tenancy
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
