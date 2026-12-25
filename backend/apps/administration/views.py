"""The admin dashboard's API. Every view here is for staff accounts only.

Nothing here reads profiles, health records, reports or reminders. Keep it that way:
the project's privacy rules give administrators no access to health data.
"""
from django.contrib.admin.models import ADDITION, CHANGE, DELETION
from django.db import transaction
from django.db.models import ProtectedError, QuerySet
from django.utils import timezone
from django.utils.translation import gettext_lazy as _
from rest_framework import mixins, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAdminUser
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.serializers import Serializer
from rest_framework.views import APIView

from apps.accounts.models import User
from apps.accounts.sessions import revoke_all_sessions
from apps.consultations.models import Consultation
from apps.doctors.models import Doctor, Specialty
from apps.doctors.services import search_doctors

from .activity import record
from .overview import overview
from .serializers import (
    AccountFilterSerializer,
    AccountSerializer,
    AnswerSerializer,
    DirectoryDoctorSerializer,
    DirectorySearchSerializer,
    DirectorySpecialtySerializer,
    RequestFilterSerializer,
    RequestSerializer,
)

Status = Consultation.Status

# The statuses a request may have before each answer.
ANSWERS_FROM = {
    Status.CONFIRMED: [Status.REQUESTED],
    Status.DECLINED: [Status.REQUESTED, Status.CONFIRMED],
    Status.COMPLETED: [Status.CONFIRMED],
}


class OverviewView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request: Request) -> Response:
        return Response(overview())


class AccountViewSet(mixins.ListModelMixin, viewsets.GenericViewSet):
    """Lists accounts, and blocks or restores ordinary ones."""

    permission_classes = [IsAdminUser]
    serializer_class = AccountSerializer
    queryset = User.objects.order_by("-date_joined", "id")

    def filter_queryset(self, queryset: QuerySet[User]) -> QuerySet[User]:
        if self.action != "list":
            return queryset
        filters = AccountFilterSerializer(data=self.request.query_params)
        filters.is_valid(raise_exception=True)
        search = filters.validated_data.get("search")
        status = filters.validated_data.get("status")
        if search:
            queryset = queryset.filter(email__icontains=search)
        if status:
            queryset = queryset.filter(is_active=status == "active")
        return queryset

    @transaction.atomic
    def partial_update(self, request: Request, pk: str) -> Response:
        user = self.get_object()
        if user.is_staff:
            # Also stops administrators from locking themselves out.
            raise ValidationError({"detail": _("Administrator accounts cannot be changed here.")})
        serializer = self.get_serializer(user, data=request.data)
        serializer.is_valid(raise_exception=True)
        user.is_active = serializer.validated_data["is_active"]
        user.save(update_fields=["is_active"])
        if not user.is_active:
            revoke_all_sessions(user)
        record(request.user, CHANGE, user, "Activated" if user.is_active else "Deactivated")
        return Response(serializer.data)


class RequestViewSet(mixins.ListModelMixin, viewsets.GenericViewSet):
    """Lists consultation requests and answers them. A request itself cannot be edited."""

    permission_classes = [IsAdminUser]
    serializer_class = RequestSerializer
    queryset = Consultation.objects.select_related("user", "doctor__specialty")

    def filter_queryset(self, queryset: QuerySet[Consultation]) -> QuerySet[Consultation]:
        if self.action != "list":
            return queryset
        filters = RequestFilterSerializer(data=self.request.query_params)
        filters.is_valid(raise_exception=True)
        status = filters.validated_data.get("status")
        return queryset.filter(request_status=status) if status else queryset

    @action(detail=True, methods=["post"])
    @transaction.atomic
    def answer(self, request: Request, pk: str) -> Response:
        consultation = self.get_object()
        serializer = AnswerSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        answer = Status(serializer.validated_data["request_status"])
        # A single conditional update, so it cannot overwrite a cancellation by the user.
        answered = Consultation.objects.filter(
            pk=consultation.pk, request_status__in=ANSWERS_FROM[answer]
        ).update(request_status=answer, updated_at=timezone.now())
        if not answered:
            raise ValidationError(
                {"detail": _("This request has changed. Reload the page to see its current status.")}
            )
        record(request.user, CHANGE, consultation, answer.label)
        consultation.refresh_from_db()
        return Response(self.get_serializer(consultation).data)


class DirectoryViewSet(viewsets.ModelViewSet):
    """Base for directory entries: records each change and explains a refused delete."""

    permission_classes = [IsAdminUser]
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]
    in_use_message = ""

    @transaction.atomic
    def perform_create(self, serializer: Serializer) -> None:
        record(self.request.user, ADDITION, serializer.save())

    @transaction.atomic
    def perform_update(self, serializer: Serializer) -> None:
        record(self.request.user, CHANGE, serializer.save())

    def perform_destroy(self, instance: Doctor | Specialty) -> None:
        try:
            with transaction.atomic():
                record(self.request.user, DELETION, instance)
                instance.delete()
        except ProtectedError as error:
            raise ValidationError({"detail": self.in_use_message}) from error


class DoctorViewSet(DirectoryViewSet):
    serializer_class = DirectoryDoctorSerializer
    queryset = Doctor.objects.select_related("specialty")
    in_use_message = _("This doctor has consultation requests, so the entry cannot be deleted.")

    def filter_queryset(self, queryset: QuerySet[Doctor]) -> QuerySet[Doctor]:
        if self.action != "list":
            return queryset
        filters = DirectorySearchSerializer(data=self.request.query_params)
        filters.is_valid(raise_exception=True)
        return search_doctors(**filters.validated_data)


class SpecialtyViewSet(DirectoryViewSet):
    serializer_class = DirectorySpecialtySerializer
    queryset = Specialty.objects.all()
    in_use_message = _("Doctors are listed under this specialty, so it cannot be deleted.")
