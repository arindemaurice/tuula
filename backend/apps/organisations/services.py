from django.db.models import Q
from django.utils import timezone

from apps.organisations.models import MembershipRole, OrganisationMembership, PermissionGrant
from apps.properties.models import Property, PropertyManagementGrant


def get_accessible_properties(user):
    """Return queryset of Properties the user is authorised to access via org ownership or explicit grants."""
    if not user or not user.is_authenticated:
        return Property.objects.none()

    now = timezone.now()
    active_memberships = OrganisationMembership.objects.filter(
        user=user, status=OrganisationMembership.Status.ACTIVE
    )

    # Org owners/admins/managers with org-wide access (no property restriction)
    org_wide_ids = active_memberships.filter(
        roles__role_code__in=[MembershipRole.RoleCode.OWNER, MembershipRole.RoleCode.ADMIN]
    ).values_list("organisation_id", flat=True)

    # Explicit property-level PermissionGrants
    granted_prop_ids = PermissionGrant.objects.filter(
        membership__in=active_memberships,
        revoked_at__isnull=True,
        property__isnull=False,
    ).filter(Q(expires_at__isnull=True) | Q(expires_at__gt=now)).values_list("property_id", flat=True)

    # Explicit PropertyManagementGrants
    mgmt_prop_ids = PropertyManagementGrant.objects.filter(
        Q(user=user) | Q(organisation_id__in=active_memberships.values_list("organisation_id", flat=True)),
        revoked_at__isnull=True,
        valid_from__lte=now,
    ).filter(Q(valid_to__isnull=True) | Q(valid_to__gt=now)).values_list("property_id", flat=True)

    return Property.objects.filter(
        Q(organisation_id__in=org_wide_ids) | Q(id__in=granted_prop_ids) | Q(id__in=mgmt_prop_ids)
    ).distinct()


def user_can_access_property(user, property_obj: Property) -> bool:
    return get_accessible_properties(user).filter(id=property_obj.id).exists()
