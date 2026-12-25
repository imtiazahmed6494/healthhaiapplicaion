from django.conf import settings
from django.db import models

from apps.common.models import TimeStampedModel


class Reminder(TimeStampedModel):
    """A daily note to self, shown on the dashboard. The time is the user's local time."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="reminders"
    )
    title = models.CharField(max_length=200)
    time_of_day = models.TimeField()
    start_date = models.DateField()
    end_date = models.DateField(null=True, blank=True)

    class Meta:
        ordering = ["time_of_day", "title", "id"]
        indexes = [models.Index(fields=["user", "time_of_day"])]
