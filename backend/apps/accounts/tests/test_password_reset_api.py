import re
from unittest.mock import patch
from urllib.parse import parse_qs

from django.conf import settings
from django.core import mail
from django.test import override_settings
from django.urls import reverse
from rest_framework.throttling import ScopedRateThrottle

from apps.accounts.models import User

from .test_auth_api import EMAIL, PASSWORD, AuthTestCase

NEW_PASSWORD = "another-Horse-battery-7"


@override_settings(FRONTEND_URL="https://app.example")
class PasswordResetTests(AuthTestCase):
    def setUp(self) -> None:
        super().setUp()
        self.user = User.objects.create_user(EMAIL, PASSWORD)

    def ask(self, email: str = EMAIL):
        return self.client.post(reverse("auth-password-reset"), {"email": email}, format="json")

    def link_values(self) -> dict:
        self.ask()
        link = re.search(r"https://app\.example/reset-password#(\S+)", mail.outbox[-1].body)
        return {key: value[0] for key, value in parse_qs(link[1]).items()}

    def confirm(self, values: dict, password: str = NEW_PASSWORD):
        return self.client.post(
            reverse("auth-password-reset-confirm"),
            {**values, "new_password": password},
            format="json",
        )

    def test_link_sets_a_new_password_once_and_ends_sessions(self) -> None:
        self.login()
        values = self.link_values()
        self.assertEqual(mail.outbox[0].to, [EMAIL])
        self.assertEqual(self.confirm(values).status_code, 204)
        self.assertEqual(self.refresh().status_code, 401)
        self.assertEqual(self.login().status_code, 401)
        self.assertEqual(self.login(password=NEW_PASSWORD).status_code, 200)
        self.assertEqual(self.confirm(values, "yet-another-Pass-5").status_code, 400)

    def test_does_not_reveal_whether_an_account_exists(self) -> None:
        self.user.is_active = False
        self.user.save()
        for email in (EMAIL, "nobody@example.com"):
            response = self.ask(email)
            self.assertEqual((response.status_code, response.content), (204, b""))
        self.assertEqual(mail.outbox, [])

    def test_mail_failure_looks_the_same(self) -> None:
        with (
            patch("apps.accounts.password_reset.send_mail", side_effect=ConnectionError),
            self.assertLogs("apps.accounts.password_reset", "ERROR"),
        ):
            self.assertEqual(self.ask().status_code, 204)

    def test_rejects_bad_expired_or_foreign_links(self) -> None:
        values = self.link_values()
        User.objects.create_user("synthetic.b@example.com", PASSWORD)
        for changes in ({"token": "bad"}, {"uid": "bad"}, {"uid": "/w"}, {"uid": "AAAA"}):
            with self.subTest(changes=changes):
                response = self.confirm({**values, **changes})
                self.assertEqual(response.status_code, 400)
                self.assertIn("detail", response.data)
        with self.settings(PASSWORD_RESET_TIMEOUT=-1):
            self.assertEqual(self.confirm(values).status_code, 400)
        self.assertEqual(self.login().status_code, 200)

    def test_weak_password_keeps_the_link_usable(self) -> None:
        values = self.link_values()
        self.assertIn("new_password", self.confirm(values, "password123").data)
        self.assertEqual(self.confirm(values).status_code, 204)

    def test_requests_are_limited(self) -> None:
        with patch.object(ScopedRateThrottle, "THROTTLE_RATES", {"password_reset": "2/hour"}):
            self.assertEqual([self.ask().status_code for _ in range(3)], [204, 204, 429])

    def test_reset_lasts_one_hour(self) -> None:
        self.assertEqual(settings.PASSWORD_RESET_TIMEOUT, 3600)
