from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import IntegrityError, transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework import generics, permissions, status
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.parsers import MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import User
from apps.common.storage import sanitize_and_store_public_image
from apps.operations.models import AuditEvent
from apps.organisations.models import MembershipRole, OrganisationMembership
from apps.organisations.services import (
    get_accessible_properties,
    user_can_access_property,
    user_has_property_permission,
)
from apps.properties.models import (
    Listing,
    ListingMedia,
    ListingStatusEvent,
    Property,
    PropertyManagementGrant,
    SavedListing,
    Unit,
)
from apps.properties.serializers import (
    ListingMediaSerializer,
    ListingPublicSerializer,
    ListingWriteSerializer,
    PropertySerializer,
    SavedListingSerializer,
    UnitSerializer,
)


class PropertyListCreateView(generics.ListCreateAPIView):
    serializer_class = PropertySerializer

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Property.objects.none()
        return get_accessible_properties(self.request.user)

    def perform_create(self, serializer):
        org = serializer.validated_data["organisation"]
        membership = OrganisationMembership.objects.filter(
            user=self.request.user,
            organisation=org,
            status=OrganisationMembership.Status.ACTIVE,
        ).first()
        if not membership or not membership.roles.filter(
            role_code__in=[
                MembershipRole.RoleCode.OWNER,
                MembershipRole.RoleCode.ADMIN,
                MembershipRole.RoleCode.MANAGER,
            ]
        ).exists():
            raise PermissionDenied("Only organisation owners, admins, or managers can register properties.")
        prop = serializer.save(created_by=self.request.user)
        AuditEvent.objects.create(
            actor=self.request.user,
            action="property.created",
            resource_type="property",
            resource_id=str(prop.id),
            organisation_id=org.id,
        )


class PropertyDetailView(generics.RetrieveUpdateAPIView):
    serializer_class = PropertySerializer

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Property.objects.none()
        return get_accessible_properties(self.request.user)

    def perform_update(self, serializer):
        if not user_has_property_permission(self.request.user, serializer.instance, "property.edit"):
            raise PermissionDenied("You do not have permission to edit this property.")
        serializer.save()


class PropertyUnitsView(generics.ListCreateAPIView):
    serializer_class = UnitSerializer

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Unit.objects.none()
        prop = get_object_or_404(get_accessible_properties(self.request.user), id=self.kwargs["pk"])
        return Unit.objects.filter(property=prop)

    def perform_create(self, serializer):
        prop = get_object_or_404(get_accessible_properties(self.request.user), id=self.kwargs["pk"])
        if not user_has_property_permission(self.request.user, prop, "unit.manage"):
            raise PermissionDenied("You do not have permission to manage units on this property.")
        try:
            serializer.save(property=prop)
        except IntegrityError:
            raise ValidationError({"unit_code": "Unit code already exists on this property."})


class PublicListingSearchView(generics.ListAPIView):
    permission_classes = [permissions.AllowAny]
    serializer_class = ListingPublicSerializer

    def get_queryset(self):
        params = self.request.query_params
        if params.get("mine") in ("1", "true"):
            if not self.request.user or not self.request.user.is_authenticated:
                return Listing.objects.none()
            return (
                Listing.objects.filter(unit__property__in=get_accessible_properties(self.request.user))
                .select_related("unit__property", "advertiser_user__profile")
                .prefetch_related("media")
                .order_by("-created_at")
            )
        qs = (
            Listing.objects.filter(status=Listing.Status.PUBLISHED)
            .select_related("unit__property", "advertiser_user__profile")
            .prefetch_related("media")
            .order_by("-published_at", "-created_at")
        )
        if district := params.get("district"):
            qs = qs.filter(unit__property__district__iexact=district.strip())
        if neighbourhood := params.get("neighbourhood"):
            qs = qs.filter(unit__property__neighbourhood__icontains=neighbourhood.strip())
        if ptype := params.get("property_type"):
            qs = qs.filter(unit__unit_type=ptype.strip())
        if min_rent := params.get("min_rent"):
            if min_rent.isdigit():
                qs = qs.filter(rent_amount__gte=int(min_rent))
        if max_rent := params.get("max_rent"):
            if max_rent.isdigit():
                qs = qs.filter(rent_amount__lte=int(max_rent))
        if bedrooms := params.get("bedrooms"):
            if bedrooms.isdigit():
                qs = qs.filter(unit__bedrooms__gte=int(bedrooms))
        if bathrooms := params.get("bathrooms"):
            if bathrooms.isdigit():
                qs = qs.filter(unit__bathrooms__gte=int(bathrooms))
        if available_by := params.get("available_by"):
            qs = qs.filter(available_from__lte=available_by.strip())
        if amenity := params.get("amenity"):
            qs = qs.filter(unit__property__amenities__contains=[amenity.strip()])
        if q := params.get("q"):
            q = q.strip()[:80]
            qs = qs.filter(
                Q(headline__icontains=q)
                | Q(description__icontains=q)
                | Q(unit__property__neighbourhood__icontains=q)
                | Q(unit__property__title__icontains=q)
            )
        sort_param = params.get("sort", "newest")
        sort_map = {
            "newest": ("-published_at", "-created_at"),
            "rent_asc": ("rent_amount", "-published_at"),
            "rent_desc": ("-rent_amount", "-published_at"),
        }
        return qs.order_by(*sort_map.get(sort_param, ("-published_at", "-created_at")))

    def post(self, request, *args, **kwargs):
        if not request.user or not request.user.is_authenticated:
            raise PermissionDenied("Authentication required to create a listing.")
        serializer = ListingWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        unit = serializer.validated_data["unit"]
        if not user_has_property_permission(request.user, unit.property, "listing.manage"):
            raise PermissionDenied("You do not have permission to advertise this unit.")
        listing = serializer.save(
            advertiser_user=request.user,
            advertiser_organisation=unit.property.organisation,
            status=Listing.Status.DRAFT,
        )
        return Response(ListingPublicSerializer(listing).data, status=status.HTTP_201_CREATED)


class ListingDetailView(APIView):
    permission_classes = [permissions.AllowAny]

    @extend_schema(responses={200: ListingPublicSerializer})
    def get(self, request, pk):
        listing = get_object_or_404(
            Listing.objects.select_related("unit__property", "advertiser_user__profile").prefetch_related("media"),
            id=pk,
        )
        if listing.status != Listing.Status.PUBLISHED:
            if not request.user.is_authenticated or not user_can_access_property(request.user, listing.unit.property):
                return Response({"detail": "Listing not found."}, status=status.HTTP_404_NOT_FOUND)
        return Response(ListingPublicSerializer(listing).data)


class ListingPublishView(APIView):
    @extend_schema(request=None, responses={200: ListingPublicSerializer})
    @transaction.atomic
    def post(self, request, pk):
        listing = get_object_or_404(Listing, id=pk)
        if not user_has_property_permission(request.user, listing.unit.property, "listing.manage"):
            raise PermissionDenied("You do not have permission to publish this listing.")
        if listing.status in (Listing.Status.SUSPENDED, Listing.Status.REJECTED, Listing.Status.REMOVED):
            return Response(
                {"detail": "Moderated listings cannot be self-published."}, status=status.HTTP_409_CONFLICT
            )
        prev = listing.status
        listing.status = Listing.Status.PUBLISHED
        listing.published_at = timezone.now()
        listing.last_confirmed_at = timezone.now()
        try:
            listing.save(update_fields=["status", "published_at", "last_confirmed_at", "updated_at"])
        except IntegrityError:
            return Response(
                {"detail": "This unit already has an active published listing."},
                status=status.HTTP_409_CONFLICT,
            )
        ListingStatusEvent.objects.create(
            listing=listing,
            previous_status=prev,
            new_status=Listing.Status.PUBLISHED,
            actor=request.user,
            reason="Published by authorised advertiser.",
        )
        return Response(ListingPublicSerializer(listing).data)


class ListingMediaUploadView(APIView):
    parser_classes = [MultiPartParser]

    @extend_schema(request=dict, responses={201: ListingMediaSerializer})
    def post(self, request, pk):
        listing = get_object_or_404(Listing, id=pk)
        if not user_has_property_permission(request.user, listing.unit.property, "listing.manage"):
            raise PermissionDenied("You do not have permission to upload media to this listing.")
        file_obj = request.FILES.get("file")
        if not file_obj:
            raise ValidationError({"file": "An image file is required."})
        try:
            meta = sanitize_and_store_public_image(file_obj, prefix=f"listings/{listing.id}")
        except DjangoValidationError as exc:
            raise ValidationError({"file": exc.messages[0]})
        media = ListingMedia.objects.create(
            listing=listing,
            storage_key=meta["storage_key"],
            mime_type=meta["mime_type"],
            size_bytes=meta["size_bytes"],
            checksum_sha256=meta["checksum_sha256"],
            caption=request.data.get("caption", "")[:200],
            scan_state=ListingMedia.ScanState.CLEAN,
        )
        return Response(ListingMediaSerializer(media).data, status=status.HTTP_201_CREATED)


class AdvertiserPublicProfileView(APIView):
    permission_classes = [permissions.AllowAny]

    @extend_schema(responses={200: dict})
    def get(self, request, user_id):
        advertiser = get_object_or_404(
            User.objects.select_related("profile"),
            id=user_id,
            status=User.Status.ACTIVE,
            is_active=True,
        )
        listings = Listing.objects.filter(
            advertiser_user=advertiser, status=Listing.Status.PUBLISHED
        ).select_related("unit__property", "advertiser_user__profile")
        profile = getattr(advertiser, "profile", None)
        return Response(
            {
                "user_id": str(advertiser.id),
                "display_name": profile.display_name if profile else (advertiser.email or str(advertiser.id)),
                "avatar_key": profile.avatar_key if profile else "",
                "bio": profile.bio if profile else "",
                "active_listings_count": listings.count(),
                "listings": ListingPublicSerializer(listings, many=True).data,
            }
        )


class SavedListingListCreateView(generics.ListCreateAPIView):
    serializer_class = SavedListingSerializer

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return SavedListing.objects.none()
        return SavedListing.objects.filter(user=self.request.user).select_related(
            "listing__unit__property", "listing__advertiser_user__profile"
        )

    def perform_create(self, serializer):
        try:
            serializer.save(user=self.request.user)
        except IntegrityError:
            raise ValidationError({"listing": "Listing is already saved."})


class SavedListingDeleteView(APIView):
    @extend_schema(responses={204: None})
    def delete(self, request, listing_id):
        SavedListing.objects.filter(user=request.user, listing_id=listing_id).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class ListingLifecycleActionView(APIView):
    action_type = "pause"

    @extend_schema(request=None, responses={200: ListingPublicSerializer})
    @transaction.atomic
    def post(self, request, pk):
        listing = get_object_or_404(Listing, id=pk)
        if not user_has_property_permission(request.user, listing.unit.property, "listing.manage"):
            raise PermissionDenied("You do not have permission to manage this listing.")

        prev = listing.status
        if self.action_type == "confirm":
            if listing.status != Listing.Status.PUBLISHED:
                return Response({"detail": "Only published listings can confirm availability."}, status=status.HTTP_409_CONFLICT)
            listing.last_confirmed_at = timezone.now()
            listing.save(update_fields=["last_confirmed_at", "updated_at"])
            return Response(ListingPublicSerializer(listing).data)

        if listing.status in (Listing.Status.SUSPENDED, Listing.Status.REJECTED, Listing.Status.REMOVED):
            return Response({"detail": "Moderated listings cannot be modified by advertiser."}, status=status.HTTP_409_CONFLICT)

        target_status = Listing.Status.PAUSED if self.action_type == "pause" else Listing.Status.UNAVAILABLE
        listing.status = target_status
        listing.save(update_fields=["status", "updated_at"])
        ListingStatusEvent.objects.create(
            listing=listing,
            previous_status=prev,
            new_status=target_status,
            actor=request.user,
            reason=f"Marked {target_status} by authorised advertiser.",
        )
        return Response(ListingPublicSerializer(listing).data)


class PropertyManagementGrantView(APIView):
    @extend_schema(responses={200: list})
    def get(self, request, pk):
        prop = get_object_or_404(get_accessible_properties(request.user), id=pk)
        if not user_has_property_permission(request.user, prop, "property.edit"):
            raise PermissionDenied("Only property owners/managers can view authority grants.")
        grants = PropertyManagementGrant.objects.filter(property=prop).values(
            "id", "user_id", "organisation_id", "scope", "permissions", "valid_from", "valid_to", "revoked_at"
        )
        return Response(list(grants))

    @extend_schema(request=dict, responses={201: dict})
    @transaction.atomic
    def post(self, request, pk):
        prop = get_object_or_404(get_accessible_properties(request.user), id=pk)
        if not user_has_property_permission(request.user, prop, "property.edit"):
            raise PermissionDenied("Only property owners/managers can issue authority grants.")
        target_email = (request.data.get("email") or "").strip().lower()
        target_user = get_object_or_404(User, email=target_email)
        grant = PropertyManagementGrant.objects.create(
            property=prop,
            user=target_user,
            scope=(request.data.get("scope") or "advertise")[:32],
            permissions=request.data.get("permissions") or ["listing.manage"],
            granted_by=request.user,
            valid_from=timezone.now(),
        )
        AuditEvent.objects.create(
            actor=request.user,
            action="property.grant_issued",
            resource_type="property_management_grant",
            resource_id=str(grant.id),
            organisation_id=prop.organisation_id,
        )
        return Response({"id": str(grant.id), "scope": grant.scope}, status=status.HTTP_201_CREATED)


class PropertyManagementGrantRevokeView(APIView):
    @extend_schema(request=None, responses={200: dict})
    @transaction.atomic
    def post(self, request, pk, grant_id):
        prop = get_object_or_404(get_accessible_properties(request.user), id=pk)
        if not user_has_property_permission(request.user, prop, "property.edit"):
            raise PermissionDenied("Only property owners/managers can revoke authority grants.")
        grant = get_object_or_404(PropertyManagementGrant, id=grant_id, property=prop)
        grant.revoked_at = timezone.now()
        grant.save(update_fields=["revoked_at", "updated_at"])
        AuditEvent.objects.create(
            actor=request.user,
            action="property.grant_revoked",
            resource_type="property_management_grant",
            resource_id=str(grant.id),
            organisation_id=prop.organisation_id,
        )
        return Response({"id": str(grant.id), "revoked_at": grant.revoked_at})
