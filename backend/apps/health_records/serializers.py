from apps.common.api import RECORD_FIELDS, HealthRecordSerializer
from apps.common.validators import validate_date_order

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
        validate_date_order(attrs, self.instance)
        return attrs
