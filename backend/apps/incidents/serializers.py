from django.db import transaction
from rest_framework import serializers

from apps.common.api import RECORD_FIELDS, HealthRecordSerializer

from .models import HealthIncident, IncidentSymptom

MAX_SYMPTOMS = 20


class IncidentSymptomSerializer(serializers.ModelSerializer):
    class Meta:
        model = IncidentSymptom
        fields = ["symptom_name", "onset_description", "user_reported_severity"]


class HealthIncidentSerializer(HealthRecordSerializer):
    """Symptoms are written as a whole list. Leaving them out of a PATCH keeps them."""

    symptoms = IncidentSymptomSerializer(many=True, required=False, max_length=MAX_SYMPTOMS)

    class Meta:
        model = HealthIncident
        fields = [
            "incident_date",
            "description",
            "duration",
            "user_reported_severity",
            "symptoms",
            *RECORD_FIELDS,
        ]
        read_only_fields = RECORD_FIELDS

    @transaction.atomic
    def create(self, validated_data: dict) -> HealthIncident:
        symptoms = validated_data.pop("symptoms", [])
        incident = super().create(validated_data)
        self._add_symptoms(incident, symptoms)
        return incident

    @transaction.atomic
    def update(self, instance: HealthIncident, validated_data: dict) -> HealthIncident:
        symptoms = validated_data.pop("symptoms", None)
        # Locking the incident keeps two simultaneous edits from mixing their symptoms.
        HealthIncident.objects.select_for_update().get(pk=instance.pk)
        incident = super().update(instance, validated_data)
        if symptoms is not None:
            incident.symptoms.all().delete()
            self._add_symptoms(incident, symptoms)
        return incident

    @staticmethod
    def _add_symptoms(incident: HealthIncident, symptoms: list[dict]) -> None:
        IncidentSymptom.objects.bulk_create(
            IncidentSymptom(incident=incident, position=position, **symptom)
            for position, symptom in enumerate(symptoms)
        )
        # Drop the prefetched list so the response shows what was just saved.
        getattr(incident, "_prefetched_objects_cache", {}).pop("symptoms", None)
