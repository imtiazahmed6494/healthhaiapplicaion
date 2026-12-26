from django.utils.translation import gettext as _
from rest_framework import serializers
from rest_framework.exceptions import ValidationError
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from ai_engine.memory import records

from . import ai_memory


class AiMemorySerializer(serializers.Serializer):
    enabled = serializers.BooleanField()
    policy_version = serializers.CharField(required=False)


class AiMemoryView(APIView):
    """Whether the assistant may read the user's records, and how many there are to read."""

    def get(self, request: Request) -> Response:
        return self._state()

    def put(self, request: Request) -> Response:
        body = AiMemorySerializer(data=request.data)
        body.is_valid(raise_exception=True)
        enabled = body.validated_data["enabled"]
        # Turning it off always works. Turning it on needs the text that is valid now.
        if enabled and body.validated_data.get("policy_version") != ai_memory.shown_version():
            raise ValidationError(
                {"detail": _("The text has changed. Reload the page and read it again.")}
            )
        ai_memory.save(request.user, enabled)
        return self._state()

    def _state(self) -> Response:
        user = self.request.user
        return Response(
            {
                "enabled": ai_memory.is_allowed(user),
                "text": ai_memory.TEXT,
                "policy_version": ai_memory.shown_version(),
                "records": records.count(user),
            }
        )
