from datetime import date, timedelta

from django.core.exceptions import ValidationError
from django.utils import timezone


def validate_not_future(value: date) -> None:
    # The server runs in UTC. One day of slack accepts "today" for users who are
    # ahead of UTC, such as Bangladesh between midnight and 6 AM.
    if value > timezone.now().date() + timedelta(days=1):
        raise ValidationError("This date is in the future.")
