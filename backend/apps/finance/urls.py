from django.urls import path

from apps.finance.views import (
    InitiatePaymentView,
    ManualPaymentCreateView,
    PaymentWebhookView,
    PropertyExpenseView,
    ReversePaymentView,
    TenancyBalanceView,
    TenancyChargesView,
)

urlpatterns = [
    path("tenancies/<uuid:tenancy_id>/charges/", TenancyChargesView.as_view(), name="tenancy-charges"),
    path("tenancies/<uuid:tenancy_id>/balance/", TenancyBalanceView.as_view(), name="tenancy-balance"),
    path("tenancies/<uuid:tenancy_id>/payments/manual/", ManualPaymentCreateView.as_view(), name="manual-payment"),
    path("tenancies/<uuid:tenancy_id>/payments/initiate/", InitiatePaymentView.as_view(), name="payment-initiate"),
    path("payments/webhook/", PaymentWebhookView.as_view(), name="payment-webhook"),
    path("payments/<uuid:payment_id>/reverse/", ReversePaymentView.as_view(), name="payment-reverse"),
    path("properties/<uuid:property_id>/expenses/", PropertyExpenseView.as_view(), name="property-expenses"),
]
