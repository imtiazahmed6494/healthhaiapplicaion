import uuid

from django.db import models

from apps.common.models import HealthRecord
from apps.common.validators import validate_not_future

from .files import FILE_TYPES


def storage_path(report: "MedicalReport", filename: str) -> str:
    # A random name, so the stored path reveals nothing about the user or the file.
    return f"reports/{uuid.uuid4().hex}"


class MedicalReport(HealthRecord):
    """An uploaded file. It cannot be replaced, only its title, date and notes edited."""

    title = models.CharField(max_length=200)
    report_date = models.DateField(null=True, blank=True, validators=[validate_not_future])
    notes = models.TextField(max_length=2000, blank=True)
    file = models.FileField(upload_to=storage_path)
    file_name = models.CharField(max_length=160)
    file_size = models.PositiveIntegerField()
    content_type = models.CharField(
        max_length=50, choices=[(kind.content_type, kind.extension) for kind in FILE_TYPES]
    )

    class Meta:
        ordering = [models.F("report_date").desc(nulls_last=True), "-created_at", "id"]
        indexes = [models.Index(fields=["user", "-report_date"])]
