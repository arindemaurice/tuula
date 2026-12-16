import re
import uuid
from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.core.exceptions import ValidationError
from django.db import models
from django.utils import timezone

from apps.common.models import UUIDTimeStampedModel


def normalize_uganda_phone(raw_phone: str) -> str:
    """Normalize Ugandan phone numbers (07XXXXXXXX / +2567XXXXXXXX) to E.164."""
    cleaned = re.sub(r"[\s\-()]", "", (raw_phone or "").strip())
    if not cleaned:
        return ""
    if cleaned.startswith("0") and len(cleaned) == 10:
        cleaned = "+256" + cleaned[1:]
    elif cleaned.startswith("256") and len(cleaned) == 12:
        cleaned = "+" + cleaned
    if not re.match(r"^\+256[37]\d{8}$", cleaned):
        raise ValidationError("Enter a valid Ugandan phone number (e.g. +256772123456 or 0772123456).")
    return cleaned


class UserManager(BaseUserManager):
    def create_user(self, email=None, phone_number=None, password=None, **extra_fields):
        if not email and not phone_number:
            raise ValueError("A user must have an email address or phone number.")
        norm_email = self.normalize_email(email).lower() if email else None
        norm_phone = normalize_uganda_phone(phone_number) if phone_number else None
        user = self.model(email=norm_email, phone_number=norm_phone, **extra_fields)
        if password:
            user.set_password(password)
        else:
            user.set_unusable_password()
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("status", User.Status.ACTIVE)
        return self.create_user(email=email, password=password, **extra_fields)


class User(AbstractBaseUser, PermissionsMixin):
    """Canonical human login identity across all Tuula roles and platforms (ADR-001)."""

    class Status(models.TextChoices):
        ACTIVE = "active", "Active"
        SUSPENDED = "suspended", "Suspended"
        DEACTIVATED = "deactivated", "Deactivated"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    email = models.EmailField(unique=True, null=True, blank=True)
    phone_number = models.CharField(max_length=20, unique=True, null=True, blank=True)
    email_verified_at = models.DateTimeField(null=True, blank=True)
    phone_verified_at = models.DateTimeField(null=True, blank=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.ACTIVE, db_index=True)
    is_staff = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = UserManager()

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = []

    class Meta:
        db_table = "users"
        constraints = [
            models.CheckConstraint(
                condition=models.Q(email__isnull=False) | models.Q(phone_number__isnull=False),
                name="user_requires_email_or_phone",
            )
        ]

    def __str__(self):
        return self.email or self.phone_number or str(self.id)


class UserProfile(UUIDTimeStampedModel):
    """Non-authentication user profile details."""

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="profile")
    display_name = models.CharField(max_length=120)
    avatar_key = models.CharField(max_length=512, blank=True, default="")
    bio = models.TextField(blank=True, default="")
    preferred_locale = models.CharField(max_length=16, default="en-UG")

    class Meta:
        db_table = "user_profiles"

    def __str__(self):
        return self.display_name


class ContactVerification(UUIDTimeStampedModel):
    """Hashed OTP/token verification record. Never store raw one-time codes."""

    class Channel(models.TextChoices):
        EMAIL = "email", "Email"
        PHONE = "phone", "Phone"

    class State(models.TextChoices):
        PENDING = "pending", "Pending"
        VERIFIED = "verified", "Verified"
        EXPIRED = "expired", "Expired"
        FAILED = "failed", "Failed"

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="contact_verifications")
    channel = models.CharField(max_length=16, choices=Channel.choices)
    destination_hash = models.CharField(max_length=128)
    code_hash = models.CharField(max_length=128)
    state = models.CharField(max_length=16, choices=State.choices, default=State.PENDING, db_index=True)
    attempts = models.PositiveSmallIntegerField(default=0)
    expires_at = models.DateTimeField()
    verified_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "contact_verifications"
        indexes = [models.Index(fields=["user", "channel", "state"])]

    def is_expired(self) -> bool:
        return timezone.now() >= self.expires_at
