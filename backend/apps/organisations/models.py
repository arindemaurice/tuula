from django.conf import settings
from django.db import models

from apps.common.models import UUIDTimeStampedModel


class Organisation(UUIDTimeStampedModel):
    """Represents a personal landlord workspace, management company, agency, or service provider (ADR-014)."""

    class OrgType(models.TextChoices):
        INDIVIDUAL = "individual", "Individual Landlord"
        MANAGEMENT_COMPANY = "management_company", "Property Management Company"
        AGENCY = "agency", "Rental Agency"
        SERVICE_PROVIDER = "service_provider", "Service Provider"

    class Status(models.TextChoices):
        ACTIVE = "active", "Active"
        SUSPENDED = "suspended", "Suspended"
        ARCHIVED = "archived", "Archived"

    org_type = models.CharField(max_length=32, choices=OrgType.choices, default=OrgType.INDIVIDUAL)
    display_name = models.CharField(max_length=160)
    legal_name = models.CharField(max_length=200, blank=True, default="")
    contact_email = models.EmailField(blank=True, default="")
    contact_phone = models.CharField(max_length=20, blank=True, default="")
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.ACTIVE, db_index=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="created_organisations"
    )

    class Meta:
        db_table = "organisations"

    def __str__(self):
        return f"{self.display_name} ({self.org_type})"


class OrganisationMembership(UUIDTimeStampedModel):
    """Connects a User to an Organisation with explicit status."""

    class Status(models.TextChoices):
        INVITED = "invited", "Invited"
        ACTIVE = "active", "Active"
        SUSPENDED = "suspended", "Suspended"
        REVOKED = "revoked", "Revoked"

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="memberships")
    organisation = models.ForeignKey(Organisation, on_delete=models.CASCADE, related_name="memberships")
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.ACTIVE, db_index=True)
    invited_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="sent_invitations"
    )
    invited_at = models.DateTimeField(null=True, blank=True)
    accepted_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "organisation_memberships"
        constraints = [
            models.UniqueConstraint(fields=["user", "organisation"], name="uniq_user_organisation_membership")
        ]

    def __str__(self):
        return f"{self.user} @ {self.organisation}"


class MembershipRole(UUIDTimeStampedModel):
    """Explicit role code assigned to an OrganisationMembership."""

    class RoleCode(models.TextChoices):
        OWNER = "owner", "Organisation Owner"
        ADMIN = "admin", "Organisation Admin"
        MANAGER = "manager", "Property Manager"
        AGENT = "agent", "Rental Agent"
        CARETAKER = "caretaker", "Caretaker / Staff"
        SERVICE_PROVIDER = "service_provider", "Service Provider"

    membership = models.ForeignKey(OrganisationMembership, on_delete=models.CASCADE, related_name="roles")
    role_code = models.CharField(max_length=32, choices=RoleCode.choices)

    class Meta:
        db_table = "membership_roles"
        constraints = [
            models.UniqueConstraint(fields=["membership", "role_code"], name="uniq_membership_role_code")
        ]


class PermissionGrant(UUIDTimeStampedModel):
    """Fine-grained permission grant optionally scoped to a specific property."""

    membership = models.ForeignKey(OrganisationMembership, on_delete=models.CASCADE, related_name="permission_grants")
    property = models.ForeignKey(
        "properties.Property", on_delete=models.CASCADE, null=True, blank=True, related_name="permission_grants"
    )
    permission_code = models.CharField(max_length=64, db_index=True)
    granted_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="granted_permissions"
    )
    expires_at = models.DateTimeField(null=True, blank=True)
    revoked_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "permission_grants"
        indexes = [models.Index(fields=["membership", "permission_code"])]


class PlatformRoleAssignment(UUIDTimeStampedModel):
    """Tightly controlled platform-level roles, separate from ordinary organisation roles."""

    class PlatformRole(models.TextChoices):
        MODERATOR = "moderator", "Trust & Safety Moderator"
        PLATFORM_ADMIN = "platform_admin", "Platform Administrator"

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="platform_roles")
    role = models.CharField(max_length=32, choices=PlatformRole.choices)
    granted_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="granted_platform_roles"
    )
    is_active = models.BooleanField(default=True, db_index=True)
    revoked_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "platform_role_assignments"
        constraints = [
            models.UniqueConstraint(
                fields=["user", "role"],
                condition=models.Q(is_active=True),
                name="uniq_active_platform_role_per_user",
            )
        ]
