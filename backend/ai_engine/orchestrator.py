"""The single AI orchestrator: a bounded loop between the model and the permitted tools.

The caller must run the safety check first. This module is only reached when no rule matched.
"""
import logging
import time
from dataclasses import dataclass, field
from typing import Any

from django.utils import timezone

from ai_engine import prompts
from ai_engine.llm.base import (
    BaseLLMProvider,
    FinishReason,
    LLMMessage,
    LLMResponse,
    LLMUnavailable,
    Role,
    ToolResult,
)
from ai_engine.tools.registry import ToolRegistry
from ai_engine.validators.output_validator import find_problem

logger = logging.getLogger(__name__)

MAX_ROUNDS = 4  # requests to the model for one message
MAX_TOOL_CALLS = 6  # for one message, across all rounds
DEADLINE_SECONDS = 40  # no new request to the model after this


@dataclass(frozen=True)
class Answer:
    text: str
    provider: str
    model: str
    tools_used: list[str] = field(default_factory=list)
    incident_proposal: dict[str, Any] | None = None
    withheld: bool = False
    input_tokens: int = 0
    output_tokens: int = 0


def answer(
    *,
    user: Any,
    message: str,
    history: list[LLMMessage],
    language: str,
    provider: BaseLLMProvider,
    registry: ToolRegistry,
) -> Answer:
    """Answers one message. Raises LLMError if the provider fails or never finishes."""
    system = prompts.system_prompt(language, timezone.localdate())
    messages = [*history, LLMMessage(Role.USER, message)]
    tools_used: list[str] = []
    proposal = None
    calls_left = MAX_TOOL_CALLS
    input_tokens = output_tokens = 0
    started = time.monotonic()

    for round_number in range(1, MAX_ROUNDS + 1):
        if time.monotonic() - started > DEADLINE_SECONDS:
            raise LLMUnavailable("deadline reached")
        # Without tools, the last round has to produce an answer.
        tools = registry.specs if round_number < MAX_ROUNDS and calls_left > 0 else []
        response = provider.generate(system, messages, tools)
        input_tokens += response.input_tokens
        output_tokens += response.output_tokens

        if not response.tool_calls:
            text, withheld = _check(response, language)
            return Answer(
                text=text,
                provider=response.provider,
                model=response.model,
                tools_used=tools_used,
                incident_proposal=None if withheld else proposal,
                withheld=withheld,
                input_tokens=input_tokens,
                output_tokens=output_tokens,
            )

        results = []
        for call in response.tool_calls:
            if calls_left <= 0 or not tools:
                results.append(ToolResult(call, {"error": "Tool limit reached. Answer now."}))
                continue
            calls_left -= 1
            outcome = registry.execute(call, user)
            results.append(ToolResult(call, outcome.output))
            if outcome.ok and call.name not in tools_used:
                tools_used.append(call.name)
            proposal = outcome.incident_proposal or proposal
        messages += [
            LLMMessage(Role.ASSISTANT, response.text, provider_data=response.provider_data),
            LLMMessage(Role.TOOL, tool_results=results),
        ]
    raise LLMUnavailable("no answer within the round limit")


def _check(response: LLMResponse, language: str) -> tuple[str, bool]:
    """Returns the text to show, and whether the model's own text was withheld."""
    problem = "blocked" if response.finish_reason == FinishReason.BLOCKED else None
    problem = problem or find_problem(response.text)
    if problem:
        # The reason only. The text itself is private.
        logger.warning("AI answer withheld: %s", problem)
        return prompts.WITHHELD[language], True
    if response.finish_reason == FinishReason.LENGTH:
        return f"{response.text}\n\n{prompts.CUT_SHORT[language]}", False
    return response.text, False
