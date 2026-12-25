from rest_framework.routers import SimpleRouter

from .views import ConsultationViewSet

router = SimpleRouter()
router.register("consultations", ConsultationViewSet, basename="consultations")

urlpatterns = router.urls
