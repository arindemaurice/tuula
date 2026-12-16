from django.conf import settings
from django.db import models

from apps.common.models import CurrencyChoices, UUIDTimeStampedModel, non_negative_ugx_validators
from apps.properties.models import Unit


class Tenancy(UUIDTimeStampedModel):
    """Accepted legal rental relationship for a Unit (ADR-006)."""

    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        ACTIVE = "active", "Active"
        RENEWED = "renewed", "Renewed"
        ENDED = "ended", "Ended"
        TERMINATED = "terminated", "Terminated"

    unit = models.ForeignKey("properties.Unit", on_delete=models.PROTECT, related_name="tenancies")
    application = models.OneToOneField(
        "enquiries.Application", on_delete=models.PROTECT, null=True, blank=True, related_name="tenancy"
    )
    lessor_organisation = models.ForeignKey(
        "organisations.Organisation", on_delete=models.PROTECT, related_name="tenancies"
    )
    start_date = models.DateField(db_index=True)
    end_date = models.DateField(null=True, blank=True, db_index=True)
    rent_amount = models.BigIntegerField(validators=non_negative_ugx_validators())
    deposit_amount = models.BigIntegerField(default=0, validators=non_negative_ugx_validators())
    currency = models.CharField(max_length=3, choices=CurrencyChoices.choices, default=CurrencyChoices.UGX)
    rent_frequency = models.CharField(
        max_length=16, choices=Unit.RentFrequency.choices, default=Unit.RentFrequency.MONTHLY
    )
    due_day = models.PositiveSmallIntegerField(default=1)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.ACTIVE, db_index=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="created_tenancies"
    )

    class Meta:
        db_table = "tenancies"
        constraints = [
            models.CheckConstraint(condition=models.Q(rent_amount__gte=0), name="tenancy_rent_non_negative"),
            models.CheckConstraint(condition=models.Q(deposit_amount__gte=0), name="tenancy_deposit_non_negative"),
            models.CheckConstraint(
                condition=models.Q(due_day__gte=1) & models.Q(due_day__lte=31),
                name="tenancy_due_day_valid",
            ),
        ]
        indexes = [models.Index(fields=["unit", "status"])]

    def __str__(self):
        return f"Tenancy {self.unit} ({self.status})"


class TenancyParty(UUIDTimeStampedModel):
    class Role(models.TextChoices):
        PRIMARY_TENANT = "primary_tenant", "Primary Tenant"
        CO_TENANT = "co_tenant", "Co-Tenant"
        LESSOR = "lessor", "Lessor"
        REPRESENTATIVE = "representative", "Authorised Representative"

    tenancy = models.ForeignKey(Tenancy, on_delete=models.CASCADE, related_name="parties")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="tenancy_parties")
    role = models.CharField(max_length=24, choices=Role.choices)

    class Meta:
        db_table = "tenancy_parties"
        constraints = [
            models.UniqueConstraint(fields=["tenancy", "user", "role"], name="uniq_tenancy_party_role")
        ]


class TenancyOccupant(UUIDTimeStampedModel):
    """Explicit occupant record for shared/family occupancy under one tenancy (ADR-015)."""

    tenancy = models.ForeignKey(Tenancy, on_delete=models.CASCADE, related_name="occupants")
    full_name = models.CharField(max_length=160)
    relationship = models.CharField(max_length=64, blank=True, default="")
    move_in_date = models.DateField(null=True, blank=True)
    move_out_date = models.DateField(null=True, blank=True)

    class Meta:
        db_table = "tenancy_occupants"


class Agreement(UUIDTimeStampedModel):
    """Versioned tenancy agreement metadata; prior versions are preserved."""

    class Status(models.TextChoices):
        DRAFT = "draft", "Draft (Unreviewed)"
        ACTIVE = "active", "Active"
        SUPERSEDED = "superseded", "Superseded"

    tenancy = models.ForeignKey(Tenancy, on_delete=models.PROTECT, related_name="agreements")
    version = models.PositiveSmallIntegerField()
    storage_key = models.CharField(max_length=512)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.DRAFT)
    is_legally_reviewed_template = models.BooleanField(default=False)
    signed_at = models.DateTimeField(null=True, blank=True)
    uploaded_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)

    class Meta:
        db_table = "agreements"
        constraints = [
            models.UniqueConstraint(fields=["tenancy", "version"], name="uniq_agreement_version_per_tenancy")
        ]


class Inspection(UUIDTimeStampedModel):
    class InspectionType(models.TextChoices):
        MOVE_IN = "move_in", "Move-In"
        PERIODIC = "periodic", "Periodic"
        MOVE_OUT = "move_out", "Move-Out"

    tenancy = models.ForeignKey(Tenancy, on_delete=models.PROTECT, related_name="inspections")
    unit = models.ForeignKey("properties.Unit", on_delete=models.PROTECT, related_name="inspections")
    inspection_type = models.CharField(max_length=20, choices=InspectionType.choices)
    inspected_at = models.DateTimeField()
    inspector = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    summary = models.TextField(blank=True, default="")

    class Meta:
        db_table = "inspections"


class InspectionItem(UUIDTimeStampedModel):
    inspection = models.ForeignKey(Inspection, on_delete=models.CASCADE, related_name="items")
    area = models.CharField(max_length=80)
    condition = models.CharField(max_length=32)
    notes = models.TextField(blank=True, default="")
    evidence_key = models.CharField(max_length=512, blank=True, default="")

    class Meta:
        db_table = "inspection_items"
