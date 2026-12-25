from django.db.models import QuerySet
from rest_framework import serializers, viewsets

from .models import SourceType, VerificationStatus

RECORD_FIELDS = ["id", "source_type", "verification_status", "created_at", "updated_at"]


class HealthRecordSerializer(serializers.ModelSerializer):
    """Base serializer. Clients can read provenance but never set it.

    Subclasses must list RECORD_FIELDS in both `fields` and `read_only_fields`.
    """

    def update(self, instance, validated_data: dict):
        # An edit by the user replaces whatever a clinician or report said before.
        validated_data["source_type"] = SourceType.USER
        validated_data["verification_status"] = VerificationStatus.UNVERIFIED
        return super().update(instance, validated_data)


class HealthRecordViewSet(viewsets.ModelViewSet):
    """CRUD limited to the signed-in user's own records.

    Another user's record is a 404, so its existence is not revealed.
    """

    http_method_names = ["get", "post", "patch", "delete", "head", "options"]

    def get_queryset(self) -> QuerySet:
        return super().get_queryset().filter(user=self.request.user)

    def perform_create(self, serializer: serializers.ModelSerializer) -> None:
        serializer.save(user=self.request.user)
