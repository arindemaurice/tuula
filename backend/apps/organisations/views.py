from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework import generics, permissions, status
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.operations.models import AuditEvent
from apps.organisations.models import MembershipRole, Organisation, OrganisationMembership
from apps.organisations.serializers import (
    InviteMemberSerializer,
    OrganisationMemberSerializer,
    OrganisationSerializer,
)


def _require_org_membership(user, org_id, allowed_roles=None):
    membership = OrganisationMembership.objects.filter(
        user=user,
        organisation_id=org_id,
        status=OrganisationMembership.Status.ACTIVE,
    ).first()
    if not membership:
        raise PermissionDenied("You do not belong to this organisation.")
    if allowed_roles:
        has_role = membership.roles.filter(role_code__in=allowed_roles).exists()
        if not has_role:
            raise PermissionDenied("Your role in this organisation cannot perform this action.")
    return membership


class OrganisationListCreateView(generics.ListCreateAPIView):
    serializer_class = OrganisationSerializer

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Organisation.objects.none()
        return Organisation.objects.filter(
            memberships__user=self.request.user,
            memberships__status=OrganisationMembership.Status.ACTIVE,
        ).distinct()


class OrganisationDetailView(generics.RetrieveUpdateAPIView):
    serializer_class = OrganisationSerializer

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Organisation.objects.none()
        return Organisation.objects.filter(
            memberships__user=self.request.user,
            memberships__status=OrganisationMembership.Status.ACTIVE,
        ).distinct()

    def perform_update(self, serializer):
        _require_org_membership(
            self.request.user,
            serializer.instance.id,
            allowed_roles=[MembershipRole.RoleCode.OWNER, MembershipRole.RoleCode.ADMIN],
        )
        serializer.save()


class OrganisationMembersView(APIView):
    @extend_schema(responses={200: OrganisationMemberSerializer(many=True)})
    def get(self, request, pk):
        _require_org_membership(request.user, pk)
        members = (
            OrganisationMembership.objects.filter(organisation_id=pk)
            .select_related("user__profile")
            .prefetch_related("roles")
        )
        return Response(OrganisationMemberSerializer(members, many=True).data)

    @extend_schema(request=InviteMemberSerializer, responses={201: OrganisationMemberSerializer})
    @transaction.atomic
    def post(self, request, pk):
        _require_org_membership(
            request.user,
            pk,
            allowed_roles=[MembershipRole.RoleCode.OWNER, MembershipRole.RoleCode.ADMIN],
        )
        org = get_object_or_404(Organisation, id=pk)
        serializer = InviteMemberSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        invited_user = serializer.validated_data["email"]
        role_code = serializer.validated_data["role_code"]

        membership, created = OrganisationMembership.objects.get_or_create(
            user=invited_user,
            organisation=org,
            defaults={
                "status": OrganisationMembership.Status.ACTIVE,
                "invited_by": request.user,
                "invited_at": timezone.now(),
                "accepted_at": timezone.now(),
            },
        )
        MembershipRole.objects.get_or_create(membership=membership, role_code=role_code)
        AuditEvent.objects.create(
            actor=request.user,
            action="organisation.member_added",
            resource_type="organisation_membership",
            resource_id=str(membership.id),
            organisation_id=org.id,
            metadata={"role_code": role_code},
        )
        return Response(
            OrganisationMemberSerializer(membership).data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )
