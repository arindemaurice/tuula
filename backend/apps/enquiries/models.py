from django.conf import settings
from django.db import models

from apps.common.models import UUIDTimeStampedModel


class Enquiry(UUIDTimeStampedModel):
    class Status(models.TextChoices):
        OPEN = "open", "Open"
        REPLIED = "replied", "Replied"
        CLOSED = "closed", "Closed"

    listing = models.ForeignKey("properties.Listing", on_delete=models.PROTECT, related_name="enquiries")
    tenant = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="enquiries")
    advertiser_organisation = models.ForeignKey(
        "organisations.Organisation", on_delete=models.PROTECT, related_name="enquiries"
    )
    subject = models.CharField(max_length=160, blank=True, default="")
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.OPEN, db_index=True)

    class Meta:
        db_table = "enquiries"
        indexes = [models.Index(fields=["advertiser_organisation", "status"])]


class EnquiryMessage(UUIDTimeStampedModel):
    enquiry = models.ForeignKey(Enquiry, on_delete=models.CASCADE, related_name="messages")
    sender = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="enquiry_messages")
    body = models.TextField()

    class Meta:
        db_table = "enquiry_messages"
        ordering = ["created_at"]


class Viewing(UUIDTimeStampedModel):
    class Status(models.TextChoices):
        REQUESTED = "requested", "Requested"
        CONFIRMED = "confirmed", "Confirmed"
        RESCHEDULED = "rescheduled", "Rescheduled"
        COMPLETED = "completed", "Completed"
        CANCELLED = "cancelled", "Cancelled"
        DECLINED = "declined", "Declined"

    listing = models.ForeignKey("properties.Listing", on_delete=models.PROTECT, related_name="viewings")
    enquiry = models.ForeignKey(
        Enquiry, on_delete=models.SET_NULL, null=True, blank=True, related_name="viewings"
    )
    requester = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="viewings")
    proposed_at = models.DateTimeField()
    confirmed_at = models.DateTimeField(null=True, blank=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.REQUESTED, db_index=True)
    outcome_notes = models.TextField(blank=True, default="")

    class Meta:
        db_table = "viewings"
        indexes = [models.Index(fields=["listing", "status", "proposed_at"])]


class Application(UUIDTimeStampedModel):
    class Status(models.TextChoices):
        SUBMITTED = "submitted", "Submitted"
        UNDER_REVIEW = "under_review", "Under Review"
        APPROVED = "approved", "Approved"
        REJECTED = "rejected", "Rejected"
        WITHDRAWN = "withdrawn", "Withdrawn"

    listing = models.ForeignKey("properties.Listing", on_delete=models.PROTECT, related_name="applications")
    unit = models.ForeignKey("properties.Unit", on_delete=models.PROTECT, related_name="applications")
    applicant = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="applications")
    preferred_move_in = models.DateField()
    occupants_count = models.PositiveSmallIntegerField(default=1)
    notes = models.TextField(blank=True, default="")
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.SUBMITTED, db_index=True)
    decided_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, null=True, blank=True, related_name="decided_applications"
    )
    decision_reason = models.TextField(blank=True, default="")
    decided_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "applications"
        indexes = [models.Index(fields=["unit", "status"])]


class ApplicationDocument(UUIDTimeStampedModel):
    """Private application documents stored outside public buckets."""

    application = models.ForeignKey(Application, on_delete=models.CASCADE, related_name="documents")
    document_type = models.CharField(max_length=48)
    storage_key = models.CharField(max_length=512)
    mime_type = models.CharField(max_length=64)
    size_bytes = models.PositiveIntegerField()
    checksum_sha256 = models.CharField(max_length=64, blank=True, default="")
    uploaded_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)

    class Meta:
        db_table = "application_documents"
