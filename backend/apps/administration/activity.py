"""Records what administrators change, in the same log that Django admin writes to."""
from django.contrib.admin.models import ADDITION, CHANGE, DELETION, LogEntry
from django.contrib.contenttypes.models import ContentType
from django.db.models import Model

from apps.accounts.models import User
from apps.doctors.models import Doctor, Specialty
from apps.knowledge.models import KnowledgeDocument

ACTIONS = {ADDITION: "added", CHANGE: "changed", DELETION: "deleted"}
RECENT = 8

# Only directory entries and medical documents are named in the dashboard. Accounts and requests are private.
NAMED_MODELS = (Doctor, Specialty, KnowledgeDocument)


def record(admin: User, action: int, target: Model, detail: str = "") -> None:
    LogEntry.objects.create(
        user=admin,
        content_type=ContentType.objects.get_for_model(target),
        object_id=str(target.pk),
        object_repr=str(target)[:200] if isinstance(target, NAMED_MODELS) else "",
        action_flag=action,
        change_message=detail,
    )


def recent_activity() -> list[dict]:
    named = {model._meta.label_lower for model in NAMED_MODELS}
    entries = LogEntry.objects.select_related("user", "content_type")[:RECENT]
    result = []
    for entry in entries:
        kind = entry.content_type
        label = f"{kind.app_label}.{kind.model}" if kind else ""
        result.append(
            {
                "id": entry.pk,
                "time": entry.action_time,
                "admin": entry.user.email,
                "action": ACTIONS.get(entry.action_flag, "changed"),
                "type": kind.model if kind else "",
                "name": entry.object_repr if label in named else "",
                "detail": entry.get_change_message(),
            }
        )
    return result
