from django.utils import timezone
from rest_framework import serializers

from apps.operations.models import VerificationRecord
from apps.properties.models import Listing, ListingMedia, Property, SavedListing, Unit


class PropertySerializer(serializers.ModelSerializer):
    class Meta:
        model = Property
        fields = [
            "id",
            "organisation",
            "title",
            "property_type",
            "district",
            "neighbourhood",
            "public_address_hint",
            "latitude",
            "longitude",
            "description",
            "amenities",
            "status",
            "created_at",
        ]
        read_only_fields = ["id", "status", "created_at"]


class UnitSerializer(serializers.ModelSerializer):
    class Meta:
        model = Unit
        fields = [
            "id",
            "property",
            "unit_code",
            "unit_type",
            "floor",
            "bedrooms",
            "bathrooms",
            "size_sqm",
            "default_rent_amount",
            "default_deposit_amount",
            "currency",
            "rent_frequency",
            "occupancy_status",
        ]
        read_only_fields = ["id", "property", "occupancy_status"]


class ListingMediaSerializer(serializers.ModelSerializer):
    class Meta:
        model = ListingMedia
        fields = ["id", "storage_key", "mime_type", "size_bytes", "display_order", "caption", "scan_state"]
        read_only_fields = ["id", "storage_key", "mime_type", "size_bytes", "scan_state"]


class AdvertiserIdentitySerializer(serializers.Serializer):
    """Publicly safe advertiser identity strip (never exposes private phone/email/IDs)."""

    user_id = serializers.UUIDField()
    display_name = serializers.CharField()
    avatar_key = serializers.CharField()
    advertiser_type = serializers.CharField()
    active_listings_count = serializers.IntegerField()
    verification = serializers.DictField()
    public_profile_path = serializers.CharField()


class ListingPublicSerializer(serializers.ModelSerializer):
    property_title = serializers.CharField(source="unit.property.title", read_only=True)
    property_type = serializers.CharField(source="unit.unit_type", read_only=True)
    district = serializers.CharField(source="unit.property.district", read_only=True)
    neighbourhood = serializers.CharField(source="unit.property.neighbourhood", read_only=True)
    bedrooms = serializers.IntegerField(source="unit.bedrooms", read_only=True)
    bathrooms = serializers.IntegerField(source="unit.bathrooms", read_only=True)
    amenities = serializers.JSONField(source="unit.property.amenities", read_only=True)
    media = ListingMediaSerializer(many=True, read_only=True)
    advertiser = serializers.SerializerMethodField()

    class Meta:
        model = Listing
        fields = [
            "id",
            "unit",
            "property_title",
            "property_type",
            "district",
            "neighbourhood",
            "bedrooms",
            "bathrooms",
            "amenities",
            "headline",
            "description",
            "rent_amount",
            "deposit_amount",
            "currency",
            "rent_frequency",
            "house_rules",
            "available_from",
            "status",
            "published_at",
            "media",
            "advertiser",
        ]

    def get_advertiser(self, obj) -> dict:
        now = timezone.now()
        active_count = Listing.objects.filter(
            advertiser_user=obj.advertiser_user, status=Listing.Status.PUBLISHED
        ).count()
        ver = (
            VerificationRecord.objects.filter(
                subject_type=VerificationRecord.SubjectType.USER,
                subject_id=obj.advertiser_user_id,
                result=VerificationRecord.Result.VERIFIED,
            )
            .order_by("-checked_at")
            .first()
        )
        if ver and (ver.expires_at is None or ver.expires_at > now):
            ver_info = {
                "is_verified": True,
                "label": ver.summary_label,
                "check_type": ver.check_type,
                "checked_at": ver.checked_at,
                "expires_at": ver.expires_at,
            }
        else:
            ver_info = {
                "is_verified": False,
                "label": "Identity not yet verified",
                "check_type": None,
                "checked_at": None,
                "expires_at": None,
            }
        profile = getattr(obj.advertiser_user, "profile", None)
        display_name = profile.display_name if profile else (obj.advertiser_user.email or "Tuula Advertiser")
        avatar_key = profile.avatar_key if profile else ""
        return {
            "user_id": str(obj.advertiser_user_id),
            "display_name": display_name,
            "avatar_key": avatar_key,
            "advertiser_type": obj.advertiser_type,
            "active_listings_count": active_count,
            "verification": ver_info,
            "public_profile_path": f"/advertisers/{obj.advertiser_user_id}",
        }


class ListingWriteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Listing
        fields = [
            "id",
            "unit",
            "advertiser_type",
            "headline",
            "description",
            "rent_amount",
            "deposit_amount",
            "currency",
            "rent_frequency",
            "house_rules",
            "available_from",
            "status",
        ]
        read_only_fields = ["id", "status"]


class SavedListingSerializer(serializers.ModelSerializer):
    listing_detail = ListingPublicSerializer(source="listing", read_only=True)

    class Meta:
        model = SavedListing
        fields = ["id", "listing", "listing_detail", "created_at"]
        read_only_fields = ["id", "created_at"]
