"""The only tools the model can use, and the checks around every call.

A tool receives the signed-in user from the server. No tool accepts a user id, and no tool
writes to the database: saving needs a button press by the user.
"""
import json
import logging
from collections.abc import Callable
from dataclasses import dataclass, field
from typing import Any

from django.db import connection, transaction
from rest_framework import serializers

from ai_engine.llm.base import ToolCall, ToolSpec
from ai_engine.rag.retrieval import Passage

logger = logging.getLogger(__name__)

STATEMENT_TIMEOUT_MS = 3000


@dataclass(frozen=True)
class ToolOutcome:
    output: dict[str, Any]  # sent back to the model
    ok: bool = True
    incident_proposal: dict[str, Any] | None = None  # shown to the user for confirmation
    read_personal_records: bool = False
    # The health records that went to the model, shown to the user under the answer.
    personal_context: list[dict[str, Any]] = field(default_factory=list)
    # From approved medical documents. The orchestrator gives them source IDs.
    passages: list[Passage] = field(default_factory=list)
    problem: str = ""  # for the server's log only


@dataclass(frozen=True)
class Tool:
    spec: ToolSpec
    arguments: type[serializers.Serializer]
    run: Callable[[Any, dict[str, Any]], ToolOutcome]  # (user, checked arguments)


class NoArguments(serializers.Serializer):
    pass


class ToolRegistry:
    def __init__(self, tools: list[Tool]) -> None:
        self._tools = {tool.spec.name: tool for tool in tools}

    @property
    def specs(self) -> list[ToolSpec]:
        return [tool.spec for tool in self._tools.values()]

    def execute(self, call: ToolCall, user: Any) -> ToolOutcome:
        """Validates and runs one call. A failure becomes a result the model can read."""
        tool = self._tools.get(call.name)
        if tool is None:
            return _failure("There is no tool with this name.")
        unknown = set(call.arguments) - set(tool.arguments().fields)
        if unknown:
            return _failure("Unknown arguments. Use only the ones in the schema.")
        arguments = tool.arguments(data=call.arguments)
        if not arguments.is_valid():
            return _failure(f"Invalid arguments: {json.dumps(arguments.errors, default=str)}")
        try:
            with transaction.atomic():
                with connection.cursor() as cursor:
                    cursor.execute(f"SET LOCAL statement_timeout = {STATEMENT_TIMEOUT_MS}")
                outcome = tool.run(user, arguments.validated_data)
        except Exception as error:
            # Only the type: a database error can quote the arguments.
            logger.error("AI tool %s failed: %s", call.name, type(error).__name__)
            return _failure("The tool failed. Answer without it.")
        if outcome.problem:
            logger.warning("AI tool %s: %s", call.name, outcome.problem)
        return outcome


def _failure(message: str) -> ToolOutcome:
    return ToolOutcome({"error": message}, ok=False)
