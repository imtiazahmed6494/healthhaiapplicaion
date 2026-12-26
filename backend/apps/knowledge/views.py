"""Managing medical documents. For staff accounts only."""
from django.contrib.admin.models import ADDITION, CHANGE, DELETION
from django.db import transaction
from django.db.models import Count, QuerySet
from django.utils.translation import gettext as _
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.parsers import JSONParser, MultiPartParser
from rest_framework.permissions import IsAdminUser
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.throttling import BaseThrottle

from apps.administration.activity import record

from . import services
from .models import KnowledgeDocument
from .serializers import (
    ChunkSerializer,
    DocumentFilterSerializer,
    DocumentSerializer,
    NewDocumentSerializer,
    ReviewSerializer,
)


class DocumentViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAdminUser]
    parser_classes = [JSONParser, MultiPartParser]
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]
    queryset = KnowledgeDocument.objects.annotate(chunk_count=Count("chunks")).order_by(
        "-created_at", "id"
    )

    def get_serializer_class(self) -> type[DocumentSerializer]:
        return NewDocumentSerializer if self.action == "create" else DocumentSerializer

    def get_throttles(self) -> list[BaseThrottle]:
        self.throttle_scope = "uploads" if self.action in ("create", "prepare") else None
        return super().get_throttles()

    def filter_queryset(self, queryset: QuerySet) -> QuerySet:
        if self.action != "list":
            return queryset
        filters = DocumentFilterSerializer(data=self.request.query_params)
        filters.is_valid(raise_exception=True)
        if search := filters.validated_data.get("search"):
            queryset = queryset.filter(title__icontains=search)
        if status := filters.validated_data.get("status"):
            queryset = queryset.filter(review_status=status)
        return queryset

    def create(self, request: Request, *args, **kwargs) -> Response:
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        with transaction.atomic():
            document = serializer.save()
            record(request.user, ADDITION, document)
        # Outside the transaction, because it waits for another service. The document is
        # kept if this fails, and can be prepared again.
        services.prepare(document)
        return self._answer(document, 201)

    def partial_update(self, request: Request, *args, **kwargs) -> Response:
        document = self.get_object()
        old_title = document.title
        serializer = self.get_serializer(document, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        with transaction.atomic():
            document = serializer.save()
            services.changed(document, title_changed=document.title != old_title)
            record(request.user, CHANGE, document)
        if document.title != old_title:
            services.prepare(document)
        return self._answer(document)

    def perform_destroy(self, instance: KnowledgeDocument) -> None:
        with transaction.atomic():
            record(self.request.user, DELETION, instance)
            instance.delete()

    @action(detail=True)
    def passages(self, request: Request, pk: str) -> Response:
        """The extracted text, which an administrator reads before approving it."""
        return Response(ChunkSerializer(self.get_object().chunks.defer("embedding"), many=True).data)

    @action(detail=True, methods=["post"])
    def prepare(self, request: Request, pk: str) -> Response:
        document = self.get_object()
        services.prepare(document)
        return self._answer(document)

    @action(detail=True, methods=["post"])
    @transaction.atomic
    def review(self, request: Request, pk: str) -> Response:
        document = KnowledgeDocument.objects.select_for_update().get(pk=self.get_object().pk)
        serializer = ReviewSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        status = services.Review(serializer.validated_data["status"])
        if status == services.Review.APPROVED and not services.is_prepared(document):
            raise ValidationError({"detail": _("Prepare this document before you approve it.")})
        services.review(document, status)
        record(request.user, CHANGE, document, status.label)
        return self._answer(document)

    def _answer(self, document: KnowledgeDocument, status: int = 200) -> Response:
        return Response(DocumentSerializer(self.get_queryset().get(pk=document.pk)).data, status)

