"""Shared medical documents. They hold no user data and are separate from health records."""
from django.db import models
from pgvector.django import VectorField

from apps.common.models import TimeStampedModel
from apps.profiles.models import Language

# Part of the database column. Changing it needs a migration and new embeddings.
EMBEDDING_DIMENSION = 768


class KnowledgeDocument(TimeStampedModel):
    class ReviewStatus(models.TextChoices):
        PENDING = "pending", "Waiting for review"
        APPROVED = "approved", "Approved"
        REJECTED = "rejected", "Rejected"

    class ProcessingStatus(models.TextChoices):
        PENDING = "pending", "Not prepared yet"
        COMPLETED = "completed", "Prepared"
        FAILED = "failed", "Preparation failed"

    title = models.CharField(max_length=300)
    source_name = models.CharField(max_length=200)
    source_url = models.URLField(max_length=500)
    category = models.CharField(max_length=100, blank=True)
    language = models.CharField(max_length=2, choices=Language.choices, default=Language.ENGLISH)
    publication_date = models.DateField(null=True, blank=True)
    review_status = models.CharField(
        max_length=10, choices=ReviewStatus.choices, default=ReviewStatus.PENDING
    )
    review_date = models.DateField(null=True, blank=True)  # when an administrator approved it
    processing_status = models.CharField(
        max_length=10, choices=ProcessingStatus.choices, default=ProcessingStatus.PENDING
    )
    processing_error = models.CharField(max_length=20, blank=True)  # a code, see services.py
    # Vectors of different models cannot be compared.
    embedding_model = models.CharField(max_length=100, blank=True)
    checksum = models.CharField(max_length=64, unique=True)  # of the text, to refuse duplicates

    class Meta:
        db_table = "knowledge_documents"
        ordering = ["-created_at", "id"]

    def __str__(self) -> str:
        return self.title


class KnowledgeChunk(models.Model):
    """A passage of a document: the unit that is searched and cited."""

    document = models.ForeignKey(KnowledgeDocument, models.CASCADE, related_name="chunks")
    chunk_index = models.PositiveIntegerField()
    chunk_text = models.TextField()
    embedding = VectorField(dimensions=EMBEDDING_DIMENSION, null=True)
    metadata = models.JSONField(default=dict)  # page, last_page and section, where known
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "knowledge_chunks"
        ordering = ["document", "chunk_index"]
        constraints = [
            models.UniqueConstraint(fields=["document", "chunk_index"], name="unique_chunk_index")
        ]

    def __str__(self) -> str:
        return f"{self.document_id}, {self.chunk_index}"
