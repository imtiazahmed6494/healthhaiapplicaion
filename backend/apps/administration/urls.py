from django.urls import path
from rest_framework.routers import SimpleRouter

from . import views

router = SimpleRouter()
router.register("users", views.AccountViewSet, basename="admin-users")
router.register("consultations", views.RequestViewSet, basename="admin-consultations")
router.register("doctors", views.DoctorViewSet, basename="admin-doctors")
router.register("specialties", views.SpecialtyViewSet, basename="admin-specialties")

urlpatterns = [
    path("overview/", views.OverviewView.as_view(), name="admin-overview"),
    *router.urls,
]
