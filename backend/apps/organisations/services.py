from django.db.models import Q
from django.utils import timezone

from apps.organisations.models import MembershipRole, OrganisationMembership, PermissionGrant
from apps.properties.models import Property, PropertyManagementGrant

ROLE_DEFAULT_PERMISSIONS = {
    MembershipRole.RoleCode.OWNER: {"*"},
    MembershipRole.RoleCode.ADMIN: {"*"},
    MembershipRole.RoleCode.MANAGER: {
        "property.view",
        "property.edit",
        "unit.manage",
        "listing.manage",
        "enquiry.manage",
        "viewing.manage",
        "application.decide",
        "tenancy.manage",
        "finance.record",
        "expense.manage",
        "maintenance.manage",
    },
    MembershipRole.RoleCode.AGENT: {
        "property.view",
        "listing.manage",
        "enquiry.manage",
        "viewing.manage",
    },
    MembershipRole.RoleCode.CARETAKER: {
        "property.view",
        "viewing.manage",
        "maintenance.manage",
    },
    MembershipRole.RoleCode.SERVICE_PROVIDER: {
        "maintenance.manage",
    },
}


def get_accessible_properties(user):
    """Return queryset of Properties the user has any active membership or explicit grant on."""
    if not user or not user.is_authenticated:
        return Property.objects.none()

    now = timezone.now()
    active_memberships = OrganisationMembership.objects.filter(
        user=user, status=OrganisationMembership.Status.ACTIVE
    )

    org_wide_ids = active_memberships.filter(
        roles__role_code__in=[
            MembershipRole.RoleCode.OWNER,
            MembershipRole.RoleCode.ADMIN,
            MembershipRole.RoleCode.MANAGER,
        ]
    ).values_list("organisation_id", flat=True)

    granted_prop_ids = (
        PermissionGrant.objects.filter(
            membership__in=active_memberships,
            revoked_at__isnull=True,
            property__isnull=False,
        )
        .filter(Q(expires_at__isnull=True) | Q(expires_at__gt=now))
        .values_list("property_id", flat=True)
    )

    mgmt_prop_ids = (
        PropertyManagementGrant.objects.filter(
            Q(user=user) | Q(organisation_id__in=active_memberships.values_list("organisation_id", flat=True)),
            revoked_at__isnull=True,
            valid_from__lte=now,
        )
        .filter(Q(valid_to__isnull=True) | Q(valid_to__gt=now))
        .values_list("property_id", flat=True)
    )

    return Property.objects.filter(
        Q(organisation_id__in=org_wide_ids) | Q(id__in=granted_prop_ids) | Q(id__in=mgmt_prop_ids)
    ).distinct()


def user_can_access_property(user, property_obj: Property) -> bool:
    return get_accessible_properties(user).filter(id=property_obj.id).exists()


def user_has_property_permission(user, property_obj: Property, permission_code: str) -> bool:
    """Enforce action-level RBAC + property-scope isolation (deny by default)."""
    if not user or not user.is_authenticated:
        return False

    now = timezone.now()
    memberships = OrganisationMembership.objects.filter(
        user=user,
        organisation_id=property_obj.organisation_id,
        status=OrganisationMembership.Status.ACTIVE,
    ).prefetch_related("roles")

    for membership in memberships:
        role_codes = set(membership.roles.values_list("role_code", flat=True))
        for role_code in role_codes:
            allowed = ROLE_DEFAULT_PERMISSIONS.get(role_code, set())
            if "*" in allowed:
                return True
            if role_code == MembershipRole.RoleCode.MANAGER and permission_code in allowed:
                return True

        # For non-org-wide roles (agent, caretaker, service_provider), require an explicit property grant
        has_prop_grant = (
            PermissionGrant.objects.filter(
                membership=membership,
                property=property_obj,
                revoked_at__isnull=True,
            )
            .filter(Q(expires_at__isnull=True) | Q(expires_at__gt=now))
            .filter(Q(permission_code=permission_code) | Q(permission_code="*"))
            .exists()
        )
        if has_prop_grant:
            return True

        # Or if they have a PropertyManagementGrant for this property, check role's default permissions
        has_mgmt_grant = (
            PropertyManagementGrant.objects.filter(
                property=property_obj,
                revoked_at__isnull=True,
                valid_from__lte=now,
            )
            .filter(Q(user=user) | Q(organisation_id=membership.organisation_id))
            .filter(Q(valid_to__isnull=True) | Q(valid_to__gt=now))
            .exists()
        )
        if has_mgmt_grant:
            for role_code in role_codes:
                if permission_code in ROLE_DEFAULT_PERMISSIONS.get(role_code, set()):
                    return True

    return False
