from rest_framework import serializers

from apps.common.validators import validate_date_order

from .models import Reminder


class ReminderSerializer(serializers.ModelSerializer):
    time_of_day = serializers.TimeField(format="%H:%M")

    class Meta:
        model = Reminder
        fields = ["id", "title", "time_of_day", "start_date", "end_date"]

    def validate(self, attrs: dict) -> dict:
        validate_date_order(attrs, self.instance)
        return attrs


class ReminderFilterSerializer(serializers.Serializer):
    """Validates the query string of the reminder list."""

    on = serializers.DateField(required=False)
