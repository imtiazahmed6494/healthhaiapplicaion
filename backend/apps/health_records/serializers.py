from rest_framework import serializers

from apps.common.api import RECORD_FIELDS, HealthRecordSerializer

from .models import Allergy, Medication, MedicalHistory


class MedicalHistorySerializer(HealthRecordSerializer):
    class Meta:
        model = MedicalHistory
        fields = ["condition_name", "description", "diagnosed_date", *RECORD_FIELDS]
        read_only_fields = RECORD_FIELDS


class AllergySerializer(HealthRecordSerializer):
    class Meta:
        model = Allergy
        fields = ["allergen", "reaction_description", "severity", *RECORD_FIELDS]
        read_only_fields = RECORD_FIELDS


class MedicationSerializer(HealthRecordSerializer):
    class Meta:
        model = Medication
        fields = [
            "medication_name",
            "strength",
            "frequency",
            "start_date",
            "end_date",
            "status",
            *RECORD_FIELDS,
        ]
        read_only_fields = RECORD_FIELDS

    def validate(self, attrs: dict) -> dict:
        # A PATCH may send only one of the two dates.
        start = attrs.get("start_date", getattr(self.instance, "start_date", None))
        end = attrs.get("end_date", getattr(self.instance, "end_date", None))
        if start and end and end < start:
            raise serializers.ValidationError(
                {"end_date": "The end date is before the start date."}
            )
        return attrs
