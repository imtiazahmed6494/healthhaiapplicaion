"""Finds passages in approved documents."""
from dataclasses import dataclass
from datetime import date

from django.conf import settings
from django.db.models import QuerySet
from pgvector.django import CosineDistance

from apps.knowledge.models import EMBEDDING_DIMENSION, KnowledgeChunk, KnowledgeDocument

from .embeddings import get_embedder

QUERY_SECONDS = 5


@dataclass(frozen=True)
class Passage:
    chunk_id: int
    text: str
    title: str
    source_name: str
    source_url: str
    page: int | None
    section: str
    publication_date: date | None


def searchable_documents() -> QuerySet[KnowledgeDocument]:
    """The only definition of what the assistant may read."""
    return KnowledgeDocument.objects.filter(
        review_status=KnowledgeDocument.ReviewStatus.APPROVED,
        processing_status=KnowledgeDocument.ProcessingStatus.COMPLETED,
        embedding_model=settings.EMBEDDING_MODEL,
    )


def search(query: str) -> list[Passage]:
    """The closest passages, best first. Raises LLMError if the query cannot be embedded.

    There is always a closest passage, so the caller must judge whether it answers the query.
    """
    vector = get_embedder(EMBEDDING_DIMENSION).embed_query(query, QUERY_SECONDS)
    chunks = (
        KnowledgeChunk.objects.filter(document__in=searchable_documents())
        .select_related("document")
        .order_by(CosineDistance("embedding", vector), "pk")[: settings.RAG_TOP_K]
    )
    return [
        Passage(
            chunk_id=chunk.pk,
            text=chunk.chunk_text,
            title=chunk.document.title,
            source_name=chunk.document.source_name,
            source_url=chunk.document.source_url,
            page=chunk.metadata.get("page"),
            section=chunk.metadata.get("section", ""),
            publication_date=chunk.document.publication_date,
        )
        for chunk in chunks
    ]
