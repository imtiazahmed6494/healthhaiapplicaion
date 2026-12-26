"""What the public site depends on: another site for the frontend, and a proxy in front."""
from io import StringIO
from unittest.mock import patch

from django.core.cache import cache
from django.core.management import call_command
from django.db import connection
from django.test import TestCase, override_settings
from django.urls import reverse
from rest_framework.test import APITestCase
from rest_framework.throttling import ScopedRateThrottle

from apps.accounts.models import User

EMAIL = "synthetic.user@example.com"
PASSWORD = "correct-Horse-battery-9"
SITE = "https://site.example"


@override_settings(CROSS_SITE_SESSIONS=True)
class CrossSiteSessionTests(APITestCase):
    def setUp(self) -> None:
        cache.clear()
        User.objects.create_user(EMAIL, PASSWORD)

    def post(self, name: str, **body):
        return self.client.post(reverse(name), body, format="json")

    def test_session_works_without_cookies(self) -> None:
        login = self.post("auth-login", email=EMAIL, password=PASSWORD)
        self.assertFalse(login.cookies)
        token = login.data["refresh"]
        refreshed = self.post("auth-refresh", refresh=token)
        self.assertEqual(refreshed.status_code, 200)
        self.assertNotIn("refresh", refreshed.data)
        self.assertEqual(self.post("auth-logout", refresh=token).status_code, 204)
        self.assertEqual(self.post("auth-refresh", refresh=token).status_code, 401)

    def test_refresh_needs_a_valid_token(self) -> None:
        for body in ({}, {"refresh": "garbage"}, {"refresh": 5}, {"refresh": ["x"]}):
            with self.subTest(body=body):
                self.assertEqual(self.post("auth-refresh", **body).status_code, 401)
        response = self.client.post(reverse("auth-refresh"), ["x"], format="json")
        self.assertEqual(response.status_code, 401)


@override_settings(CORS_ALLOWED_ORIGINS=[SITE])
class CorsTests(TestCase):
    def preflight(self, origin: str):
        return self.client.options(
            reverse("auth-login"),
            headers={
                "Origin": origin,
                "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "authorization,content-type",
            },
        )

    def test_only_the_frontend_may_read_answers(self) -> None:
        allowed = self.preflight(SITE)
        self.assertEqual(allowed["Access-Control-Allow-Origin"], SITE)
        self.assertNotIn("Access-Control-Allow-Credentials", allowed)
        self.assertNotIn("Access-Control-Allow-Origin", self.preflight("https://evil.example"))


class ClientAddressTests(APITestCase):
    def codes(self, **headers) -> list[int]:
        cache.clear()
        body = {"email": EMAIL, "password": "wrong"}
        with patch.object(ScopedRateThrottle, "THROTTLE_RATES", {"credentials": "1/min"}):
            return [
                self.client.post(
                    reverse("auth-login"),
                    body,
                    format="json",
                    **{name: value.format(n=n) for name, value in headers.items()},
                ).status_code
                for n in range(2)
            ]

    @override_settings(CLIENT_IP_HEADER="HTTP_CF_CONNECTING_IP")
    def test_limits_follow_the_proxy_header_and_not_a_faked_one(self) -> None:
        faked = self.codes(HTTP_X_FORWARDED_FOR="10.0.0.{n}", HTTP_CF_CONNECTING_IP="203.0.113.1")
        self.assertEqual(faked, [401, 429])
        self.assertEqual(self.codes(HTTP_CF_CONNECTING_IP="203.0.113.{n}"), [401, 401])

    def test_the_header_means_nothing_without_a_proxy(self) -> None:
        self.assertEqual(self.codes(HTTP_CF_CONNECTING_IP="203.0.113.{n}"), [401, 429])


class PrepareHostingTests(TestCase):
    def test_closes_the_data_api(self) -> None:
        def can_read(table: str) -> bool:
            cursor.execute("SELECT has_table_privilege('anon', %s, 'SELECT')", [table])
            return cursor.fetchone()[0]

        with connection.cursor() as cursor:
            cursor.execute("SELECT 1 FROM pg_roles WHERE rolname = 'anon'")
            if cursor.fetchone() is None:
                cursor.execute("CREATE ROLE anon")  # rolled back with the test
            cursor.execute("GRANT ALL ON ALL TABLES IN SCHEMA public TO anon")
            cursor.execute("ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon")
            self.assertTrue(can_read("accounts_user"))
            call_command("prepare_hosting", stdout=StringIO())
            self.assertFalse(can_read("accounts_user"))
            cursor.execute("CREATE TABLE added_later (id int)")
            self.assertFalse(can_read("added_later"))
