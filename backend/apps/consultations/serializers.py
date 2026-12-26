from datetime import date, timedelta

from django.db import IntegrityError, transaction
from django.utils import timezone
from django.utils.translation import gettext as _
from rest_framework import serializers

from apps.doctors.models import Doctor
from apps.doctors.serializers import DoctorSerializer

from .models import Consultation, consent_version


class ConsultationSerializer(serializers.ModelSerializer):
    doctor = DoctorSerializer(read_only=True)
    doctor_id = serializers.PrimaryKeyRelatedField(
        queryset=Doctor.objects.all(), source="doctor", write_only=True
    )
    consent = serializers.BooleanField(write_only=True)

    class Meta:
        model = Consultation
        fields = [
            "id",
            "doctor",
            "doctor_id",
            "message",
            "preferred_date",
            "consent",
            "request_status",
            "created_at",
        ]
        read_only_fields = ["id", "request_status", "created_at"]

    def validate_consent(self, value: bool) -> bool:
        if not value:
            raise serializers.ValidationError(_("You need to agree before sending a request."))
        return value

    def validate_preferred_date(self, value: date | None) -> date | None:
        # One day of slack accepts "today" for users who are behind UTC.
        if value and value < timezone.now().date() - timedelta(days=1):
            raise serializers.ValidationError(_("This date is in the past."))
        return value

    def create(self, validated_data: dict) -> Consultation:
        validated_data.pop("consent")
        try:
            with transaction.atomic():
                return Consultation.objects.create(
                    **validated_data, consent_version=consent_version()
                )
        except IntegrityError as error:
            raise serializers.ValidationError(
                {"detail": _("You already have an open request for this doctor.")}
            ) from error


class ReceivedRequestSerializer(serializers.ModelSerializer):
    """A consultation request as its sender agreed to show it to the doctor and administrators."""

    user_email = serializers.EmailField(source="user.email", read_only=True)
    doctor_name = serializers.CharField(source="doctor.name", read_only=True)
    specialty_name = serializers.CharField(source="doctor.specialty.name", read_only=True)
    facility = serializers.CharField(source="doctor.facility", read_only=True)

    class Meta:
        model = Consultation
        fields = [
            "id",
            "user_email",
            "doctor_name",
            "specialty_name",
            "facility",
            "message",
            "preferred_date",
            "request_status",
            "created_at",
        ]
        read_only_fields = fields


class AnswerSerializer(serializers.Serializer):
    request_status = serializers.ChoiceField(
        choices=[
            Consultation.Status.CONFIRMED,
            Consultation.Status.DECLINED,
            Consultation.Status.COMPLETED,
        ]
    )


class RequestFilterSerializer(serializers.Serializer):
    status = serializers.ChoiceField(
        choices=Consultation.Status.choices, required=False, allow_blank=True
    )
