"""Adding medical documents and preparing them for search."""
import hashlib
import logging
import time

from django.conf import settings
from django.db import transaction
from django.utils import timezone

from ai_engine.llm.base import LLMError, LLMNotConfigured, LLMRateLimited
from ai_engine.rag import chunking
from ai_engine.rag.embeddings import get_embedder
from ai_engine.rag.extraction import ExtractionError, Page

from .models import EMBEDDING_DIMENSION, KnowledgeChunk, KnowledgeDocument

logger = logging.getLogger(__name__)

MAX_CHUNKS = 200  # for each document
BATCH_SIZE = 20
BATCH_SECONDS = 30
TOTAL_SECONDS = 120  # for one attempt. The next one continues with the rest

Processing = KnowledgeDocument.ProcessingStatus
Review = KnowledgeDocument.ReviewStatus


class DuplicateDocument(Exception):
    pass


@transaction.atomic
def add_document(pages: list[Page], **details) -> KnowledgeDocument:
    """Stores a document and its passages. It cannot be searched yet."""
    checksum = hashlib.sha256("\n".join(page.text for page in pages).encode()).hexdigest()
    if KnowledgeDocument.objects.filter(checksum=checksum).exists():
        raise DuplicateDocument
    chunks = chunking.split(pages, settings.RAG_CHUNK_WORDS, settings.RAG_CHUNK_OVERLAP_WORDS)
    if len(chunks) > MAX_CHUNKS:
        raise ExtractionError("too_long")
    document = KnowledgeDocument.objects.create(checksum=checksum, **details)
    KnowledgeChunk.objects.bulk_create(
        KnowledgeChunk(
            document=document, chunk_index=index, chunk_text=chunk.text, metadata=chunk.metadata
        )
        for index, chunk in enumerate(chunks)
    )
    return document


def is_prepared(document: KnowledgeDocument) -> bool:
    return (
        document.processing_status == Processing.COMPLETED
        and document.embedding_model == settings.EMBEDDING_MODEL
    )


def prepare(document: KnowledgeDocument) -> None:
    """Gets the embeddings that are still missing. A failure is stored on the document.

    Finished batches are kept, so that trying again after a rate limit gets further.
    """
    if document.embedding_model != settings.EMBEDDING_MODEL:
        document.chunks.update(embedding=None)
        document.embedding_model = settings.EMBEDDING_MODEL
        document.processing_status = Processing.PENDING
        document.save(update_fields=["embedding_model", "processing_status", "updated_at"])
    try:
        _embed_missing(document)
    except LLMError as error:
        logger.warning("Preparing a document failed: %s: %s", type(error).__name__, error)
        document.processing_status = Processing.FAILED
        document.processing_error = _code(error)
    else:
        document.processing_status = Processing.COMPLETED
        document.processing_error = ""
    document.save(update_fields=["processing_status", "processing_error", "updated_at"])


def _embed_missing(document: KnowledgeDocument) -> None:
    missing = list(document.chunks.filter(embedding=None))
    if not missing:
        return
    embedder = get_embedder(EMBEDDING_DIMENSION)
    deadline = time.monotonic() + TOTAL_SECONDS
    for start in range(0, len(missing), BATCH_SIZE):
        remaining = deadline - time.monotonic()
        if remaining <= 0:
            raise LLMError("time limit reached")
        batch = missing[start : start + BATCH_SIZE]
        texts = [
            f"{chunk.metadata.get('section', '')}\n{chunk.chunk_text}".strip() for chunk in batch
        ]
        vectors = embedder.embed_passages(document.title, texts, min(BATCH_SECONDS, remaining))
        for chunk, vector in zip(batch, vectors, strict=True):
            chunk.embedding = vector
        KnowledgeChunk.objects.bulk_update(batch, ["embedding"])


def _code(error: LLMError) -> str:
    if isinstance(error, LLMNotConfigured):
        return "not_configured"
    return "rate_limited" if isinstance(error, LLMRateLimited) else "unavailable"


def changed(document: KnowledgeDocument, *, title_changed: bool) -> None:
    """Sends an edited document back to review. The title is part of every embedding."""
    document.review_status = Review.PENDING
    document.review_date = None
    if title_changed:
        document.embedding_model = ""  # prepare() then starts again
        document.processing_status = Processing.PENDING
    document.save()


def review(document: KnowledgeDocument, status: str) -> None:
    document.review_status = status
    document.review_date = timezone.localdate() if status == Review.APPROVED else None
    document.save(update_fields=["review_status", "review_date", "updated_at"])
