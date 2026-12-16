import io
import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from PIL import Image
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.organisations.models import PlatformRoleAssignment


@pytest.mark.django_db
def test_property_unit_listing_discovery_and_enquiry_flow(tmp_path, settings):
    settings.MEDIA_ROOT = tmp_path
    landlord_client = APIClient()
    tenant_client = APIClient()
    outsider_client = APIClient()

    reg_l = landlord_client.post(
        "/api/v1/auth/register/",
        {"email": "ll_mp@tuula.ug", "password": "TuulaStrongPass2026!", "display_name": "Kato Mugisha"},
        format="json",
    )
    reg_t = tenant_client.post(
        "/api/v1/auth/register/",
        {"email": "ten_mp@tuula.ug", "password": "TuulaStrongPass2026!", "display_name": "Sarah Nabwire"},
        format="json",
    )
    reg_o = outsider_client.post(
        "/api/v1/auth/register/",
        {"email": "out_mp@tuula.ug", "password": "TuulaStrongPass2026!", "display_name": "Outsider"},
        format="json",
    )

    landlord_client.credentials(HTTP_AUTHORIZATION=f"Bearer {reg_l.json()['tokens']['access']}")
    tenant_client.credentials(HTTP_AUTHORIZATION=f"Bearer {reg_t.json()['tokens']['access']}")
    outsider_client.credentials(HTTP_AUTHORIZATION=f"Bearer {reg_o.json()['tokens']['access']}")

    org_id = landlord_client.get("/api/v1/me/").json()["workspaces"][0]["organisation_id"]

    # Create property & unit
    prop = landlord_client.post(
        "/api/v1/properties/",
        {
            "organisation": org_id,
            "title": "Bukoto Terrace",
            "property_type": "apartment",
            "district": "Kampala",
            "neighbourhood": "Bukoto",
            "amenities": ["water", "security", "parking"],
        },
        format="json",
    )
    assert prop.status_code == 201
    prop_id = prop.json()["id"]

    unit = landlord_client.post(
        f"/api/v1/properties/{prop_id}/units/",
        {
            "unit_code": "U-101",
            "unit_type": "apartment",
            "bedrooms": 2,
            "bathrooms": 1,
            "default_rent_amount": 1_500_000,
            "default_deposit_amount": 1_500_000,
        },
        format="json",
    )
    assert unit.status_code == 201
    unit_id = unit.json()["id"]

    # Create draft listing
    listing = landlord_client.post(
        "/api/v1/listings/",
        {
            "unit": unit_id,
            "advertiser_type": "landlord",
            "headline": "Modern 2BR Apartment in Bukoto",
            "description": "Gated compound, reliable water.",
            "rent_amount": 1_500_000,
            "deposit_amount": 1_500_000,
            "available_from": "2027-01-01",
        },
        format="json",
    )
    assert listing.status_code == 201
    listing_id = listing.json()["id"]

    # Upload listing photo
    buf = io.BytesIO()
    Image.new("RGB", (120, 80), color=(14, 107, 78)).save(buf, format="PNG")
    buf.seek(0)
    img_file = SimpleUploadedFile("living.png", buf.read(), content_type="image/png")
    media = landlord_client.post(f"/api/v1/listings/{listing_id}/media/", {"file": img_file}, format="multipart")
    assert media.status_code == 201

    # Draft is NOT visible to public search
    anon = APIClient()
    assert anon.get("/api/v1/listings/").json()["count"] == 0

    # Publish listing
    pub = landlord_client.post(f"/api/v1/listings/{listing_id}/publish/")
    assert pub.status_code == 200
    assert pub.json()["status"] == "published"

    # Public search & advertiser identity check (no private email/phone leaked)
    search = anon.get("/api/v1/listings/?neighbourhood=Bukoto&max_rent=1600000&bedrooms=2")
    assert search.status_code == 200
    assert search.json()["count"] == 1
    item = search.json()["results"][0]
    assert item["advertiser"]["display_name"] == "Kato Mugisha"
    assert item["advertiser"]["advertiser_type"] == "landlord"
    assert "email" not in item["advertiser"]
    assert "phone_number" not in item["advertiser"]

    # Tenant saves listing & sends enquiry
    assert tenant_client.post("/api/v1/me/saved-listings/", {"listing": listing_id}, format="json").status_code == 201
    enq = tenant_client.post(
        f"/api/v1/listings/{listing_id}/enquiries/",
        {"message": "Is water included in the rent?"},
        format="json",
    )
    assert enq.status_code == 201
    enq_id = enq.json()["id"]

    # Landlord replies
    rep = landlord_client.post(f"/api/v1/enquiries/{enq_id}/messages/", {"body": "Yes, water is included."}, format="json")
    assert rep.status_code == 201

    # Outsider cannot post to or view this enquiry
    assert outsider_client.post(f"/api/v1/enquiries/{enq_id}/messages/", {"body": "Snooping"}, format="json").status_code == 403


@pytest.mark.django_db
def test_trust_and_safety_reporting_and_moderation():
    ll_client = APIClient()
    mod_client = APIClient()

    reg_l = ll_client.post(
        "/api/v1/auth/register/",
        {"email": "ll_ts@tuula.ug", "password": "TuulaStrongPass2026!", "display_name": "Advertiser"},
        format="json",
    )
    reg_m = mod_client.post(
        "/api/v1/auth/register/",
        {"email": "mod_ts@tuula.ug", "password": "TuulaStrongPass2026!", "display_name": "Moderator"},
        format="json",
    )
    ll_client.credentials(HTTP_AUTHORIZATION=f"Bearer {reg_l.json()['tokens']['access']}")
    mod_client.credentials(HTTP_AUTHORIZATION=f"Bearer {reg_m.json()['tokens']['access']}")

    org_id = ll_client.get("/api/v1/me/").json()["workspaces"][0]["organisation_id"]
    prop_id = ll_client.post(
        "/api/v1/properties/",
        {"organisation": org_id, "title": "Ghost House", "property_type": "house", "neighbourhood": "Ntinda"},
        format="json",
    ).json()["id"]
    unit_id = ll_client.post(
        f"/api/v1/properties/{prop_id}/units/",
        {"unit_code": "1", "unit_type": "house", "default_rent_amount": 2_000_000},
        format="json",
    ).json()["id"]
    listing_id = ll_client.post(
        "/api/v1/listings/",
        {
            "unit": unit_id,
            "advertiser_type": "agent",
            "headline": "Cheap Mansion",
            "description": "Too good to be true",
            "rent_amount": 2_000_000,
            "available_from": "2027-01-01",
        },
        format="json",
    ).json()["id"]
    ll_client.post(f"/api/v1/listings/{listing_id}/publish/")

    # Public user reports listing with property-does-not-exist and empty details
    anon = APIClient()
    rep = anon.post(
        f"/api/v1/listings/{listing_id}/reports/",
        {"reason_code": "property-does-not-exist"},
        format="json",
    )
    assert rep.status_code == 201
    case_id = rep.json()["case_id"]

    # Non-moderator cannot access moderation queue
    assert ll_client.get("/api/v1/admin/reports/").status_code == 403

    # Grant moderator role
    mod_user = User.objects.get(email="mod_ts@tuula.ug")
    PlatformRoleAssignment.objects.create(
        user=mod_user, role=PlatformRoleAssignment.PlatformRole.MODERATOR, granted_by=mod_user
    )

    queue = mod_client.get("/api/v1/admin/reports/")
    assert queue.status_code == 200
    assert len(queue.json()) == 1
    assert "reporter" not in queue.json()[0]

    # Moderator suspends listing
    decide = mod_client.post(
        f"/api/v1/admin/moderation/{case_id}/decide/",
        {"action_type": "suspend", "rationale": "Pending proof of property existence."},
        format="json",
    )
    assert decide.status_code == 200
    assert decide.json()["listing_status"] == "suspended"

    # Advertiser cannot self-republish a suspended listing
    assert ll_client.post(f"/api/v1/listings/{listing_id}/publish/").status_code == 409
