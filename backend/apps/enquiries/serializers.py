from rest_framework import serializers

from apps.enquiries.models import Enquiry, EnquiryMessage


class EnquiryMessageSerializer(serializers.ModelSerializer):
    sender_name = serializers.CharField(source="sender.profile.display_name", read_only=True)

    class Meta:
        model = EnquiryMessage
        fields = ["id", "sender", "sender_name", "body", "created_at"]
        read_only_fields = ["id", "sender", "created_at"]


class EnquirySerializer(serializers.ModelSerializer):
    messages = EnquiryMessageSerializer(many=True, read_only=True)
    listing_headline = serializers.CharField(source="listing.headline", read_only=True)

    class Meta:
        model = Enquiry
        fields = [
            "id",
            "listing",
            "listing_headline",
            "tenant",
            "advertiser_organisation",
            "subject",
            "status",
            "messages",
            "created_at",
        ]
        read_only_fields = ["id", "listing", "tenant", "advertiser_organisation", "status", "created_at"]
