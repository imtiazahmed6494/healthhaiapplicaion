from django.core.files.uploadedfile import UploadedFile
from django.utils.translation import gettext as _
from rest_framework import serializers

from apps.common.api import RECORD_FIELDS, HealthRecordSerializer

from .files import MAX_FILE_BYTES, MAX_REPORTS_PER_USER, detect_type, safe_name
from .models import MedicalReport

FILE_FIELDS = ["file_name", "file_size", "content_type"]


class ReportSerializer(HealthRecordSerializer):
    """Everything except the file itself, which has its own endpoint."""

    class Meta:
        model = MedicalReport
        fields = ["title", "report_date", "notes", *FILE_FIELDS, *RECORD_FIELDS]
        read_only_fields = [*FILE_FIELDS, *RECORD_FIELDS]


class ReportUploadSerializer(ReportSerializer):
    file = serializers.FileField(write_only=True)

    class Meta(ReportSerializer.Meta):
        fields = [*ReportSerializer.Meta.fields, "file"]

    def validate_file(self, upload: UploadedFile) -> UploadedFile:
        if upload.size > MAX_FILE_BYTES:
            limit = MAX_FILE_BYTES // (1024 * 1024)
            raise serializers.ValidationError(
                _("The file is larger than {limit} MB.").format(limit=limit)
            )
        if detect_type(upload) is None:
            raise serializers.ValidationError(_("Choose a PDF, PNG or JPEG file."))
        return upload

    def validate(self, attrs: dict) -> dict:
        user = self.context["request"].user
        if MedicalReport.objects.filter(user=user).count() >= MAX_REPORTS_PER_USER:
            message = _("You can keep up to {limit} reports. Delete one first.")
            raise serializers.ValidationError(
                {"detail": message.format(limit=MAX_REPORTS_PER_USER)}
            )
        return attrs

    def create(self, validated_data: dict) -> MedicalReport:
        upload = validated_data["file"]
        kind = detect_type(upload)
        return super().create(
            {
                **validated_data,
                "file_name": safe_name(upload.name, kind),
                "file_size": upload.size,
                "content_type": kind.content_type,
            }
        )
