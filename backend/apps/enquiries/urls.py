from django.urls import path

from apps.enquiries.views import (
    ApplicationDecideView,
    ApplicationDocumentDownloadView,
    ApplicationDocumentUploadView,
    ApplicationListCreateView,
    EnquiryListView,
    EnquiryMessageCreateView,
    ListingEnquiryCreateView,
    ViewingActionView,
    ViewingListCreateView,
)

urlpatterns = [
    path("listings/<uuid:listing_id>/enquiries/", ListingEnquiryCreateView.as_view(), name="listing-enquiry-create"),
    path("enquiries/", EnquiryListView.as_view(), name="enquiry-list"),
    path("enquiries/<uuid:pk>/messages/", EnquiryMessageCreateView.as_view(), name="enquiry-message-create"),
    path("listings/<uuid:listing_id>/viewings/", ViewingListCreateView.as_view(), name="listing-viewing-create"),
    path("viewings/", ViewingListCreateView.as_view(), name="viewing-list"),
    path("viewings/<uuid:pk>/", ViewingActionView.as_view(), name="viewing-action"),
    path("listings/<uuid:listing_id>/applications/", ApplicationListCreateView.as_view(), name="listing-application-create"),
    path("applications/", ApplicationListCreateView.as_view(), name="application-list"),
    path("applications/<uuid:pk>/documents/", ApplicationDocumentUploadView.as_view(), name="application-doc-upload"),
    path("applications/<uuid:pk>/documents/<uuid:doc_id>/download/", ApplicationDocumentDownloadView.as_view(), name="application-doc-download"),
    path("applications/<uuid:pk>/decide/", ApplicationDecideView.as_view(), name="application-decide"),
]
