import pytest
from rest_framework.test import APIClient


@pytest.mark.django_db
def test_unauthenticated_access_denied_by_default():
    client = APIClient()
    for url in ["/api/v1/me/", "/api/v1/organisations/"]:
        resp = client.get(url)
        assert resp.status_code == 401
        assert resp.json()["error"]["code"] == "authentication_required"


@pytest.mark.django_db
def test_weak_password_rejected():
    client = APIClient()
    resp = client.post(
        "/api/v1/auth/register/",
        {"email": "weak@tuula.ug", "password": "123", "display_name": "Weak"},
        format="json",
    )
    assert resp.status_code == 400
    assert "password" in resp.json()["error"]["details"]


@pytest.mark.django_db
def test_mass_assignment_cannot_modify_verified_or_status():
    client = APIClient()
    reg = client.post(
        "/api/v1/auth/register/",
        {"email": "mass@tuula.ug", "password": "TuulaStrongPass2026!", "display_name": "Mass Test"},
        format="json",
    )
    access = reg.json()["tokens"]["access"]
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")

    patch = client.patch(
        "/api/v1/me/",
        {"display_name": "Updated Name", "email_verified": True, "avatar_key": "hacked/key.jpg"},
        format="json",
    )
    assert patch.status_code == 200
    assert patch.json()["display_name"] == "Updated Name"
    assert patch.json()["email_verified"] is False
    assert patch.json()["avatar_key"] == ""


@pytest.mark.django_db
def test_security_headers_present():
    client = APIClient()
    resp = client.get("/api/v1/health/live/")
    assert resp.headers.get("X-Content-Type-Options") == "nosniff"
    assert resp.headers.get("X-Frame-Options") == "DENY"
