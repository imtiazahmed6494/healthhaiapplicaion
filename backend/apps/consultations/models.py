from django.conf import settings
from django.db import models
from django.db.models import Q
from django.utils.translation import get_language
from django.utils.translation import gettext_lazy as _

from apps.common.models import TimeStampedModel
from apps.doctors.models import Doctor

# Change the version whenever CONSENT_TEXT changes, so old requests stay traceable.
CONSENT_VERSION = "2026-12-26.2"
CONSENT_TEXT = _(
    "This doctor and the administrators of this app may read this request, including my email "
    "address and message, to arrange the consultation. My health records are not part of it."
)
# Senders of older requests agreed to administrators only, so doctors do not see those.
VERSIONS_FOR_DOCTORS = ["2026-12-26.2", "2026-12-26.2-bn"]


def consent_version() -> str:
    """The version of the text in the current language. A translation is a text of its own."""
    language = get_language()
    return CONSENT_VERSION if language == "en" else f"{CONSENT_VERSION}-{language}"


class Consultation(TimeStampedModel):
    """A request to see a doctor. It never contains health records."""

    class Status(models.TextChoices):
        REQUESTED = "requested", "Requested"
        CONFIRMED = "confirmed", "Confirmed"
        DECLINED = "declined", "Declined"
        COMPLETED = "completed", "Completed"
        CANCELLED = "cancelled", "Cancelled"

    CANCELLABLE = (Status.REQUESTED, Status.CONFIRMED)

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="consultations"
    )
    doctor = models.ForeignKey(Doctor, on_delete=models.PROTECT, related_name="consultations")
    message = models.TextField(max_length=1000, blank=True)
    preferred_date = models.DateField(null=True, blank=True)
    request_status = models.CharField(
        max_length=20, choices=Status.choices, default=Status.REQUESTED
    )
    consent_version = models.CharField(max_length=20)

    class Meta:
        ordering = ["-created_at", "id"]
        indexes = [models.Index(fields=["user", "-created_at"])]
        constraints = [
            models.UniqueConstraint(
                fields=["user", "doctor"],
                condition=Q(request_status="requested"),
                name="one_open_request_per_doctor",
            )
        ]

    def __str__(self) -> str:
        return f"Request {self.pk}"
