from datetime import timedelta
import secrets
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework import permissions, status
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.token_blacklist.models import OutstandingToken, BlacklistedToken
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenRefreshView

from apps.accounts.models import ContactVerification, User, normalize_uganda_phone
from apps.accounts.serializers import (
    ContactVerificationConfirmSerializer,
    ContactVerificationRequestSerializer,
    LoginSerializer,
    RegisterSerializer,
    UserProfileSerializer,
    _sha256,
)
from apps.operations.models import AuditEvent
from apps.organisations.models import OrganisationMembership


class RegisterView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    @extend_schema(request=RegisterSerializer, responses={201: dict})
    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        refresh = RefreshToken.for_user(user)
        return Response(
            {
                "user": UserProfileSerializer(user.profile).data,
                "tokens": {"access": str(refresh.access_token), "refresh": str(refresh)},
            },
            status=status.HTTP_201_CREATED,
        )


class LoginView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    @extend_schema(request=LoginSerializer, responses={200: dict})
    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        return Response(
            {
                "user": UserProfileSerializer(data["user"].profile).data,
                "tokens": {"access": data["access"], "refresh": data["refresh"]},
            }
        )


class LogoutView(APIView):
    @extend_schema(request=dict, responses={200: dict})
    def post(self, request):
        refresh_token = request.data.get("refresh")
        if not refresh_token:
            return Response({"detail": "Refresh token is required."}, status=status.HTTP_400_BAD_REQUEST)
        try:
            token = RefreshToken(refresh_token)
            token.blacklist()
        except TokenError:
            return Response({"detail": "Invalid or already revoked token."}, status=status.HTTP_400_BAD_REQUEST)

        AuditEvent.objects.create(
            actor=request.user,
            action="account.logout",
            resource_type="user",
            resource_id=str(request.user.id),
            request_id=getattr(request, "request_id", ""),
        )
        return Response({"status": "logged_out"})


class MeView(APIView):
    @extend_schema(responses={200: dict})
    def get(self, request):
        memberships = (
            OrganisationMembership.objects.filter(
                user=request.user, status=OrganisationMembership.Status.ACTIVE
            )
            .select_related("organisation")
            .prefetch_related("roles")
        )
        workspaces = [
            {
                "organisation_id": str(m.organisation_id),
                "display_name": m.organisation.display_name,
                "org_type": m.organisation.org_type,
                "roles": [r.role_code for r in m.roles.all()],
            }
            for m in memberships
        ]
        platform_roles = list(
            request.user.platform_roles.filter(is_active=True).values_list("role", flat=True)
        )
        return Response(
            {
                "user_id": str(request.user.id),
                "profile": UserProfileSerializer(request.user.profile).data,
                "workspaces": workspaces,
                "platform_roles": platform_roles,
            }
        )

    @extend_schema(request=UserProfileSerializer, responses={200: UserProfileSerializer})
    def patch(self, request):
        serializer = UserProfileSerializer(request.user.profile, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class ContactVerificationRequestView(APIView):
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    @extend_schema(request=ContactVerificationRequestSerializer, responses={201: dict})
    def post(self, request):
        serializer = ContactVerificationRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        record, _raw_code = serializer.create_verification(request.user)
        # Raw code is never returned or logged in production; delivered via configured channel adapter.
        return Response(
            {
                "verification_id": str(record.id),
                "channel": record.channel,
                "expires_at": record.expires_at,
                "status": record.state,
            },
            status=status.HTTP_201_CREATED,
        )


class ContactVerificationConfirmView(APIView):
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    @extend_schema(request=ContactVerificationConfirmSerializer, responses={200: dict})
    def post(self, request):
        serializer = ContactVerificationConfirmSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        record = serializer.confirm(request.user)
        return Response({"channel": record.channel, "verified_at": record.verified_at, "status": record.state})


class TuulaTokenRefreshView(TokenRefreshView):
    """Reject refresh attempts for suspended or deactivated accounts (SEC-008)."""

    def post(self, request, *args, **kwargs):
        raw_refresh = request.data.get("refresh")
        if raw_refresh:
            try:
                token = RefreshToken(raw_refresh)
                user = User.objects.filter(id=token.get("user_id")).first()
                if not user or user.status != User.Status.ACTIVE or not user.is_active:
                    return Response(
                        {"detail": "Account is suspended or inactive."},
                        status=status.HTTP_401_UNAUTHORIZED,
                    )
            except TokenError:
                pass
        return super().post(request, *args, **kwargs)


class PasswordResetRequestView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    @extend_schema(request=dict, responses={200: dict})
    def post(self, request):
        identifier = (request.data.get("identifier") or "").strip()
        user = None
        channel = ContactVerification.Channel.EMAIL
        dest = identifier.lower()
        if "@" in identifier:
            user = User.objects.filter(email=dest, status=User.Status.ACTIVE).first()
        elif identifier:
            try:
                dest = normalize_uganda_phone(identifier)
                channel = ContactVerification.Channel.PHONE
                user = User.objects.filter(phone_number=dest, status=User.Status.ACTIVE).first()
            except DjangoValidationError:
                user = None

        if user:
            # Invalidate prior pending reset codes on this channel
            ContactVerification.objects.filter(
                user=user, channel=channel, state=ContactVerification.State.PENDING
            ).update(state=ContactVerification.State.EXPIRED)
            raw_code = f"{secrets.randbelow(900000) + 100000}"
            ContactVerification.objects.create(
                user=user,
                channel=channel,
                destination_hash=_sha256(dest),
                code_hash=_sha256(raw_code),
                expires_at=timezone.now() + timedelta(minutes=15),
            )
        return Response({"status": "If an active account matches, a reset code has been issued."})


class PasswordResetConfirmView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    @extend_schema(request=dict, responses={200: dict})
    def post(self, request):
        identifier = (request.data.get("identifier") or "").strip()
        code = (request.data.get("code") or "").strip()
        new_password = request.data.get("new_password") or ""

        user = None
        if "@" in identifier:
            user = User.objects.filter(email=identifier.lower(), status=User.Status.ACTIVE).first()
        elif identifier:
            try:
                user = User.objects.filter(
                    phone_number=normalize_uganda_phone(identifier), status=User.Status.ACTIVE
                ).first()
            except DjangoValidationError:
                user = None

        if not user:
            raise ValidationError("Invalid reset code or account.")

        record = (
            ContactVerification.objects.filter(user=user, state=ContactVerification.State.PENDING)
            .order_by("-created_at")
            .first()
        )
        if not record or record.is_expired() or record.code_hash != _sha256(code):
            if record and not record.is_expired():
                record.attempts += 1
                if record.attempts >= 5:
                    record.state = ContactVerification.State.FAILED
                record.save(update_fields=["attempts", "state", "updated_at"])
            raise ValidationError("Invalid or expired reset code.")

        try:
            validate_password(new_password, user=user)
        except DjangoValidationError as exc:
            raise ValidationError({"new_password": list(exc.messages)})

        user.set_password(new_password)
        user.save(update_fields=["password", "updated_at"])
        record.state = ContactVerification.State.VERIFIED
        record.verified_at = timezone.now()
        record.save(update_fields=["state", "verified_at", "updated_at"])

        # Revoke all existing refresh tokens for this user
        for tok in OutstandingToken.objects.filter(user=user):
            BlacklistedToken.objects.get_or_create(token=tok)

        AuditEvent.objects.create(
            actor=user,
            action="account.password_reset",
            resource_type="user",
            resource_id=str(user.id),
        )
        return Response({"status": "password_reset_complete"})


class ActiveSessionsView(APIView):
    @extend_schema(responses={200: list})
    def get(self, request):
        blacklisted_ids = BlacklistedToken.objects.values_list("token_id", flat=True)
        tokens = (
            OutstandingToken.objects.filter(user=request.user, expires_at__gt=timezone.now())
            .exclude(id__in=blacklisted_ids)
            .order_by("-created_at")
            .values("id", "jti", "created_at", "expires_at")
        )
        return Response(list(tokens))


class RevokeSessionView(APIView):
    @extend_schema(request=None, responses={200: dict})
    def post(self, request, token_id):
        tok = OutstandingToken.objects.filter(id=token_id, user=request.user).first()
        if not tok:
            return Response({"detail": "Session not found."}, status=status.HTTP_404_NOT_FOUND)
        BlacklistedToken.objects.get_or_create(token=tok)
        return Response({"status": "session_revoked", "token_id": token_id})
