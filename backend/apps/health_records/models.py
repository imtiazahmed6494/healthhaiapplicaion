from django.db import models
from django.db.models import F

from apps.common.models import HealthRecord, Severity
from apps.common.validators import validate_not_future


class MedicalHistory(HealthRecord):
    condition_name = models.CharField(max_length=200)
    description = models.TextField(max_length=2000, blank=True)
    diagnosed_date = models.DateField(null=True, blank=True, validators=[validate_not_future])

    class Meta:
        ordering = [F("diagnosed_date").desc(nulls_last=True), "-created_at", "id"]
        indexes = [models.Index(fields=["user", "-diagnosed_date"])]


class Allergy(HealthRecord):
    allergen = models.CharField(max_length=200)
    reaction_description = models.TextField(max_length=2000, blank=True)
    severity = models.CharField(max_length=10, choices=Severity.choices, blank=True)

    class Meta:
        ordering = ["allergen", "id"]
        indexes = [models.Index(fields=["user", "allergen"])]


class Medication(HealthRecord):
    """What the user says they take. The application never suggests a dose."""

    class Status(models.TextChoices):
        ACTIVE = "active", "Taking now"
        STOPPED = "stopped", "No longer taking"

    medication_name = models.CharField(max_length=200)
    strength = models.CharField(max_length=100, blank=True)
    frequency = models.CharField(max_length=200, blank=True)
    start_date = models.DateField(null=True, blank=True)
    end_date = models.DateField(null=True, blank=True)
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.ACTIVE)

    class Meta:
        ordering = ["status", "medication_name", "id"]
        indexes = [models.Index(fields=["user", "status", "medication_name"])]
