from django.urls import path

from apps.operations.ops_views import (
    LandlordAnalyticsView,
    MaintenanceListCreateView,
    MaintenanceUpdateStatusView,
    NotificationListView,
    NotificationReadView,
)
from apps.operations.trust_views import (
    AdminPlatformOverviewView,
    ModerationAppealView,
    ModerationDecisionView,
    ModerationQueueView,
    ReportListingView,
)

urlpatterns = [
    path("admin/overview/", AdminPlatformOverviewView.as_view(), name="admin-platform-overview"),
    path("listings/<uuid:listing_id>/reports/", ReportListingView.as_view(), name="listing-report-create"),
    path("admin/reports/", ModerationQueueView.as_view(), name="admin-moderation-queue"),
    path("admin/moderation/<uuid:case_id>/decide/", ModerationDecisionView.as_view(), name="admin-moderation-decide"),
    path("moderation/<uuid:case_id>/appeal/", ModerationAppealView.as_view(), name="moderation-appeal"),
    path("tenancies/<uuid:tenancy_id>/maintenance/", MaintenanceListCreateView.as_view(), name="tenancy-maintenance"),
    path("maintenance/", MaintenanceListCreateView.as_view(), name="maintenance-list"),
    path("maintenance/<uuid:pk>/", MaintenanceUpdateStatusView.as_view(), name="maintenance-update"),
    path("notifications/", NotificationListView.as_view(), name="notifications-list"),
    path("notifications/<uuid:pk>/read/", NotificationReadView.as_view(), name="notification-read"),
    path("analytics/landlord/", LandlordAnalyticsView.as_view(), name="analytics-landlord"),
]
