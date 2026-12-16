from django.urls import path

from apps.enquiries.views import EnquiryListView, EnquiryMessageCreateView, ListingEnquiryCreateView

urlpatterns = [
    path("listings/<uuid:listing_id>/enquiries/", ListingEnquiryCreateView.as_view(), name="listing-enquiry-create"),
    path("enquiries/", EnquiryListView.as_view(), name="enquiry-list"),
    path("enquiries/<uuid:pk>/messages/", EnquiryMessageCreateView.as_view(), name="enquiry-message-create"),
]
