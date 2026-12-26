"""Totals for the admin dashboard. It never reads or counts health records."""
from datetime import date, timedelta

from django.db.models import Count, QuerySet
from django.db.models.functions import TruncMonth
from django.utils import timezone

from apps.accounts.models import User
from apps.common.dates import months_ending
from apps.consultations.models import Consultation
from apps.doctors.models import Doctor

from .activity import recent_activity

SIGN_UP_MONTHS = 6


def count_by(queryset: QuerySet, field: str, choices: list[str]) -> dict[str, int]:
    counts = dict(queryset.order_by().values_list(field).annotate(Count("pk")))
    return {choice: counts.get(choice, 0) for choice in choices}


def sign_ups(last_day: date) -> list[dict]:
    months = months_ending(last_day, SIGN_UP_MONTHS)
    counts = dict(
        User.objects.filter(date_joined__date__gte=months[0])
        .order_by()
        .annotate(month=TruncMonth("date_joined"))
        .values_list("month")
        .annotate(Count("pk"))
    )
    by_month = {moment.date(): count for moment, count in counts.items()}
    return [{"month": month, "count": by_month.get(month, 0)} for month in months]


def overview() -> dict:
    now = timezone.now()
    users = User.objects.all()
    return {
        "users": {
            "total": users.count(),
            "inactive": users.filter(is_active=False, awaiting_approval=False).count(),
            "awaiting_approval": users.filter(awaiting_approval=True).count(),
            "new_this_week": users.filter(date_joined__gte=now - timedelta(days=7)).count(),
        },
        "doctors": count_by(Doctor.objects.all(), "verification_status", Doctor.Status.values),
        "consultations": count_by(
            Consultation.objects.all(), "request_status", Consultation.Status.values
        ),
        "sign_ups": sign_ups(now.date()),
        "activity": recent_activity(),
    }
