from django.urls import path

from apps.tenancies.views import (
    AcceptApplicationToTenancyView,
    AgreementDownloadView,
    AgreementUploadView,
    TenancyInspectionsView,
    TenancyListView,
    TenancyRenewView,
    TenancyTerminateView,
)

urlpatterns = [
    path("applications/<uuid:application_id>/accept/", AcceptApplicationToTenancyView.as_view(), name="application-accept"),
    path("tenancies/", TenancyListView.as_view(), name="tenancy-list"),
    path("tenancies/<uuid:tenancy_id>/agreements/", AgreementUploadView.as_view(), name="tenancy-agreement-upload"),
    path("tenancies/<uuid:tenancy_id>/agreements/<uuid:ag_id>/download/", AgreementDownloadView.as_view(), name="tenancy-agreement-download"),
    path("tenancies/<uuid:tenancy_id>/renew/", TenancyRenewView.as_view(), name="tenancy-renew"),
    path("tenancies/<uuid:tenancy_id>/terminate/", TenancyTerminateView.as_view(), name="tenancy-terminate"),
    path("tenancies/<uuid:tenancy_id>/inspections/", TenancyInspectionsView.as_view(), name="tenancy-inspections"),
]
