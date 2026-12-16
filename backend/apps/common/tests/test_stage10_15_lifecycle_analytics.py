import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework.test import APIClient


@pytest.mark.django_db
def test_complete_rental_lifecycle_and_analytics_isolation(tmp_path, settings):
    settings.PRIVATE_MEDIA_ROOT = tmp_path
    ll = APIClient()
    ten = APIClient()
    other_ll = APIClient()

    reg_l = ll.post(
        "/api/v1/auth/register/",
        {"email": "ll_full@tuula.ug", "password": "TuulaStrongPass2026!", "display_name": "Landlord Full"},
        format="json",
    )
    reg_t = ten.post(
        "/api/v1/auth/register/",
        {"email": "ten_full@tuula.ug", "password": "TuulaStrongPass2026!", "display_name": "Tenant Full"},
        format="json",
    )
    reg_o = other_ll.post(
        "/api/v1/auth/register/",
        {"email": "other_ll@tuula.ug", "password": "TuulaStrongPass2026!", "display_name": "Other Landlord"},
        format="json",
    )

    ll.credentials(HTTP_AUTHORIZATION=f"Bearer {reg_l.json()['tokens']['access']}")
    ten.credentials(HTTP_AUTHORIZATION=f"Bearer {reg_t.json()['tokens']['access']}")
    other_ll.credentials(HTTP_AUTHORIZATION=f"Bearer {reg_o.json()['tokens']['access']}")

    org_id = ll.get("/api/v1/me/").json()["workspaces"][0]["organisation_id"]
    prop_id = ll.post(
        "/api/v1/properties/",
        {"organisation": org_id, "title": "Kololo Court", "property_type": "apartment", "neighbourhood": "Kololo"},
        format="json",
    ).json()["id"]
    unit_id = ll.post(
        f"/api/v1/properties/{prop_id}/units/",
        {"unit_code": "C1", "unit_type": "apartment", "default_rent_amount": 2_000_000, "default_deposit_amount": 2_000_000},
        format="json",
    ).json()["id"]
    listing_id = ll.post(
        "/api/v1/listings/",
        {
            "unit": unit_id,
            "advertiser_type": "landlord",
            "headline": "Kololo 2BR",
            "description": "Quiet court",
            "rent_amount": 2_000_000,
            "deposit_amount": 2_000_000,
            "available_from": "2027-01-01",
        },
        format="json",
    ).json()["id"]
    ll.post(f"/api/v1/listings/{listing_id}/publish/")

    # 1. Viewing + duplicate conflict
    v1 = ten.post(
        f"/api/v1/listings/{listing_id}/viewings/",
        {"proposed_at": "2027-01-02T10:00:00Z"},
        format="json",
    )
    assert v1.status_code == 201
    v_dup = ten.post(
        f"/api/v1/listings/{listing_id}/viewings/",
        {"proposed_at": "2027-01-02T10:00:00Z"},
        format="json",
    )
    assert v_dup.status_code == 409
    assert ll.patch(f"/api/v1/viewings/{v1.json()['id']}/", {"status": "confirmed"}, format="json").status_code == 200

    # 2. Application + private PDF document + decision
    app = ten.post(
        f"/api/v1/listings/{listing_id}/applications/",
        {"preferred_move_in": "2027-01-05", "occupants_count": 2},
        format="json",
    )
    assert app.status_code == 201
    app_id = app.json()["id"]

    pdf = SimpleUploadedFile("id_note.pdf", b"%PDF-1.4\n1 0 obj\n<<>>\nendobj\n", content_type="application/pdf")
    doc = ten.post(f"/api/v1/applications/{app_id}/documents/", {"file": pdf, "document_type": "reference"}, format="multipart")
    assert doc.status_code == 201

    assert ll.post(f"/api/v1/applications/{app_id}/decide/", {"decision": "approved", "reason": "Good fit"}, format="json").status_code == 200
    assert len(ll.get("/api/v1/notifications/").json()) >= 1

    # 3. Accept application -> Tenancy activation + Agreement versioning
    tenancy = ll.post(f"/api/v1/applications/{app_id}/accept/", {"end_date": "2027-12-31"}, format="json")
    assert tenancy.status_code == 201
    tenancy_id = tenancy.json()["id"]

    ag_pdf = SimpleUploadedFile("lease.pdf", b"%PDF-1.4\n2 0 obj\n<<>>\nendobj\n", content_type="application/pdf")
    ag = ll.post(f"/api/v1/tenancies/{tenancy_id}/agreements/", {"file": ag_pdf}, format="multipart")
    assert ag.status_code == 201
    assert ag.json()["version"] == 1
    assert ag.json()["is_legally_reviewed_template"] is False

    # 4. Rent charge + manual partial payment + receipt + balance
    ch = ll.post(
        f"/api/v1/tenancies/{tenancy_id}/charges/",
        {"period_start": "2027-01-01", "period_end": "2027-01-31", "due_date": "2027-01-05", "amount": 2_000_000},
        format="json",
    )
    assert ch.status_code == 201

    pay = ll.post(
        f"/api/v1/tenancies/{tenancy_id}/payments/manual/",
        {"amount": 1_200_000, "method": "bank", "reference": "BNK-99"},
        HTTP_IDEMPOTENCY_KEY="idem-bank-99",
        format="json",
    )
    assert pay.status_code == 201
    assert pay.json()["is_efris_fiscal"] is False
    assert pay.json()["receipt_number"].startswith("TUL-")

    bal = ten.get(f"/api/v1/tenancies/{tenancy_id}/balance/")
    assert bal.status_code == 200
    assert bal.json()["outstanding_balance"] == 800_000

    # 5. Maintenance + Expense + Scoped Analytics
    maint = ten.post(
        f"/api/v1/tenancies/{tenancy_id}/maintenance/",
        {"category": "plumbing", "title": "Leaking tap", "description": "Kitchen sink", "urgency": "medium"},
        format="json",
    )
    assert maint.status_code == 201
    assert ll.patch(f"/api/v1/maintenance/{maint.json()['id']}/", {"status": "completed"}, format="json").status_code == 200

    exp = ll.post(
        f"/api/v1/properties/{prop_id}/expenses/",
        {"category": "repairs", "amount": 85_000, "incurred_on": "2027-01-10", "payee": "Kampala Plumbers"},
        format="json",
    )
    assert exp.status_code == 201

    ll_stats = ll.get("/api/v1/analytics/landlord/").json()
    assert ll_stats["occupancy_rate_pct"] == 100.0
    assert ll_stats["rent_expected_ugx"] == 2_000_000
    assert ll_stats["rent_received_ugx"] == 1_200_000
    assert ll_stats["arrears_ugx"] == 800_000
    assert ll_stats["expenses_ugx"] == 85_000

    # Other landlord sees zero of Landlord Full's data
    other_stats = other_ll.get("/api/v1/analytics/landlord/").json()
    assert other_stats["properties_count"] == 0
    assert other_stats["rent_received_ugx"] == 0
