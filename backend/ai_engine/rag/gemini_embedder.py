from google import genai
from google.genai import errors, types

from ai_engine.llm.base import LLMUnavailable
from ai_engine.llm.gemini_provider import translate_error

from .embeddings import BaseEmbedder


class GeminiEmbedder(BaseEmbedder):
    """For gemini-embedding-2, which reads the task from the text itself.

    https://ai.google.dev/gemini-api/docs/embeddings
    """

    def __init__(self, api_key: str, model: str, dimension: int) -> None:
        self._client = genai.Client(api_key=api_key)
        self._model = model
        self._dimension = dimension

    def embed_query(self, query: str, timeout_seconds: float) -> list[float]:
        return self._embed([f"task: search result | query: {query}"], timeout_seconds)[0]

    def embed_passages(
        self, title: str, passages: list[str], timeout_seconds: float
    ) -> list[list[float]]:
        texts = [f"title: {title} | text: {passage}" for passage in passages]
        return self._embed(texts, timeout_seconds)

    def _embed(self, texts: list[str], timeout_seconds: float) -> list[list[float]]:
        try:
            response = self._client.models.embed_content(
                model=self._model,
                # One Content for each text. Plain strings would be merged into one vector.
                contents=[types.Content(parts=[types.Part(text=text)]) for text in texts],
                config=types.EmbedContentConfig(
                    output_dimensionality=self._dimension,
                    http_options=types.HttpOptions(
                        timeout=int(timeout_seconds * 1000),
                        retry_options=types.HttpRetryOptions(attempts=1),
                    ),
                ),
            )
        except errors.APIError as error:
            raise translate_error(error) from None
        except Exception as error:
            raise LLMUnavailable(type(error).__name__) from None
        vectors = [item.values or [] for item in response.embeddings or []]
        if [len(vector) for vector in vectors] != [self._dimension] * len(texts):
            raise LLMUnavailable("unexpected number or size of embeddings")
        return vectors
