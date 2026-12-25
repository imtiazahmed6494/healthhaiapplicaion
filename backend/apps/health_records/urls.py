from rest_framework.routers import SimpleRouter

from . import views

router = SimpleRouter()
router.register("history", views.MedicalHistoryViewSet, basename="history")
router.register("allergies", views.AllergyViewSet, basename="allergies")
router.register("medications", views.MedicationViewSet, basename="medications")

urlpatterns = router.urls
