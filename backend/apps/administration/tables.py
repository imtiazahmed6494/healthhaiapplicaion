"""The database tables that the Database section shows, and how each one is presented.

Sign-in tokens, sessions, migrations and the log of admin changes are left out on purpose:
changing them by hand would break sign-in, updates or accountability.
"""
from collections.abc import Callable
from dataclasses import dataclass

from django.contrib.admin.utils import NestedObjects
from django.db import connection
from django.db.models import ForeignKey, Model, Q, QuerySet

from apps.accounts.models import User
from apps.consents.models import UserConsent
from apps.consultations.models import Consultation
from apps.conversations.models import Conversation, Message
from apps.doctors.models import Doctor, Specialty
from apps.health_records.models import Allergy, MedicalHistory, Medication
from apps.incidents.models import HealthIncident, IncidentSymptom
from apps.knowledge.models import KnowledgeChunk, KnowledgeDocument
from apps.profiles.models import UserProfile
from apps.reminders.models import Reminder
from apps.reports.models import MedicalReport

SHORT = 60


@dataclass(frozen=True)
class Table:
    model: type[Model]
    label: Callable[[Model], str]  # names one row
    columns: tuple[str, ...]  # shown in the list. The form shows every field
    search: tuple[str, ...]
    hidden: tuple[str, ...] = ()
    read_only: tuple[str, ...] = ()
    ordering: tuple[str, ...] = ()  # for models without their own
    can_add: bool = True

    @property
    def name(self) -> str:
        return self.model._meta.db_table

    def references(self) -> list[str]:
        return [f.name for f in self.model._meta.concrete_fields if isinstance(f, ForeignKey)]

    def rows(self, search: str = "") -> QuerySet:
        rows = self.model.objects.select_related(*self.references())
        for word in search.split():
            matches = Q()
            for field in self.search:
                matches |= Q(**{f"{field}__icontains": word})
            rows = rows.filter(matches)
        return rows if rows.ordered else rows.order_by(*self.ordering, "pk")


TABLES = {
    table.name: table
    for table in (
        Table(
            User,
            lambda user: user.email,
            ("email", "is_active", "awaiting_approval", "is_staff", "is_superuser", "date_joined"),
            ("email",),
            hidden=("password", "last_login"),
            read_only=("awaiting_approval", "date_joined"),
            ordering=("-date_joined",),
        ),
        Table(
            UserProfile,
            lambda profile: profile.display_name or profile.user.email,
            ("user", "display_name", "date_of_birth", "blood_group", "preferred_language"),
            ("user__email", "display_name"),
        ),
        Table(
            UserConsent,
            lambda consent: f"{consent.user.email}, {consent.get_consent_type_display()}",
            ("user", "consent_type", "enabled", "policy_version", "updated_at"),
            ("user__email",),
            # Only the user can consent. Deleting the row turns the permission off.
            read_only=("user", "consent_type", "enabled", "policy_version"),
            can_add=False,
        ),
        Table(
            Specialty,
            lambda specialty: specialty.name,
            ("name", "slug", "description"),
            ("name", "slug"),
        ),
        Table(
            Doctor,
            lambda doctor: doctor.name,
            ("name", "specialty", "facility", "city", "verification_status"),
            ("name", "facility", "city", "specialty__name"),
            hidden=("account",),  # connected by email in the Doctors section
        ),
        Table(
            Consultation,
            lambda request: f"{request.user.email}, {request.doctor.name}",
            ("user", "doctor", "request_status", "preferred_date", "message", "created_at"),
            ("user__email", "doctor__name", "message"),
        ),
        Table(
            MedicalHistory,
            lambda record: record.condition_name,
            ("user", "condition_name", "diagnosed_date", "description", "verification_status"),
            ("user__email", "condition_name", "description"),
        ),
        Table(
            Allergy,
            lambda record: record.allergen,
            ("user", "allergen", "severity", "reaction_description", "verification_status"),
            ("user__email", "allergen", "reaction_description"),
        ),
        Table(
            Medication,
            lambda record: record.medication_name,
            ("user", "medication_name", "strength", "frequency", "status", "start_date"),
            ("user__email", "medication_name"),
        ),
        Table(
            HealthIncident,
            lambda record: f"{record.incident_date}, {record.description[:SHORT]}",
            ("user", "incident_date", "description", "user_reported_severity", "duration"),
            ("user__email", "description"),
        ),
        Table(
            IncidentSymptom,
            lambda symptom: symptom.symptom_name,
            ("incident", "symptom_name", "onset_description", "user_reported_severity"),
            ("symptom_name", "incident__description", "incident__user__email"),
        ),
        Table(
            MedicalReport,
            lambda report: report.title,
            ("user", "title", "report_date", "file_name", "file_size", "notes"),
            ("user__email", "title", "file_name"),
            # The file itself never leaves through here. Only its owner can open it.
            read_only=("file", "file_name", "file_size", "content_type"),
            can_add=False,
        ),
        Table(
            Reminder,
            lambda reminder: reminder.title,
            ("user", "title", "time_of_day", "start_date", "end_date"),
            ("user__email", "title"),
        ),
        Table(
            Conversation,
            lambda conversation: conversation.title,
            ("user", "title", "created_at", "updated_at"),
            ("user__email", "title"),
        ),
        Table(
            Message,
            lambda message: message.content[:SHORT],
            ("conversation", "role", "content", "feedback", "created_at"),
            ("content", "conversation__title", "conversation__user__email"),
        ),
        # Read-only: a change has to go through the review and the preparation for search.
        Table(
            KnowledgeDocument,
            lambda document: document.title,
            ("title", "source_name", "language", "review_status", "processing_status"),
            ("title", "source_name", "category"),
            read_only=(
                "title",
                "source_name",
                "source_url",
                "category",
                "language",
                "publication_date",
                "review_status",
                "review_date",
                "processing_status",
                "processing_error",
                "embedding_model",
                "checksum",
            ),
            can_add=False,
        ),
        Table(
            KnowledgeChunk,
            lambda chunk: f"{chunk.document.title}, {chunk.chunk_index + 1}",
            ("document", "chunk_index", "chunk_text"),
            ("document__title", "chunk_text"),
            hidden=("embedding",),
            read_only=("document", "chunk_index", "chunk_text", "metadata"),
            can_add=False,
        ),
    )
}
BY_MODEL = {table.model: table for table in TABLES.values()}


def count_rows() -> dict[str, int]:
    """Counts every table in one query, because the database may be far away."""
    counts = ", ".join(
        f"(SELECT COUNT(*) FROM {connection.ops.quote_name(name)})" for name in TABLES
    )
    with connection.cursor() as cursor:
        cursor.execute(f"SELECT {counts}")
        return dict(zip(TABLES, cursor.fetchone(), strict=True))


def deleted_with(row: Model) -> tuple[list[dict], bool]:
    """What else disappears with `row`, and whether other rows prevent deleting it."""
    collector = NestedObjects(using=row._state.db)
    collector.collect([row])
    others = [
        {"table": BY_MODEL[model].name, "model": model._meta.model_name, "count": count}
        for model, rows in collector.model_objs.items()
        if model in BY_MODEL and (count := len(rows) - (model is type(row)))
    ]
    return others, bool(collector.protected)
