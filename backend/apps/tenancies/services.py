from datetime import date
from django.core.exceptions import ValidationError
from django.db import transaction
from django.db.models import Q

from apps.operations.models import AuditEvent
from apps.properties.models import Listing, ListingStatusEvent, Unit
from apps.tenancies.models import Tenancy, TenancyParty


class TenancyOverlapError(ValidationError):
    """Raised when attempting to activate an overlapping tenancy on the same unit."""


@transaction.atomic
def activate_tenancy(
    *,
    unit: Unit,
    lessor_organisation,
    primary_tenant,
    start_date: date,
    end_date: date | None,
    rent_amount: int,
    deposit_amount: int,
    rent_frequency: str,
    due_day: int,
    created_by,
    application=None,
) -> Tenancy:
    """Lock the unit row, check for overlapping active tenancies, create tenancy & sync listing state."""
    locked_unit = Unit.objects.select_for_update().get(id=unit.id)

    if end_date and end_date < start_date:
        raise ValidationError("Tenancy end_date cannot be before start_date.")

    active_qs = Tenancy.objects.filter(
        unit=locked_unit,
        status__in=[Tenancy.Status.ACTIVE, Tenancy.Status.RENEWED],
    )
    if end_date is None:
        overlap_exists = active_qs.filter(Q(end_date__isnull=True) | Q(end_date__gte=start_date)).exists()
    else:
        overlap_exists = active_qs.filter(
            Q(start_date__lte=end_date) & (Q(end_date__isnull=True) | Q(end_date__gte=start_date))
        ).exists()

    if overlap_exists:
        raise TenancyOverlapError("Unit already has an overlapping active tenancy.")

    tenancy = Tenancy.objects.create(
        unit=locked_unit,
        application=application,
        lessor_organisation=lessor_organisation,
        start_date=start_date,
        end_date=end_date,
        rent_amount=rent_amount,
        deposit_amount=deposit_amount,
        currency="UGX",
        rent_frequency=rent_frequency,
        due_day=due_day,
        status=Tenancy.Status.ACTIVE,
        created_by=created_by,
    )

    TenancyParty.objects.create(
        tenancy=tenancy,
        user=primary_tenant,
        role=TenancyParty.Role.PRIMARY_TENANT,
    )

    locked_unit.occupancy_status = Unit.OccupancyStatus.OCCUPIED
    locked_unit.save(update_fields=["occupancy_status", "updated_at"])

    for listing in Listing.objects.filter(unit=locked_unit, status=Listing.Status.PUBLISHED):
        listing.status = Listing.Status.UNAVAILABLE
        listing.save(update_fields=["status", "updated_at"])
        ListingStatusEvent.objects.create(
            listing=listing,
            previous_status=Listing.Status.PUBLISHED,
            new_status=Listing.Status.UNAVAILABLE,
            actor=created_by,
            reason="Unit rented under activated tenancy.",
        )

    AuditEvent.objects.create(
        actor=created_by,
        action="tenancy.activated",
        resource_type="tenancy",
        resource_id=str(tenancy.id),
        organisation_id=lessor_organisation.id,
        metadata={"unit_id": str(locked_unit.id), "rent_amount_ugx": rent_amount},
    )
    return tenancy
