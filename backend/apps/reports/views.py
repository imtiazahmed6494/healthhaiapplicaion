from django.http import FileResponse
from rest_framework.decorators import action
from rest_framework.exceptions import NotFound
from rest_framework.parsers import JSONParser, MultiPartParser
from rest_framework.request import Request
from rest_framework.throttling import BaseThrottle

from apps.common.api import OwnedViewSet

from .models import MedicalReport
from .serializers import ReportSerializer, ReportUploadSerializer


class ReportViewSet(OwnedViewSet):
    queryset = MedicalReport.objects.all()
    parser_classes = [JSONParser, MultiPartParser]

    def get_serializer_class(self) -> type[ReportSerializer]:
        return ReportUploadSerializer if self.action == "create" else ReportSerializer

    def get_throttles(self) -> list[BaseThrottle]:
        self.throttle_scope = "uploads" if self.action == "create" else None
        return super().get_throttles()

    @action(detail=True)
    def file(self, request: Request, pk: str) -> FileResponse:
        """Streams the file to its owner. Files have no public address."""
        report = self.get_object()
        try:
            content = report.file.open("rb")
        except FileNotFoundError as error:
            raise NotFound("The file is missing from storage.") from error
        return FileResponse(
            content,
            as_attachment=True,
            filename=report.file_name,
            content_type=report.content_type,
            headers={"Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff"},
        )
