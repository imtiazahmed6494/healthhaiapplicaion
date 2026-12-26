"""Consent for the assistant to read the user's own health records."""
from django.utils.translation import get_language
from django.utils.translation import gettext_lazy as _

from apps.accounts.models import User

from .models import UserConsent

# Change the version whenever TEXT changes. Everyone is then asked again.
VERSION = "2026-12-26.1"
TEXT = _(
    "When my question needs it, the assistant may read my age, blood group, conditions, "
    "allergies, medicines and incidents. What it reads is sent to an outside AI service "
    "(Google Gemini) together with my messages. On Google's free plan, people at Google may read "
    "it. Answers that use my records stay in my chats until I delete them. I can turn this off "
    "at any time."
)


def shown_version() -> str:
    """The version of the text in the current language. A translation is a text of its own."""
    language = get_language()
    return f"{VERSION}-bn" if language == "bn" else VERSION


def get(user: User) -> UserConsent | None:
    return UserConsent.objects.filter(
        user=user, consent_type=UserConsent.Type.AI_MEMORY
    ).first()


def is_allowed(user: User) -> bool:
    """True only for an enabled consent to the current text."""
    consent = get(user)
    return bool(
        consent and consent.enabled and consent.policy_version in (VERSION, f"{VERSION}-bn")
    )


def save(user: User, enabled: bool) -> None:
    UserConsent.objects.update_or_create(
        user=user,
        consent_type=UserConsent.Type.AI_MEMORY,
        defaults={"enabled": enabled, "policy_version": shown_version()},
    )
