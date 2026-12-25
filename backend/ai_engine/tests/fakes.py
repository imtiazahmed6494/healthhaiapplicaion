from ai_engine.llm.base import (
    BaseLLMProvider,
    FinishReason,
    LLMMessage,
    LLMResponse,
    ToolCall,
    ToolSpec,
)


def says(text: str, finish: FinishReason = FinishReason.STOP) -> LLMResponse:
    return LLMResponse(text, [], finish, "fake", "fake-1", input_tokens=10, output_tokens=5)


def calls(name: str, **arguments) -> LLMResponse:
    return LLMResponse(
        "", [ToolCall(name, arguments, id="1")], FinishReason.TOOL_CALLS, "fake", "fake-1"
    )


class FakeProvider(BaseLLMProvider):
    """Replays prepared responses and records what it was sent. An exception is raised."""

    def __init__(self, *responses: LLMResponse | Exception) -> None:
        self._responses = list(responses)
        self.requests: list[tuple[str, list[LLMMessage], list[ToolSpec]]] = []

    def generate(
        self,
        system: str,
        messages: list[LLMMessage],
        tools: list[ToolSpec],
        timeout_seconds: float,
    ) -> LLMResponse:
        self.requests.append((system, list(messages), list(tools)))
        # The last response repeats, which imitates a model that never stops calling tools.
        response = self._responses.pop(0) if len(self._responses) > 1 else self._responses[0]
        if isinstance(response, Exception):
            raise response
        return response
