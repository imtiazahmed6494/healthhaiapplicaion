from rest_framework.routers import SimpleRouter

from .views import ReminderViewSet

router = SimpleRouter()
router.register("reminders", ReminderViewSet, basename="reminders")

urlpatterns = router.urls
