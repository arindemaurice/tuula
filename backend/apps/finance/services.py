import uuid
from django.core.exceptions import ValidationError
from django.db import transaction
from django.db.models import Sum
from django.utils import timezone

from apps.finance.models import (
    FinancialAllocation,
    FinancialEvent,
    Payment,
    Receipt,
    RentCharge,
)
from apps.operations.models import AuditEvent


@transaction.atomic
def record_manual_payment(
    *,
    tenancy,
    payer,
    amount: int,
    method: str,
    reference: str,
    idempotency_key: str,
    recorded_by,
    received_at=None,
) -> Payment:
    """Idempotently record a manual UGX payment, allocate to open charges, and issue an ordinary receipt."""
    if not isinstance(amount, int) or isinstance(amount, bool) or amount <= 0:
        raise ValidationError("Payment amount must be a positive integer in UGX.")

    existing = Payment.objects.filter(recorded_by=recorded_by, idempotency_key=idempotency_key).first()
    if existing:
        if existing.amount != amount or existing.tenancy_id != tenancy.id:
            raise ValidationError("Idempotency key already used with a different payload.")
        return existing

    payment = Payment.objects.create(
        tenancy=tenancy,
        payer=payer,
        payee_organisation=tenancy.lessor_organisation,
        amount=amount,
        currency="UGX",
        method=method,
        reference=reference,
        idempotency_key=idempotency_key,
        received_at=received_at or timezone.now(),
        verification_source=Payment.VerificationSource.MANUAL_LANDLORD,
        recorded_by=recorded_by,
    )

    event = FinancialEvent.objects.create(
        tenancy=tenancy,
        payment=payment,
        event_type=FinancialEvent.EventType.PAYMENT_RECEIVED,
        signed_amount=amount,
        currency="UGX",
        reason=f"Manual {method} payment recorded ({reference}).",
        actor=recorded_by,
    )

    # Allocate FIFO to open RentCharges
    remaining = amount
    open_charges = RentCharge.objects.select_for_update().filter(
        tenancy=tenancy,
        status__in=[RentCharge.Status.PENDING, RentCharge.Status.PARTIAL, RentCharge.Status.OVERDUE],
    ).order_by("due_date", "created_at")

    for charge in open_charges:
        if remaining <= 0:
            break
        already_allocated = charge.allocations.aggregate(total=Sum("amount"))["total"] or 0
        outstanding = charge.amount - already_allocated
        if outstanding <= 0:
            continue
        alloc_amount = min(remaining, outstanding)
        FinancialAllocation.objects.create(
            financial_event=event,
            rent_charge=charge,
            amount=alloc_amount,
        )
        remaining -= alloc_amount
        new_allocated = already_allocated + alloc_amount
        charge.status = RentCharge.Status.PAID if new_allocated >= charge.amount else RentCharge.Status.PARTIAL
        charge.save(update_fields=["status", "updated_at"])

    receipt_num = f"TUL-{timezone.now().strftime('%Y%m%d')}-{uuid.uuid4().hex[:8].upper()}"
    Receipt.objects.create(
        issuer_organisation=tenancy.lessor_organisation,
        payment=payment,
        receipt_number=receipt_num,
        is_efris_fiscal=False,
    )

    AuditEvent.objects.create(
        actor=recorded_by,
        action="payment.manual_recorded",
        resource_type="payment",
        resource_id=str(payment.id),
        organisation_id=tenancy.lessor_organisation_id,
        metadata={"amount_ugx": amount, "method": method},
    )
    return payment


@transaction.atomic
def reverse_payment(*, payment: Payment, actor, reason: str) -> FinancialEvent:
    """Create a linked reversal event without mutating or deleting the original payment."""
    if not reason.strip():
        raise ValidationError("A reversal reason is required.")

    original_event = FinancialEvent.objects.get(
        payment=payment, event_type=FinancialEvent.EventType.PAYMENT_RECEIVED
    )
    if FinancialEvent.objects.filter(related_event=original_event, event_type=FinancialEvent.EventType.REVERSAL).exists():
        raise ValidationError("This payment has already been reversed.")

    reversal = FinancialEvent.objects.create(
        tenancy=payment.tenancy,
        payment=payment,
        related_event=original_event,
        event_type=FinancialEvent.EventType.REVERSAL,
        signed_amount=-payment.amount,
        currency=payment.currency,
        reason=reason,
        actor=actor,
    )

    # Re-evaluate RentCharge statuses affected by the reversed payment's allocations
    affected_charge_ids = list(original_event.allocations.values_list("rent_charge_id", flat=True))
    for charge in RentCharge.objects.select_for_update().filter(id__in=affected_charge_ids):
        # Sum allocations whose FinancialEvent has NOT been reversed
        active_allocated = (
            charge.allocations.filter(
                financial_event__linked_events__isnull=True,
            ).aggregate(total=Sum("amount"))["total"]
            or 0
        )
        if active_allocated >= charge.amount:
            charge.status = RentCharge.Status.PAID
        elif active_allocated > 0:
            charge.status = RentCharge.Status.PARTIAL
        else:
            charge.status = RentCharge.Status.PENDING
        charge.save(update_fields=["status", "updated_at"])

    AuditEvent.objects.create(
        actor=actor,
        action="payment.reversed",
        resource_type="payment",
        resource_id=str(payment.id),
        organisation_id=payment.payee_organisation_id,
        metadata={"reversal_event_id": str(reversal.id), "amount_ugx": payment.amount},
    )
    return reversal


def compute_tenancy_balance(tenancy) -> dict:
    """Derive total charged, net paid, and outstanding balance in integer UGX."""
    total_charged = (
        tenancy.rent_charges.exclude(status=RentCharge.Status.WAIVED).aggregate(total=Sum("amount"))["total"] or 0
    )
    net_paid = (
        tenancy.financial_events.filter(
            event_type__in=[
                FinancialEvent.EventType.PAYMENT_RECEIVED,
                FinancialEvent.EventType.REVERSAL,
                FinancialEvent.EventType.ADJUSTMENT,
            ]
        ).aggregate(total=Sum("signed_amount"))["total"]
        or 0
    )
    return {
        "currency": "UGX",
        "total_charged": total_charged,
        "net_paid": net_paid,
        "outstanding_balance": total_charged - net_paid,
    }
