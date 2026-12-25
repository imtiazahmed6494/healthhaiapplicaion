from datetime import date

from django.utils import timezone
from django.utils.translation import gettext as _
from rest_framework import serializers
from rest_framework.generics import GenericAPIView
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.api import OwnedViewSet

from .models import HealthIncident
from .serializers import HealthIncidentSerializer
from .timeline import present, timeline_for
from .trends import trends_for


class HealthIncidentViewSet(OwnedViewSet):
    queryset = HealthIncident.objects.prefetch_related("symptoms")
    serializer_class = HealthIncidentSerializer


class TimelineView(GenericAPIView):
    """The signed-in user's incidents, diagnoses, medication dates and reports, newest first."""

    def get(self, request: Request) -> Response:
        page = self.paginate_queryset(timeline_for(request.user))
        return self.get_paginated_response(present(page))


class TrendFilterSerializer(serializers.Serializer):
    """`until` is the user's own current date, which can differ from the server's."""

    until = serializers.DateField(required=False)

    def validate_until(self, value: date) -> date:
        if value.year < 1900:
            raise serializers.ValidationError(_("This date is too early."))
        return value


class TrendsView(APIView):
    """Incidents per month and the most frequent symptoms, over twelve months."""

    def get(self, request: Request) -> Response:
        filters = TrendFilterSerializer(data=request.query_params)
        filters.is_valid(raise_exception=True)
        until = filters.validated_data.get("until", timezone.now().date())
        return Response(trends_for(request.user, until))
