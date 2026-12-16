from django.urls import path

from apps.properties.views import (
    AdvertiserPublicProfileView,
    ListingDetailView,
    ListingMediaUploadView,
    ListingPublishView,
    PropertyDetailView,
    PropertyListCreateView,
    PropertyUnitsView,
    PublicListingSearchView,
    SavedListingDeleteView,
    SavedListingListCreateView,
)

urlpatterns = [
    path("properties/", PropertyListCreateView.as_view(), name="property-list-create"),
    path("properties/<uuid:pk>/", PropertyDetailView.as_view(), name="property-detail"),
    path("properties/<uuid:pk>/units/", PropertyUnitsView.as_view(), name="property-units"),
    path("listings/", PublicListingSearchView.as_view(), name="listing-search-create"),
    path("listings/<uuid:pk>/", ListingDetailView.as_view(), name="listing-detail"),
    path("listings/<uuid:pk>/publish/", ListingPublishView.as_view(), name="listing-publish"),
    path("listings/<uuid:pk>/media/", ListingMediaUploadView.as_view(), name="listing-media-upload"),
    path("advertisers/<uuid:user_id>/", AdvertiserPublicProfileView.as_view(), name="advertiser-profile"),
    path("me/saved-listings/", SavedListingListCreateView.as_view(), name="saved-listings"),
    path("me/saved-listings/<uuid:listing_id>/", SavedListingDeleteView.as_view(), name="saved-listing-delete"),
]
