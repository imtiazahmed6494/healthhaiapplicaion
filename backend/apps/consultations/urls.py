from rest_framework.routers import SimpleRouter

from .views import ConsultationViewSet, DoctorRequestViewSet

router = SimpleRouter()
router.register("consultations", ConsultationViewSet, basename="consultations")
router.register("doctor/consultations", DoctorRequestViewSet, basename="doctor-consultations")

urlpatterns = router.urls
