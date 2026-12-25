"""The interface every LLM provider implements. Nothing here knows about a specific provider."""
from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from enum import StrEnum
from typing import Any


@dataclass(frozen=True)
class ToolSpec:
    """A tool as described to the model. `parameters` is a JSON schema object."""

    name: str
    description: str
    parameters: dict[str, Any]


@dataclass(frozen=True)
class ToolCall:
    """A request by the model. It is untrusted input until the tool registry has checked it."""

    name: str
    arguments: dict[str, Any]
    id: str | None = None


@dataclass(frozen=True)
class ToolResult:
    call: ToolCall
    output: dict[str, Any]


class Role(StrEnum):
    USER = "user"
    ASSISTANT = "assistant"
    TOOL = "tool"


@dataclass(frozen=True)
class LLMMessage:
    role: Role
    text: str = ""
    tool_results: list[ToolResult] = field(default_factory=list)
    # The provider's own form of an assistant turn. Only the adapter that made it reads it.
    provider_data: Any = None


class FinishReason(StrEnum):
    STOP = "stop"
    TOOL_CALLS = "tool_calls"
    LENGTH = "length"
    BLOCKED = "blocked"


@dataclass(frozen=True)
class LLMResponse:
    text: str
    tool_calls: list[ToolCall]
    finish_reason: FinishReason
    provider: str
    model: str
    input_tokens: int = 0
    output_tokens: int = 0
    provider_data: Any = None


class LLMError(Exception):
    """The provider did not give a usable answer. Messages never contain the user's text."""


class LLMNotConfigured(LLMError):
    """The key, model or provider name is missing, or the provider rejected it."""


class LLMRateLimited(LLMError):
    """The provider's quota is used up for now."""


class LLMUnavailable(LLMError):
    """Timeout, network failure or an error on the provider's side."""


class LLMOverloaded(LLMUnavailable):
    """The provider refused the request because it is busy. Trying again soon can work."""


class BaseLLMProvider(ABC):
    @abstractmethod
    def generate(
        self,
        system: str,
        messages: list[LLMMessage],
        tools: list[ToolSpec],
        timeout_seconds: float,
    ) -> LLMResponse:
        """Sends one request, without retrying. Raises an LLMError subclass if it fails."""
