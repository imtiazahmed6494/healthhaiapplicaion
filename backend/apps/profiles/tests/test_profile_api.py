from datetime import date, timedelta

from django.urls import reverse
from rest_framework.test import APITestCase

from apps.accounts.models import User
from apps.profiles.models import UserProfile


class ProfileTests(APITestCase):
    def setUp(self) -> None:
        self.user = User.objects.create_user("synthetic.a@example.com")
        self.client.force_authenticate(self.user)
        self.url = reverse("profile")

    def test_requires_sign_in(self) -> None:
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get(self.url).status_code, 401)

    def test_starts_empty_and_is_created_once(self) -> None:
        for _ in range(2):
            response = self.client.get(self.url)
        self.assertEqual(response.data["display_name"], "")
        self.assertEqual(response.data["preferred_language"], "en")
        self.assertEqual(UserProfile.objects.count(), 1)

    def test_update_and_clear_optional_fields(self) -> None:
        changes = {
            "display_name": "Synthetic A",
            "date_of_birth": "1998-04-02",
            "preferred_language": "bn",
            "blood_group": "O+",
        }
        response = self.client.patch(self.url, changes, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual({key: response.data[key] for key in changes}, changes)
        response = self.client.patch(
            self.url, {"date_of_birth": None, "blood_group": ""}, format="json"
        )
        self.assertIsNone(response.data["date_of_birth"])
        self.assertEqual(response.data["display_name"], "Synthetic A")

    def test_rejects_invalid_values(self) -> None:
        for field, value in (
            ("date_of_birth", (date.today() + timedelta(days=3)).isoformat()),
            ("preferred_language", "xx"),
            ("blood_group", "Z"),
            ("display_name", "x" * 101),
        ):
            with self.subTest(field=field):
                response = self.client.patch(self.url, {field: value}, format="json")
                self.assertEqual(response.status_code, 400)
                self.assertIn(field, response.data)

    def test_cannot_touch_another_users_profile(self) -> None:
        other = User.objects.create_user("synthetic.b@example.com")
        UserProfile.objects.create(user=other, display_name="Synthetic B")
        self.client.patch(
            self.url, {"display_name": "Changed", "user": str(other.id)}, format="json"
        )
        self.assertEqual(UserProfile.objects.get(user=other).display_name, "Synthetic B")
