from django.urls import path
from rest_framework.routers import SimpleRouter

from . import database, views

router = SimpleRouter()
router.register("users", views.AccountViewSet, basename="admin-users")
router.register("consultations", views.RequestViewSet, basename="admin-consultations")
router.register("doctors", views.DoctorViewSet, basename="admin-doctors")
router.register("specialties", views.SpecialtyViewSet, basename="admin-specialties")

ROW_ACTIONS = {"get": "retrieve", "patch": "partial_update", "delete": "destroy"}

urlpatterns = [
    path("overview/", views.OverviewView.as_view(), name="admin-overview"),
    path("database/", database.DatabaseView.as_view(), name="admin-database"),
    path(
        "database/<str:table>/",
        database.RowViewSet.as_view({"get": "list", "post": "create"}),
        name="admin-rows",
    ),
    path(
        "database/<str:table>/<uuid:pk>/",
        database.RowViewSet.as_view(ROW_ACTIONS),
        name="admin-row",
    ),
    # Specialties are numbered.
    path("database/<str:table>/<int:pk>/", database.RowViewSet.as_view(ROW_ACTIONS)),
    *router.urls,
]
