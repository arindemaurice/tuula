from django.urls import path

from apps.operations.trust_views import ModerationDecisionView, ModerationQueueView, ReportListingView

urlpatterns = [
    path("listings/<uuid:listing_id>/reports/", ReportListingView.as_view(), name="listing-report-create"),
    path("admin/reports/", ModerationQueueView.as_view(), name="admin-moderation-queue"),
    path("admin/moderation/<uuid:case_id>/decide/", ModerationDecisionView.as_view(), name="admin-moderation-decide"),
]
