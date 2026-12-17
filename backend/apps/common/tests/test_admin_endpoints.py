import pytest
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.organisations.models import PlatformRoleAssignment


@pytest.mark.django_db
def test_admin_endpoints_enforce_role_and_manage_users_and_verifications():
    client = APIClient()

    # Register regular tenant/business user
    reg_user = client.post(
        "/api/v1/auth/register/",
        {"email": "tenant_check@tuula.ug", "password": "TuulaStrongPass2026!", "display_name": "Tenant Check"},
        format="json",
    )
    assert reg_user.status_code == 201
    user_token = reg_user.json()["tokens"]["access"]
    user_id = str(User.objects.get(email="tenant_check@tuula.ug").id)

    # Register platform admin user
    reg_admin = client.post(
        "/api/v1/auth/register/",
        {"email": "platform_admin@tuula.ug", "password": "TuulaStrongPass2026!", "display_name": "Platform Admin"},
        format="json",
    )
    assert reg_admin.status_code == 201
    admin_token = reg_admin.json()["tokens"]["access"]
    admin_user = User.objects.get(email="platform_admin@tuula.ug")
    PlatformRoleAssignment.objects.create(user=admin_user, role="platform_admin", granted_by=admin_user)

    # Non-admin must be blocked with 403 on all central admin endpoints
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {user_token}")
    assert client.get("/api/v1/admin/overview/").status_code == 403
    assert client.get("/api/v1/admin/users/").status_code == 403
    assert client.post(f"/api/v1/admin/users/{user_id}/status/", {"status": "suspended"}, format="json").status_code == 403
    assert (
        client.post(
            "/api/v1/admin/verifications/",
            {"subject_type": "user", "subject_id": user_id, "summary_label": "Identity checked"},
            format="json",
        ).status_code
        == 403
    )

    # Admin can view platform overview
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {admin_token}")
    ov = client.get("/api/v1/admin/overview/")
    assert ov.status_code == 200
    body = ov.json()
    for key in (
        "users_count",
        "business_accounts_count",
        "business_users_count",
        "properties_count",
        "published_listings_count",
        "pending_verification_count",
        "open_reports_count",
        "suspended_accounts_count",
    ):
        assert key in body

    # Admin can list users
    users_res = client.get("/api/v1/admin/users/")
    assert users_res.status_code == 200
    assert any(u["id"] == user_id for u in users_res.json()), (user_id, users_res.json())

    # Admin can suspend and reinstate a user
    susp = client.post(f"/api/v1/admin/users/{user_id}/status/", {"status": "suspended"}, format="json")
    assert susp.status_code == 200
    assert susp.json()["status"] == "suspended"

    reinst = client.post(f"/api/v1/admin/users/{user_id}/status/", {"status": "active"}, format="json")
    assert reinst.status_code == 200
    assert reinst.json()["status"] == "active"

    # Admin can record a verification
    ver = client.post(
        "/api/v1/admin/verifications/",
        {
            "subject_type": "user",
            "subject_id": user_id,
            "check_type": "identity_document_check",
            "summary_label": "Identity checked",
            "result": "verified",
        },
        format="json",
    )
    assert ver.status_code == 201
    assert ver.json()["result"] == "verified"
