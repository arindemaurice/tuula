from django.conf import settings
from django.db import models

from apps.common.models import CurrencyChoices, UUIDTimeStampedModel, non_negative_ugx_validators


class Property(UUIDTimeStampedModel):
    """Physical building, estate, or premises (ADR-006)."""

    class PropertyType(models.TextChoices):
        SINGLE_ROOM = "single_room", "Single Room"
        BEDSITTER = "bedsitter", "Bedsitter"
        MUZIGO = "muzigo", "Muzigo / Tenement"
        APARTMENT = "apartment", "Apartment Block"
        HOUSE = "house", "Residential House"
        HOSTEL = "hostel", "Hostel"
        SHARED = "shared", "Shared Accommodation"
        COMMERCIAL = "commercial", "Commercial Premises"

    class Status(models.TextChoices):
        ACTIVE = "active", "Active"
        ARCHIVED = "archived", "Archived"

    organisation = models.ForeignKey(
        "organisations.Organisation", on_delete=models.PROTECT, related_name="properties"
    )
    title = models.CharField(max_length=180)
    property_type = models.CharField(max_length=32, choices=PropertyType.choices, db_index=True)
    district = models.CharField(max_length=80, default="Kampala", db_index=True)
    neighbourhood = models.CharField(max_length=120, db_index=True)
    public_address_hint = models.CharField(max_length=200, blank=True, default="")
    latitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    description = models.TextField(blank=True, default="")
    amenities = models.JSONField(default=list, blank=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.ACTIVE, db_index=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="created_properties"
    )

    class Meta:
        db_table = "properties"
        indexes = [
            models.Index(fields=["district", "neighbourhood", "property_type"]),
            models.Index(fields=["organisation", "status"]),
        ]

    def __str__(self):
        return f"{self.title} ({self.neighbourhood}, {self.district})"


class PropertyParty(UUIDTimeStampedModel):
    """Explicit owner/lessor/representative relationship to a Property."""

    class PartyType(models.TextChoices):
        OWNER = "owner", "Owner"
        LESSOR = "lessor", "Lessor"
        REPRESENTATIVE = "representative", "Authorised Representative"

    property = models.ForeignKey(Property, on_delete=models.CASCADE, related_name="parties")
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, null=True, blank=True, related_name="property_parties"
    )
    organisation = models.ForeignKey(
        "organisations.Organisation", on_delete=models.PROTECT, null=True, blank=True, related_name="property_parties"
    )
    party_type = models.CharField(max_length=24, choices=PartyType.choices)
    authority_basis = models.CharField(max_length=160, blank=True, default="")
    verified_at = models.DateTimeField(null=True, blank=True)
    valid_from = models.DateField(null=True, blank=True)
    valid_to = models.DateField(null=True, blank=True)

    class Meta:
        db_table = "property_parties"
        constraints = [
            models.CheckConstraint(
                condition=models.Q(user__isnull=False) | models.Q(organisation__isnull=False),
                name="property_party_requires_user_or_org",
            )
        ]


class PropertyManagementGrant(UUIDTimeStampedModel):
    """Explicit delegated authority for a manager/agent/caretaker to act on a specific Property."""

    property = models.ForeignKey(Property, on_delete=models.CASCADE, related_name="management_grants")
    organisation = models.ForeignKey(
        "organisations.Organisation", on_delete=models.CASCADE, null=True, blank=True, related_name="property_grants"
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, null=True, blank=True, related_name="property_grants"
    )
    scope = models.CharField(max_length=32, default="manage")
    permissions = models.JSONField(default=list)
    granted_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="issued_property_grants"
    )
    valid_from = models.DateTimeField()
    valid_to = models.DateTimeField(null=True, blank=True)
    revoked_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "property_management_grants"


class Unit(UUIDTimeStampedModel):
    """Independently rentable space within a Property (ADR-006)."""

    class OccupancyStatus(models.TextChoices):
        VACANT = "vacant", "Vacant"
        OCCUPIED = "occupied", "Occupied"
        MAINTENANCE = "maintenance", "Under Maintenance"
        ARCHIVED = "archived", "Archived"

    class RentFrequency(models.TextChoices):
        MONTHLY = "monthly", "Monthly"
        WEEKLY = "weekly", "Weekly"
        QUARTERLY = "quarterly", "Quarterly"
        TERMLY = "termly", "Termly / Semester"

    property = models.ForeignKey(Property, on_delete=models.PROTECT, related_name="units")
    unit_code = models.CharField(max_length=40)
    unit_type = models.CharField(max_length=32, choices=Property.PropertyType.choices)
    floor = models.CharField(max_length=24, blank=True, default="")
    bedrooms = models.PositiveSmallIntegerField(default=0)
    bathrooms = models.PositiveSmallIntegerField(default=1)
    size_sqm = models.PositiveIntegerField(null=True, blank=True)
    default_rent_amount = models.BigIntegerField(validators=non_negative_ugx_validators())
    default_deposit_amount = models.BigIntegerField(default=0, validators=non_negative_ugx_validators())
    currency = models.CharField(max_length=3, choices=CurrencyChoices.choices, default=CurrencyChoices.UGX)
    rent_frequency = models.CharField(
        max_length=16, choices=RentFrequency.choices, default=RentFrequency.MONTHLY
    )
    occupancy_status = models.CharField(
        max_length=20, choices=OccupancyStatus.choices, default=OccupancyStatus.VACANT, db_index=True
    )

    class Meta:
        db_table = "units"
        constraints = [
            models.UniqueConstraint(fields=["property", "unit_code"], name="uniq_unit_code_per_property"),
            models.CheckConstraint(condition=models.Q(default_rent_amount__gte=0), name="unit_rent_non_negative"),
            models.CheckConstraint(condition=models.Q(default_deposit_amount__gte=0), name="unit_deposit_non_negative"),
        ]

    def __str__(self):
        return f"{self.property.title} - {self.unit_code}"


class Listing(UUIDTimeStampedModel):
    """Time-bounded public advertisement for a Unit, linked to its authorised advertiser."""

    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        PENDING_REVIEW = "pending_review", "Pending Review"
        PUBLISHED = "published", "Published"
        PAUSED = "paused", "Paused"
        SUSPENDED = "suspended", "Temporarily Suspended"
        REJECTED = "rejected", "Rejected"
        UNAVAILABLE = "unavailable", "Unavailable"
        REMOVED = "removed", "Removed"

    class AdvertiserType(models.TextChoices):
        LANDLORD = "landlord", "Landlord"
        PROPERTY_MANAGER = "property_manager", "Property Manager"
        AGENT = "agent", "Rental Agent"

    unit = models.ForeignKey(Unit, on_delete=models.PROTECT, related_name="listings")
    advertiser_user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="advertised_listings"
    )
    advertiser_organisation = models.ForeignKey(
        "organisations.Organisation", on_delete=models.PROTECT, related_name="advertised_listings"
    )
    advertiser_type = models.CharField(max_length=24, choices=AdvertiserType.choices)
    headline = models.CharField(max_length=180)
    description = models.TextField()
    rent_amount = models.BigIntegerField(validators=non_negative_ugx_validators())
    deposit_amount = models.BigIntegerField(default=0, validators=non_negative_ugx_validators())
    currency = models.CharField(max_length=3, choices=CurrencyChoices.choices, default=CurrencyChoices.UGX)
    rent_frequency = models.CharField(
        max_length=16, choices=Unit.RentFrequency.choices, default=Unit.RentFrequency.MONTHLY
    )
    house_rules = models.TextField(blank=True, default="")
    available_from = models.DateField()
    status = models.CharField(max_length=24, choices=Status.choices, default=Status.DRAFT, db_index=True)
    published_at = models.DateTimeField(null=True, blank=True, db_index=True)
    expires_at = models.DateTimeField(null=True, blank=True)
    last_confirmed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "listings"
        constraints = [
            models.UniqueConstraint(
                fields=["unit"],
                condition=models.Q(status="published"),
                name="uniq_published_listing_per_unit",
            ),
            models.CheckConstraint(condition=models.Q(rent_amount__gte=0), name="listing_rent_non_negative"),
            models.CheckConstraint(condition=models.Q(deposit_amount__gte=0), name="listing_deposit_non_negative"),
        ]
        indexes = [models.Index(fields=["status", "published_at"])]

    def __str__(self):
        return f"{self.headline} ({self.status})"


class ListingMedia(UUIDTimeStampedModel):
    """Public listing photography metadata; files reside in object storage."""

    class ScanState(models.TextChoices):
        PENDING = "pending", "Pending"
        CLEAN = "clean", "Clean"
        REJECTED = "rejected", "Rejected"

    listing = models.ForeignKey(Listing, on_delete=models.CASCADE, related_name="media")
    storage_key = models.CharField(max_length=512)
    mime_type = models.CharField(max_length=64)
    size_bytes = models.PositiveIntegerField()
    checksum_sha256 = models.CharField(max_length=64, blank=True, default="")
    display_order = models.PositiveSmallIntegerField(default=0)
    caption = models.CharField(max_length=200, blank=True, default="")
    scan_state = models.CharField(max_length=16, choices=ScanState.choices, default=ScanState.PENDING)

    class Meta:
        db_table = "listing_media"
        ordering = ["display_order", "created_at"]


class ListingStatusEvent(UUIDTimeStampedModel):
    """Immutable history of listing status transitions."""

    listing = models.ForeignKey(Listing, on_delete=models.CASCADE, related_name="status_events")
    previous_status = models.CharField(max_length=24, blank=True, default="")
    new_status = models.CharField(max_length=24)
    actor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="listing_status_events")
    reason = models.TextField(blank=True, default="")

    class Meta:
        db_table = "listing_status_events"


class SavedListing(UUIDTimeStampedModel):
    """User-shortlisted listings."""

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="saved_listings")
    listing = models.ForeignKey(Listing, on_delete=models.CASCADE, related_name="saved_by")

    class Meta:
        db_table = "saved_listings"
        constraints = [models.UniqueConstraint(fields=["user", "listing"], name="uniq_user_saved_listing")]
