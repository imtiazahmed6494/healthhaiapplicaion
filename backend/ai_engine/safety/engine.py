"""Deterministic warning-sign check. It runs before the LLM and never depends on it."""
import re
import tomllib
import unicodedata
from dataclasses import dataclass, field
from enum import StrEnum
from functools import cache
from pathlib import Path

RULES_FILE = Path(__file__).with_name("warning_signs.toml")


class Urgency(StrEnum):
    EMERGENCY = "emergency"
    # Not "safe": the rules only know the phrases they list.
    NONE_MATCHED = "none_matched"


class Level(StrEnum):
    EMERGENCY = "emergency"
    CRISIS = "crisis"


@dataclass(frozen=True)
class Rule:
    id: str
    level: Level
    label: dict[str, str]
    pattern: re.Pattern[str]


@dataclass(frozen=True)
class SafetyResult:
    urgency: Urgency
    warning_signs: list[str] = field(default_factory=list)  # rule ids
    message: str = ""


def _normalise(text: str) -> str:
    """Makes equal-looking text equal, such as the two encodings of the Bangla letter য়."""
    text = unicodedata.normalize("NFKC", text).lower().replace("’", "'").replace("‘", "'")
    # Zero-width joiners are common in typed Bangla and invisible to the reader.
    text = re.sub("[\u200b-\u200d\ufeff]", "", text)
    return re.sub(r"\s+", " ", text)


@cache
def _load() -> tuple[list[Rule], dict[str, dict[str, str]]]:
    data = tomllib.loads(RULES_FILE.read_text(encoding="utf-8"))
    rules = [
        Rule(
            id=rule["id"],
            level=Level(rule["level"]),
            label=rule["label"],
            pattern=re.compile("|".join(f"(?:{_nfkc(p)})" for p in rule["patterns"])),
        )
        for rule in data["rules"]
    ]
    return rules, data["messages"]


def _nfkc(pattern: str) -> str:
    return unicodedata.normalize("NFKC", pattern)


def reply_language(text: str, preferred: str) -> str:
    """Bangla for a message in Bangla letters, otherwise the user's preference."""
    return "bn" if re.search("[\u0980-\u09ff]", text) else preferred


def check_message(text: str, language: str = "en") -> SafetyResult:
    """Looks for warning signs in one message and returns fixed guidance if there are any."""
    rules, messages = _load()
    normalised = _normalise(text)
    matched = [rule for rule in rules if rule.pattern.search(normalised)]
    if not matched:
        return SafetyResult(Urgency.NONE_MATCHED)
    guidance = []
    for level in (Level.CRISIS, Level.EMERGENCY):
        signs = [rule.label[language] for rule in matched if rule.level == level]
        if signs:
            guidance.append(messages[level][language].strip().format(signs=", ".join(signs)))
    return SafetyResult(
        Urgency.EMERGENCY, [rule.id for rule in matched], "\n\n".join(guidance)
    )
