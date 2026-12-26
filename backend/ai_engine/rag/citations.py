"""Connects what the model cites to the passages it was really given."""
import re
from typing import Any

from .retrieval import Passage

EXCERPT_LENGTH = 700

_LINK = re.compile(r"(?:https?://|www\.)\S+")
# [S1], [S1, S2] and close variants.
_MARKER = re.compile(r"[ \t]*[\[【]\s*S\d+(?:\s*(?:[,;]|and)?\s*S\d+)*\s*[\]】]", re.IGNORECASE)
# Numbers are added only here, so a number written by the model has no source behind it.
_NUMBER = re.compile(r"[ \t]*\[\d+(?:\s*[,;–-]\s*\d+)*\]")


class Citations:
    """The passages given to the model for one message, each with a source ID."""

    def __init__(self) -> None:
        self._ids: dict[int, str] = {}  # by chunk, so a passage found twice keeps its ID
        self._passages: dict[str, Passage] = {}

    def add(self, passages: list[Passage]) -> list[dict[str, Any]]:
        """Gives each passage an ID and returns what the model may read."""
        result = []
        for passage in passages:
            source_id = self._ids.setdefault(passage.chunk_id, f"S{len(self._ids) + 1}")
            self._passages[source_id] = passage
            result.append(
                {
                    "source_id": source_id,
                    "title": passage.title,
                    "source": passage.source_name,
                    **({"section": passage.section} if passage.section else {}),
                    "text": _LINK.sub("", passage.text),
                }
            )
        return result

    def verify(self, text: str) -> tuple[str, list[dict[str, Any]]]:
        """Replaces valid source IDs with numbers and removes all others.

        Returns the text and the cited sources. Titles and links come from the database, never
        from the model. This proves that a source was retrieved, not that it supports the
        sentence: the user can read the passage to judge that.
        """
        numbers: dict[str, int] = {}

        def replace(match: re.Match) -> str:
            cited = dict.fromkeys(f"S{int(n)}" for n in re.findall(r"\d+", match[0]))
            known = [source_id for source_id in cited if source_id in self._passages]
            for source_id in known:
                numbers.setdefault(source_id, len(numbers) + 1)
            return "".join(f" [{numbers[source_id]}]" for source_id in known)

        text = _MARKER.sub(replace, strip_numbers(text)).strip()
        return text, [
            _for_user(number, self._passages[source_id]) for source_id, number in numbers.items()
        ]


def strip_numbers(text: str) -> str:
    """Removes citation numbers such as [1]."""
    return _NUMBER.sub("", text)


def _for_user(number: int, passage: Passage) -> dict[str, Any]:
    excerpt = passage.text
    if len(excerpt) > EXCERPT_LENGTH:
        excerpt = f"{excerpt[:EXCERPT_LENGTH].rsplit(maxsplit=1)[0]}…"
    return {
        "number": number,
        "title": passage.title,
        "source_name": passage.source_name,
        "url": passage.source_url,
        "page": passage.page,
        "section": passage.section,
        "publication_date": passage.publication_date and passage.publication_date.isoformat(),
        "excerpt": excerpt,
    }
