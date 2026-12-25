from django.urls import path
from rest_framework.routers import SimpleRouter

from .views import HealthIncidentViewSet, TimelineView, TrendsView

router = SimpleRouter()
router.register("incidents", HealthIncidentViewSet, basename="incidents")

urlpatterns = [
    path("timeline/", TimelineView.as_view(), name="timeline"),
    path("trends/", TrendsView.as_view(), name="trends"),
    *router.urls,
]
