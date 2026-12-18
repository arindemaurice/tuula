import hashlib
import os
import secrets
import shutil
from datetime import date, timedelta
from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand
from django.utils import timezone

from apps.accounts.models import User, UserProfile
from apps.enquiries.models import Application
from apps.finance.models import RentCharge
from apps.operations.models import VerificationRecord
from apps.organisations.models import (
    MembershipRole,
    Organisation,
    OrganisationMembership,
    PlatformRoleAssignment,
)
from apps.properties.models import Listing, ListingMedia, Property, PropertyManagementGrant, Unit
from apps.tenancies.models import Tenancy
from apps.tenancies.services import activate_tenancy


SEED_IMAGES_DIR = Path(__file__).resolve().parents[2] / "seed_images"
DEMO_IMAGES = [
    ("hero-kampala-apartment.jpg", "Modern Kampala apartment exterior & balcony"),
    ("interior-modern.jpg", "Spacious contemporary living area and kitchen"),
    ("house-compound.jpg", "Gated residential compound with green lawn & parking"),
    ("kampala-kololo-residence.jpg", "Kololo terrace apartment exterior & glass balconies"),
    ("kampala-bedsitter.jpg", "Bright modern studio bedsitter with kitchenette"),
    ("kampala-muzigo-courtyard.jpg", "Neat modern Ugandan courtyard rental units"),
    ("kampala-bedroom-suite.jpg", "Contemporary master bedroom suite with wardrobe"),
]


def _copy_seed_images() -> dict[str, dict]:
    """Copy bundled Kampala trial photos into MEDIA_ROOT/listings/demo/ and return file metadata."""
    dest_dir = Path(settings.MEDIA_ROOT) / "listings" / "demo"
    dest_dir.mkdir(parents=True, exist_ok=True)
    meta: dict[str, dict] = {}
    for filename, caption in DEMO_IMAGES:
        src = SEED_IMAGES_DIR / filename
        if not src.exists():
            continue
        dst = dest_dir / filename
        shutil.copy2(src, dst)
        data = dst.read_bytes()
        meta[filename] = {
            "storage_key": f"listings/demo/{filename}",
            "mime_type": "image/jpeg",
            "size_bytes": len(data),
            "checksum_sha256": hashlib.sha256(data).hexdigest(),
            "caption": caption,
        }
    return meta


def _ensure_verified(user: User, summary_label: str = "Identity checked") -> None:
    if not VerificationRecord.objects.filter(
        subject_type=VerificationRecord.SubjectType.USER,
        subject_id=user.id,
        result=VerificationRecord.Result.VERIFIED,
    ).exists():
        VerificationRecord.objects.create(
            subject_type=VerificationRecord.SubjectType.USER,
            subject_id=user.id,
            check_type="contact_and_id_trial",
            result=VerificationRecord.Result.VERIFIED,
            summary_label=summary_label,
            checked_at=timezone.now(),
        )


def _attach_media(listing: Listing, image_meta: dict[str, dict], filenames: list[str]) -> None:
    for order, fname in enumerate(filenames):
        info = image_meta.get(fname)
        if not info:
            continue
        ListingMedia.objects.get_or_create(
            listing=listing,
            storage_key=info["storage_key"],
            defaults={
                "mime_type": info["mime_type"],
                "size_bytes": info["size_bytes"],
                "checksum_sha256": info["checksum_sha256"],
                "display_order": order,
                "caption": info["caption"],
                "scan_state": ListingMedia.ScanState.CLEAN,
            },
        )


def _get_or_create_user(email: str, display_name: str, password: str, bio: str = "") -> tuple[User, bool]:
    user, created = User.objects.get_or_create(
        email=email,
        defaults={"status": User.Status.ACTIVE, "is_active": True},
    )
    user.set_password(password)
    user.status = User.Status.ACTIVE
    user.is_active = True
    user.save()
    profile, _ = UserProfile.objects.get_or_create(
        user=user,
        defaults={"display_name": display_name, "bio": bio},
    )
    if profile.display_name != display_name or (bio and not profile.bio):
        profile.display_name = display_name
        if bio and not profile.bio:
            profile.bio = bio
        profile.save(update_fields=["display_name", "bio", "updated_at"])
    return user, created


class Command(BaseCommand):
    help = "Seed verified synthetic Kampala trial accounts, properties, photos, application & tenancy."

    def add_arguments(self, parser):
        parser.add_argument("--admin-password", dest="admin_password", default="")
        parser.add_argument("--landlord-password", dest="landlord_password", default="")
        parser.add_argument("--agent-password", dest="agent_password", default="")
        parser.add_argument("--tenant-password", dest="tenant_password", default="")

    def _resolve_password(self, cli_val: str, env_key: str, role_label: str) -> str:
        val = (cli_val or os.environ.get(env_key, "")).strip()
        if val:
            return val
        generated = f"Tuula-{secrets.token_urlsafe(12)}!"
        self.stdout.write(self.style.WARNING(f"Generated random password for {role_label}: {generated}"))
        return generated

    def handle(self, *args, **options):
        image_meta = _copy_seed_images()

        admin_pw = self._resolve_password(options["admin_password"], "TUULA_ADMIN_PASSWORD", "admin.trial@tuula.ug")
        landlord_pw = self._resolve_password(options["landlord_password"], "TUULA_LANDLORD_PASSWORD", "landlord.trial@tuula.ug")
        agent_pw = self._resolve_password(options["agent_password"], "TUULA_AGENT_PASSWORD", "agent.trial@tuula.ug")
        tenant_pw = self._resolve_password(options["tenant_password"], "TUULA_TENANT_PASSWORD", "tenant.trial@tuula.ug")

        # Keep legacy demo landlord record intact if present (assign unique courtyard cover photo)
        legacy_landlord = User.objects.filter(email="demo.landlord@tuula.ug").first()
        if legacy_landlord:
            _ensure_verified(legacy_landlord, "Demo Identity Checked")
            for legacy_listing in Listing.objects.filter(advertiser_user=legacy_landlord, status=Listing.Status.PUBLISHED):
                ListingMedia.objects.filter(listing=legacy_listing, storage_key__startswith="listings/demo/").delete()
                _attach_media(legacy_listing, image_meta, ["kampala-muzigo-courtyard.jpg", "kampala-bedsitter.jpg", "kampala-bedroom-suite.jpg"])

        # 1. Verified Platform Admin
        admin_user, _ = _get_or_create_user(
            "admin.trial@tuula.ug",
            "Sarah Namukasa (Platform Admin)",
            admin_pw,
            bio="Tuula Trust & Safety and Central Platform Administrator.",
        )
        _ensure_verified(admin_user, "Identity checked")
        PlatformRoleAssignment.objects.get_or_create(
            user=admin_user,
            role=PlatformRoleAssignment.PlatformRole.PLATFORM_ADMIN,
            is_active=True,
            defaults={"granted_by": admin_user},
        )

        # 2. Verified Landlord + Organisation
        landlord, _ = _get_or_create_user(
            "landlord.trial@tuula.ug",
            "Moses Kiggundu",
            landlord_pw,
            bio="Verified Kampala residential property owner managing Ntinda, Kololo, and Bukoto homes.",
        )
        _ensure_verified(landlord, "Identity checked")
        org, _ = Organisation.objects.get_or_create(
            display_name="Kampala Crest Estates",
            defaults={
                "org_type": Organisation.OrgType.MANAGEMENT_COMPANY,
                "contact_email": "landlord.trial@tuula.ug",
                "created_by": landlord,
            },
        )
        ll_membership, _ = OrganisationMembership.objects.get_or_create(
            user=landlord,
            organisation=org,
            defaults={"status": OrganisationMembership.Status.ACTIVE},
        )
        MembershipRole.objects.get_or_create(
            membership=ll_membership,
            role_code=MembershipRole.RoleCode.OWNER,
        )

        # 3. Verified Authorised Agent
        agent, _ = _get_or_create_user(
            "agent.trial@tuula.ug",
            "Grace Nabwire (Authorised Agent)",
            agent_pw,
            bio="Authorised letting agent representing verified Kampala listings.",
        )
        _ensure_verified(agent, "Identity checked")

        # 4. Verified Tenant
        tenant, _ = _get_or_create_user(
            "tenant.trial@tuula.ug",
            "David Okello",
            tenant_pw,
            bio="Verified prospective and active tenant in Kampala.",
        )
        _ensure_verified(tenant, "Identity checked")

        # Properties (3)
        ntinda_prop, _ = Property.objects.get_or_create(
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
        kololo_prop, _ = Property.objects.get_or_create(
            organisation=org,
            title="Kololo Terrace Residences",
            defaults={
                "property_type": Property.PropertyType.APARTMENT,
                "district": "Kampala",
                "neighbourhood": "Kololo",
                "amenities": ["water", "security", "parking", "backup_power", "wifi"],
                "created_by": landlord,
            },
        )
        bukoto_prop, _ = Property.objects.get_or_create(
            organisation=org,
            title="Bukoto Garden Courts",
            defaults={
                "property_type": Property.PropertyType.HOUSE,
                "district": "Kampala",
                "neighbourhood": "Bukoto",
                "amenities": ["water", "security", "parking", "compound", "yaka_prepaid"],
                "created_by": landlord,
            },
        )

        # Grant Agent advertising authority ONLY on Bukoto Garden Courts
        if not PropertyManagementGrant.objects.filter(
            property=bukoto_prop, user=agent, revoked_at__isnull=True
        ).exists():
            PropertyManagementGrant.objects.create(
                property=bukoto_prop,
                user=agent,
                scope="advertise",
                permissions=["listing.manage"],
                granted_by=landlord,
                valid_from=timezone.now(),
            )

        # Units (4 core units + 1 occupied unit N-201 for live rent balance test)
        n101, _ = Unit.objects.get_or_create(
            property=ntinda_prop,
            unit_code="N-101",
            defaults={
                "unit_type": Property.PropertyType.APARTMENT,
                "bedrooms": 2,
                "bathrooms": 2,
                "default_rent_amount": 1_350_000,
                "default_deposit_amount": 1_350_000,
            },
        )
        n201, _ = Unit.objects.get_or_create(
            property=ntinda_prop,
            unit_code="N-201",
            defaults={
                "unit_type": Property.PropertyType.APARTMENT,
                "bedrooms": 2,
                "bathrooms": 1,
                "default_rent_amount": 1_200_000,
                "default_deposit_amount": 1_200_000,
            },
        )
        k102, _ = Unit.objects.get_or_create(
            property=kololo_prop,
            unit_code="K-102",
            defaults={
                "unit_type": Property.PropertyType.APARTMENT,
                "bedrooms": 3,
                "bathrooms": 2,
                "default_rent_amount": 2_800_000,
                "default_deposit_amount": 2_800_000,
            },
        )
        b101, _ = Unit.objects.get_or_create(
            property=bukoto_prop,
            unit_code="B-101",
            defaults={
                "unit_type": Property.PropertyType.HOUSE,
                "bedrooms": 3,
                "bathrooms": 2,
                "default_rent_amount": 2_100_000,
                "default_deposit_amount": 2_100_000,
            },
        )
        Unit.objects.get_or_create(
            property=bukoto_prop,
            unit_code="B-202",
            defaults={
                "unit_type": Property.PropertyType.BEDSITTER,
                "bedrooms": 1,
                "bathrooms": 1,
                "default_rent_amount": 650_000,
                "default_deposit_amount": 650_000,
                "occupancy_status": Unit.OccupancyStatus.VACANT,
            },
        )

        # Published Listings (3) with bundled Kampala photographs
        l_ntinda, _ = Listing.objects.get_or_create(
            unit=n101,
            status=Listing.Status.PUBLISHED,
            defaults={
                "advertiser_user": landlord,
                "advertiser_organisation": org,
                "advertiser_type": Listing.AdvertiserType.LANDLORD,
                "headline": "Modern 2BR Apartment in Ntinda",
                "description": "Bright self-contained apartment inside a gated compound with NWSC water, prepaid Yaka, parking, and 24/7 security.",
                "rent_amount": 1_350_000,
                "deposit_amount": 1_350_000,
                "available_from": date(2027, 1, 1),
                "published_at": timezone.now(),
                "last_confirmed_at": timezone.now(),
            },
        )
        ListingMedia.objects.filter(listing=l_ntinda, storage_key__startswith="listings/demo/").delete()
        _attach_media(l_ntinda, image_meta, ["hero-kampala-apartment.jpg", "interior-modern.jpg", "kampala-bedroom-suite.jpg"])

        l_kololo, _ = Listing.objects.get_or_create(
            unit=k102,
            status=Listing.Status.PUBLISHED,
            defaults={
                "advertiser_user": landlord,
                "advertiser_organisation": org,
                "advertiser_type": Listing.AdvertiserType.LANDLORD,
                "headline": "Executive 3BR Residence in Kololo",
                "description": "Spacious terrace residence near Acacia Avenue with backup power, fitted kitchen, balcony views, and dedicated security.",
                "rent_amount": 2_800_000,
                "deposit_amount": 2_800_000,
                "available_from": date(2027, 1, 15),
                "published_at": timezone.now(),
                "last_confirmed_at": timezone.now(),
            },
        )
        ListingMedia.objects.filter(listing=l_kololo, storage_key__startswith="listings/demo/").delete()
        _attach_media(l_kololo, image_meta, ["kampala-kololo-residence.jpg", "interior-modern.jpg", "kampala-bedroom-suite.jpg"])

        l_bukoto, _ = Listing.objects.get_or_create(
            unit=b101,
            status=Listing.Status.PUBLISHED,
            defaults={
                "advertiser_user": agent,
                "advertiser_organisation": org,
                "advertiser_type": Listing.AdvertiserType.AGENT,
                "headline": "Gated 3BR Family Home in Bukoto",
                "description": "Listed by an authorised agent. Quiet residential compound with ample parking, mature garden, and reliable water supply.",
                "rent_amount": 2_100_000,
                "deposit_amount": 2_100_000,
                "available_from": date(2027, 2, 1),
                "published_at": timezone.now(),
                "last_confirmed_at": timezone.now(),
            },
        )
        ListingMedia.objects.filter(listing=l_bukoto, storage_key__startswith="listings/demo/").delete()
        _attach_media(l_bukoto, image_meta, ["house-compound.jpg", "kampala-bedroom-suite.jpg", "interior-modern.jpg"])

        # Approved Application on Unit K-102 so landlord can test 1-click "Create Tenancy"
        if not Application.objects.filter(unit=k102, applicant=tenant).exists():
            Application.objects.create(
                listing=l_kololo,
                unit=k102,
                applicant=tenant,
                preferred_move_in=date.today() + timedelta(days=14),
                occupants_count=2,
                notes="Ready for tenancy activation via 1-click Create Tenancy trial workflow.",
                status=Application.Status.APPROVED,
                decided_by=landlord,
                decision_reason="Trial pre-approval for tenancy walkthrough.",
                decided_at=timezone.now(),
            )

        # Active Tenancy on Unit N-201 with 1 posted RentCharge for rent balance & payment testing
        active_tenancy = Tenancy.objects.filter(
            unit=n201, status__in=[Tenancy.Status.ACTIVE, Tenancy.Status.RENEWED]
        ).first()
        if not active_tenancy:
            today = date.today()
            active_tenancy = activate_tenancy(
                unit=n201,
                lessor_organisation=org,
                primary_tenant=tenant,
                start_date=today.replace(day=1),
                end_date=today.replace(day=1) + timedelta(days=365),
                rent_amount=1_200_000,
                deposit_amount=1_200_000,
                rent_frequency=Unit.RentFrequency.MONTHLY,
                due_day=5,
                created_by=landlord,
            )

        period_start = date.today().replace(day=1)
        next_month = (period_start + timedelta(days=32)).replace(day=1)
        period_end = next_month - timedelta(days=1)
        if not RentCharge.objects.filter(tenancy=active_tenancy, period_start=period_start).exists():
            RentCharge.objects.create(
                tenancy=active_tenancy,
                period_start=period_start,
                period_end=period_end,
                due_date=period_start + timedelta(days=4),
                amount=active_tenancy.rent_amount,
                currency="UGX",
                status=RentCharge.Status.PENDING,
            )

        self.stdout.write(
            self.style.SUCCESS(
                "Seeded 4 verified trial accounts, 3 properties, 5 units, 3 published listings with Kampala photos, "
                "1 approved application (K-102), 1 vacant unit (B-202), and 1 active tenancy with rent charge (N-201)."
            )
        )
