from django.conf import settings

from .base import BaseLLMProvider, LLMNotConfigured


def get_provider() -> BaseLLMProvider:
    """Builds the provider named in the settings."""
    if not (settings.LLM_API_KEY and settings.LLM_MODEL):
        raise LLMNotConfigured("LLM_API_KEY or LLM_MODEL is not set")
    if settings.LLM_PROVIDER == "gemini":
        # Imported here because the SDK is slow to load and the rest of the app does not need it.
        from .gemini_provider import GeminiProvider

        return GeminiProvider(
            api_key=settings.LLM_API_KEY,
            model=settings.LLM_MODEL,
            timeout_seconds=settings.LLM_TIMEOUT_SECONDS,
        )
    raise LLMNotConfigured(f"Unknown LLM_PROVIDER {settings.LLM_PROVIDER!r}")
