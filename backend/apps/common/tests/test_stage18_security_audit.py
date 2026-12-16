import pytest
from rest_framework.test import APIClient


@pytest.mark.django_db
def test_sql_injection_and_xss_payloads_handled_safely():
    client = APIClient()
    # SQL injection attempt in public search parameters must not error or dump data
    r1 = client.get("/api/v1/listings/?q=' OR '1'='1&neighbourhood=Bukoto'; DROP TABLE users;--")
    assert r1.status_code == 200
    assert r1.json()["count"] == 0

    # XSS payload in display_name is stored/returned as JSON string, never executed server-side
    reg = client.post(
        "/api/v1/auth/register/",
        {
            "email": "xss@tuula.ug",
            "password": "TuulaStrongPass2026!",
            "display_name": "<script>alert(1)</script>",
        },
        format="json",
    )
    assert reg.status_code == 201


@pytest.mark.django_db
def test_auth_rate_limiting_enforced():
    client = APIClient()
    statuses = []
    for _ in range(12):
        resp = client.post(
            "/api/v1/auth/login/",
            {"identifier": "nonexistent@tuula.ug", "password": "WrongPassword123!"},
            format="json",
        )
        statuses.append(resp.status_code)
    assert 429 in statuses
