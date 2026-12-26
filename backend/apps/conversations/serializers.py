from rest_framework import serializers

from apps.common.validators import validate_not_future
from apps.profiles.models import Language

from .models import Conversation, Message

MAX_MESSAGE_LENGTH = 2000


class ChatRequestSerializer(serializers.Serializer):
    conversation_id = serializers.UUIDField(required=False, allow_null=True)
    message = serializers.CharField(max_length=MAX_MESSAGE_LENGTH)
    language = serializers.ChoiceField(Language.choices, required=False)
    # True cannot override a consent that is off.
    use_personal_memory = serializers.BooleanField(default=True)


class MessageSerializer(serializers.ModelSerializer):
    """A message with the parts of its metadata that the interface needs."""

    urgency = serializers.SerializerMethodField()
    tools_used = serializers.SerializerMethodField()
    incident_proposal = serializers.SerializerMethodField()
    incident_saved = serializers.SerializerMethodField()
    personal_context_used = serializers.SerializerMethodField()
    personal_context = serializers.SerializerMethodField()
    # Filled from Phase 5 (medical sources).
    sources = serializers.SerializerMethodField()

    class Meta:
        model = Message
        fields = [
            "id",
            "role",
            "content",
            "created_at",
            "feedback",
            "urgency",
            "tools_used",
            "incident_proposal",
            "incident_saved",
            "personal_context_used",
            "personal_context",
            "sources",
        ]

    def get_urgency(self, message: Message) -> str | None:
        return message.metadata.get("urgency")

    def get_tools_used(self, message: Message) -> list[str]:
        return message.metadata.get("tools_used", [])

    def get_incident_proposal(self, message: Message) -> dict | None:
        return message.metadata.get("incident_proposal")

    def get_incident_saved(self, message: Message) -> bool:
        return "incident_saved_at" in message.metadata

    def get_personal_context_used(self, message: Message) -> bool:
        return message.metadata.get("personal_context_used", False)

    def get_personal_context(self, message: Message) -> list[dict]:
        return message.metadata.get("personal_context", [])

    def get_sources(self, message: Message) -> list:
        return []


class ConversationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Conversation
        fields = ["id", "title", "created_at", "updated_at"]


class ConversationDetailSerializer(ConversationSerializer):
    messages = MessageSerializer(many=True)

    class Meta(ConversationSerializer.Meta):
        fields = [*ConversationSerializer.Meta.fields, "messages"]


class FeedbackSerializer(serializers.Serializer):
    message_id = serializers.UUIDField()
    feedback = serializers.ChoiceField(Message.Feedback.choices, allow_blank=True)


class SaveIncidentSerializer(serializers.Serializer):
    incident_date = serializers.DateField(validators=[validate_not_future])
