import uuid

from django.conf import settings
from django.db import models


class TimeStampedModel(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class SourceType(models.TextChoices):
    USER = "user", "User"
    DOCTOR = "doctor", "Doctor"
    IMPORTED_REPORT = "imported_report", "Imported report"
    AI_CONVERSATION = "ai_conversation", "AI conversation"
    ADMIN = "admin", "Administrator"


class VerificationStatus(models.TextChoices):
    UNVERIFIED = "unverified", "Unverified"
    USER_CONFIRMED = "user_confirmed", "Confirmed by user"
    CLINICIAN_VERIFIED = "clinician_verified", "Verified by clinician"


class Severity(models.TextChoices):
    """How the user describes severity. Not a clinical grade."""

    MILD = "mild", "Mild"
    MODERATE = "moderate", "Moderate"
    SEVERE = "severe", "Severe"


class HealthRecord(TimeStampedModel):
    """Base for private records: one owner, a known source, a verification status."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="%(class)s_records"
    )
    source_type = models.CharField(
        max_length=20, choices=SourceType.choices, default=SourceType.USER
    )
    verification_status = models.CharField(
        max_length=20, choices=VerificationStatus.choices, default=VerificationStatus.UNVERIFIED
    )

    class Meta:
        abstract = True
