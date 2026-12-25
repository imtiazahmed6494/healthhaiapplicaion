from datetime import date, timedelta

from django.core.exceptions import ValidationError
from django.db.models import Model
from django.utils import timezone
from django.utils.translation import gettext as _
from rest_framework import serializers


def validate_not_future(value: date) -> None:
    # The server runs in UTC. One day of slack accepts "today" for users who are
    # ahead of UTC, such as Bangladesh between midnight and 6 AM.
    if value > timezone.now().date() + timedelta(days=1):
        raise ValidationError(_("This date is in the future."))


def validate_date_order(attrs: dict, instance: Model | None) -> None:
    """Checks start_date and end_date together. A PATCH may send only one of them."""
    start = attrs.get("start_date", getattr(instance, "start_date", None))
    end = attrs.get("end_date", getattr(instance, "end_date", None))
    if start and end and end < start:
        raise serializers.ValidationError(
            {"end_date": _("The end date is before the start date.")}
        )
