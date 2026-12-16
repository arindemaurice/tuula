from django.conf import settings
from django.db import models

from apps.common.models import (
    CurrencyChoices,
    UUIDTimeStampedModel,
    non_negative_ugx_validators,
    positive_ugx_validators,
)


class RentCharge(UUIDTimeStampedModel):
    """Scheduled rent obligation under a Tenancy (ADR-013)."""

    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        PARTIAL = "partial", "Partially Paid"
        PAID = "paid", "Paid"
        OVERDUE = "overdue", "Overdue"
        WAIVED = "waived", "Waived"

    tenancy = models.ForeignKey("tenancies.Tenancy", on_delete=models.PROTECT, related_name="rent_charges")
    period_start = models.DateField()
    period_end = models.DateField()
    due_date = models.DateField(db_index=True)
    amount = models.BigIntegerField(validators=positive_ugx_validators())
    currency = models.CharField(max_length=3, choices=CurrencyChoices.choices, default=CurrencyChoices.UGX)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING, db_index=True)

    class Meta:
        db_table = "rent_charges"
        constraints = [
            models.CheckConstraint(condition=models.Q(amount__gt=0), name="rent_charge_positive_amount")
        ]


class PaymentAttempt(UUIDTimeStampedModel):
    """Tracks initiated payment attempts with idempotency keys."""

    class State(models.TextChoices):
        INITIATED = "initiated", "Initiated"
        SUCCEEDED = "succeeded", "Succeeded"
        FAILED = "failed", "Failed"

    payer = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="payment_attempts")
    tenancy = models.ForeignKey("tenancies.Tenancy", on_delete=models.PROTECT, related_name="payment_attempts")
    provider = models.CharField(max_length=32)
    amount = models.BigIntegerField(validators=positive_ugx_validators())
    currency = models.CharField(max_length=3, choices=CurrencyChoices.choices, default=CurrencyChoices.UGX)
    idempotency_key = models.CharField(max_length=128)
    provider_reference = models.CharField(max_length=160, blank=True, default="")
    state = models.CharField(max_length=20, choices=State.choices, default=State.INITIATED)

    class Meta:
        db_table = "payment_attempts"
        constraints = [
            models.UniqueConstraint(fields=["payer", "idempotency_key"], name="uniq_payment_attempt_idempotency")
        ]


class Payment(UUIDTimeStampedModel):
    """Confirmed payment receipt record (append-only; never silently overwritten)."""

    class Method(models.TextChoices):
        CASH = "cash", "Cash"
        BANK = "bank", "Bank Transfer"
        MTN_MOMO = "mtn_momo", "MTN Mobile Money"
        AIRTEL_MONEY = "airtel_money", "Airtel Money"

    class VerificationSource(models.TextChoices):
        MANUAL_LANDLORD = "manual_landlord", "Manually Recorded by Authorised Party"
        PROVIDER_CALLBACK = "provider_callback", "Verified Provider Callback"

    tenancy = models.ForeignKey("tenancies.Tenancy", on_delete=models.PROTECT, related_name="payments")
    payer = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, null=True, blank=True, related_name="payments_made"
    )
    payee_organisation = models.ForeignKey(
        "organisations.Organisation", on_delete=models.PROTECT, related_name="payments_received"
    )
    amount = models.BigIntegerField(validators=positive_ugx_validators())
    currency = models.CharField(max_length=3, choices=CurrencyChoices.choices, default=CurrencyChoices.UGX)
    method = models.CharField(max_length=24, choices=Method.choices)
    reference = models.CharField(max_length=160, blank=True, default="")
    idempotency_key = models.CharField(max_length=128)
    received_at = models.DateTimeField(db_index=True)
    verification_source = models.CharField(
        max_length=32, choices=VerificationSource.choices, default=VerificationSource.MANUAL_LANDLORD
    )
    recorded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="recorded_payments"
    )

    class Meta:
        db_table = "payments"
        constraints = [
            models.UniqueConstraint(
                fields=["recorded_by", "idempotency_key"], name="uniq_payment_idempotency_per_actor"
            ),
            models.CheckConstraint(condition=models.Q(amount__gt=0), name="payment_positive_amount"),
        ]


class FinancialEvent(UUIDTimeStampedModel):
    """Append-only financial ledger event (charge, payment, reversal, adjustment, deposit)."""

    class EventType(models.TextChoices):
        CHARGE = "charge", "Rent Charge"
        PAYMENT_RECEIVED = "payment_received", "Payment Received"
        REVERSAL = "reversal", "Payment Reversal"
        ADJUSTMENT = "adjustment", "Ledger Adjustment"
        DEPOSIT_RECEIVED = "deposit_received", "Deposit Received"
        DEPOSIT_REFUND = "deposit_refund", "Deposit Refund"
        DEPOSIT_DEDUCTION = "deposit_deduction", "Deposit Deduction"

    tenancy = models.ForeignKey("tenancies.Tenancy", on_delete=models.PROTECT, related_name="financial_events")
    payment = models.ForeignKey(Payment, on_delete=models.PROTECT, null=True, blank=True, related_name="events")
    related_event = models.ForeignKey(
        "self", on_delete=models.PROTECT, null=True, blank=True, related_name="linked_events"
    )
    event_type = models.CharField(max_length=32, choices=EventType.choices, db_index=True)
    signed_amount = models.BigIntegerField()  # Positive or negative whole UGX depending on event_type
    currency = models.CharField(max_length=3, choices=CurrencyChoices.choices, default=CurrencyChoices.UGX)
    reason = models.TextField(blank=True, default="")
    actor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)

    class Meta:
        db_table = "financial_events"


class FinancialAllocation(UUIDTimeStampedModel):
    """Links a payment/event to one or more RentCharge obligations (supports partial payments)."""

    financial_event = models.ForeignKey(FinancialEvent, on_delete=models.PROTECT, related_name="allocations")
    rent_charge = models.ForeignKey(RentCharge, on_delete=models.PROTECT, related_name="allocations")
    amount = models.BigIntegerField(validators=positive_ugx_validators())

    class Meta:
        db_table = "financial_allocations"
        constraints = [
            models.CheckConstraint(condition=models.Q(amount__gt=0), name="allocation_positive_amount")
        ]


class ProviderWebhookEvent(UUIDTimeStampedModel):
    """De-duplicated payment provider webhook log."""

    provider = models.CharField(max_length=32)
    provider_event_id = models.CharField(max_length=160)
    signature_valid = models.BooleanField(default=False)
    payload_hash = models.CharField(max_length=64)
    processing_state = models.CharField(max_length=24, default="received")
    processed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "provider_webhook_events"
        constraints = [
            models.UniqueConstraint(fields=["provider", "provider_event_id"], name="uniq_provider_webhook_event")
        ]


class Receipt(UUIDTimeStampedModel):
    """Ordinary Tuula payment receipt (distinct from official URA/EFRIS fiscal receipts)."""

    issuer_organisation = models.ForeignKey(
        "organisations.Organisation", on_delete=models.PROTECT, related_name="issued_receipts"
    )
    payment = models.OneToOneField(Payment, on_delete=models.PROTECT, related_name="receipt")
    receipt_number = models.CharField(max_length=64)
    is_efris_fiscal = models.BooleanField(default=False)
    disclaimer_text = models.CharField(
        max_length=255,
        default="Tuula payment receipt. Not an official URA EFRIS fiscal receipt.",
    )
    issued_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "receipts"
        constraints = [
            models.UniqueConstraint(
                fields=["issuer_organisation", "receipt_number"], name="uniq_receipt_number_per_issuer"
            )
        ]


class Expense(UUIDTimeStampedModel):
    property = models.ForeignKey("properties.Property", on_delete=models.PROTECT, related_name="expenses")
    unit = models.ForeignKey("properties.Unit", on_delete=models.PROTECT, null=True, blank=True, related_name="expenses")
    category = models.CharField(max_length=64)
    amount = models.BigIntegerField(validators=positive_ugx_validators())
    currency = models.CharField(max_length=3, choices=CurrencyChoices.choices, default=CurrencyChoices.UGX)
    incurred_on = models.DateField(db_index=True)
    payee = models.CharField(max_length=160, blank=True, default="")
    notes = models.TextField(blank=True, default="")
    evidence_key = models.CharField(max_length=512, blank=True, default="")
    recorded_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)

    class Meta:
        db_table = "expenses"
        constraints = [models.CheckConstraint(condition=models.Q(amount__gt=0), name="expense_positive_amount")]


class DepositRecord(UUIDTimeStampedModel):
    tenancy = models.OneToOneField("tenancies.Tenancy", on_delete=models.PROTECT, related_name="deposit_record")
    agreed_amount = models.BigIntegerField(validators=non_negative_ugx_validators())
    held_amount = models.BigIntegerField(default=0, validators=non_negative_ugx_validators())
    refunded_amount = models.BigIntegerField(default=0, validators=non_negative_ugx_validators())
    deducted_amount = models.BigIntegerField(default=0, validators=non_negative_ugx_validators())
    currency = models.CharField(max_length=3, choices=CurrencyChoices.choices, default=CurrencyChoices.UGX)

    class Meta:
        db_table = "deposit_records"
