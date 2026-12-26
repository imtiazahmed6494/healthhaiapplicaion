import logging

from django.db.models import QuerySet
from django.shortcuts import get_object_or_404
from django.utils.translation import gettext as _
from rest_framework import mixins, status, viewsets
from rest_framework.exceptions import APIException, ValidationError
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from ai_engine.llm.base import LLMError, LLMNotConfigured, LLMRateLimited
from ai_engine.safety.engine import Urgency, check_message, reply_language
from apps.profiles.models import Language, UserProfile

from . import services
from .models import Conversation, Message
from .serializers import (
    ChatRequestSerializer,
    ConversationDetailSerializer,
    ConversationSerializer,
    FeedbackSerializer,
    MessageSerializer,
    SaveIncidentSerializer,
)

logger = logging.getLogger(__name__)


class AssistantUnavailable(APIException):
    """Tells the interface why there is no answer, without provider details."""

    status_code = status.HTTP_503_SERVICE_UNAVAILABLE

    def __init__(self, code: str, detail: str) -> None:
        super().__init__({"code": code, "detail": detail})


def _own_reply(request: Request, message_id: str) -> Message:
    """An assistant message in one of the user's own conversations, or a 404."""
    return get_object_or_404(
        Message,
        pk=message_id,
        role=Message.Role.ASSISTANT,
        conversation__user=request.user,
    )


class ChatView(APIView):
    """Sends one message. Warning signs are answered first, without the AI."""

    throttle_scope = "ai_chat"

    def get_throttles(self) -> list:
        # Applied later, so that a rate limit never hides emergency guidance.
        return []

    def post(self, request: Request) -> Response:
        body = ChatRequestSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        text = body.validated_data["message"]
        language = reply_language(
            text, body.validated_data.get("language") or self._preferred_language()
        )
        conversation = None
        if body.validated_data.get("conversation_id"):
            conversation = get_object_or_404(
                Conversation, pk=body.validated_data["conversation_id"], user=request.user
            )

        safety = check_message(text, language)
        if safety.urgency == Urgency.EMERGENCY:
            reply = services.save_guidance(request.user, conversation, text, safety)
        else:
            self._check_limits(conversation)
            reply = self._ask(
                conversation, text, language, body.validated_data["use_personal_memory"]
            )
        return Response(
            {
                "conversation_id": reply.conversation_id,
                "reply": MessageSerializer(reply).data,
            }
        )

    def _preferred_language(self) -> str:
        profile = UserProfile.objects.filter(user=self.request.user).first()
        return profile.preferred_language if profile else Language.ENGLISH

    def _check_limits(self, conversation: Conversation | None) -> None:
        throttle = ScopedRateThrottle()
        if not throttle.allow_request(self.request, self):
            self.throttled(self.request, throttle.wait())
        if conversation and conversation.messages.count() >= services.MAX_MESSAGES:
            raise ValidationError({"detail": _("This chat is full. Start a new one.")})

    def _ask(
        self, conversation: Conversation | None, text: str, language: str, use_memory: bool
    ) -> Message:
        try:
            return services.ask_assistant(
                self.request.user, conversation, text, language, use_memory
            )
        except LLMError as error:
            logger.warning("AI request failed: %s: %s", type(error).__name__, error)
            if isinstance(error, LLMNotConfigured):
                raise AssistantUnavailable(
                    "not_configured", _("The AI assistant is not set up on this server.")
                ) from None
            if isinstance(error, LLMRateLimited):
                raise AssistantUnavailable(
                    "busy", _("The AI service has reached its limit for now. Try again later.")
                ) from None
            raise AssistantUnavailable(
                "unavailable",
                _("The AI service is too busy to answer right now. Try again in a few minutes."),
            ) from None


class ConversationViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.DestroyModelMixin,
    viewsets.GenericViewSet,
):
    """The user's own chats. Deleting one removes all of its messages."""

    queryset = Conversation.objects.all()

    def get_queryset(self) -> QuerySet[Conversation]:
        conversations = super().get_queryset().filter(user=self.request.user)
        if self.action == "retrieve":
            conversations = conversations.prefetch_related("messages")
        return conversations

    def get_serializer_class(self) -> type[ConversationSerializer]:
        return ConversationDetailSerializer if self.action == "retrieve" else ConversationSerializer


class FeedbackView(APIView):
    """Marks a reply as helpful or not. An empty value removes the mark."""

    def post(self, request: Request) -> Response:
        body = FeedbackSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        message = _own_reply(request, body.validated_data["message_id"])
        message.feedback = body.validated_data["feedback"]
        message.save(update_fields=["feedback", "updated_at"])
        return Response(MessageSerializer(message).data)


class SaveIncidentView(APIView):
    """The user's confirmation. It saves what they saw, so the client sends only the date."""

    def post(self, request: Request, message_id: str) -> Response:
        message = _own_reply(request, message_id)
        if not message.metadata.get("incident_proposal"):
            raise ValidationError({"detail": _("This message has nothing to save.")})
        body = SaveIncidentSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        try:
            incident = services.save_proposed_incident(
                message, body.validated_data["incident_date"]
            )
        except services.IncidentAlreadySaved:
            raise ValidationError({"detail": _("This is already in your records.")}) from None
        return Response({"incident_id": incident.pk}, status=status.HTTP_201_CREATED)
