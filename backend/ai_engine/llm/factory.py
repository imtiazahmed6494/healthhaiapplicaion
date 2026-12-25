from django.conf import settings

from .base import BaseLLMProvider, LLMNotConfigured


def get_providers() -> list[BaseLLMProvider]:
    """The main model, then the optional fallback model for when the main one is busy."""
    main, fallback = settings.LLM_MODEL, settings.LLM_FALLBACK_MODEL
    models = [main, fallback] if fallback and fallback != main else [main]
    return [_build(model) for model in models]


def _build(model: str) -> BaseLLMProvider:
    if not (settings.LLM_API_KEY and model):
        raise LLMNotConfigured("LLM_API_KEY or LLM_MODEL is not set")
    if settings.LLM_PROVIDER == "gemini":
        # Imported here because the SDK is slow to load and the rest of the app does not need it.
        from .gemini_provider import GeminiProvider

        return GeminiProvider(api_key=settings.LLM_API_KEY, model=model)
    raise LLMNotConfigured(f"Unknown LLM_PROVIDER {settings.LLM_PROVIDER!r}")
