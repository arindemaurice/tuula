from drf_spectacular.utils import extend_schema
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken

from apps.accounts.serializers import (
    ContactVerificationConfirmSerializer,
    ContactVerificationRequestSerializer,
    LoginSerializer,
    RegisterSerializer,
    UserProfileSerializer,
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
