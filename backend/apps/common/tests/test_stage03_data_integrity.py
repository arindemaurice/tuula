from datetime import date, timedelta
import pytest
from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction

from apps.accounts.models import User, normalize_uganda_phone
from apps.finance.models import FinancialEvent, RentCharge
from apps.finance.services import compute_tenancy_balance, record_manual_payment, reverse_payment
from apps.organisations.models import (
    MembershipRole,
    Organisation,
    OrganisationMembership,
    PermissionGrant,
)
from apps.organisations.services import get_accessible_properties, user_can_access_property
from apps.properties.models import Listing, Property, SavedListing, Unit
from apps.tenancies.services import TenancyOverlapError, activate_tenancy


@pytest.mark.django_db
def test_uganda_phone_normalization():
    assert normalize_uganda_phone("0772123456") == "+256772123456"
    assert normalize_uganda_phone("+256 701-123456") == "+256701123456"
    with pytest.raises(ValidationError):
        normalize_uganda_phone("12345")


@pytest.mark.django_db
def test_schema_unique_and_partial_unique_constraints():
    owner = User.objects.create_user(email="landlord1@tuula.ug", password="StrongPassword123!")
    org = Organisation.objects.create(display_name="Kampala Estates", created_by=owner)
    prop = Property.objects.create(
        organisation=org,
        title="Ntinda Heights",
        property_type=Property.PropertyType.APARTMENT,
        district="Kampala",
        neighbourhood="Ntinda",
        created_by=owner,
    )
    unit = Unit.objects.create(
        property=prop,
        unit_code="A1",
        unit_type=Property.PropertyType.APARTMENT,
        default_rent_amount=1_200_000,
    )
    # Duplicate unit_code in same property must fail
    with pytest.raises(IntegrityError):
        with transaction.atomic():
            Unit.objects.create(
                property=prop,
                unit_code="A1",
                unit_type=Property.PropertyType.APARTMENT,
                default_rent_amount=1_200_000,
            )

    # At most one published listing per unit
    l1 = Listing.objects.create(
        unit=unit,
        advertiser_user=owner,
        advertiser_organisation=org,
        advertiser_type=Listing.AdvertiserType.LANDLORD,
        headline="2BR Ntinda",
        description="Clean apartment",
        rent_amount=1_200_000,
        available_from=date(2026, 12, 20),
        status=Listing.Status.PUBLISHED,
    )
    with pytest.raises(IntegrityError):
        with transaction.atomic():
            Listing.objects.create(
                unit=unit,
                advertiser_user=owner,
                advertiser_organisation=org,
                advertiser_type=Listing.AdvertiserType.LANDLORD,
                headline="Duplicate 2BR Ntinda",
                description="Should fail",
                rent_amount=1_200_000,
                available_from=date(2026, 12, 20),
                status=Listing.Status.PUBLISHED,
            )

    # SavedListing unique per user+listing
    SavedListing.objects.create(user=owner, listing=l1)
    with pytest.raises(IntegrityError):
        with transaction.atomic():
            SavedListing.objects.create(user=owner, listing=l1)


@pytest.mark.django_db
def test_organisation_and_property_isolation():
    owner_a = User.objects.create_user(email="ownera@tuula.ug", password="StrongPassword123!")
    owner_b = User.objects.create_user(email="ownerb@tuula.ug", password="StrongPassword123!")
    agent_a = User.objects.create_user(email="agenta@tuula.ug", password="StrongPassword123!")

    org_a = Organisation.objects.create(display_name="Org A", created_by=owner_a)
    org_b = Organisation.objects.create(display_name="Org B", created_by=owner_b)

    m_owner_a = OrganisationMembership.objects.create(user=owner_a, organisation=org_a)
    MembershipRole.objects.create(membership=m_owner_a, role_code=MembershipRole.RoleCode.OWNER)

    m_agent_a = OrganisationMembership.objects.create(user=agent_a, organisation=org_a)
    MembershipRole.objects.create(membership=m_agent_a, role_code=MembershipRole.RoleCode.AGENT)

    prop_a1 = Property.objects.create(
        organisation=org_a, title="Prop A1", property_type="muzigo", neighbourhood="Kiwatule", created_by=owner_a
    )
    prop_a2 = Property.objects.create(
        organisation=org_a, title="Prop A2", property_type="muzigo", neighbourhood="Bukoto", created_by=owner_a
    )
    prop_b1 = Property.objects.create(
        organisation=org_b, title="Prop B1", property_type="house", neighbourhood="Kololo", created_by=owner_b
    )

    # Grant agent_a access ONLY to prop_a1
    PermissionGrant.objects.create(
        membership=m_agent_a, property=prop_a1, permission_code="listing.manage", granted_by=owner_a
    )

    assert user_can_access_property(owner_a, prop_a1)
    assert not user_can_access_property(owner_a, prop_b1)
    assert user_can_access_property(agent_a, prop_a1)
    assert not user_can_access_property(agent_a, prop_a2)
    assert not user_can_access_property(agent_a, prop_b1)
    assert list(get_accessible_properties(agent_a).values_list("id", flat=True)) == [prop_a1.id]


@pytest.mark.django_db
def test_tenancy_overlap_and_financial_ledger_integrity():
    landlord = User.objects.create_user(email="ll@tuula.ug", password="StrongPassword123!")
    tenant = User.objects.create_user(email="ten@tuula.ug", password="StrongPassword123!")
    org = Organisation.objects.create(display_name="Personal", created_by=landlord)
    prop = Property.objects.create(
        organisation=org, title="Kisasi Suites", property_type="bedsitter", neighbourhood="Kisasi", created_by=landlord
    )
    unit = Unit.objects.create(
        property=prop, unit_code="B2", unit_type="bedsitter", default_rent_amount=550_000
    )
    listing = Listing.objects.create(
        unit=unit,
        advertiser_user=landlord,
        advertiser_organisation=org,
        advertiser_type=Listing.AdvertiserType.LANDLORD,
        headline="Bedsitter Kisasi",
        description="Self contained",
        rent_amount=550_000,
        available_from=date(2026, 12, 1),
        status=Listing.Status.PUBLISHED,
    )

    t1 = activate_tenancy(
        unit=unit,
        lessor_organisation=org,
        primary_tenant=tenant,
        start_date=date(2026, 12, 1),
        end_date=date(2027, 5, 31),
        rent_amount=550_000,
        deposit_amount=550_000,
        rent_frequency=Unit.RentFrequency.MONTHLY,
        due_day=1,
        created_by=landlord,
    )
    unit.refresh_from_db()
    listing.refresh_from_db()
    assert unit.occupancy_status == Unit.OccupancyStatus.OCCUPIED
    assert listing.status == Listing.Status.UNAVAILABLE

    # Overlapping tenancy must be rejected
    with pytest.raises(TenancyOverlapError):
        activate_tenancy(
            unit=unit,
            lessor_organisation=org,
            primary_tenant=tenant,
            start_date=date(2027, 1, 1),
            end_date=date(2027, 6, 30),
            rent_amount=550_000,
            deposit_amount=550_000,
            rent_frequency=Unit.RentFrequency.MONTHLY,
            due_day=1,
            created_by=landlord,
        )

    # Rent charge + partial payment + idempotency + reversal
    charge = RentCharge.objects.create(
        tenancy=t1,
        period_start=date(2026, 12, 1),
        period_end=date(2026, 12, 31),
        due_date=date(2026, 12, 5),
        amount=550_000,
    )
    p1 = record_manual_payment(
        tenancy=t1,
        payer=tenant,
        amount=300_000,
        method="mtn_momo",
        reference="MOMO-001",
        idempotency_key="pay-key-1",
        recorded_by=landlord,
    )
    # Idempotent retry returns same payment without double-crediting
    p1_retry = record_manual_payment(
        tenancy=t1,
        payer=tenant,
        amount=300_000,
        method="mtn_momo",
        reference="MOMO-001",
        idempotency_key="pay-key-1",
        recorded_by=landlord,
    )
    assert p1.id == p1_retry.id
    charge.refresh_from_db()
    assert charge.status == RentCharge.Status.PARTIAL
    assert compute_tenancy_balance(t1)["outstanding_balance"] == 250_000
    assert p1.receipt.is_efris_fiscal is False

    # Reversal preserves original payment and restores balance
    rev = reverse_payment(payment=p1, actor=landlord, reason="Entered wrong tenant")
    assert rev.event_type == FinancialEvent.EventType.REVERSAL
    assert compute_tenancy_balance(t1)["outstanding_balance"] == 550_000
