import uuid

from django.db import models

from apps.common.models import HealthRecord, Severity
from apps.common.validators import validate_not_future


class HealthIncident(HealthRecord):
    incident_date = models.DateField(validators=[validate_not_future])
    description = models.TextField(max_length=2000)
    duration = models.CharField(max_length=100, blank=True)
    user_reported_severity = models.CharField(
        max_length=10, choices=Severity.choices, blank=True
    )

    class Meta:
        ordering = ["-incident_date", "-created_at", "id"]
        indexes = [models.Index(fields=["user", "-incident_date"])]


class IncidentSymptom(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    incident = models.ForeignKey(
        HealthIncident, on_delete=models.CASCADE, related_name="symptoms"
    )
    position = models.PositiveSmallIntegerField(default=0)
    symptom_name = models.CharField(max_length=100)
    onset_description = models.CharField(max_length=200, blank=True)
    user_reported_severity = models.CharField(
        max_length=10, choices=Severity.choices, blank=True
    )

    class Meta:
        ordering = ["position", "id"]
