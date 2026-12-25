from django.urls import path
from rest_framework.routers import SimpleRouter

from .views import ChatView, ConversationViewSet, FeedbackView, SaveIncidentView

router = SimpleRouter()
router.register("conversations", ConversationViewSet, basename="conversations")

urlpatterns = [
    path("chat/", ChatView.as_view(), name="ai-chat"),
    path("feedback/", FeedbackView.as_view(), name="ai-feedback"),
    path(
        "messages/<uuid:message_id>/save-incident/",
        SaveIncidentView.as_view(),
        name="ai-save-incident",
    ),
    *router.urls,
]
