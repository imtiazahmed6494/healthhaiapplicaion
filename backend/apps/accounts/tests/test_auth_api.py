from datetime import timedelta
from unittest.mock import patch

from django.conf import settings
from django.core.cache import cache
from django.urls import reverse
from rest_framework.test import APITestCase
from rest_framework.throttling import ScopedRateThrottle
from rest_framework_simplejwt.tokens import AccessToken, RefreshToken

from apps.accounts.models import User

EMAIL = "synthetic.user@example.com"
PASSWORD = "correct-Horse-battery-9"


class AuthTestCase(APITestCase):
    def setUp(self) -> None:
        cache.clear()  # throttle counters live in the cache

    def register(self, email: str = EMAIL, password: str = PASSWORD, **extra):
        return self.client.post(
            reverse("auth-register"), {"email": email, "password": password}, format="json", **extra
        )

    def login(self, email: str = EMAIL, password: str = PASSWORD, **extra):
        return self.client.post(
            reverse("auth-login"), {"email": email, "password": password}, format="json", **extra
        )

    def refresh(self, **extra):
        return self.client.post(reverse("auth-refresh"), **extra)

    def me(self, access: str | None = None):
        headers = {"Authorization": f"Bearer {access}"} if access else {}
        return self.client.get(reverse("auth-me"), headers=headers)


class RegisterTests(AuthTestCase):
    def test_new_account_waits_for_approval(self) -> None:
        response = self.register()
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data, {"email": EMAIL})
        self.assertNotIn(settings.REFRESH_COOKIE_NAME, response.cookies)
        user = User.objects.get()
        self.assertEqual((user.is_active, user.awaiting_approval), (False, True))
        self.assertEqual(self.me(str(AccessToken.for_user(user))).status_code, 401)
        self.assertNotEqual(user.password, PASSWORD)
        self.assertTrue(user.check_password(PASSWORD))

    def test_rejects_duplicate_email_ignoring_case(self) -> None:
        self.register()
        response = self.register(email=EMAIL.upper())
        self.assertEqual(response.status_code, 400)
        self.assertIn("email", response.data)
        self.assertEqual(User.objects.count(), 1)

    def test_simultaneous_duplicate_is_a_validation_error(self) -> None:
        User.objects.create_user(EMAIL, PASSWORD)
        with patch("apps.accounts.serializers.User.objects.filter") as lookup:
            lookup.return_value.exists.return_value = False
            response = self.register()
        self.assertEqual(response.status_code, 400)
        self.assertIn("email", response.data)

    def test_rejects_weak_passwords_and_bad_emails(self) -> None:
        for password in ("short1!", "password123", "9182736450", EMAIL):
            with self.subTest(password=password):
                response = self.register(password=password)
                self.assertEqual(response.status_code, 400)
                self.assertIn("password", response.data)
        self.assertIn("email", self.register(email="not-an-email").data)
        self.assertEqual(User.objects.count(), 0)

    def test_cannot_grant_itself_access(self) -> None:
        self.client.post(
            reverse("auth-register"),
            {
                "email": EMAIL,
                "password": PASSWORD,
                "is_staff": True,
                "is_superuser": True,
                "is_active": True,
                "awaiting_approval": False,
            },
            format="json",
        )
        user = User.objects.get()
        self.assertFalse(user.is_staff or user.is_superuser or user.is_active)


class LoginTests(AuthTestCase):
    def setUp(self) -> None:
        super().setUp()
        self.user = User.objects.create_user(EMAIL, PASSWORD)

    def test_login_ignores_email_case(self) -> None:
        response = self.login(email=EMAIL.title())
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["user"]["id"], str(self.user.id))

    def test_refresh_token_is_only_in_a_protected_cookie(self) -> None:
        with self.settings(REFRESH_COOKIE_SECURE=True):
            response = self.login()
        self.assertEqual(set(response.data), {"access", "user"})
        self.assertEqual(
            set(response.data["user"]),
            {"id", "email", "date_joined", "is_staff", "is_superuser", "doctor_name"},
        )
        cookie = response.cookies[settings.REFRESH_COOKIE_NAME]
        self.assertTrue(cookie["httponly"])
        self.assertTrue(cookie["secure"])
        self.assertEqual(cookie["samesite"], "Lax")
        self.assertEqual(cookie["path"], "/api/auth/")
        self.assertNotIn(cookie.value, response.content.decode())

    def test_inactive_accounts_learn_why_only_with_the_right_password(self) -> None:
        User.objects.register("waiting@example.com", PASSWORD)
        User.objects.create_user("blocked@example.com", PASSWORD, is_active=False)
        for email, reason in (
            ("waiting@example.com", "waiting for an administrator"),
            ("blocked@example.com", "not active"),
        ):
            with self.subTest(email=email):
                response = self.login(email=email)
                self.assertEqual(response.status_code, 400)
                self.assertIn(reason, response.data["detail"][0])
                self.assertNotIn(settings.REFRESH_COOKIE_NAME, response.cookies)
                self.assertEqual(self.login(email=email, password="wrong").status_code, 401)

    def test_failures_look_identical(self) -> None:
        wrong_password = self.login(password="wrong")
        unknown_email = self.login(email="nobody@example.com")
        User.objects.register("waiting@example.com", PASSWORD)
        waiting = self.login(email="waiting@example.com", password="wrong")
        for response in (wrong_password, unknown_email, waiting):
            self.assertEqual(response.status_code, 401)
            self.assertEqual(response.data, wrong_password.data)
            self.assertNotIn(settings.REFRESH_COOKIE_NAME, response.cookies)

    def test_repeated_attempts_are_throttled(self) -> None:
        with patch.object(ScopedRateThrottle, "THROTTLE_RATES", {"credentials": "3/min"}):
            codes = [self.login(password="wrong").status_code for _ in range(4)]
        self.assertEqual(codes, [401, 401, 401, 429])


class SessionTests(AuthTestCase):
    def setUp(self) -> None:
        super().setUp()
        self.user = User.objects.create_user(EMAIL, PASSWORD)

    def test_refresh_restores_the_session(self) -> None:
        self.login()
        response = self.refresh()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["user"]["email"], EMAIL)
        self.assertEqual(self.me(response.data["access"]).status_code, 200)

    def test_refresh_needs_a_valid_cookie(self) -> None:
        self.assertEqual(self.refresh().status_code, 401)
        expired = RefreshToken.for_user(self.user)
        expired.set_exp(lifetime=-timedelta(seconds=1))
        for value in ("garbage", str(expired), str(AccessToken.for_user(self.user))):
            self.client.cookies[settings.REFRESH_COOKIE_NAME] = value
            self.assertEqual(self.refresh().status_code, 401)

    def test_refresh_fails_for_disabled_or_deleted_accounts(self) -> None:
        self.login()
        User.objects.update(is_active=False)
        self.assertEqual(self.refresh().status_code, 401)
        User.objects.all().delete()
        self.assertEqual(self.refresh().status_code, 401)

    def test_logout_revokes_the_refresh_token(self) -> None:
        self.login()
        stolen = self.client.cookies[settings.REFRESH_COOKIE_NAME].value
        response = self.client.post(reverse("auth-logout"))
        self.assertEqual(response.status_code, 204)
        self.assertEqual(response.cookies[settings.REFRESH_COOKIE_NAME].value, "")
        self.client.cookies[settings.REFRESH_COOKIE_NAME] = stolen
        self.assertEqual(self.refresh().status_code, 401)

    def test_logout_twice_is_harmless(self) -> None:
        self.login()
        for _ in range(2):
            self.assertEqual(self.client.post(reverse("auth-logout")).status_code, 204)

    def test_admin_login_needs_an_administrator_account(self) -> None:
        user = User.objects.get()

        def login_as_admin(password: str = PASSWORD):
            body = {"email": EMAIL, "password": password, "role": "admin"}
            return self.client.post(reverse("auth-login"), body, format="json")

        self.client.cookies.clear()
        response = login_as_admin()
        self.assertEqual(response.status_code, 400)
        self.assertIn("not an administrator", response.data["detail"][0])
        self.assertNotIn(settings.REFRESH_COOKIE_NAME, response.cookies)
        # A wrong password never reveals what kind of account it is.
        self.assertEqual(login_as_admin("wrong").status_code, 401)

        user.is_staff = True
        user.save()
        self.assertEqual(login_as_admin().status_code, 200)
        self.assertEqual(self.login().status_code, 200)

    def test_other_websites_cannot_use_the_cookie(self) -> None:
        self.login()
        evil = {"Origin": "https://evil.example"}
        self.assertEqual(self.refresh(headers=evil).status_code, 403)
        self.assertEqual(self.login(headers=evil).status_code, 403)
        with self.settings(FRONTEND_ORIGINS=["https://app.example"]):
            self.assertEqual(
                self.refresh(headers={"Origin": "https://app.example"}).status_code, 200
            )


class AuthorizationTests(AuthTestCase):
    def test_protected_endpoint_rejects_missing_or_bad_tokens(self) -> None:
        user = User.objects.create_user(EMAIL, PASSWORD)
        expired = AccessToken.for_user(user)
        expired.set_exp(lifetime=-timedelta(seconds=1))
        for token in (None, "garbage", str(expired), str(RefreshToken.for_user(user))):
            self.assertEqual(self.me(token).status_code, 401)

    def test_each_token_returns_only_its_own_account(self) -> None:
        for email in ("synthetic.a@example.com", "synthetic.b@example.com"):
            token = str(AccessToken.for_user(User.objects.create_user(email, PASSWORD)))
            self.assertEqual(self.me(token).data["email"], email)
