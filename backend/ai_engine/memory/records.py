"""Structured personal memory: reads the user's own health records for the assistant.

Nothing is copied into a separate store, so editing or deleting a record changes what the
assistant can read. Every function checks the consent itself and filters by the given user, who
always comes from the signed-in request.
"""
import unicodedata
from dataclasses import dataclass, field
from datetime import date
from typing import Any

from django.db.models import Q, QuerySet
from django.utils import timezone

from apps.accounts.models import User
from apps.common.models import HealthRecord, VerificationStatus
from apps.consents import ai_memory
from apps.health_records.models import Allergy, MedicalHistory, Medication
from apps.incidents.models import HealthIncident
from apps.profiles.models import UserProfile

MAX_RECORDS = 20
MAX_INCIDENTS = 10
MAX_TEXT = 300  # characters of a description


class MemoryNotAllowed(Exception):
    """The user has not allowed the assistant to read their records."""


@dataclass(frozen=True)
class MemoryRecord:
    """One record, always with where it came from and whether a clinician checked it."""

    kind: str
    id: str
    title: str
    date: date | None
    source: str
    verification: str
    details: dict[str, Any] = field(default_factory=dict)


@dataclass(frozen=True)
class Retrieval:
    records: list[MemoryRecord]
    total: int  # including records left out because of the limit


def profile(user: User) -> dict[str, Any]:
    """Age and blood group. Never the name, email or exact date of birth."""
    _require_consent(user)
    row = UserProfile.objects.filter(user=user).first()
    if row is None:
        return {}
    result: dict[str, Any] = {}
    if row.date_of_birth:
        result["age"] = _age(row.date_of_birth, timezone.localdate())
    if row.blood_group:
        result["blood_group"] = row.blood_group
    return result


def conditions(user: User) -> Retrieval:
    return _retrieve(
        MedicalHistory.objects.filter(user=user),
        user,
        "condition",
        lambda row: (row.condition_name, row.diagnosed_date, {"notes": row.description[:MAX_TEXT]}),
    )


def allergies(user: User) -> Retrieval:
    return _retrieve(
        Allergy.objects.filter(user=user),
        user,
        "allergy",
        lambda row: (
            row.allergen,
            None,
            {
                "reaction": row.reaction_description[:MAX_TEXT],
                "user_reported_severity": row.severity,
            },
        ),
    )


def medications(user: User) -> Retrieval:
    """Names, status and dates. Strength and frequency stay out, so no answer can repeat a dose."""
    return _retrieve(
        Medication.objects.filter(user=user),
        user,
        "medication",
        lambda row: (
            row.medication_name,
            row.start_date,
            {
                "status": row.get_status_display(),
                "end_date": row.end_date.isoformat() if row.end_date else "",
            },
        ),
    )


def incidents(
    user: User,
    keywords: list[str] | None = None,
    since: date | None = None,
    until: date | None = None,
) -> Retrieval:
    """Previous incidents that contain any of the keywords, newest first."""
    rows = HealthIncident.objects.filter(user=user).prefetch_related("symptoms")
    matches = Q()
    for word in {spelling for keyword in keywords or [] for spelling in _spellings(keyword)}:
        matches |= Q(description__icontains=word) | Q(symptoms__symptom_name__icontains=word)
    rows = rows.filter(matches).distinct()
    if since:
        rows = rows.filter(incident_date__gte=since)
    if until:
        rows = rows.filter(incident_date__lte=until)
    return _retrieve(
        rows,
        user,
        "incident",
        lambda row: (
            row.description[:MAX_TEXT],
            row.incident_date,
            {
                "symptoms": [symptom.symptom_name for symptom in row.symptoms.all()],
                "duration": row.duration,
                "user_reported_severity": row.user_reported_severity,
            },
        ),
        limit=MAX_INCIDENTS,
    )


def count(user: User) -> dict[str, int]:
    """How many records of each kind exist, for the settings page. Needs no consent."""
    models = {
        "conditions": MedicalHistory,
        "allergies": Allergy,
        "medications": Medication,
        "incidents": HealthIncident,
    }
    return {
        name: model.objects.filter(user=user).count()
        for name, model in models.items()
    }


def _spellings(word: str) -> set[str]:
    """The Bangla letters ড়, ঢ় and য় have two encodings that look the same."""
    decomposed = unicodedata.normalize("NFC", word)
    composed = decomposed
    for pair, letter in (
        ("\u09a1\u09bc", "\u09dc"),
        ("\u09a2\u09bc", "\u09dd"),
        ("\u09af\u09bc", "\u09df"),
    ):
        composed = composed.replace(pair, letter)
    return {decomposed, composed}


def _require_consent(user: User) -> None:
    if not ai_memory.is_allowed(user):
        raise MemoryNotAllowed


def _retrieve(
    rows: QuerySet[HealthRecord], user: User, kind: str, describe: Any, limit: int = MAX_RECORDS
) -> Retrieval:
    _require_consent(user)
    records = []
    for row in rows[:limit]:
        title, day, details = describe(row)
        records.append(
            MemoryRecord(
                kind=kind,
                id=str(row.pk),
                title=title,
                date=day,
                source=row.source_type,
                verification=row.verification_status,
                details={name: value for name, value in details.items() if value},
            )
        )
    return Retrieval(records, rows.count())


def is_verified(record: MemoryRecord) -> bool:
    return record.verification == VerificationStatus.CLINICIAN_VERIFIED


def _age(born: date, today: date) -> int:
    return today.year - born.year - ((today.month, today.day) < (born.month, born.day))
