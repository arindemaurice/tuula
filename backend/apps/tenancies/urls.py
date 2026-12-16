from django.urls import path

from apps.tenancies.views import AcceptApplicationToTenancyView, AgreementUploadView, TenancyListView

urlpatterns = [
    path("applications/<uuid:application_id>/accept/", AcceptApplicationToTenancyView.as_view(), name="application-accept"),
    path("tenancies/", TenancyListView.as_view(), name="tenancy-list"),
    path("tenancies/<uuid:tenancy_id>/agreements/", AgreementUploadView.as_view(), name="tenancy-agreement-upload"),
]
