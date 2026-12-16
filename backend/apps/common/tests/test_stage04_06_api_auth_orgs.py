import io
import pytest
from django.core.exceptions import ValidationError
from django.core.files.uploadedfile import SimpleUploadedFile
from PIL import Image
from rest_framework.test import APIClient

from apps.accounts.models import ContactVerification
from apps.accounts.serializers import _sha256
from apps.common.storage import sanitize_and_store_public_image


@pytest.mark.django_db
def test_health_and_openapi_schema():
    client = APIClient()
    r1 = client.get("/api/v1/health/live/")
    assert r1.status_code == 200
    assert r1.json()["status"] == "ok"
    assert "X-Request-ID" in r1.headers

    r2 = client.get("/api/v1/health/ready/")
    assert r2.status_code == 200
    assert r2.json()["database"] == "ok"

    r3 = client.get("/api/v1/schema/")
    assert r3.status_code == 200


@pytest.mark.django_db
def test_register_login_refresh_logout_and_me():
    client = APIClient()

    # Register with Ugandan phone
    reg = client.post(
        "/api/v1/auth/register/",
        {
            "phone_number": "0772123456",
            "password": "TuulaStrongPass2026!",
            "display_name": "Amina Namukasa",
        },
        format="json",
    )
    assert reg.status_code == 201
    tokens = reg.json()["tokens"]
    assert reg.json()["user"]["phone_number"] == "+256772123456"

    # /me returns personal organisation workspace
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {tokens['access']}")
    me = client.get("/api/v1/me/")
    assert me.status_code == 200
    assert len(me.json()["workspaces"]) == 1
    assert me.json()["workspaces"][0]["org_type"] == "individual"

    # Logout blacklists refresh token
    out = client.post("/api/v1/auth/logout/", {"refresh": tokens["refresh"]}, format="json")
    assert out.status_code == 200

    # Reusing blacklisted refresh token must fail
    ref = client.post("/api/v1/auth/refresh/", {"refresh": tokens["refresh"]}, format="json")
    assert ref.status_code == 401

    # Login again with normalised phone
    client.credentials()
    login = client.post(
        "/api/v1/auth/login/",
        {"identifier": "+256772123456", "password": "TuulaStrongPass2026!"},
        format="json",
    )
    assert login.status_code == 200
    assert "access" in login.json()["tokens"]

    # Wrong password returns normalized error envelope
    bad = client.post(
        "/api/v1/auth/login/",
        {"identifier": "+256772123456", "password": "WrongPassword!"},
        format="json",
    )
    assert bad.status_code == 400
    assert bad.json()["error"]["code"] == "validation_error"
    assert bad.json()["error"]["request_id"] is not None


@pytest.mark.django_db
def test_contact_verification_hashing():
    client = APIClient()
    reg = client.post(
        "/api/v1/auth/register/",
        {"email": "verify@tuula.ug", "password": "TuulaStrongPass2026!", "display_name": "Verify User"},
        format="json",
    )
    access = reg.json()["tokens"]["access"]
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")

    req = client.post("/api/v1/auth/verify-contact/request/", {"channel": "email"}, format="json")
    assert req.status_code == 201
    # Raw code must never be returned in API response
    assert "code" not in req.json()

    record = ContactVerification.objects.get(id=req.json()["verification_id"])
    # Simulate known code hash
    record.code_hash = _sha256("654321")
    record.save(update_fields=["code_hash"])

    bad_confirm = client.post(
        "/api/v1/auth/verify-contact/confirm/", {"channel": "email", "code": "000000"}, format="json"
    )
    assert bad_confirm.status_code == 400

    ok_confirm = client.post(
        "/api/v1/auth/verify-contact/confirm/", {"channel": "email", "code": "654321"}, format="json"
    )
    assert ok_confirm.status_code == 200
    assert ok_confirm.json()["status"] == "verified"


@pytest.mark.django_db
def test_organisation_isolation_and_member_permissions():
    client_a = APIClient()
    client_b = APIClient()

    reg_a = client_a.post(
        "/api/v1/auth/register/",
        {"email": "orga@tuula.ug", "password": "TuulaStrongPass2026!", "display_name": "Org Owner A"},
        format="json",
    )
    reg_b = client_b.post(
        "/api/v1/auth/register/",
        {"email": "orgb@tuula.ug", "password": "TuulaStrongPass2026!", "display_name": "Outsider B"},
        format="json",
    )

    client_a.credentials(HTTP_AUTHORIZATION=f"Bearer {reg_a.json()['tokens']['access']}")
    client_b.credentials(HTTP_AUTHORIZATION=f"Bearer {reg_b.json()['tokens']['access']}")

    org_resp = client_a.post(
        "/api/v1/organisations/",
        {"org_type": "management_company", "display_name": "Kampala Prime Realty"},
        format="json",
    )
    assert org_resp.status_code == 201
    org_id = org_resp.json()["id"]

    # Outsider B cannot access Org A details or members
    assert client_b.get(f"/api/v1/organisations/{org_id}/").status_code == 404
    assert client_b.get(f"/api/v1/organisations/{org_id}/members/").status_code == 403

    # Owner A invites B as a caretaker
    inv = client_a.post(
        f"/api/v1/organisations/{org_id}/members/",
        {"email": "orgb@tuula.ug", "role_code": "caretaker"},
        format="json",
    )
    assert inv.status_code == 201

    # Caretaker B can read members, but cannot invite new members (vertical privilege check)
    assert client_b.get(f"/api/v1/organisations/{org_id}/members/").status_code == 200
    assert (
        client_b.post(
            f"/api/v1/organisations/{org_id}/members/",
            {"email": "orga@tuula.ug", "role_code": "admin"},
            format="json",
        ).status_code
        == 403
    )


@pytest.mark.django_db
def test_image_upload_sanitization(tmp_path, settings):
    settings.MEDIA_ROOT = tmp_path
    buf = io.BytesIO()
    img = Image.new("RGB", (64, 64), color=(14, 107, 78))
    img.save(buf, format="JPEG")
    valid_file = SimpleUploadedFile("house.jpg", buf.getvalue(), content_type="image/jpeg")

    meta = sanitize_and_store_public_image(valid_file, prefix="listings")
    assert meta["storage_key"].startswith("listings/")
    assert meta["storage_key"].endswith(".jpg")
    assert (tmp_path / meta["storage_key"]).exists()

    # Fake executable masquerading as .jpg must be rejected
    bad_file = SimpleUploadedFile("evil.jpg", b"#!/bin/sh\nrm -rf /", content_type="image/jpeg")
    with pytest.raises(ValidationError):
        sanitize_and_store_public_image(bad_file, prefix="listings")
