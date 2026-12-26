from django.conf import settings
from django.db import models

from apps.common.models import TimeStampedModel


class Specialty(models.Model):
    name = models.CharField(max_length=100, unique=True)
    slug = models.SlugField(max_length=100, unique=True)
    description = models.CharField(max_length=300, blank=True)

    class Meta:
        ordering = ["name"]
        verbose_name_plural = "specialties"

    def __str__(self) -> str:
        return self.name


class Doctor(TimeStampedModel):
    """A directory entry. An administrator can connect it to the doctor's own account.

    A connected doctor sees the consultation requests sent to them, never health records.
    """

    class Status(models.TextChoices):
        SAMPLE = "sample", "Sample, not a real doctor"
        UNVERIFIED = "unverified", "Not verified"
        VERIFIED = "verified", "Verified by an administrator"

    name = models.CharField(max_length=200)
    specialty = models.ForeignKey(Specialty, on_delete=models.PROTECT, related_name="doctors")
    facility = models.CharField(max_length=200)
    city = models.CharField(max_length=100)
    address = models.CharField(max_length=300, blank=True)
    contact_information = models.CharField(max_length=300, blank=True)
    verification_status = models.CharField(
        max_length=20, choices=Status.choices, default=Status.UNVERIFIED
    )
    account = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="doctor",
    )

    class Meta:
        ordering = ["name", "id"]
        indexes = [models.Index(fields=["city", "name"])]

    def __str__(self) -> str:
        return self.name
