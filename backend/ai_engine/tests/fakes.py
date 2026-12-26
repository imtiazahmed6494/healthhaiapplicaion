from ai_engine.llm.base import (
    BaseLLMProvider,
    FinishReason,
    LLMMessage,
    LLMResponse,
    ToolCall,
    ToolSpec,
)
from ai_engine.rag.embeddings import BaseEmbedder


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


class FakeEmbedder(BaseEmbedder):
    """Texts that share more of `words` get closer vectors. An exception is raised."""

    words = ("diabetes", "thirst", "fever", "dengue", "headache", "blood")

    def __init__(self, *errors: Exception | None) -> None:
        self._errors = list(errors)  # one for each request, None for success
        self.queries: list[str] = []
        self.passages: list[str] = []

    def _vector(self, text: str) -> list[float]:
        counts = [float(text.lower().count(word)) for word in self.words]
        return [*counts, 0.01] + [0.0] * (768 - len(counts) - 1)

    def _fail_if_planned(self) -> None:
        if error := self._errors.pop(0) if self._errors else None:
            raise error

    def embed_query(self, query: str, timeout_seconds: float) -> list[float]:
        self._fail_if_planned()
        self.queries.append(query)
        return self._vector(query)

    def embed_passages(
        self, title: str, passages: list[str], timeout_seconds: float
    ) -> list[list[float]]:
        self._fail_if_planned()
        self.passages += passages
        return [self._vector(f"{title} {passage}") for passage in passages]
