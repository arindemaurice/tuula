from django.db.models import Q, Sum
from django.shortcuts import get_object_or_404
from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework import serializers, status
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.finance.models import Expense, FinancialEvent, RentCharge
from apps.operations.models import MaintenanceRequest, Notification
from apps.organisations.services import get_accessible_properties, user_has_property_permission
from apps.properties.models import Unit
from apps.tenancies.models import Tenancy


class MaintenanceRequestSerializer(serializers.ModelSerializer):
    class Meta:
        model = MaintenanceRequest
        fields = ["id", "property", "unit", "tenancy", "category", "title", "description", "urgency", "status", "created_at"]
        read_only_fields = ["id", "property", "unit", "tenancy", "status", "created_at"]


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ["id", "channel", "category", "title", "body", "delivery_status", "read_at", "created_at"]


class MaintenanceListCreateView(APIView):
    @extend_schema(responses={200: MaintenanceRequestSerializer(many=True)})
    def get(self, request):
        accessible_props = get_accessible_properties(request.user)
        qs = MaintenanceRequest.objects.filter(
            Q(requester=request.user) | Q(property__in=accessible_props)
        ).distinct()
        return Response(MaintenanceRequestSerializer(qs, many=True).data)

    @extend_schema(request=MaintenanceRequestSerializer, responses={201: MaintenanceRequestSerializer})
    def post(self, request, tenancy_id):
        tenancy = get_object_or_404(Tenancy, id=tenancy_id)
        is_tenant = tenancy.parties.filter(user=request.user).exists()
        is_mgr = get_accessible_properties(request.user).filter(id=tenancy.unit.property_id).exists()
        if not (is_tenant or is_mgr):
            raise PermissionDenied("Not authorised to submit maintenance for this tenancy.")
        serializer = MaintenanceRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        req = serializer.save(
            property=tenancy.unit.property,
            unit=tenancy.unit,
            tenancy=tenancy,
            requester=request.user,
        )
        return Response(MaintenanceRequestSerializer(req).data, status=status.HTTP_201_CREATED)


class MaintenanceUpdateStatusView(APIView):
    @extend_schema(request=dict, responses={200: MaintenanceRequestSerializer})
    def patch(self, request, pk):
        req = get_object_or_404(MaintenanceRequest, id=pk)
        if not user_has_property_permission(request.user, req.property, "maintenance.manage"):
            raise PermissionDenied("Only authorised staff can update maintenance status.")
        new_status = request.data.get("status")
        if new_status not in MaintenanceRequest.Status.values:
            raise ValidationError({"status": "Invalid maintenance status."})
        req.status = new_status
        req.save(update_fields=["status", "updated_at"])
        return Response(MaintenanceRequestSerializer(req).data)


class NotificationListView(APIView):
    @extend_schema(responses={200: NotificationSerializer(many=True)})
    def get(self, request):
        qs = Notification.objects.filter(recipient=request.user).order_by("-created_at")[:50]
        return Response(NotificationSerializer(qs, many=True).data)


class NotificationReadView(APIView):
    @extend_schema(request=None, responses={200: NotificationSerializer})
    def post(self, request, pk):
        notif = get_object_or_404(Notification, id=pk, recipient=request.user)
        notif.read_at = timezone.now()
        notif.save(update_fields=["read_at", "updated_at"])
        return Response(NotificationSerializer(notif).data)


class LandlordAnalyticsView(APIView):
    @extend_schema(responses={200: dict})
    def get(self, request):
        props = get_accessible_properties(request.user)
        units = Unit.objects.filter(property__in=props)
        total_units = units.count()
        occupied_units = units.filter(occupancy_status=Unit.OccupancyStatus.OCCUPIED).count()
        vacant_units = units.filter(occupancy_status=Unit.OccupancyStatus.VACANT).count()

        tenancies = Tenancy.objects.filter(unit__property__in=props)
        expected_ugx = (
            RentCharge.objects.filter(tenancy__in=tenancies)
            .exclude(status=RentCharge.Status.WAIVED)
            .aggregate(total=Sum("amount"))["total"]
            or 0
        )
        received_ugx = (
            FinancialEvent.objects.filter(
                tenancy__in=tenancies,
                event_type__in=[
                    FinancialEvent.EventType.PAYMENT_RECEIVED,
                    FinancialEvent.EventType.REVERSAL,
                    FinancialEvent.EventType.ADJUSTMENT,
                ],
            ).aggregate(total=Sum("signed_amount"))["total"]
            or 0
        )
        expenses_ugx = Expense.objects.filter(property__in=props).aggregate(total=Sum("amount"))["total"] or 0

        return Response(
            {
                "currency": "UGX",
                "properties_count": props.count(),
                "total_units": total_units,
                "occupied_units": occupied_units,
                "vacant_units": vacant_units,
                "occupancy_rate_pct": round((occupied_units / total_units) * 100, 1) if total_units else 0.0,
                "rent_expected_ugx": expected_ugx,
                "rent_received_ugx": received_ugx,
                "arrears_ugx": max(0, expected_ugx - received_ugx),
                "expenses_ugx": expenses_ugx,
            }
        )
