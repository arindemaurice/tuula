import hashlib
import hmac
import json
from datetime import date
from unittest.mock import patch

import pytest
from rest_framework.test import APIClient

from apps.accounts.models import User, UserProfile
from apps.finance.models import Payment, PaymentAttempt, RentCharge
from apps.organisations.models import MembershipRole, Organisation, OrganisationMembership
from apps.properties.models import Property, Unit
from apps.tenancies.services import activate_tenancy


@pytest.mark.django_db
def test_payment_initiate_and_webhook_idempotency(monkeypatch):
    monkeypatch.setenv("PAYMENT_API_BASE_URL", "https://gateway.example.test/api/v1")
    monkeypatch.setenv("PAYMENT_API_KEY", "test_dummy_key")
    monkeypatch.setenv("PAYMENT_WEBHOOK_SECRET", "whsec_test_123")

    landlord = User.objects.create_user(email="ll_pay@example.com", password="StrongPassword!123")
    tenant = User.objects.create_user(email="tn_pay@example.com", password="StrongPassword!123")
    UserProfile.objects.create(user=landlord, display_name="Pay Landlord")
    UserProfile.objects.create(user=tenant, display_name="Pay Tenant")

    org = Organisation.objects.create(display_name="Pay Org", org_type=Organisation.OrgType.MANAGEMENT_COMPANY, created_by=landlord)
    m = OrganisationMembership.objects.create(user=landlord, organisation=org)
    MembershipRole.objects.create(membership=m, role_code=MembershipRole.RoleCode.OWNER)
    prop = Property.objects.create(organisation=org, title="Pay Prop", district="Kampala", neighbourhood="Ntinda", created_by=landlord)
    unit = Unit.objects.create(property=prop, unit_code="P-1", default_rent_amount=500000, default_deposit_amount=500000)
    tenancy = activate_tenancy(
        unit=unit,
        lessor_organisation=org,
        primary_tenant=tenant,
        start_date=date(2026, 12, 1),
        end_date=date(2027, 11, 30),
        rent_amount=500000,
        deposit_amount=500000,
        rent_frequency=Unit.RentFrequency.MONTHLY,
        due_day=5,
        created_by=landlord,
    )
    RentCharge.objects.create(
        tenancy=tenancy,
        period_start=date(2026, 12, 1),
        period_end=date(2026, 12, 31),
        due_date=date(2026, 12, 5),
        amount=500000,
    )

    client = APIClient()
    client.force_authenticate(user=tenant)

    with patch("apps.finance.views.initiate_gateway_collection") as mock_init:
        mock_init.return_value = {"ok": True, "status_code": 200, "data": {"reference": "EXT-REF-001"}}
        res = client.post(
            f"/api/v1/tenancies/{tenancy.id}/payments/initiate/",
            {"amount": 500000},
            format="json",
            HTTP_IDEMPOTENCY_KEY="init-key-1",
        )
    assert res.status_code == 201
    assert res.data["reference"] == "EXT-REF-001"
    assert PaymentAttempt.objects.filter(provider_reference="EXT-REF-001").exists()

    # Webhook signature verification
    webhook_payload = json.dumps({"event_id": "evt_1", "reference": "EXT-REF-001", "status": "succeeded"}).encode()
    anon = APIClient()
    bad_res = anon.post("/api/v1/payments/webhook/", data=webhook_payload, content_type="application/json", HTTP_X_SIGNATURE="invalid")
    assert bad_res.status_code == 401

    good_sig = hmac.new(b"whsec_test_123", webhook_payload, hashlib.sha256).hexdigest()
    ok_res = anon.post("/api/v1/payments/webhook/", data=webhook_payload, content_type="application/json", HTTP_X_SIGNATURE=good_sig)
    assert ok_res.status_code == 200
    assert Payment.objects.filter(tenancy=tenancy, verification_source=Payment.VerificationSource.PROVIDER_CALLBACK).count() == 1

    # Duplicate webhook is ignored idempotently
    dup_res = anon.post("/api/v1/payments/webhook/", data=webhook_payload, content_type="application/json", HTTP_X_SIGNATURE=good_sig)
    assert dup_res.status_code == 200
    assert dup_res.data["status"] == "duplicate_ignored"
    assert Payment.objects.filter(tenancy=tenancy).count() == 1
