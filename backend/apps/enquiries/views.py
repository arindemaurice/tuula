from django.db import transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import generics, status
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.enquiries.models import Enquiry, EnquiryMessage
from apps.enquiries.serializers import EnquiryMessageSerializer, EnquirySerializer
from apps.organisations.services import get_accessible_properties
from apps.properties.models import Listing


class ListingEnquiryCreateView(APIView):
    @extend_schema(request=dict, responses={201: EnquirySerializer})
    @transaction.atomic
    def post(self, request, listing_id):
        listing = get_object_or_404(Listing, id=listing_id, status=Listing.Status.PUBLISHED)
        body = (request.data.get("message") or "").strip()
        if not body:
            raise ValidationError({"message": "Enquiry message cannot be empty."})
        enquiry = Enquiry.objects.create(
            listing=listing,
            tenant=request.user,
            advertiser_organisation=listing.advertiser_organisation,
            subject=(request.data.get("subject") or f"Enquiry: {listing.headline}")[:160],
        )
        EnquiryMessage.objects.create(enquiry=enquiry, sender=request.user, body=body)
        return Response(EnquirySerializer(enquiry).data, status=status.HTTP_201_CREATED)


class EnquiryListView(generics.ListAPIView):
    serializer_class = EnquirySerializer

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Enquiry.objects.none()
        accessible_props = get_accessible_properties(self.request.user)
        return Enquiry.objects.filter(
            Q(tenant=self.request.user) | Q(listing__unit__property__in=accessible_props)
        ).distinct()


class EnquiryMessageCreateView(APIView):
    @extend_schema(request=dict, responses={201: EnquiryMessageSerializer})
    def post(self, request, pk):
        enquiry = get_object_or_404(Enquiry, id=pk)
        accessible_props = get_accessible_properties(request.user)
        is_participant = enquiry.tenant_id == request.user.id or accessible_props.filter(
            id=enquiry.listing.unit.property_id
        ).exists()
        if not is_participant:
            raise PermissionDenied("You cannot access this enquiry.")
        body = (request.data.get("body") or "").strip()
        if not body:
            raise ValidationError({"body": "Message body is required."})
        msg = EnquiryMessage.objects.create(enquiry=enquiry, sender=request.user, body=body)
        if enquiry.tenant_id != request.user.id and enquiry.status == Enquiry.Status.OPEN:
            enquiry.status = Enquiry.Status.REPLIED
            enquiry.save(update_fields=["status", "updated_at"])
        return Response(EnquiryMessageSerializer(msg).data, status=status.HTTP_201_CREATED)
