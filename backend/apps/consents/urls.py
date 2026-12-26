from django.urls import path

from .views import AiMemoryView

urlpatterns = [path("ai-memory/", AiMemoryView.as_view(), name="ai-memory")]
