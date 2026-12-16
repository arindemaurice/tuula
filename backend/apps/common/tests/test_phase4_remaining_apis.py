from datetime import date
import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.organisations.models import Organisation
from apps.properties.models import Unit
from apps.tenancies.services import activate_tenancy


@pytest.mark.django_db
def test_listing_lifecycle_and_property_grant_revocation():
    ll = APIClient()
    agent = APIClient()
    reg_l = ll.post("/api/v1/auth/register/", {"email": "p4_ll@tuula.ug", "password": "TuulaStrongPass2026!", "display_name": "P4 LL"}, format="json")
    reg_a = agent.post("/api/v1/auth/register/", {"email": "p4_ag@tuula.ug", "password": "TuulaStrongPass2026!", "display_name": "P4 Ag"}, format="json")
    ll.credentials(HTTP_AUTHORIZATION=f"Bearer {reg_l.json()['tokens']['access']}")
    agent.credentials(HTTP_AUTHORIZATION=f"Bearer {reg_a.json()['tokens']['access']}")

    org_id = ll.get("/api/v1/me/").json()["workspaces"][0]["organisation_id"]
    prop_id = ll.post("/api/v1/properties/", {"organisation": org_id, "title": "P4 Prop", "property_type": "apartment", "neighbourhood": "Bugolobi"}, format="json").json()["id"]
    unit_id = ll.post(f"/api/v1/properties/{prop_id}/units/", {"unit_code": "1A", "unit_type": "apartment", "default_rent_amount": 1_800_000}, format="json").json()["id"]
    listing_id = ll.post("/api/v1/listings/", {"unit": unit_id, "advertiser_type": "landlord", "headline": "Bugolobi 2BR", "description": "Spacious", "rent_amount": 1_800_000, "available_from": "2027-01-01"}, format="json").json()["id"]

    # Publish -> Confirm Availability -> Pause -> Mark Unavailable
    assert ll.post(f"/api/v1/listings/{listing_id}/publish/").status_code == 200
    assert ll.post(f"/api/v1/listings/{listing_id}/confirm-availability/").status_code == 200
    assert ll.post(f"/api/v1/listings/{listing_id}/pause/").json()["status"] == "paused"
    assert ll.post(f"/api/v1/listings/{listing_id}/mark-unavailable/").json()["status"] == "unavailable"

    # Issue & revoke PropertyManagementGrant
    ll.post(f"/api/v1/organisations/{org_id}/members/", {"email": "p4_ag@tuula.ug", "role_code": "agent"}, format="json")
    grant = ll.post(f"/api/v1/properties/{prop_id}/grants/", {"email": "p4_ag@tuula.ug", "scope": "advertise"}, format="json")
    assert grant.status_code == 201
    grant_id = grant.json()["id"]
    assert agent.post(f"/api/v1/listings/{listing_id}/publish/").status_code == 200

    assert ll.post(f"/api/v1/properties/{prop_id}/grants/{grant_id}/revoke/").status_code == 200
    assert agent.post(f"/api/v1/listings/{listing_id}/pause/").status_code == 403


@pytest.mark.django_db
def test_agreement_download_inspections_renew_terminate_and_sessions(tmp_path, settings):
    settings.PRIVATE_MEDIA_ROOT = tmp_path
    ll = APIClient()
    ten = APIClient()
    out = APIClient()

    reg_l = ll.post("/api/v1/auth/register/", {"email": "p4_t_ll@tuula.ug", "password": "TuulaStrongPass2026!", "display_name": "LL"}, format="json")
    reg_t = ten.post("/api/v1/auth/register/", {"email": "p4_t_ten@tuula.ug", "password": "TuulaStrongPass2026!", "display_name": "Ten"}, format="json")
    reg_o = out.post("/api/v1/auth/register/", {"email": "p4_t_out@tuula.ug", "password": "TuulaStrongPass2026!", "display_name": "Out"}, format="json")

    ll.credentials(HTTP_AUTHORIZATION=f"Bearer {reg_l.json()['tokens']['access']}")
    ten.credentials(HTTP_AUTHORIZATION=f"Bearer {reg_t.json()['tokens']['access']}")
    out.credentials(HTTP_AUTHORIZATION=f"Bearer {reg_o.json()['tokens']['access']}")

    org_id = ll.get("/api/v1/me/").json()["workspaces"][0]["organisation_id"]
    prop_id = ll.post("/api/v1/properties/", {"organisation": org_id, "title": "Closeout Prop", "property_type": "house", "neighbourhood": "Naguru"}, format="json").json()["id"]
    unit_id = ll.post(f"/api/v1/properties/{prop_id}/units/", {"unit_code": "H1", "unit_type": "house", "default_rent_amount": 3_000_000, "default_deposit_amount": 3_000_000}, format="json").json()["id"]

    t = activate_tenancy(
        unit=Unit.objects.get(id=unit_id),
        lessor_organisation=Organisation.objects.get(id=org_id),
        primary_tenant=User.objects.get(email="p4_t_ten@tuula.ug"),
        start_date=date(2027, 1, 1),
        end_date=date(2027, 12, 31),
        rent_amount=3_000_000,
        deposit_amount=3_000_000,
        rent_frequency="monthly",
        due_day=1,
        created_by=User.objects.get(email="p4_t_ll@tuula.ug"),
    )

    # Agreement upload + scoped download
    pdf = SimpleUploadedFile("lease.pdf", b"%PDF-1.4\n%%EOF\n", content_type="application/pdf")
    ag_id = ll.post(f"/api/v1/tenancies/{t.id}/agreements/", {"file": pdf}, format="multipart").json()["id"]
    assert out.get(f"/api/v1/tenancies/{t.id}/agreements/{ag_id}/download/").status_code == 403
    assert ten.get(f"/api/v1/tenancies/{t.id}/agreements/{ag_id}/download/").status_code == 200

    # Inspection
    insp = ll.post(
        f"/api/v1/tenancies/{t.id}/inspections/",
        {"inspection_type": "move_in", "summary": "All clean", "items": [{"area": "Kitchen", "condition": "Good"}]},
        format="json",
    )
    assert insp.status_code == 201
    assert len(ten.get(f"/api/v1/tenancies/{t.id}/inspections/").json()) == 1

    # Renew -> Terminate with deposit settlement -> Unit vacant
    ren = ll.post(f"/api/v1/tenancies/{t.id}/renew/", {"new_end_date": "2028-12-31", "rent_amount": 3_200_000}, format="json")
    assert ren.status_code == 200
    assert ren.json()["status"] == "renewed"

    term = ll.post(f"/api/v1/tenancies/{t.id}/terminate/", {"deducted_amount": 200_000, "refunded_amount": 2_800_000, "reason": "Repainting"}, format="json")
    assert term.status_code == 200
    assert term.json()["status"] == "terminated"
    assert Unit.objects.get(id=unit_id).occupancy_status == Unit.OccupancyStatus.VACANT

    # Active sessions list & revoke
    sessions = ll.get("/api/v1/auth/sessions/").json()
    assert len(sessions) >= 1
    assert out.post(f"/api/v1/auth/sessions/{sessions[0]['id']}/revoke/").status_code == 404
    assert ll.post(f"/api/v1/auth/sessions/{sessions[0]['id']}/revoke/").status_code == 200
