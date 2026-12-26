from datetime import date

from django.db import transaction
from django.utils import timezone

from ai_engine import orchestrator, prompts
from ai_engine.llm.base import LLMMessage, Role
from ai_engine.llm.factory import get_providers
from ai_engine.rag.citations import strip_numbers
from ai_engine.safety.engine import SafetyResult, Urgency
from ai_engine.tools.catalogue import registry_for
from apps.accounts.models import User
from apps.common.models import SourceType, VerificationStatus
from apps.consents import ai_memory
from apps.incidents.models import HealthIncident, IncidentSymptom

from .models import Conversation, Message

MAX_MESSAGES = 200  # per conversation
HISTORY_MESSAGES = 20  # sent to the model with each new message


class IncidentAlreadySaved(Exception):
    pass


def save_guidance(
    user: User, conversation: Conversation | None, text: str, safety: SafetyResult
) -> Message:
    """Stores a message that matched a warning sign, with the fixed guidance as the reply."""
    return _save_exchange(
        user,
        conversation,
        text,
        safety.message,
        {"urgency": safety.urgency, "warning_signs": safety.warning_signs},
    )


def ask_assistant(
    user: User,
    conversation: Conversation | None,
    text: str,
    language: str,
    use_personal_memory: bool,
) -> Message:
    """Gets an answer from the AI and stores both messages. Stores nothing if the AI fails.

    `use_personal_memory` can only turn the user's stored consent off for this message.
    """
    personal_memory = use_personal_memory and ai_memory.is_allowed(user)
    result = orchestrator.answer(
        user=user,
        message=text,
        history=_history(conversation, personal_memory) if conversation else [],
        language=language,
        providers=get_providers(),
        registry=registry_for(personal_memory),
        personal_memory=personal_memory,
    )
    return _save_exchange(
        user,
        conversation,
        text,
        result.text,
        {
            "urgency": Urgency.NONE_MATCHED,
            "tools_used": result.tools_used,
            "incident_proposal": result.incident_proposal,
            "personal_context_used": result.read_personal_records,
            "personal_context": result.personal_context,
            "sources": result.sources,
            "withheld": result.withheld,
            "provider": result.provider,
            "model": result.model,
            "input_tokens": result.input_tokens,
            "output_tokens": result.output_tokens,
        },
    )


def _history(conversation: Conversation, personal_memory: bool) -> list[LLMMessage]:
    """The latest messages. Answers that used health records need the permission too.

    Citation numbers are left out, because their sources are not sent again.
    """

    def content(message: Message) -> str:
        hidden = message.metadata.get("personal_context_used") and not personal_memory
        if hidden:
            return prompts.LEFT_OUT
        return strip_numbers(message.content) if message.metadata.get("sources") else message.content

    latest = conversation.messages.order_by("-created_at", "-id")[:HISTORY_MESSAGES]
    return [LLMMessage(Role(message.role), content(message)) for message in reversed(latest)]


@transaction.atomic
def _save_exchange(
    user: User, conversation: Conversation | None, question: str, reply: str, metadata: dict
) -> Message:
    if conversation is None:
        title = " ".join(question.split())
        title = title if len(title) <= 60 else f"{title[:59]}…"
        conversation = Conversation.objects.create(user=user, title=title)
    else:
        conversation.save(update_fields=["updated_at"])  # moves it to the top of the list
    conversation.messages.create(role=Message.Role.USER, content=question)
    return conversation.messages.create(
        role=Message.Role.ASSISTANT, content=reply, metadata=metadata
    )


@transaction.atomic
def save_proposed_incident(message: Message, incident_date: date) -> HealthIncident:
    """Saves the incident shown on a message. Called only when the user presses Save."""
    message = Message.objects.select_for_update().get(pk=message.pk)
    if message.metadata.get("incident_saved_at"):
        raise IncidentAlreadySaved
    proposal = message.metadata["incident_proposal"]
    incident = HealthIncident.objects.create(
        user=message.conversation.user,
        incident_date=incident_date,
        description=proposal["description"],
        duration=proposal["duration"],
        user_reported_severity=proposal["user_reported_severity"],
        source_type=SourceType.AI_CONVERSATION,
        verification_status=VerificationStatus.USER_CONFIRMED,
    )
    IncidentSymptom.objects.bulk_create(
        IncidentSymptom(incident=incident, position=position, symptom_name=name)
        for position, name in enumerate(proposal["symptoms"])
    )
    message.metadata["incident_saved_at"] = timezone.now().isoformat()
    message.save(update_fields=["metadata", "updated_at"])
    return incident
