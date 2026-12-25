"""Combines a user's dated records into one chronological list."""
from django.db.models import CharField, F, QuerySet, TextField, Value
from django.db.models.functions import Cast

from apps.accounts.models import User
from apps.health_records.models import MedicalHistory, Medication
from apps.reports.models import MedicalReport

from .models import HealthIncident, IncidentSymptom


def _entries(queryset: QuerySet, kind: str, date_field: str, title_field: str) -> QuerySet:
    return (
        queryset.filter(**{f"{date_field}__isnull": False})
        .order_by()
        .values(
            kind=Value(kind, output_field=CharField()),
            record_id=F("id"),
            date=F(date_field),
            # Not "title", which is a field on reports and would clash.
            heading=Cast(title_field, TextField()),
            source=F("source_type"),
            verification=F("verification_status"),
        )
    )


def timeline_for(user: User) -> QuerySet:
    """Newest first. Sorting and paging happen in the database."""
    medications = Medication.objects.filter(user=user)
    return _entries(
        HealthIncident.objects.filter(user=user), "incident", "incident_date", "description"
    ).union(
        _entries(
            MedicalHistory.objects.filter(user=user),
            "condition",
            "diagnosed_date",
            "condition_name",
        ),
        _entries(medications, "medication_started", "start_date", "medication_name"),
        _entries(medications, "medication_ended", "end_date", "medication_name"),
        _entries(MedicalReport.objects.filter(user=user), "report", "report_date", "title"),
        all=True,
    ).order_by("-date", "kind", "record_id")


def present(entries: list[dict]) -> list[dict]:
    """Prepares one page of the timeline, adding symptom names to incidents."""
    incident_ids = [entry["record_id"] for entry in entries if entry["kind"] == "incident"]
    names: dict = {}
    for symptom in IncidentSymptom.objects.filter(incident__in=incident_ids):
        names.setdefault(symptom.incident_id, []).append(symptom.symptom_name)
    for entry in entries:
        entry["title"] = entry.pop("heading")
        entry["symptoms"] = names.get(entry["record_id"], [])
    return entries
