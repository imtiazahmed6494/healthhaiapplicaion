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
    LLMError,
    LLMMessage,
    LLMOverloaded,
    LLMRateLimited,
    LLMResponse,
    LLMUnavailable,
    Role,
    ToolResult,
    ToolSpec,
)
from ai_engine.rag.citations import Citations
from ai_engine.tools.knowledge import SEARCH_KNOWLEDGE
from ai_engine.tools.registry import ToolRegistry
from ai_engine.validators.output_validator import find_problem

logger = logging.getLogger(__name__)

MAX_ROUNDS = 4  # requests to the model for one message
MAX_TOOL_CALLS = 6  # for one message, across all rounds

# Time limits for one message, in seconds. The browser waits 70.
TOTAL_SECONDS = 60
MAIN_MODEL_SECONDS = 30  # when there is a fallback model to leave time for
REQUEST_SECONDS = 25
MIN_REQUEST_SECONDS = 10  # not worth starting a request with less time than this
RETRY_DELAY_SECONDS = 1


@dataclass(frozen=True)
class Answer:
    text: str
    provider: str
    model: str
    tools_used: list[str] = field(default_factory=list)
    incident_proposal: dict[str, Any] | None = None
    read_personal_records: bool = False
    personal_context: list[dict[str, Any]] = field(default_factory=list)
    sources: list[dict[str, Any]] = field(default_factory=list)
    withheld: bool = False
    input_tokens: int = 0
    output_tokens: int = 0


def answer(
    *,
    user: Any,
    message: str,
    history: list[LLMMessage],
    language: str,
    providers: list[BaseLLMProvider],
    registry: ToolRegistry,
    personal_memory: bool = False,
) -> Answer:
    """Answers one message with the first provider that works. Raises LLMError if none does.

    Another model starts the message again from the beginning. That is safe because no tool
    writes anything, and one model cannot use the hidden reasoning data of another.
    """
    started = time.monotonic()
    first_error: LLMError | None = None
    for index, provider in enumerate(providers):
        is_last = index == len(providers) - 1
        try:
            return _answer_with(
                provider,
                started + (TOTAL_SECONDS if is_last else MAIN_MODEL_SECONDS),
                user=user,
                message=message,
                history=history,
                language=language,
                registry=registry,
                personal_memory=personal_memory,
            )
        except (LLMUnavailable, LLMRateLimited) as error:
            first_error = first_error or error
            if not is_last:
                logger.warning("AI model failed, trying the fallback: %s", error)
        except LLMError as error:
            # A wrong key or model name. For the fallback, the first problem says more.
            if first_error is None:
                raise
            logger.warning("AI fallback model is not usable: %s", error)
    raise first_error or LLMUnavailable("no provider")


def _answer_with(
    provider: BaseLLMProvider,
    deadline: float,
    *,
    user: Any,
    message: str,
    history: list[LLMMessage],
    language: str,
    registry: ToolRegistry,
    personal_memory: bool = False,
) -> Answer:
    """Runs the loop between one model and the tools."""
    medical_sources = SEARCH_KNOWLEDGE.spec in registry.specs
    system = prompts.system_prompt(
        language, timezone.localdate(), personal_memory, medical_sources
    )
    messages = [*history, LLMMessage(Role.USER, message)]
    tools_used: list[str] = []
    proposal = None
    read_records = False
    context: dict[tuple, dict[str, Any]] = {}  # by record, so none is listed twice
    citations = Citations()
    calls_left = MAX_TOOL_CALLS
    input_tokens = output_tokens = 0

    for round_number in range(1, MAX_ROUNDS + 1):
        # Without tools, the last round has to produce an answer.
        tools = registry.specs if round_number < MAX_ROUNDS and calls_left > 0 else []
        response = _generate(provider, deadline, system, messages, tools)
        input_tokens += response.input_tokens
        output_tokens += response.output_tokens

        if not response.tool_calls:
            text, withheld = _check(response, language)
            text, sources = citations.verify(text)
            return Answer(
                text=text,
                provider=response.provider,
                model=response.model,
                tools_used=tools_used,
                incident_proposal=None if withheld else proposal,
                read_personal_records=read_records,
                personal_context=list(context.values()),
                sources=sources,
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
            output = outcome.output
            if outcome.passages:
                output = {"passages": citations.add(outcome.passages), **output}
            results.append(ToolResult(call, output))
            if outcome.ok and call.name not in tools_used:
                tools_used.append(call.name)
            proposal = outcome.incident_proposal or proposal
            read_records = read_records or outcome.read_personal_records
            context |= {(item["kind"], item["id"]): item for item in outcome.personal_context}
        messages += [
            LLMMessage(Role.ASSISTANT, response.text, provider_data=response.provider_data),
            LLMMessage(Role.TOOL, tool_results=results),
        ]
    raise LLMUnavailable("no answer within the round limit")


def _generate(
    provider: BaseLLMProvider,
    deadline: float,
    system: str,
    messages: list[LLMMessage],
    tools: list[ToolSpec],
) -> LLMResponse:
    """Sends one request within the time left, and once more if the provider was busy."""

    def attempt() -> LLMResponse:
        remaining = deadline - time.monotonic()
        if remaining < MIN_REQUEST_SECONDS:
            raise LLMUnavailable("deadline reached")
        return provider.generate(system, messages, tools, min(REQUEST_SECONDS, remaining))

    try:
        return attempt()
    except LLMOverloaded:
        time.sleep(RETRY_DELAY_SECONDS)
        return attempt()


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
