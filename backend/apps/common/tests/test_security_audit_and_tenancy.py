import os
import subprocess
import sys
from datetime import date, timedelta
from pathlib import Path

import pytest
from django.core.management import call_command
from django.utils import timezone
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.enquiries.models import Application, ApplicationDocument
from apps.operations.models import MaintenanceRequest, VerificationRecord
from apps.organisations.models import PlatformRoleAssignment
from apps.properties.models import Listing, ListingMedia, Property, PropertyManagementGrant, Unit
from apps.tenancies.models import Agreement, Tenancy
from apps.tenancies.services import activate_tenancy


def _register_and_auth(email: str, display_name: str):
    client = APIClient()
    reg = client.post(
        "/api/v1/auth/register/",
        {"email": email, "password": "TuulaStrongPass2026!", "display_name": display_name},
        format="json",
    )
    assert reg.status_code == 201
    token = reg.json()["tokens"]["access"]
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
    user = User.objects.get(email=email)
    org_id = client.get("/api/v1/me/").json()["workspaces"][0]["organisation_id"]
    return client, user, org_id


@pytest.mark.parametrize("env_name", ["staging", "production"])
def test_sec010_rejects_missing_or_fallback_secret_key(env_name):
    backend_dir = Path(__file__).resolve().parents[3]
    env = dict(os.environ)
    env["DJANGO_ENV"] = env_name
    env.pop("DJANGO_SECRET_KEY", None)
    proc = subprocess.run(
        [sys.executable, "-c", "import tuula_config.settings"],
        cwd=str(backend_dir),
        env=env,
        capture_output=True,
        text=True,
    )
    assert proc.returncode != 0
    assert "ImproperlyConfigured" in proc.stderr


@pytest.mark.django_db
def test_sec011_is_relative_to_blocks_sibling_prefix_traversal(tmp_path, settings):
    private_root = tmp_path / "private"
    sibling_dir = tmp_path / "private_secret"
    private_root.mkdir()
    sibling_dir.mkdir()
    secret_file = sibling_dir / "leak.pdf"
    secret_file.write_bytes(b"%PDF-1.4\nsecret\n%%EOF")
    settings.PRIVATE_MEDIA_ROOT = private_root

    ll_client, ll_user, ll_org_id = _register_and_auth("sec011_ll@tuula.ug", "LL Sec011")
    ten_client, ten_user, _ = _register_and_auth("sec011_ten@tuula.ug", "Ten Sec011")

    prop = Property.objects.get(
        id=ll_client.post(
            "/api/v1/properties/",
            {"organisation": ll_org_id, "title": "Sec011 Prop", "property_type": "apartment", "neighbourhood": "Ntinda"},
            format="json",
        ).json()["id"]
    )
    unit = Unit.objects.get(
        id=ll_client.post(
            f"/api/v1/properties/{prop.id}/units/",
            {"unit_code": "S1", "unit_type": "apartment", "default_rent_amount": 800_000},
            format="json",
        ).json()["id"]
    )
    listing = Listing.objects.get(
        id=ll_client.post(
            "/api/v1/listings/",
            {
                "unit": str(unit.id),
                "advertiser_type": "landlord",
                "headline": "Sec011 Listing",
                "description": "Test",
                "rent_amount": 800_000,
                "available_from": "2027-01-01",
            },
            format="json",
        ).json()["id"]
    )
    ll_client.post(f"/api/v1/listings/{listing.id}/publish/")

    tenancy = activate_tenancy(
        unit=unit,
        lessor_organisation=prop.organisation,
        primary_tenant=ten_user,
        start_date=date(2027, 1, 1),
        end_date=date(2027, 12, 31),
        rent_amount=800_000,
        deposit_amount=800_000,
        rent_frequency="monthly",
        due_day=1,
        created_by=ll_user,
    )
    ag = Agreement.objects.create(
        tenancy=tenancy,
        version=1,
        storage_key="../private_secret/leak.pdf",
        status=Agreement.Status.ACTIVE,
        uploaded_by=ll_user,
    )
    assert ll_client.get(f"/api/v1/tenancies/{tenancy.id}/agreements/{ag.id}/download/").status_code == 404

    app = Application.objects.create(
        listing=listing, unit=unit, applicant=ten_user, preferred_move_in=date(2027, 1, 1)
    )
    doc = ApplicationDocument.objects.create(
        application=app,
        document_type="national_id",
        storage_key="../private_secret/leak.pdf",
        mime_type="application/pdf",
        size_bytes=20,
        uploaded_by=ten_user,
    )
    assert ten_client.get(f"/api/v1/applications/{app.id}/documents/{doc.id}/download/").status_code == 404


@pytest.mark.django_db
def test_sec012_bug01_bug03_bug04_rbac_mine_and_direct_tenancy():
    ll_client, ll_user, ll_org_id = _register_and_auth("ll_audit@tuula.ug", "LL Audit")
    other_ll_client, _, other_org_id = _register_and_auth("ll_other@tuula.ug", "LL Other")
    agent_client, agent_user, _ = _register_and_auth("agent_audit@tuula.ug", "Agent Audit")
    _, ten_user, _ = _register_and_auth("ten_audit@tuula.ug", "Tenant Audit")

    # Property & units
    prop_id = ll_client.post(
        "/api/v1/properties/",
        {"organisation": ll_org_id, "title": "Audit Court", "property_type": "apartment", "neighbourhood": "Bukoto"},
        format="json",
    ).json()["id"]
    prop = Property.objects.get(id=prop_id)
    unit1_id = ll_client.post(
        f"/api/v1/properties/{prop_id}/units/",
        {"unit_code": "A1", "unit_type": "apartment", "default_rent_amount": 900_000},
        format="json",
    ).json()["id"]
    unit2_id = ll_client.post(
        f"/api/v1/properties/{prop_id}/units/",
        {"unit_code": "A2", "unit_type": "apartment", "default_rent_amount": 750_000},
        format="json",
    ).json()["id"]

    # Grant agent ONLY listing.manage
    PropertyManagementGrant.objects.create(
        property=prop,
        user=agent_user,
        scope="advertise",
        permissions=["listing.manage"],
        granted_by=ll_user,
        valid_from=timezone.now(),
    )

    # Other landlord listing (must NOT appear in ll_client ?mine=1)
    other_prop_id = other_ll_client.post(
        "/api/v1/properties/",
        {"organisation": other_org_id, "title": "Other Prop", "property_type": "apartment", "neighbourhood": "Naguru"},
        format="json",
    ).json()["id"]
    other_unit_id = other_ll_client.post(
        f"/api/v1/properties/{other_prop_id}/units/",
        {"unit_code": "O1", "unit_type": "apartment", "default_rent_amount": 500_000},
        format="json",
    ).json()["id"]
    other_listing_id = other_ll_client.post(
        "/api/v1/listings/",
        {
            "unit": other_unit_id,
            "advertiser_type": "landlord",
            "headline": "Other Draft",
            "description": "Hidden",
            "rent_amount": 500_000,
            "available_from": "2027-01-01",
        },
        format="json",
    ).json()["id"]

    # Draft & paused listings for ll_client
    draft_id = ll_client.post(
        "/api/v1/listings/",
        {
            "unit": unit1_id,
            "advertiser_type": "landlord",
            "headline": "LL Draft",
            "description": "Draft only",
            "rent_amount": 900_000,
            "available_from": "2027-01-01",
        },
        format="json",
    ).json()["id"]
    paused_id = ll_client.post(
        "/api/v1/listings/",
        {
            "unit": unit2_id,
            "advertiser_type": "landlord",
            "headline": "LL Paused",
            "description": "Paused",
            "rent_amount": 750_000,
            "available_from": "2027-01-01",
        },
        format="json",
    ).json()["id"]
    ll_client.post(f"/api/v1/listings/{paused_id}/publish/")
    ll_client.post(f"/api/v1/listings/{paused_id}/pause/")

    # BUG-01: ?mine=1 returns own draft & paused listings, excludes other landlord's listings
    mine_res = ll_client.get("/api/v1/listings/?mine=1")
    assert mine_res.status_code == 200
    mine_ids = {item["id"] for item in mine_res.json()["results"]}
    assert draft_id in mine_ids
    assert paused_id in mine_ids
    assert other_listing_id not in mine_ids

    # BUG-03: Direct POST /api/v1/tenancies/ blocked for agent (403)
    assert (
        agent_client.post(
            "/api/v1/tenancies/",
            {"unit": unit1_id, "tenant_email": ten_user.email, "start_date": "2027-01-01"},
            format="json",
        ).status_code
        == 403
    )

    # Direct POST /api/v1/tenancies/ works for landlord (201)
    create_t = ll_client.post(
        "/api/v1/tenancies/",
        {
            "unit": unit1_id,
            "tenant_email": ten_user.email,
            "start_date": "2027-01-01",
            "end_date": "2027-12-31",
            "rent_amount": 900_000,
            "deposit_amount": 900_000,
        },
        format="json",
    )
    assert create_t.status_code == 201
    tenancy_id = create_t.json()["id"]

    # BUG-04: Renew tenancy and verify overlapping activation is still rejected (409)
    renew_res = ll_client.post(
        f"/api/v1/tenancies/{tenancy_id}/renew/",
        {"new_end_date": "2028-12-31"},
        format="json",
    )
    assert renew_res.status_code == 200
    assert renew_res.json()["status"] == Tenancy.Status.RENEWED
    overlap_res = ll_client.post(
        "/api/v1/tenancies/",
        {
            "unit": unit1_id,
            "tenant_email": ten_user.email,
            "start_date": "2028-06-01",
            "end_date": "2028-10-01",
        },
        format="json",
    )
    assert overlap_res.status_code == 409

    # SEC-012: Agent cannot update maintenance status (403), invalid status returns 400 for landlord
    mr = MaintenanceRequest.objects.create(
        property=prop,
        unit_id=unit1_id,
        tenancy_id=tenancy_id,
        requester=ten_user,
        category="plumbing",
        title="Sink leak",
        description="Dripping",
    )
    assert (
        agent_client.patch(f"/api/v1/maintenance/{mr.id}/", {"status": "completed"}, format="json").status_code
        == 403
    )
    assert (
        ll_client.patch(f"/api/v1/maintenance/{mr.id}/", {"status": "invalid_state"}, format="json").status_code
        == 400
    )


@pytest.mark.django_db
def test_seed_demo_creates_verified_accounts_and_media(tmp_path, settings):
    settings.MEDIA_ROOT = tmp_path
    call_command(
        "seed_demo",
        admin_password="TestAdminPassword2026!",
        landlord_password="TestLandlordPassword2026!",
        agent_password="TestAgentPassword2026!",
        tenant_password="TestTenantPassword2026!",
    )
    for email in (
        "admin.trial@tuula.ug",
        "landlord.trial@tuula.ug",
        "agent.trial@tuula.ug",
        "tenant.trial@tuula.ug",
    ):
        u = User.objects.get(email=email)
        assert VerificationRecord.objects.filter(
            subject_type=VerificationRecord.SubjectType.USER,
            subject_id=u.id,
            result=VerificationRecord.Result.VERIFIED,
        ).exists()

    admin_user = User.objects.get(email="admin.trial@tuula.ug")
    assert PlatformRoleAssignment.objects.filter(user=admin_user, role="platform_admin", is_active=True).exists()
    assert Listing.objects.filter(status=Listing.Status.PUBLISHED).count() >= 3
    assert ListingMedia.objects.count() >= 3
    assert Application.objects.filter(status=Application.Status.APPROVED).exists()
    assert Tenancy.objects.filter(status=Tenancy.Status.ACTIVE).exists()
    assert (tmp_path / "listings" / "demo" / "hero-kampala-apartment.jpg").exists()

    # Running seed_demo a second time must remain idempotent
    media_count = ListingMedia.objects.count()
    call_command(
        "seed_demo",
        admin_password="TestAdminPassword2026!",
        landlord_password="TestLandlordPassword2026!",
        agent_password="TestAgentPassword2026!",
        tenant_password="TestTenantPassword2026!",
    )
    assert ListingMedia.objects.count() == media_count
