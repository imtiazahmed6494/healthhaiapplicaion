from django.core.files.uploadedfile import UploadedFile
from django.core.validators import URLValidator
from django.utils.translation import gettext_lazy as _
from rest_framework import serializers

from ai_engine.rag import extraction
from apps.common.validators import validate_not_future

from . import services
from .models import KnowledgeChunk, KnowledgeDocument

MAX_FILE_BYTES = 10 * 1024 * 1024
MAX_TEXT_LENGTH = 500_000

EXTRACTION_MESSAGES = {
    "unreadable": _("This PDF cannot be read. It may be damaged."),
    "encrypted": _("This PDF is protected with a password."),
    "too_long": _("This document is too long. Split it into smaller ones."),
    "no_text": _("No text was found. If this is a scan, paste the text instead."),
    "not_text": _("Choose a PDF file or a text file saved as UTF-8."),
}


class DocumentSerializer(serializers.ModelSerializer):
    processing_status = serializers.SerializerMethodField()
    passages = serializers.IntegerField(source="chunk_count", read_only=True)

    class Meta:
        model = KnowledgeDocument
        fields = [
            "id",
            "title",
            "source_name",
            "source_url",
            "category",
            "language",
            "publication_date",
            "review_status",
            "review_date",
            "processing_status",
            "processing_error",
            "passages",
            "created_at",
        ]
        read_only_fields = ["review_status", "review_date", "processing_error"]
        extra_kwargs = {
            "publication_date": {"validators": [validate_not_future]},
            # Shown to users as a link.
            "source_url": {"validators": [URLValidator(schemes=["https", "http"])]},
        }

    def get_processing_status(self, document: KnowledgeDocument) -> str:
        """After a change of the embedding model, a finished document needs preparing again."""
        status = document.processing_status
        if status == services.Processing.COMPLETED and not services.is_prepared(document):
            return services.Processing.PENDING
        return status


class NewDocumentSerializer(DocumentSerializer):
    """Takes the content as a file or as pasted text. Only the text is stored."""

    file = serializers.FileField(write_only=True, required=False)
    text = serializers.CharField(
        write_only=True, required=False, allow_blank=True, max_length=MAX_TEXT_LENGTH
    )

    class Meta(DocumentSerializer.Meta):
        fields = [*DocumentSerializer.Meta.fields, "file", "text"]

    def validate_file(self, upload: UploadedFile) -> UploadedFile:
        if upload.size > MAX_FILE_BYTES:
            message = _("The file is larger than {limit} MB.")
            raise serializers.ValidationError(message.format(limit=MAX_FILE_BYTES // 1024**2))
        return upload

    def validate(self, attrs: dict) -> dict:
        upload, text = attrs.pop("file", None), attrs.pop("text", "")
        if bool(upload) == bool(text):
            raise serializers.ValidationError(
                {"text": _("Choose a file or paste the text, but not both.")}
            )
        try:
            attrs["pages"] = _read(upload) if upload else extraction.from_text(text)
        except extraction.ExtractionError as error:
            raise _refused(error, "file" if upload else "text") from error
        self.content_field = "file" if upload else "text"
        return attrs

    def create(self, validated_data: dict) -> KnowledgeDocument:
        try:
            return services.add_document(**validated_data)
        except services.DuplicateDocument as error:
            raise serializers.ValidationError(
                {self.content_field: _("A document with the same text already exists.")}
            ) from error
        except extraction.ExtractionError as error:
            raise _refused(error, self.content_field) from error


def _read(upload: UploadedFile) -> list[extraction.Page]:
    """The content decides the type. The file's name and declared type can be anything."""
    content = upload.read()
    if content.startswith(b"%PDF-"):
        return extraction.from_pdf(content)
    return extraction.from_text_file(content)


def _refused(error: extraction.ExtractionError, field: str) -> serializers.ValidationError:
    return serializers.ValidationError({field: EXTRACTION_MESSAGES[error.code]})


class ChunkSerializer(serializers.ModelSerializer):
    class Meta:
        model = KnowledgeChunk
        fields = ["id", "chunk_text", "metadata"]


class DocumentFilterSerializer(serializers.Serializer):
    search = serializers.CharField(required=False, allow_blank=True, max_length=100)
    status = serializers.ChoiceField(
        KnowledgeDocument.ReviewStatus.choices, required=False, allow_blank=True
    )


class ReviewSerializer(serializers.Serializer):
    status = serializers.ChoiceField(
        [services.Review.APPROVED.value, services.Review.REJECTED.value]
    )
