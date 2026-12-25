"""Counts a user's own incidents. It describes records and draws no medical conclusion."""
from datetime import date

from django.db.models import Count
from django.db.models.functions import Lower, TruncMonth

from apps.accounts.models import User

from .models import HealthIncident, IncidentSymptom

MONTHS = 12
TOP_SYMPTOMS = 5


def months_ending(last_day: date) -> list[date]:
    """The first day of each of the last MONTHS months, oldest first."""
    index = last_day.year * 12 + last_day.month - 1
    return [
        date(month // 12, month % 12 + 1, 1) for month in range(index - MONTHS + 1, index + 1)
    ]


def trends_for(user: User, last_day: date) -> dict:
    months = months_ending(last_day)
    incidents = HealthIncident.objects.filter(
        user=user, incident_date__gte=months[0], incident_date__lte=last_day
    )
    counts = dict(
        incidents.order_by()
        .annotate(month=TruncMonth("incident_date"))
        .values_list("month")
        .annotate(Count("id"))
    )
    symptoms = (
        IncidentSymptom.objects.filter(incident__in=incidents.order_by())
        .order_by()
        .values(name=Lower("symptom_name"))
        # An incident counts once, even if it lists the same symptom twice.
        .annotate(count=Count("incident", distinct=True))
        .order_by("-count", "name")[:TOP_SYMPTOMS]
    )
    return {
        "months": [{"month": month, "count": counts.get(month, 0)} for month in months],
        "symptoms": list(symptoms),
    }
