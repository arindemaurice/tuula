import uuid
from django.core.validators import MinValueValidator
from django.db import models


class UUIDTimeStampedModel(models.Model):
    """Base abstract model with UUIDv4 primary key and UTC timestamps."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class CurrencyChoices(models.TextChoices):
    UGX = "UGX", "Ugandan Shilling"


def non_negative_ugx_validators():
    return [MinValueValidator(0)]


def positive_ugx_validators():
    return [MinValueValidator(1)]
