from django.conf import settings
from django.db import models

from apps.common.models import UUIDTimeStampedModel


class MaintenanceRequest(UUIDTimeStampedModel):
    class Urgency(models.TextChoices):
        LOW = "low", "Low"
        MEDIUM = "medium", "Medium"
        HIGH = "high", "High"
        EMERGENCY = "emergency", "Emergency"

    class Status(models.TextChoices):
        OPEN = "open", "Open"
        ASSIGNED = "assigned", "Assigned"
        IN_PROGRESS = "in_progress", "In Progress"
        COMPLETED = "completed", "Completed"
        CANCELLED = "cancelled", "Cancelled"

    property = models.ForeignKey("properties.Property", on_delete=models.PROTECT, related_name="maintenance_requests")
    unit = models.ForeignKey(
        "properties.Unit", on_delete=models.PROTECT, null=True, blank=True, related_name="maintenance_requests"
    )
    tenancy = models.ForeignKey(
        "tenancies.Tenancy", on_delete=models.PROTECT, null=True, blank=True, related_name="maintenance_requests"
    )
    requester = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="maintenance_requests"
    )
    category = models.CharField(max_length=64)
    title = models.CharField(max_length=160)
    description = models.TextField()
    urgency = models.CharField(max_length=16, choices=Urgency.choices, default=Urgency.MEDIUM)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.OPEN, db_index=True)

    class Meta:
        db_table = "maintenance_requests"


class MaintenanceAssignment(UUIDTimeStampedModel):
    request = models.ForeignKey(MaintenanceRequest, on_delete=models.CASCADE, related_name="assignments")
    assignee = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="assigned_jobs")
    accepted_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "maintenance_assignments"


class MaintenanceUpdate(UUIDTimeStampedModel):
    request = models.ForeignKey(MaintenanceRequest, on_delete=models.CASCADE, related_name="updates")
    actor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    comment = models.TextField()
    evidence_key = models.CharField(max_length=512, blank=True, default="")

    class Meta:
        db_table = "maintenance_updates"


class VerificationRecord(UUIDTimeStampedModel):
    """Explicit verification provenance with check type, reviewer, and expiry."""

    class SubjectType(models.TextChoices):
        USER = "user", "User Identity"
        ORGANISATION = "organisation", "Organisation"
        PROPERTY = "property", "Property"
        AUTHORITY = "authority", "Advertising Authority"

    class Result(models.TextChoices):
        PENDING = "pending", "Pending"
        VERIFIED = "verified", "Verified"
        REJECTED = "rejected", "Rejected"
        EXPIRED = "expired", "Expired"

    subject_type = models.CharField(max_length=24, choices=SubjectType.choices, db_index=True)
    subject_id = models.UUIDField(db_index=True)
    check_type = models.CharField(max_length=80)
    result = models.CharField(max_length=20, choices=Result.choices, default=Result.PENDING)
    summary_label = models.CharField(max_length=160)
    evidence_key = models.CharField(max_length=512, blank=True, default="")
    reviewer = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, null=True, blank=True, related_name="reviews_conducted"
    )
    checked_at = models.DateTimeField(null=True, blank=True)
    expires_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "verification_records"
        indexes = [models.Index(fields=["subject_type", "subject_id", "result"])]


class ListingReport(UUIDTimeStampedModel):
    """User-submitted report against a listing with immutable snapshot."""

    class ReasonCode(models.TextChoices):
        PROPERTY_DOES_NOT_EXIST = "property-does-not-exist", "Property does not exist"
        ADVERTISER_NOT_AUTHORISED = "advertiser-not-authorised", "Advertiser is not authorised"
        MISLEADING_RENT_OR_DEPOSIT = "misleading-rent-or-deposit", "Incorrect or misleading rent or deposit"
        ALREADY_OCCUPIED = "already-occupied-or-unavailable", "Property is already occupied or unavailable"
        DUPLICATE_OR_COPIED = "duplicate-or-copied-listing", "Duplicate or copied listing"
        SUSPECTED_PAYMENT_FRAUD = "suspected-payment-fraud", "Suspected deposit or payment fraud"
        FAKE_PHOTOS = "fake-or-misleading-photos", "Fake or misleading photographs"
        OTHER = "other-suspicious-activity", "Other suspicious activity"

    class Status(models.TextChoices):
        SUBMITTED = "submitted", "Submitted"
        UNDER_REVIEW = "under_review", "Under Review"
        AWAITING_INFO = "awaiting_info", "Awaiting Information"
        ACTION_TAKEN = "action_taken", "Action Taken"
        NO_VIOLATION = "no_violation", "No Violation Found"
        APPEALED = "appealed", "Appealed"
        CLOSED = "closed", "Closed"

    reference_code = models.CharField(max_length=32, unique=True)
    listing = models.ForeignKey("properties.Listing", on_delete=models.PROTECT, related_name="reports")
    reporter = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="listing_reports"
    )
    reason_code = models.CharField(max_length=48, choices=ReasonCode.choices, db_index=True)
    details = models.TextField(blank=True, default="")
    listing_snapshot = models.JSONField(default=dict)
    status = models.CharField(max_length=24, choices=Status.choices, default=Status.SUBMITTED, db_index=True)

    class Meta:
        db_table = "listing_reports"


class ModerationCase(UUIDTimeStampedModel):
    listing = models.ForeignKey("properties.Listing", on_delete=models.PROTECT, related_name="moderation_cases")
    report = models.ForeignKey(ListingReport, on_delete=models.PROTECT, null=True, blank=True, related_name="cases")
    assigned_moderator = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, null=True, blank=True, related_name="moderation_cases"
    )
    status = models.CharField(max_length=24, default="open", db_index=True)
    decision_summary = models.TextField(blank=True, default="")

    class Meta:
        db_table = "moderation_cases"


class ModerationAction(UUIDTimeStampedModel):
    case = models.ForeignKey(ModerationCase, on_delete=models.CASCADE, related_name="actions")
    action_type = models.CharField(max_length=48)
    actor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    rationale = models.TextField()
    appeal_notes = models.TextField(blank=True, default="")

    class Meta:
        db_table = "moderation_actions"


class AuditEvent(UUIDTimeStampedModel):
    """Append-only audit trail for sensitive business, security, and admin actions."""

    actor = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="audit_events"
    )
    action = models.CharField(max_length=80, db_index=True)
    resource_type = models.CharField(max_length=64, db_index=True)
    resource_id = models.CharField(max_length=64, db_index=True)
    organisation_id = models.UUIDField(null=True, blank=True, db_index=True)
    request_id = models.CharField(max_length=64, blank=True, default="")
    metadata = models.JSONField(default=dict, blank=True)

    class Meta:
        db_table = "audit_events"
        indexes = [models.Index(fields=["resource_type", "resource_id", "created_at"])]


class Notification(UUIDTimeStampedModel):
    class Channel(models.TextChoices):
        IN_APP = "in_app", "In-App"
        EMAIL = "email", "Email"
        SMS = "sms", "SMS"

    recipient = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="notifications")
    channel = models.CharField(max_length=16, choices=Channel.choices, default=Channel.IN_APP)
    category = models.CharField(max_length=48)
    title = models.CharField(max_length=160)
    body = models.TextField()
    idempotency_key = models.CharField(max_length=128, blank=True, default="")
    delivery_status = models.CharField(max_length=24, default="pending")
    read_at = models.DateTimeField(null=True, blank=True)
    sent_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "notifications"
        indexes = [models.Index(fields=["recipient", "read_at", "created_at"])]


class NotificationPreference(UUIDTimeStampedModel):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="notification_preferences"
    )
    channel = models.CharField(max_length=16, choices=Notification.Channel.choices)
    category = models.CharField(max_length=48)
    enabled = models.BooleanField(default=True)

    class Meta:
        db_table = "notification_preferences"
        constraints = [
            models.UniqueConstraint(fields=["user", "channel", "category"], name="uniq_notification_pref")
        ]


class OutboxEvent(UUIDTimeStampedModel):
    event_type = models.CharField(max_length=80)
    aggregate_id = models.UUIDField()
    payload = models.JSONField(default=dict)
    processed_at = models.DateTimeField(null=True, blank=True)
    retry_count = models.PositiveSmallIntegerField(default=0)

    class Meta:
        db_table = "outbox_events"
