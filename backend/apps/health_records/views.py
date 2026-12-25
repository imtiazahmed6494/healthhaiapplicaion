from apps.common.api import OwnedViewSet

from .models import Allergy, Medication, MedicalHistory
from .serializers import AllergySerializer, MedicalHistorySerializer, MedicationSerializer


class MedicalHistoryViewSet(OwnedViewSet):
    queryset = MedicalHistory.objects.all()
    serializer_class = MedicalHistorySerializer


class AllergyViewSet(OwnedViewSet):
    queryset = Allergy.objects.all()
    serializer_class = AllergySerializer


class MedicationViewSet(OwnedViewSet):
    queryset = Medication.objects.all()
    serializer_class = MedicationSerializer
