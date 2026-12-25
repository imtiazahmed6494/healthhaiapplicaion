from django.urls import reverse
from rest_framework.test import APITestCase

from apps.accounts.models import User
from apps.reminders.models import Reminder

BODY = {"title": "Synthetic reminder", "time_of_day": "08:30", "start_date": "2026-01-10"}


class ReminderTests(APITestCase):
    def setUp(self) -> None:
        self.user = User.objects.create_user("synthetic.a@example.com")
        self.other = User.objects.create_user("synthetic.b@example.com")
        self.client.force_authenticate(self.user)
        self.url = reverse("reminders-list")

    def test_create_edit_delete(self) -> None:
        created = self.client.post(self.url, BODY, format="json")
        self.assertEqual(created.status_code, 201)
        self.assertEqual(created.data["time_of_day"], "08:30")
        url = reverse("reminders-detail", args=[created.data["id"]])
        response = self.client.patch(url, {"end_date": "2026-01-09"}, format="json")
        self.assertEqual(list(response.data), ["end_date"])
        response = self.client.patch(url, {"end_date": "2026-01-12"}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.client.delete(url).status_code, 204)

    def test_filters_by_day(self) -> None:
        Reminder.objects.create(user=self.user, **BODY)
        Reminder.objects.create(
            user=self.user, **{**BODY, "title": "Ends", "time_of_day": "07:00"}, end_date="2026-01-12"
        )
        for day, expected in (
            ("2026-01-09", []),
            ("2026-01-10", ["Ends", BODY["title"]]),
            ("2026-01-12", ["Ends", BODY["title"]]),
            ("2026-01-13", [BODY["title"]]),
        ):
            with self.subTest(day=day):
                results = self.client.get(self.url, {"on": day}).data["results"]
                self.assertEqual([item["title"] for item in results], expected)
        self.assertEqual(self.client.get(self.url, {"on": "soon"}).status_code, 400)

    def test_other_users_reminders_are_invisible(self) -> None:
        reminder = Reminder.objects.create(user=self.other, **BODY)
        url = reverse("reminders-detail", args=[reminder.pk])
        self.assertEqual(self.client.get(self.url).data["count"], 0)
        for response in (
            self.client.get(url),
            self.client.patch(url, {"title": "Changed"}, format="json"),
            self.client.delete(url),
        ):
            self.assertEqual(response.status_code, 404)
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get(self.url).status_code, 401)
