import uuid
from django.db import transaction
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import permissions, serializers, status
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from django.utils import timezone
from apps.accounts.models import User
from apps.operations.models import (
    AuditEvent,
    ListingReport,
    ModerationAction,
    ModerationCase,
    VerificationRecord,
)
from apps.organisations.models import Organisation, OrganisationMembership, PlatformRoleAssignment
from apps.organisations.services import user_has_property_permission
from apps.properties.models import Listing, ListingStatusEvent, Property
from apps.tenancies.models import Tenancy


def _require_moderator(user):
    is_mod = PlatformRoleAssignment.objects.filter(
        user=user,
        role__in=[PlatformRoleAssignment.PlatformRole.MODERATOR, PlatformRoleAssignment.PlatformRole.PLATFORM_ADMIN],
        is_active=True,
    ).exists()
    if not is_mod:
        raise PermissionDenied("Moderator permission required.")


class ListingReportCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = ListingReport
        fields = ["reason_code", "details"]


class ListingReportQueueSerializer(serializers.ModelSerializer):
    """Moderator-only serializer: never exposes reporter identity by default."""

    class Meta:
        model = ListingReport
        fields = ["id", "reference_code", "listing", "reason_code", "details", "listing_snapshot", "status", "created_at"]


class ReportListingView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "report"

    @extend_schema(request=ListingReportCreateSerializer, responses={201: dict})
    @transaction.atomic
    def post(self, request, listing_id):
        listing = get_object_or_404(Listing, id=listing_id)
        serializer = ListingReportCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        ref_code = f"REP-{uuid.uuid4().hex[:10].upper()}"
        snapshot = {
            "headline": listing.headline,
            "rent_amount": listing.rent_amount,
            "deposit_amount": listing.deposit_amount,
            "currency": listing.currency,
            "status": listing.status,
            "advertiser_user_id": str(listing.advertiser_user_id),
        }
        reporter = request.user if request.user.is_authenticated else None
        report = ListingReport.objects.create(
            reference_code=ref_code,
            listing=listing,
            reporter=reporter,
            reason_code=serializer.validated_data["reason_code"],
            details=serializer.validated_data.get("details", ""),
            listing_snapshot=snapshot,
        )
        case = ModerationCase.objects.create(listing=listing, report=report, status="open")
        AuditEvent.objects.create(
            actor=reporter,
            action="listing.reported",
            resource_type="listing_report",
            resource_id=str(report.id),
            metadata={"reason_code": report.reason_code, "case_id": str(case.id)},
        )
        return Response(
            {"reference_code": report.reference_code, "case_id": str(case.id), "status": report.status},
            status=status.HTTP_201_CREATED,
        )


class ModerationQueueView(APIView):
    @extend_schema(responses={200: ListingReportQueueSerializer(many=True)})
    def get(self, request):
        _require_moderator(request.user)
        reports = ListingReport.objects.all().order_by("-created_at")[:50]
        return Response(ListingReportQueueSerializer(reports, many=True).data)


class ModerationDecisionView(APIView):
    @extend_schema(request=dict, responses={200: dict})
    @transaction.atomic
    def post(self, request, case_id):
        _require_moderator(request.user)
        case = get_object_or_404(ModerationCase, id=case_id)
        action_type = (request.data.get("action_type") or "").strip()
        rationale = (request.data.get("rationale") or "").strip()
        if action_type not in ("suspend", "reject", "remove", "restore", "no_violation") or not rationale:
            raise ValidationError("Valid action_type and rationale are required.")

        ModerationAction.objects.create(
            case=case, action_type=action_type, actor=request.user, rationale=rationale
        )
        listing = case.listing
        prev_status = listing.status
        status_map = {
            "suspend": Listing.Status.SUSPENDED,
            "reject": Listing.Status.REJECTED,
            "remove": Listing.Status.REMOVED,
            "restore": Listing.Status.PUBLISHED,
        }
        if action_type in status_map:
            listing.status = status_map[action_type]
            listing.save(update_fields=["status", "updated_at"])
            ListingStatusEvent.objects.create(
                listing=listing,
                previous_status=prev_status,
                new_status=listing.status,
                actor=request.user,
                reason=rationale,
            )

        case.status = "resolved"
        case.decision_summary = rationale
        case.assigned_moderator = request.user
        case.save(update_fields=["status", "decision_summary", "assigned_moderator", "updated_at"])

        if case.report:
            case.report.status = (
                ListingReport.Status.NO_VIOLATION
                if action_type == "no_violation"
                else ListingReport.Status.ACTION_TAKEN
            )
            case.report.save(update_fields=["status", "updated_at"])

        AuditEvent.objects.create(
            actor=request.user,
            action=f"moderation.{action_type}",
            resource_type="moderation_case",
            resource_id=str(case.id),
            metadata={"listing_id": str(listing.id)},
        )
        return Response({"case_id": str(case.id), "case_status": case.status, "listing_status": listing.status})


class ModerationAppealView(APIView):
    @extend_schema(request=dict, responses={200: dict})
    @transaction.atomic
    def post(self, request, case_id):
        case = get_object_or_404(ModerationCase, id=case_id)
        if not user_has_property_permission(request.user, case.listing.unit.property, "listing.manage"):
            raise PermissionDenied("Only the authorised advertiser can appeal this case.")
        appeal_notes = (request.data.get("appeal_notes") or "").strip()
        if not appeal_notes:
            raise ValidationError({"appeal_notes": "Appeal explanation is required."})

        ModerationAction.objects.create(
            case=case,
            action_type="appeal",
            actor=request.user,
            rationale="Advertiser submitted appeal",
            appeal_notes=appeal_notes,
        )
        case.status = "appealed"
        case.save(update_fields=["status", "updated_at"])
        if case.report:
            case.report.status = ListingReport.Status.APPEALED
            case.report.save(update_fields=["status", "updated_at"])

        AuditEvent.objects.create(
            actor=request.user,
            action="moderation.appealed",
            resource_type="moderation_case",
            resource_id=str(case.id),
            metadata={"listing_id": str(case.listing_id)},
        )
        return Response({"case_id": str(case.id), "case_status": case.status})


class AdminPlatformOverviewView(APIView):
    @extend_schema(responses={200: dict})
    def get(self, request):
        _require_moderator(request.user)
        business_users = (
            OrganisationMembership.objects.filter(status=OrganisationMembership.Status.ACTIVE)
            .values("user_id")
            .distinct()
            .count()
        )
        return Response(
            {
                "users_count": User.objects.count(),
                "business_accounts_count": Organisation.objects.count(),
                "business_users_count": business_users,
                "organisations_count": Organisation.objects.count(),
                "properties_count": Property.objects.count(),
                "published_listings_count": Listing.objects.filter(status=Listing.Status.PUBLISHED).count(),
                "pending_verification_count": VerificationRecord.objects.filter(
                    result=VerificationRecord.Result.PENDING
                ).count(),
                "open_reports_count": ListingReport.objects.filter(
                    status__in=[ListingReport.Status.SUBMITTED, ListingReport.Status.UNDER_REVIEW]
                ).count(),
                "suspended_accounts_count": User.objects.filter(status=User.Status.SUSPENDED).count(),
                "active_tenancies_count": Tenancy.objects.filter(status=Tenancy.Status.ACTIVE).count(),
                "recent_audit_events": list(
                    AuditEvent.objects.order_by("-created_at")[:20].values(
                        "id", "action", "resource_type", "resource_id", "created_at"
                    )
                ),
            }
        )


class AdminUsersListView(APIView):
    @extend_schema(responses={200: list})
    def get(self, request):
        _require_moderator(request.user)
        users = User.objects.select_related("profile").order_by("-created_at")[:50]
        return Response(
            [
                {
                    "id": str(u.id),
                    "email": u.email,
                    "phone_number": u.phone_number,
                    "display_name": u.profile.display_name if hasattr(u, "profile") else (u.email or str(u.id)),
                    "status": u.status,
                    "created_at": u.created_at,
                }
                for u in users
            ]
        )


class AdminUserStatusView(APIView):
    @extend_schema(request=dict, responses={200: dict})
    @transaction.atomic
    def post(self, request, user_id):
        _require_moderator(request.user)
        target = get_object_or_404(User, id=user_id)
        new_status = request.data.get("status")
        if new_status not in (User.Status.ACTIVE, User.Status.SUSPENDED):
            raise ValidationError({"status": "Status must be 'active' or 'suspended'."})
        target.status = new_status
        target.is_active = new_status == User.Status.ACTIVE
        target.save(update_fields=["status", "is_active", "updated_at"])
        AuditEvent.objects.create(
            actor=request.user,
            action=f"admin.user_{new_status}",
            resource_type="user",
            resource_id=str(target.id),
        )
        return Response({"id": str(target.id), "status": target.status})


class AdminVerificationCreateView(APIView):
    @extend_schema(request=dict, responses={201: dict})
    @transaction.atomic
    def post(self, request):
        _require_moderator(request.user)
        subject_type = request.data.get("subject_type", VerificationRecord.SubjectType.USER)
        subject_id = request.data.get("subject_id")
        check_type = (request.data.get("check_type") or "identity_document_check")[:80]
        summary_label = (request.data.get("summary_label") or "Identity checked")[:160]
        result = request.data.get("result", VerificationRecord.Result.VERIFIED)
        if not subject_id or subject_type not in VerificationRecord.SubjectType.values:
            raise ValidationError("Valid subject_type and subject_id are required.")
        rec = VerificationRecord.objects.create(
            subject_type=subject_type,
            subject_id=subject_id,
            check_type=check_type,
            result=result,
            summary_label=summary_label,
            reviewer=request.user,
            checked_at=timezone.now(),
        )
        AuditEvent.objects.create(
            actor=request.user,
            action="admin.verification_recorded",
            resource_type="verification_record",
            resource_id=str(rec.id),
            metadata={"subject_type": subject_type, "subject_id": str(subject_id), "result": result},
        )
        return Response({"id": str(rec.id), "result": rec.result, "summary_label": rec.summary_label}, status=status.HTTP_201_CREATED)
