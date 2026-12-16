from django.urls import path

from apps.accounts.views import (
    ActiveSessionsView,
    ContactVerificationConfirmView,
    ContactVerificationRequestView,
    LoginView,
    LogoutView,
    MeView,
    PasswordResetConfirmView,
    PasswordResetRequestView,
    RegisterView,
    RevokeSessionView,
    TuulaTokenRefreshView,
)

urlpatterns = [
    path("auth/register/", RegisterView.as_view(), name="auth-register"),
    path("auth/login/", LoginView.as_view(), name="auth-login"),
    path("auth/refresh/", TuulaTokenRefreshView.as_view(), name="auth-refresh"),
    path("auth/logout/", LogoutView.as_view(), name="auth-logout"),
    path("auth/sessions/", ActiveSessionsView.as_view(), name="auth-sessions"),
    path("auth/sessions/<int:token_id>/revoke/", RevokeSessionView.as_view(), name="auth-session-revoke"),
    path("auth/password-reset/request/", PasswordResetRequestView.as_view(), name="password-reset-request"),
    path("auth/password-reset/confirm/", PasswordResetConfirmView.as_view(), name="password-reset-confirm"),
    path("auth/verify-contact/request/", ContactVerificationRequestView.as_view(), name="verify-contact-request"),
    path("auth/verify-contact/confirm/", ContactVerificationConfirmView.as_view(), name="verify-contact-confirm"),
    path("me/", MeView.as_view(), name="me"),
]
