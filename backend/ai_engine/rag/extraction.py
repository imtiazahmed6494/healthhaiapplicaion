"""Reads the text of a document. The result is untrusted until an administrator approves it."""
import io
import logging
import re
import unicodedata
from dataclasses import dataclass

from pypdf import PdfReader

MAX_PAGES = 300

# Below this, a PDF page set is most likely a scan with only page numbers as text.
MIN_LETTERS = 50

# pypdf reports every oddity of a file.
logging.getLogger("pypdf").setLevel(logging.ERROR)


class ExtractionError(Exception):
    """`code` is one of: unreadable, encrypted, too_long, no_text, not_text."""

    def __init__(self, code: str) -> None:
        super().__init__(code)
        self.code = code


@dataclass(frozen=True)
class Page:
    text: str
    number: int | None = None  # None for text without pages


def from_pdf(content: bytes) -> list[Page]:
    try:
        reader = PdfReader(io.BytesIO(content))
        if reader.is_encrypted and not reader.decrypt(""):
            raise ExtractionError("encrypted")
        if len(reader.pages) > MAX_PAGES:
            raise ExtractionError("too_long")
        pages = [
            Page(clean(page.extract_text(), wrapped=True), number)
            for number, page in enumerate(reader.pages, start=1)
        ]
    except ExtractionError:
        raise
    except Exception as error:  # a damaged file can fail in many ways inside pypdf
        raise ExtractionError("unreadable") from error
    return _require_text(pages)


def from_text_file(content: bytes) -> list[Page]:
    try:
        return from_text(content.decode("utf-8-sig"))
    except UnicodeDecodeError as error:
        raise ExtractionError("not_text") from error


def from_text(text: str) -> list[Page]:
    return _require_text([Page(clean(text))])


def clean(text: str, *, wrapped: bool = False) -> str:
    """Normalises characters and spaces. `wrapped` joins the short lines of a PDF."""
    text = unicodedata.normalize("NFC", text).replace("\r\n", "\n").replace("\u00ad", "")
    # Control characters, which PostgreSQL partly refuses. Joiners matter in Bangla and stay.
    text = "".join(c for c in text if c == "\n" or unicodedata.category(c) not in ("Cc", "Cs"))
    text = re.sub(r"[^\S\n]+", " ", text)
    text = re.sub(r" ?\n ?", "\n", text)
    if wrapped:
        text = re.sub(r"(?<=[a-z])-\n(?=[a-z])", "", text)
        text = re.sub(r"(?<![\n.:!?।])\n(?=[^\n•\-–*\d])", " ", text)
    return re.sub(r"\n{3,}", "\n\n", text).strip()


def _require_text(pages: list[Page]) -> list[Page]:
    if sum(c.isalpha() for page in pages for c in page.text) < MIN_LETTERS:
        raise ExtractionError("no_text")
    return pages
