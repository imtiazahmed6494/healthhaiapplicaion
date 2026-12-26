"""Provider-independent interface to an embedding model. Errors are those of llm/base.py."""
from abc import ABC, abstractmethod

from django.conf import settings

from ai_engine.llm.base import LLMNotConfigured


class BaseEmbedder(ABC):
    """Turns text into vectors of `dimension` numbers. Similar meanings get similar vectors."""

    @abstractmethod
    def embed_query(self, query: str, timeout_seconds: float) -> list[float]: ...

    @abstractmethod
    def embed_passages(
        self, title: str, passages: list[str], timeout_seconds: float
    ) -> list[list[float]]:
        """Returns one vector for each passage, in the same order."""


def get_embedder(dimension: int) -> BaseEmbedder:
    if not (settings.EMBEDDING_API_KEY and settings.EMBEDDING_MODEL):
        raise LLMNotConfigured("no API key or EMBEDDING_MODEL for embeddings")
    if settings.EMBEDDING_PROVIDER == "gemini":
        # Imported here because the SDK is slow to load.
        from .gemini_embedder import GeminiEmbedder

        return GeminiEmbedder(settings.EMBEDDING_API_KEY, settings.EMBEDDING_MODEL, dimension)
    raise LLMNotConfigured(f"Unknown EMBEDDING_PROVIDER {settings.EMBEDDING_PROVIDER!r}")
