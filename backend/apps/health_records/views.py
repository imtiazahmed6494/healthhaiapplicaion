from apps.common.api import HealthRecordViewSet

from .models import Allergy, Medication, MedicalHistory
from .serializers import AllergySerializer, MedicalHistorySerializer, MedicationSerializer


class MedicalHistoryViewSet(HealthRecordViewSet):
    queryset = MedicalHistory.objects.all()
    serializer_class = MedicalHistorySerializer


class AllergyViewSet(HealthRecordViewSet):
    queryset = Allergy.objects.all()
    serializer_class = AllergySerializer


class MedicationViewSet(HealthRecordViewSet):
    queryset = Medication.objects.all()
    serializer_class = MedicationSerializer
