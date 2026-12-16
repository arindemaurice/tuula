from datetime import date
from django.core.management.base import BaseCommand
from django.utils import timezone

from apps.accounts.models import User, UserProfile
from apps.operations.models import VerificationRecord
from apps.organisations.models import MembershipRole, Organisation, OrganisationMembership
from apps.properties.models import Listing, Property, Unit


class Command(BaseCommand):
    help = "Seed synthetic Kampala rental data for local/staging development (never use real PII)."

    def handle(self, *args, **options):
        landlord, created = User.objects.get_or_create(
            email="demo.landlord@tuula.ug",
            defaults={"status": User.Status.ACTIVE},
        )
        if created:
            landlord.set_password("TuulaDemoPass2026!")
            landlord.save()
            UserProfile.objects.create(user=landlord, display_name="Moses Kiggundu")
            org = Organisation.objects.create(
                org_type=Organisation.OrgType.INDIVIDUAL,
                display_name="Kiggundu Properties (Demo)",
                created_by=landlord,
            )
            m = OrganisationMembership.objects.create(
                user=landlord, organisation=org, status=OrganisationMembership.Status.ACTIVE
            )
            MembershipRole.objects.create(membership=m, role_code=MembershipRole.RoleCode.OWNER)
            VerificationRecord.objects.create(
                subject_type=VerificationRecord.SubjectType.USER,
                subject_id=landlord.id,
                check_type="contact_and_id_demo",
                result=VerificationRecord.Result.VERIFIED,
                summary_label="Demo Identity Checked",
                checked_at=timezone.now(),
            )
        else:
            org = landlord.memberships.first().organisation

        prop, _ = Property.objects.get_or_create(
            organisation=org,
            title="Ntinda Crest Apartments",
            defaults={
                "property_type": Property.PropertyType.APARTMENT,
                "district": "Kampala",
                "neighbourhood": "Ntinda",
                "amenities": ["water", "security", "parking", "yaka_prepaid"],
                "created_by": landlord,
            },
        )
        unit, _ = Unit.objects.get_or_create(
            property=prop,
            unit_code="N-201",
            defaults={
                "unit_type": Property.PropertyType.APARTMENT,
                "bedrooms": 2,
                "bathrooms": 1,
                "default_rent_amount": 1_350_000,
                "default_deposit_amount": 1_350_000,
            },
        )
        Listing.objects.get_or_create(
            unit=unit,
            status=Listing.Status.PUBLISHED,
            defaults={
                "advertiser_user": landlord,
                "advertiser_organisation": org,
                "advertiser_type": Listing.AdvertiserType.LANDLORD,
                "headline": "2BR Self-Contained Apartment in Ntinda",
                "description": "Gated compound with reliable NWSC water, prepaid Yaka meter, and 24/7 security.",
                "rent_amount": 1_350_000,
                "deposit_amount": 1_350_000,
                "available_from": date(2027, 1, 1),
                "published_at": timezone.now(),
            },
        )
        self.stdout.write(self.style.SUCCESS("Synthetic Kampala demo data seeded."))
