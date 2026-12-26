from pathlib import Path
from django.conf import settings
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from django.db.models import Q
from django.http import FileResponse, HttpResponseRedirect
from django.shortcuts import get_object_or_404
from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework import generics, serializers, status
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.parsers import MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.storage import get_private_download_url, store_private_document
from apps.enquiries.models import Application, ApplicationDocument, Enquiry, EnquiryMessage, Viewing
from apps.enquiries.serializers import EnquiryMessageSerializer, EnquirySerializer
from apps.operations.models import AuditEvent, Notification
from apps.organisations.services import get_accessible_properties, user_has_property_permission
from apps.properties.models import Listing


class ViewingSerializer(serializers.ModelSerializer):
    class Meta:
        model = Viewing
        fields = ["id", "listing", "enquiry", "requester", "proposed_at", "confirmed_at", "status", "outcome_notes", "created_at"]
        read_only_fields = ["id", "listing", "requester", "confirmed_at", "status", "created_at"]


class ApplicationDocumentSerializer(serializers.ModelSerializer):
    class Meta:
        model = ApplicationDocument
        fields = ["id", "document_type", "storage_key", "mime_type", "size_bytes", "created_at"]
        read_only_fields = ["id", "storage_key", "mime_type", "size_bytes", "created_at"]


class ApplicationSerializer(serializers.ModelSerializer):
    documents = ApplicationDocumentSerializer(many=True, read_only=True)

    class Meta:
        model = Application
        fields = [
            "id",
            "listing",
            "unit",
            "applicant",
            "preferred_move_in",
            "occupants_count",
            "notes",
            "status",
            "decision_reason",
            "decided_at",
            "documents",
            "created_at",
        ]
        read_only_fields = ["id", "listing", "unit", "applicant", "status", "decision_reason", "decided_at", "created_at"]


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


class ViewingListCreateView(APIView):
    @extend_schema(responses={200: ViewingSerializer(many=True)})
    def get(self, request):
        accessible_props = get_accessible_properties(request.user)
        qs = Viewing.objects.filter(
            Q(requester=request.user) | Q(listing__unit__property__in=accessible_props)
        ).distinct()
        return Response(ViewingSerializer(qs, many=True).data)

    @extend_schema(request=ViewingSerializer, responses={201: ViewingSerializer})
    def post(self, request, listing_id):
        listing = get_object_or_404(Listing, id=listing_id, status=Listing.Status.PUBLISHED)
        serializer = ViewingSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        proposed_at = serializer.validated_data["proposed_at"]
        dup = Viewing.objects.filter(
            listing=listing,
            requester=request.user,
            proposed_at=proposed_at,
            status__in=[Viewing.Status.REQUESTED, Viewing.Status.CONFIRMED],
        ).exists()
        if dup:
            return Response({"detail": "Duplicate active viewing request for this slot."}, status=status.HTTP_409_CONFLICT)
        viewing = serializer.save(listing=listing, requester=request.user)
        return Response(ViewingSerializer(viewing).data, status=status.HTTP_201_CREATED)


class ViewingActionView(APIView):
    @extend_schema(request=dict, responses={200: ViewingSerializer})
    def patch(self, request, pk):
        viewing = get_object_or_404(Viewing, id=pk)
        is_advertiser = user_has_property_permission(request.user, viewing.listing.unit.property, "viewing.manage")
        is_requester = viewing.requester_id == request.user.id
        if not (is_advertiser or is_requester):
            raise PermissionDenied("Not authorised for this viewing.")

        if viewing.status in (Viewing.Status.COMPLETED, Viewing.Status.CANCELLED, Viewing.Status.DECLINED):
            return Response(
                {"detail": f"Cannot transition viewing from terminal status '{viewing.status}'."},
                status=status.HTTP_409_CONFLICT,
            )

        new_status = request.data.get("status")
        if new_status == Viewing.Status.CANCELLED and (is_requester or is_advertiser):
            viewing.status = Viewing.Status.CANCELLED
        elif new_status in (Viewing.Status.CONFIRMED, Viewing.Status.DECLINED, Viewing.Status.COMPLETED) and is_advertiser:
            viewing.status = new_status
            if new_status == Viewing.Status.CONFIRMED:
                viewing.confirmed_at = timezone.now()
        else:
            raise ValidationError("Invalid status transition for your role.")
        viewing.save(update_fields=["status", "confirmed_at", "updated_at"])
        return Response(ViewingSerializer(viewing).data)


class ApplicationListCreateView(APIView):
    @extend_schema(responses={200: ApplicationSerializer(many=True)})
    def get(self, request):
        accessible_props = get_accessible_properties(request.user)
        qs = Application.objects.filter(
            Q(applicant=request.user) | Q(unit__property__in=accessible_props)
        ).distinct()
        return Response(ApplicationSerializer(qs, many=True).data)

    @extend_schema(request=ApplicationSerializer, responses={201: ApplicationSerializer})
    def post(self, request, listing_id):
        listing = get_object_or_404(Listing, id=listing_id, status=Listing.Status.PUBLISHED)
        serializer = ApplicationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        app = serializer.save(listing=listing, unit=listing.unit, applicant=request.user)
        Notification.objects.create(
            recipient=listing.advertiser_user,
            category="application",
            title="New rental application",
            body=f"New application received for {listing.headline}.",
        )
        return Response(ApplicationSerializer(app).data, status=status.HTTP_201_CREATED)


class ApplicationDocumentUploadView(APIView):
    parser_classes = [MultiPartParser]

    @extend_schema(request=dict, responses={201: ApplicationDocumentSerializer})
    def post(self, request, pk):
        app = get_object_or_404(Application, id=pk)
        if app.applicant_id != request.user.id:
            raise PermissionDenied("Only the applicant can upload application documents.")
        file_obj = request.FILES.get("file")
        if not file_obj:
            raise ValidationError({"file": "Document file is required."})
        try:
            meta = store_private_document(file_obj, prefix=f"applications/{app.id}")
        except DjangoValidationError as exc:
            raise ValidationError({"file": exc.messages[0]})
        doc = ApplicationDocument.objects.create(
            application=app,
            document_type=(request.data.get("document_type") or "supporting_doc")[:48],
            storage_key=meta["storage_key"],
            mime_type=meta["mime_type"],
            size_bytes=meta["size_bytes"],
            checksum_sha256=meta["checksum_sha256"],
            uploaded_by=request.user,
        )
        return Response(ApplicationDocumentSerializer(doc).data, status=status.HTTP_201_CREATED)


class ApplicationDocumentDownloadView(APIView):
    @extend_schema(responses={200: bytes})
    def get(self, request, pk, doc_id):
        app = get_object_or_404(Application, id=pk)
        is_applicant = app.applicant_id == request.user.id
        is_reviewer = user_has_property_permission(request.user, app.unit.property, "application.decide")
        if not (is_applicant or is_reviewer):
            raise PermissionDenied("Not authorised to download this private document.")
        doc = get_object_or_404(ApplicationDocument, id=doc_id, application=app)
        presigned = get_private_download_url(doc.storage_key)
        if presigned:
            AuditEvent.objects.create(
                actor=request.user,
                action="document.downloaded",
                resource_type="application_document",
                resource_id=str(doc.id),
            )
            return HttpResponseRedirect(presigned)
        file_path = (Path(settings.PRIVATE_MEDIA_ROOT) / doc.storage_key).resolve()
        root_path = Path(settings.PRIVATE_MEDIA_ROOT).resolve()
        if not file_path.is_relative_to(root_path) or not file_path.exists():
            return Response({"detail": "Document file not found."}, status=status.HTTP_404_NOT_FOUND)
        AuditEvent.objects.create(
            actor=request.user,
            action="document.downloaded",
            resource_type="application_document",
            resource_id=str(doc.id),
        )
        return FileResponse(open(file_path, "rb"), as_attachment=True, filename=file_path.name, content_type=doc.mime_type)


class ApplicationDecideView(APIView):
    @extend_schema(request=dict, responses={200: ApplicationSerializer})
    @transaction.atomic
    def post(self, request, pk):
        app = get_object_or_404(Application, id=pk)
        if app.status not in (Application.Status.SUBMITTED, Application.Status.UNDER_REVIEW):
            return Response(
                {"detail": f"Application in '{app.status}' state can no longer be modified."},
                status=status.HTTP_409_CONFLICT,
            )

        decision = request.data.get("decision")
        reason = (request.data.get("reason") or "").strip()

        if decision == Application.Status.WITHDRAWN:
            if app.applicant_id != request.user.id:
                raise PermissionDenied("Only the applicant can withdraw.")
            app.status = Application.Status.WITHDRAWN
        elif decision in (Application.Status.APPROVED, Application.Status.REJECTED):
            if not user_has_property_permission(request.user, app.unit.property, "application.decide"):
                raise PermissionDenied("Only authorised property managers/landlords can decide.")
            app.status = decision
        else:
            raise ValidationError("Decision must be approved, rejected, or withdrawn.")

        app.decided_by = request.user
        app.decision_reason = reason
        app.decided_at = timezone.now()
        app.save(update_fields=["status", "decided_by", "decision_reason", "decided_at", "updated_at"])

        AuditEvent.objects.create(
            actor=request.user,
            action=f"application.{app.status}",
            resource_type="application",
            resource_id=str(app.id),
            organisation_id=app.unit.property.organisation_id,
        )
        return Response(ApplicationSerializer(app).data)
