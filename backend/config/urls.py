from django.conf import settings
from django.contrib import admin
from django.urls import include, path

from config.views import StatusView

urlpatterns = [
    path("api/status/", StatusView.as_view(), name="status"),
    path("api/auth/", include("apps.accounts.urls")),
    path("api/profile/", include("apps.profiles.urls")),
    path("api/health/", include("apps.health_records.urls")),
    path("api/health/", include("apps.incidents.urls")),
    path("api/health/", include("apps.reports.urls")),
    path("api/", include("apps.doctors.urls")),
    path("api/", include("apps.consultations.urls")),
    path("api/", include("apps.reminders.urls")),
    path("api/consents/", include("apps.consents.urls")),
    path("api/ai/", include("apps.conversations.urls")),
    path("api/admin/", include("apps.administration.urls")),
    path("api/admin/", include("apps.knowledge.urls")),
]

if settings.DJANGO_ADMIN_ENABLED:
    urlpatterns.append(path("admin/", admin.site.urls))
