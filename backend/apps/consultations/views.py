from django.db.models import QuerySet
from django.utils import timezone
from django.utils.translation import gettext as _
from rest_framework import mixins, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import BasePermission
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import CONSENT_TEXT, VERSIONS_FOR_DOCTORS, Consultation
from .serializers import (
    AnswerSerializer,
    ConsultationSerializer,
    ReceivedRequestSerializer,
    RequestFilterSerializer,
)
from .services import answer_request


class ConsultationViewSet(
    mixins.CreateModelMixin,
    mixins.RetrieveModelMixin,
    mixins.ListModelMixin,
    viewsets.GenericViewSet,
):
    """The signed-in user's own requests. Doctors answer them below, administrators in apps.administration."""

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


class IsDoctor(BasePermission):
    """Allows accounts that an administrator connected to a doctor in the directory."""

    def has_permission(self, request: Request, view: APIView) -> bool:
        # Anonymous visitors have no doctor either.
        return hasattr(request.user, "doctor")


class DoctorRequestViewSet(mixins.ListModelMixin, viewsets.GenericViewSet):
    """The requests sent to the signed-in doctor. It gives no access to health records."""

    permission_classes = [IsDoctor]
    serializer_class = ReceivedRequestSerializer
    queryset = Consultation.objects.select_related("user", "doctor__specialty")

    def get_queryset(self) -> QuerySet[Consultation]:
        return super().get_queryset().filter(
            doctor=self.request.user.doctor, consent_version__in=VERSIONS_FOR_DOCTORS
        )

    def filter_queryset(self, queryset: QuerySet[Consultation]) -> QuerySet[Consultation]:
        if self.action != "list":
            return queryset
        filters = RequestFilterSerializer(data=self.request.query_params)
        filters.is_valid(raise_exception=True)
        status = filters.validated_data.get("status")
        return queryset.filter(request_status=status) if status else queryset

    @action(detail=True, methods=["post"])
    def answer(self, request: Request, pk: str) -> Response:
        consultation = self.get_object()
        serializer = AnswerSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        answer_request(consultation, serializer.validated_data["request_status"])
        return Response(self.get_serializer(consultation).data)
