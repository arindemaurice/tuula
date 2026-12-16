from django.urls import path

from apps.organisations.views import (
    OrganisationDetailView,
    OrganisationListCreateView,
    OrganisationMembersView,
)

urlpatterns = [
    path("organisations/", OrganisationListCreateView.as_view(), name="organisation-list-create"),
    path("organisations/<uuid:pk>/", OrganisationDetailView.as_view(), name="organisation-detail"),
    path("organisations/<uuid:pk>/members/", OrganisationMembersView.as_view(), name="organisation-members"),
]
