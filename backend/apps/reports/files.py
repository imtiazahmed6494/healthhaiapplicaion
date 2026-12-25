"""Rules for uploaded report files."""
from pathlib import PurePath
from typing import NamedTuple

from django.core.files.uploadedfile import UploadedFile

MAX_FILE_BYTES = 10 * 1024 * 1024
MAX_REPORTS_PER_USER = 100


class FileType(NamedTuple):
    content_type: str
    extension: str
    signature: bytes


FILE_TYPES = (
    FileType("application/pdf", ".pdf", b"%PDF-"),
    FileType("image/png", ".png", b"\x89PNG\r\n\x1a\n"),
    FileType("image/jpeg", ".jpg", b"\xff\xd8\xff"),
)


def detect_type(upload: UploadedFile) -> FileType | None:
    """Reads the first bytes. The file's name and declared type can be anything."""
    upload.seek(0)
    start = upload.read(16)
    upload.seek(0)
    return next((kind for kind in FILE_TYPES if start.startswith(kind.signature)), None)


def safe_name(name: str, kind: FileType) -> str:
    """Keeps the user's file name, but with the extension that matches the content."""
    return f"{PurePath(name).stem[:150] or 'report'}{kind.extension}"
