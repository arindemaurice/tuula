from django.db import transaction
from django.utils import timezone
from rest_framework import serializers

from apps.accounts.models import User
from apps.operations.models import AuditEvent
from apps.organisations.models import MembershipRole, Organisation, OrganisationMembership


class OrganisationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Organisation
        fields = [
            "id",
            "org_type",
            "display_name",
            "legal_name",
            "contact_email",
            "contact_phone",
            "status",
            "created_at",
        ]
        read_only_fields = ["id", "status", "created_at"]

    @transaction.atomic
    def create(self, validated_data):
        user = self.context["request"].user
        org = Organisation.objects.create(created_by=user, **validated_data)
        membership = OrganisationMembership.objects.create(
            user=user,
            organisation=org,
            status=OrganisationMembership.Status.ACTIVE,
            accepted_at=timezone.now(),
        )
        MembershipRole.objects.create(membership=membership, role_code=MembershipRole.RoleCode.OWNER)
        AuditEvent.objects.create(
            actor=user,
            action="organisation.created",
            resource_type="organisation",
            resource_id=str(org.id),
            organisation_id=org.id,
        )
        return org


class OrganisationMemberSerializer(serializers.ModelSerializer):
    user_id = serializers.UUIDField(source="user.id", read_only=True)
    display_name = serializers.CharField(source="user.profile.display_name", read_only=True)
    roles = serializers.SerializerMethodField()

    class Meta:
        model = OrganisationMembership
        fields = ["id", "user_id", "display_name", "status", "roles", "invited_at", "accepted_at"]

    def get_roles(self, obj) -> list[str]:
        return list(obj.roles.values_list("role_code", flat=True))


class InviteMemberSerializer(serializers.Serializer):
    email = serializers.EmailField()
    role_code = serializers.ChoiceField(choices=MembershipRole.RoleCode.choices)

    def validate_email(self, value):
        user = User.objects.filter(email=value.strip().lower()).first()
        if not user:
            raise serializers.ValidationError("No registered Tuula user found with that email.")
        return user
