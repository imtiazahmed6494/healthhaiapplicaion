"""Sweeps every API address, so that a new endpoint cannot be forgotten."""
from django.core.cache import cache
from django.urls import get_resolver
from rest_framework.test import APITestCase

from apps.accounts.models import User
from apps.doctors.models import Doctor, Specialty

SOME_ID = "00000000-0000-4000-8000-000000000000"
METHODS = ("get", "post", "put", "patch", "delete")
# The only addresses that work without signing in. Think twice before adding one.
PUBLIC = {
    "status",
    "auth-register",
    "auth-login",
    "auth-refresh",
    "auth-logout",
    "auth-password-reset",
    "auth-password-reset-confirm",
}


def api_addresses() -> dict[str, str]:
    """Every named API address, with invented values for its parameters."""
    found = {}
    resolver = get_resolver()
    for name in resolver.reverse_dict:
        if not isinstance(name, str):
            continue
        for candidates, *_ in resolver.reverse_dict.getlist(name):
            for template, parameters in candidates:
                values = {key: "profiles" if key == "table" else SOME_ID for key in parameters}
                path = f"/{template % values}"
                if path.startswith("/api/"):
                    found[name] = path
    return found


class AccessRuleTests(APITestCase):
    @classmethod
    def setUpTestData(cls) -> None:
        cls.addresses = api_addresses()
        cls.user = User.objects.create_user("synthetic.user@example.com")
        cls.doctor = User.objects.create_user("synthetic.doctor@example.com")
        cls.staff = User.objects.create_user("synthetic.staff@example.com", is_staff=True)
        specialty = Specialty.objects.create(name="Synthetic", slug="synthetic")
        Doctor.objects.create(
            name="Sample Doctor", specialty=specialty, facility="x", city="x", account=cls.doctor
        )

    def setUp(self) -> None:
        cache.clear()

    def assert_status(self, status: int, prefix: str) -> None:
        paths = [path for path in self.addresses.values() if path.startswith(prefix)]
        self.assertTrue(paths)
        for path in paths:
            for method in METHODS:
                with self.subTest(path=path, method=method):
                    response = getattr(self.client, method)(path, {}, format="json")
                    self.assertEqual(response.status_code, status)

    def test_the_sweep_finds_the_api(self) -> None:
        self.assertGreater(len(self.addresses), 40)
        self.assertLessEqual(PUBLIC, set(self.addresses))

    def test_everything_else_needs_a_signed_in_user(self) -> None:
        for name, path in self.addresses.items():
            if name in PUBLIC:
                continue
            for method in METHODS:
                with self.subTest(path=path, method=method):
                    response = getattr(self.client, method)(path, {}, format="json")
                    self.assertEqual(response.status_code, 401)

    def test_admin_addresses_refuse_users_and_doctors(self) -> None:
        for account in (self.user, self.doctor):
            self.client.force_authenticate(account)
            self.assert_status(403, "/api/admin/")

    def test_doctor_addresses_refuse_users_and_administrators(self) -> None:
        for account in (self.user, self.staff):
            self.client.force_authenticate(account)
            self.assert_status(403, "/api/doctor/")

    def test_the_database_section_refuses_ordinary_administrators(self) -> None:
        self.client.force_authenticate(self.staff)
        self.assert_status(403, "/api/admin/database/")
