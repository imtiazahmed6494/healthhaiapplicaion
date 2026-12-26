"""Splits a document into overlapping passages."""
import re
from dataclasses import dataclass, field
from typing import Any

from .extraction import Page

_HEADING = re.compile(r"#{1,6} +(.+)")
_SENTENCE_END = re.compile(r"[.!?।][\"')\]]*\s*$|\n\s*$")


@dataclass(frozen=True)
class Chunk:
    text: str
    metadata: dict[str, Any] = field(default_factory=dict)


@dataclass(frozen=True)
class _Word:
    text: str  # with the space after it
    page: int | None


def split(pages: list[Page], size: int, overlap: int) -> list[Chunk]:
    """Makes passages of at most `size` words that share `overlap` words with the next one.

    A passage ends at a sentence where possible, may continue on the next page, and never
    crosses a heading (a line that starts with #).
    """
    chunks = []
    for section, words in _sections(pages):
        start = 0
        while start < len(words):
            end = _end(words, start, size)
            chunks.append(_chunk(words[start:end], section))
            if end == len(words):
                break
            start = max(end - overlap, start + 1)
    return chunks


def _sections(pages: list[Page]) -> list[tuple[str, list[_Word]]]:
    sections: list[tuple[str, list[_Word]]] = [("", [])]
    for page in pages:
        for line in page.text.splitlines(keepends=True):
            if heading := _HEADING.fullmatch(line.strip()):
                sections.append((heading[1].strip(" #"), []))
            else:
                sections[-1][1].extend(
                    _Word(word, page.number) for word in re.findall(r"\S+\s*|^\s+", line)
                )
        if sections[-1][1] and not page.text.endswith("\n"):
            last = sections[-1][1][-1]
            sections[-1][1][-1] = _Word(f"{last.text.rstrip()} ", last.page)
    return [(name, words) for name, words in sections if "".join(w.text for w in words).strip()]


def _end(words: list[_Word], start: int, size: int) -> int:
    limit = start + size
    if limit >= len(words):
        return len(words)
    # Look back over the last quarter for the end of a sentence.
    for end in range(limit, limit - size // 4, -1):
        if _SENTENCE_END.search(words[end - 1].text):
            return end
    return limit


def _chunk(words: list[_Word], section: str) -> Chunk:
    metadata: dict[str, Any] = {}
    first, last = words[0].page, words[-1].page
    if first is not None:
        metadata["page"] = first
        if last != first:
            metadata["last_page"] = last
    if section:
        metadata["section"] = section[:200]
    return Chunk("".join(word.text for word in words).strip(), metadata)
