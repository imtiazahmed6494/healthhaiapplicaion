from django.db.models import Q, QuerySet

from apps.common.api import OwnedViewSet

from .models import Reminder
from .serializers import ReminderFilterSerializer, ReminderSerializer


class ReminderViewSet(OwnedViewSet):
    """Reminders. `?on=2026-01-31` lists only those that apply on that day."""

    queryset = Reminder.objects.all()
    serializer_class = ReminderSerializer

    def get_queryset(self) -> QuerySet[Reminder]:
        reminders = super().get_queryset()
        filters = ReminderFilterSerializer(data=self.request.query_params)
        filters.is_valid(raise_exception=True)
        day = filters.validated_data.get("on")
        if day:
            reminders = reminders.filter(
                Q(end_date__isnull=True) | Q(end_date__gte=day), start_date__lte=day
            )
        return reminders
