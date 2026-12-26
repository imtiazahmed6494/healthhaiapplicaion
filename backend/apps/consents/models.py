from django.conf import settings
from django.db import models

from apps.common.models import TimeStampedModel


class UserConsent(TimeStampedModel):
    """The user's current answer to one consent text. No row means no consent."""

    class Type(models.TextChoices):
        AI_MEMORY = "ai_memory", "AI may read health records"

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="consents"
    )
    consent_type = models.CharField(max_length=30, choices=Type.choices)
    enabled = models.BooleanField(default=False)
    policy_version = models.CharField(max_length=20)  # of the text the user saw

    class Meta:
        ordering = ["-updated_at", "id"]
        constraints = [
            models.UniqueConstraint(
                fields=["user", "consent_type"], name="one_consent_per_user_and_type"
            )
        ]
