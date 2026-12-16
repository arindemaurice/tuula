import hashlib
import secrets
from datetime import timedelta
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from django.utils import timezone
from rest_framework import serializers
from rest_framework_simplejwt.tokens import RefreshToken

from apps.accounts.models import ContactVerification, User, UserProfile, normalize_uganda_phone
from apps.operations.models import AuditEvent
from apps.organisations.models import MembershipRole, Organisation, OrganisationMembership


def _sha256(value: str) -> str:
    return hashlib.sha256(value.encode("utf-8")).hexdigest()


class RegisterSerializer(serializers.Serializer):
    email = serializers.EmailField(required=False, allow_blank=True)
    phone_number = serializers.CharField(required=False, allow_blank=True)
    password = serializers.CharField(write_only=True, min_length=10)
    display_name = serializers.CharField(max_length=120)

    def validate(self, attrs):
        email = (attrs.get("email") or "").strip().lower() or None
        raw_phone = (attrs.get("phone_number") or "").strip()
        phone = None
        if raw_phone:
            try:
                phone = normalize_uganda_phone(raw_phone)
            except DjangoValidationError as exc:
                raise serializers.ValidationError({"phone_number": exc.messages[0]})
        if not email and not phone:
            raise serializers.ValidationError("Provide at least an email address or Ugandan phone number.")
        if email and User.objects.filter(email=email).exists():
            raise serializers.ValidationError({"email": "An account with this email already exists."})
        if phone and User.objects.filter(phone_number=phone).exists():
            raise serializers.ValidationError({"phone_number": "An account with this phone number already exists."})
        try:
            validate_password(attrs["password"])
        except DjangoValidationError as exc:
            raise serializers.ValidationError({"password": list(exc.messages)})
        attrs["email"] = email
        attrs["phone_number"] = phone
        return attrs

    @transaction.atomic
    def create(self, validated_data):
        user = User.objects.create_user(
            email=validated_data["email"],
            phone_number=validated_data["phone_number"],
            password=validated_data["password"],
        )
        UserProfile.objects.create(user=user, display_name=validated_data["display_name"])

        # ADR-014: Auto-create personal Organisation workspace for unified scoping
        org = Organisation.objects.create(
            org_type=Organisation.OrgType.INDIVIDUAL,
            display_name=f"{validated_data['display_name']} (Personal)",
            created_by=user,
        )
        membership = OrganisationMembership.objects.create(
            user=user,
            organisation=org,
            status=OrganisationMembership.Status.ACTIVE,
            accepted_at=timezone.now(),
        )
        MembershipRole.objects.create(membership=membership, role_code=MembershipRole.RoleCode.OWNER)

        AuditEvent.objects.create(
            actor=user,
            action="account.registered",
            resource_type="user",
            resource_id=str(user.id),
            organisation_id=org.id,
        )
        return user


class LoginSerializer(serializers.Serializer):
    identifier = serializers.CharField(help_text="Email address or Ugandan phone number.")
    password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        raw_id = attrs["identifier"].strip()
        user = None
        if "@" in raw_id:
            user = User.objects.filter(email=raw_id.lower()).first()
        else:
            try:
                norm_phone = normalize_uganda_phone(raw_id)
                user = User.objects.filter(phone_number=norm_phone).first()
            except DjangoValidationError:
                user = None

        if not user or not user.check_password(attrs["password"]):
            raise serializers.ValidationError("Invalid credentials.")
        if user.status != User.Status.ACTIVE or not user.is_active:
            raise serializers.ValidationError("Account is suspended or inactive.")

        refresh = RefreshToken.for_user(user)
        return {
            "user": user,
            "access": str(refresh.access_token),
            "refresh": str(refresh),
        }


class UserProfileSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(source="user.email", read_only=True)
    phone_number = serializers.CharField(source="user.phone_number", read_only=True)
    email_verified = serializers.SerializerMethodField()
    phone_verified = serializers.SerializerMethodField()

    class Meta:
        model = UserProfile
        fields = [
            "id",
            "display_name",
            "avatar_key",
            "bio",
            "preferred_locale",
            "email",
            "phone_number",
            "email_verified",
            "phone_verified",
        ]
        read_only_fields = ["id", "avatar_key"]

    def get_email_verified(self, obj) -> bool:
        return obj.user.email_verified_at is not None

    def get_phone_verified(self, obj) -> bool:
        return obj.user.phone_verified_at is not None


class ContactVerificationRequestSerializer(serializers.Serializer):
    channel = serializers.ChoiceField(choices=ContactVerification.Channel.choices)

    def create_verification(self, user: User) -> tuple[ContactVerification, str]:
        channel = self.validated_data["channel"]
        destination = user.email if channel == ContactVerification.Channel.EMAIL else user.phone_number
        if not destination:
            raise serializers.ValidationError(f"No {channel} configured on this account.")
        raw_code = f"{secrets.randbelow(900000) + 100000}"
        record = ContactVerification.objects.create(
            user=user,
            channel=channel,
            destination_hash=_sha256(destination),
            code_hash=_sha256(raw_code),
            expires_at=timezone.now() + timedelta(minutes=15),
        )
        return record, raw_code


class ContactVerificationConfirmSerializer(serializers.Serializer):
    channel = serializers.ChoiceField(choices=ContactVerification.Channel.choices)
    code = serializers.CharField(min_length=6, max_length=12)

    def confirm(self, user: User) -> ContactVerification:
        channel = self.validated_data["channel"]
        code = self.validated_data["code"].strip()
        record = (
            ContactVerification.objects.filter(
                user=user, channel=channel, state=ContactVerification.State.PENDING
            )
            .order_by("-created_at")
            .first()
        )
        if not record or record.is_expired():
            if record and record.is_expired():
                record.state = ContactVerification.State.EXPIRED
                record.save(update_fields=["state", "updated_at"])
            raise serializers.ValidationError("Verification code is invalid or expired.")

        record.attempts += 1
        if record.code_hash != _sha256(code):
            if record.attempts >= 5:
                record.state = ContactVerification.State.FAILED
            record.save(update_fields=["attempts", "state", "updated_at"])
            raise serializers.ValidationError("Incorrect verification code.")

        now = timezone.now()
        record.state = ContactVerification.State.VERIFIED
        record.verified_at = now
        record.save(update_fields=["attempts", "state", "verified_at", "updated_at"])

        if channel == ContactVerification.Channel.EMAIL:
            user.email_verified_at = now
            user.save(update_fields=["email_verified_at", "updated_at"])
        else:
            user.phone_verified_at = now
            user.save(update_fields=["phone_verified_at", "updated_at"])
        return record
