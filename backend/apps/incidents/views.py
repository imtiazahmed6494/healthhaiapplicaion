from rest_framework.generics import GenericAPIView
from rest_framework.request import Request
from rest_framework.response import Response

from apps.common.api import HealthRecordViewSet

from .models import HealthIncident
from .serializers import HealthIncidentSerializer
from .timeline import attach_symptoms, timeline_for


class HealthIncidentViewSet(HealthRecordViewSet):
    queryset = HealthIncident.objects.prefetch_related("symptoms")
    serializer_class = HealthIncidentSerializer


class TimelineView(GenericAPIView):
    """The signed-in user's incidents, diagnoses and medication dates, newest first."""

    def get(self, request: Request) -> Response:
        page = self.paginate_queryset(timeline_for(request.user))
        return self.get_paginated_response(attach_symptoms(page))
