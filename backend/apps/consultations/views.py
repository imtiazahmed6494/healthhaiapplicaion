from django.db.models import QuerySet
from django.utils import timezone
from django.utils.translation import gettext as _
from rest_framework import mixins, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.request import Request
from rest_framework.response import Response

from .models import CONSENT_TEXT, Consultation
from .serializers import ConsultationSerializer


class ConsultationViewSet(
    mixins.CreateModelMixin,
    mixins.RetrieveModelMixin,
    mixins.ListModelMixin,
    viewsets.GenericViewSet,
):
    """The signed-in user's own requests. Administrators answer them in apps.administration."""

    queryset = Consultation.objects.select_related("doctor__specialty")
    serializer_class = ConsultationSerializer

    def get_queryset(self) -> QuerySet[Consultation]:
        return super().get_queryset().filter(user=self.request.user)

    def perform_create(self, serializer: ConsultationSerializer) -> None:
        serializer.save(user=self.request.user)

    @action(detail=False)
    def consent(self, request: Request) -> Response:
        """The text a user agrees to. Served here so the wording matches the stored version."""
        return Response({"text": CONSENT_TEXT})

    @action(detail=True, methods=["post"])
    def cancel(self, request: Request, pk: str) -> Response:
        consultation = self.get_object()
        # A single conditional update, so it cannot overwrite an administrator's answer.
        cancelled = Consultation.objects.filter(
            pk=consultation.pk, request_status__in=Consultation.CANCELLABLE
        ).update(request_status=Consultation.Status.CANCELLED, updated_at=timezone.now())
        if not cancelled:
            raise ValidationError({"detail": _("This request can no longer be cancelled.")})
        consultation.refresh_from_db()
        return Response(self.get_serializer(consultation).data)
