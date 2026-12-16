import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework.test import APIClient

from apps.accounts.models import ContactVerification, User
from apps.accounts.serializers import _sha256
from apps.organisations.models import PlatformRoleAssignment


@pytest.mark.django_db
def test_suspended_user_cannot_refresh_jwt_and_password_reset_revokes_tokens():
    client = APIClient()
    reg = client.post(
        "/api/v1/auth/register/",
        {"email": "sec008@tuula.ug", "password": "TuulaStrongPass2026!", "display_name": "Sec008"},
        format="json",
    )
    refresh = reg.json()["tokens"]["refresh"]
    user = User.objects.get(email="sec008@tuula.ug")

    # Suspend user without changing is_active -> refresh must fail (401)
    user.status = User.Status.SUSPENDED
    user.save(update_fields=["status"])
    assert client.post("/api/v1/auth/refresh/", {"refresh": refresh}, format="json").status_code == 401

    # Reactivate and test password reset
    user.status = User.Status.ACTIVE
    user.save(update_fields=["status"])
    assert client.post("/api/v1/auth/password-reset/request/", {"identifier": "sec008@tuula.ug"}, format="json").status_code == 200
    cv = ContactVerification.objects.filter(user=user).order_by("-created_at").first()
    cv.code_hash = _sha256("778899")
    cv.save(update_fields=["code_hash"])

    conf = client.post(
        "/api/v1/auth/password-reset/confirm/",
        {"identifier": "sec008@tuula.ug", "code": "778899", "new_password": "NewTuulaStrongPass2026!"},
        format="json",
    )
    assert conf.status_code == 200
    # Old refresh token must now be blacklisted
    assert client.post("/api/v1/auth/refresh/", {"refresh": refresh}, format="json").status_code == 401


@pytest.mark.django_db
def test_private_document_download_auth_and_moderation_appeal(tmp_path, settings):
    settings.PRIVATE_MEDIA_ROOT = tmp_path
    ll = APIClient()
    ten = APIClient()
    out = APIClient()

    reg_l = ll.post("/api/v1/auth/register/", {"email": "ll_ap@tuula.ug", "password": "TuulaStrongPass2026!", "display_name": "LL"}, format="json")
    reg_t = ten.post("/api/v1/auth/register/", {"email": "ten_ap@tuula.ug", "password": "TuulaStrongPass2026!", "display_name": "Ten"}, format="json")
    reg_o = out.post("/api/v1/auth/register/", {"email": "out_ap@tuula.ug", "password": "TuulaStrongPass2026!", "display_name": "Out"}, format="json")

    ll.credentials(HTTP_AUTHORIZATION=f"Bearer {reg_l.json()['tokens']['access']}")
    ten.credentials(HTTP_AUTHORIZATION=f"Bearer {reg_t.json()['tokens']['access']}")
    out.credentials(HTTP_AUTHORIZATION=f"Bearer {reg_o.json()['tokens']['access']}")

    org_id = ll.get("/api/v1/me/").json()["workspaces"][0]["organisation_id"]
    prop_id = ll.post("/api/v1/properties/", {"organisation": org_id, "title": "Appeal Prop", "property_type": "bedsitter", "neighbourhood": "Kisaasi"}, format="json").json()["id"]
    unit_id = ll.post(f"/api/v1/properties/{prop_id}/units/", {"unit_code": "1", "unit_type": "bedsitter", "default_rent_amount": 500_000}, format="json").json()["id"]
    listing_id = ll.post("/api/v1/listings/", {"unit": unit_id, "advertiser_type": "landlord", "headline": "Kisaasi Bedsitter", "description": "Clean", "rent_amount": 500_000, "available_from": "2027-01-01"}, format="json").json()["id"]
    ll.post(f"/api/v1/listings/{listing_id}/publish/")

    # Application + private doc + authorised vs outsider download
    app_id = ten.post(f"/api/v1/listings/{listing_id}/applications/", {"preferred_move_in": "2027-01-05"}, format="json").json()["id"]
    pdf = SimpleUploadedFile("ref.pdf", b"%PDF-1.4\n%%EOF\n", content_type="application/pdf")
    doc_id = ten.post(f"/api/v1/applications/{app_id}/documents/", {"file": pdf}, format="multipart").json()["id"]

    assert out.get(f"/api/v1/applications/{app_id}/documents/{doc_id}/download/").status_code == 403
    assert ll.get(f"/api/v1/applications/{app_id}/documents/{doc_id}/download/").status_code == 200
    assert ten.get(f"/api/v1/applications/{app_id}/documents/{doc_id}/download/").status_code == 200

    # Report -> Moderator suspends -> Advertiser appeals
    case_id = out.post(f"/api/v1/listings/{listing_id}/reports/", {"reason_code": "property-does-not-exist"}, format="json").json()["case_id"]
    mod_user = User.objects.get(email="out_ap@tuula.ug")
    PlatformRoleAssignment.objects.create(user=mod_user, role=PlatformRoleAssignment.PlatformRole.MODERATOR, granted_by=mod_user)
    out.post(f"/api/v1/admin/moderation/{case_id}/decide/", {"action_type": "suspend", "rationale": "Checking"}, format="json")

    # Outsider cannot appeal
    assert ten.post(f"/api/v1/moderation/{case_id}/appeal/", {"appeal_notes": "Fake"}, format="json").status_code == 403
    # Authorised advertiser can appeal
    appeal = ll.post(f"/api/v1/moderation/{case_id}/appeal/", {"appeal_notes": "Here is my land title and LC1 letter."}, format="json")
    assert appeal.status_code == 200
    assert appeal.json()["case_status"] == "appealed"
