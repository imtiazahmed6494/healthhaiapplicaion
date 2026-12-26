"""All tools, and which of them one message may use."""
from typing import Any

from rest_framework import serializers

from ai_engine.llm.base import ToolSpec
from ai_engine.rag.retrieval import searchable_documents
from apps.common.models import Severity
from apps.common.validators import validate_not_future
from apps.doctors.models import Specialty
from apps.doctors.services import search_doctors

from .knowledge import SEARCH_KNOWLEDGE
from .personal import PERSONAL_TOOLS
from .registry import NoArguments, Tool, ToolOutcome, ToolRegistry

MAX_DOCTORS = 5


def _list_specialties(user: Any, arguments: dict[str, Any]) -> ToolOutcome:
    return ToolOutcome({"specialties": list(Specialty.objects.values("slug", "name", "description"))})


LIST_SPECIALTIES = Tool(
    ToolSpec(
        name="list_doctor_specialties",
        description="Lists the medical specialties in this app's doctor directory, with what each "
        "covers. Use it to suggest which kind of doctor to see and before search_doctors.",
        parameters={"type": "object", "properties": {}},
    ),
    NoArguments,
    _list_specialties,
)


class DoctorSearchArguments(serializers.Serializer):
    specialty = serializers.SlugField(required=False, max_length=100)
    city = serializers.CharField(required=False, max_length=100)
    name_or_facility = serializers.CharField(required=False, max_length=100)


def _search_doctors(user: Any, arguments: dict[str, Any]) -> ToolOutcome:
    doctors = search_doctors(
        search=arguments.get("name_or_facility", ""),
        specialty=arguments.get("specialty", ""),
        city=arguments.get("city", ""),
    )
    return ToolOutcome(
        {
            "total": doctors.count(),
            "doctors": [
                {
                    "name": doctor.name,
                    "specialty": doctor.specialty.name,
                    "facility": doctor.facility,
                    "city": doctor.city,
                    "status": doctor.get_verification_status_display(),
                }
                for doctor in doctors[:MAX_DOCTORS]
            ],
        }
    )


SEARCH_DOCTORS = Tool(
    ToolSpec(
        name="search_doctors",
        description=f"Searches this app's doctor directory. Returns at most {MAX_DOCTORS} entries. "
        "Always tell the user each entry's status, such as that it is a sample.",
        parameters={
            "type": "object",
            "properties": {
                "specialty": {
                    "type": "string",
                    "description": "A slug from list_doctor_specialties.",
                },
                "city": {"type": "string", "description": "City name in English."},
                "name_or_facility": {
                    "type": "string",
                    "description": "Part of a doctor's or hospital's name.",
                },
            },
        },
    ),
    DoctorSearchArguments,
    _search_doctors,
)


class IncidentArguments(serializers.Serializer):
    description = serializers.CharField(max_length=1000)
    incident_date = serializers.DateField(required=False, validators=[validate_not_future])
    duration = serializers.CharField(required=False, max_length=100)
    severity = serializers.ChoiceField(Severity.choices, required=False)
    symptoms = serializers.ListField(
        child=serializers.CharField(max_length=100), required=False, max_length=10
    )


def _propose_incident(user: Any, arguments: dict[str, Any]) -> ToolOutcome:
    proposal = {
        "description": arguments["description"],
        "incident_date": arguments["incident_date"].isoformat()
        if "incident_date" in arguments
        else None,
        "duration": arguments.get("duration", ""),
        "user_reported_severity": arguments.get("severity", ""),
        "symptoms": arguments.get("symptoms", []),
    }
    return ToolOutcome(
        {
            "status": "not_saved",
            "note": "The user now sees a card where they can save this or ignore it. "
            "Do not say that it was saved.",
        },
        incident_proposal=proposal,
    )


PROPOSE_INCIDENT = Tool(
    ToolSpec(
        name="propose_health_incident",
        description="Prepares a health incident for the user's own records. It saves nothing: the "
        "user must confirm on screen. Use it only when the user asks to record or save something, "
        "and include only what the user said. Leave out anything they did not say.",
        parameters={
            "type": "object",
            "properties": {
                "description": {
                    "type": "string",
                    "description": "What happened, in the user's words.",
                },
                "incident_date": {
                    "type": "string",
                    "format": "date",
                    "description": "YYYY-MM-DD, only if the user said when.",
                },
                "duration": {"type": "string", "description": "For example: 2 hours."},
                "severity": {"type": "string", "enum": Severity.values},
                "symptoms": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": "Short symptom names the user mentioned, at most 10.",
                },
            },
            "required": ["description"],
        },
    ),
    IncidentArguments,
    _propose_incident,
)

GENERAL_TOOLS = [LIST_SPECIALTIES, SEARCH_DOCTORS, PROPOSE_INCIDENT]


def registry_for(personal_memory: bool) -> ToolRegistry:
    """The tools for one message.

    Without permission, the model does not even learn that the personal tools exist. Without an
    approved document, there is nothing to search.
    """
    tools = [*GENERAL_TOOLS]
    if personal_memory:
        tools += PERSONAL_TOOLS
    if searchable_documents().exists():
        tools.append(SEARCH_KNOWLEDGE)
    return ToolRegistry(tools)
