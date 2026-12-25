from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.db import OperationalError
from django.test import TestCase
from django.urls import reverse
from rest_framework.permissions import IsAuthenticated
from rest_framework.settings import api_settings


class StatusTests(TestCase):
    def test_reports_database_health(self) -> None:
        response = self.client.get(reverse("status"))
        self.assertEqual(response.json(), {"status": "ok", "database": "ok"})

    def test_reports_database_failure(self) -> None:
        with patch("config.views.connection.cursor", side_effect=OperationalError):
            response = self.client.get(reverse("status"))
        self.assertEqual(response.status_code, 503)


class DefaultsTests(TestCase):
    def test_endpoints_are_private_by_default(self) -> None:
        self.assertEqual(api_settings.DEFAULT_PERMISSION_CLASSES, [IsAuthenticated])


class AdminTests(TestCase):
    def test_superuser_can_manage_accounts_in_admin(self) -> None:
        admin = get_user_model().objects.create_superuser("Admin@Example.com", "x")
        self.assertEqual(admin.email, "admin@example.com")
        self.client.force_login(admin)
        for name, args in (("changelist", []), ("add", []), ("change", [admin.pk])):
            url = reverse(f"admin:accounts_user_{name}", args=args)
            self.assertEqual(self.client.get(url).status_code, 200)
