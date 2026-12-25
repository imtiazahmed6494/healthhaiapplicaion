from django.conf import settings
from django.urls import reverse

from apps.accounts.models import User
from apps.health_records.models import Allergy
from apps.incidents.models import HealthIncident, IncidentSymptom
from apps.profiles.models import UserProfile

from .test_auth_api import EMAIL, PASSWORD, AuthTestCase

NEW_PASSWORD = "another-Horse-battery-7"


class SettingsTestCase(AuthTestCase):
    def setUp(self) -> None:
        super().setUp()
        self.user = User.objects.create_user(EMAIL, PASSWORD)
        self.access = self.login().data["access"]
        self.cookie = self.client.cookies[settings.REFRESH_COOKIE_NAME].value

    def send(self, route: str, body: dict, signed_in: bool = True):
        headers = {"Authorization": f"Bearer {self.access}"} if signed_in else {}
        return self.client.post(reverse(route), body, format="json", headers=headers)


class ChangePasswordTests(SettingsTestCase):
    def change(self, current: str = PASSWORD, new: str = NEW_PASSWORD, **options):
        body = {"current_password": current, "new_password": new}
        return self.send("auth-change-password", body, **options)

    def test_changes_password_and_revokes_other_sessions(self) -> None:
        response = self.change()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.refresh().status_code, 200)  # this device stays signed in
        self.client.cookies[settings.REFRESH_COOKIE_NAME] = self.cookie
        self.assertEqual(self.refresh().status_code, 401)  # older sessions do not
        self.assertEqual(self.login().status_code, 401)
        self.assertEqual(self.login(password=NEW_PASSWORD).status_code, 200)

    def test_rejects_wrong_or_weak_passwords(self) -> None:
        self.assertEqual(list(self.change(current="wrong").data), ["current_password"])
        self.assertEqual(list(self.change(new="password123").data), ["new_password"])
        self.assertEqual(self.change(signed_in=False).status_code, 401)
        self.assertEqual(self.login().status_code, 200)


class DeleteAccountTests(SettingsTestCase):
    def test_deletes_the_account_and_only_its_records(self) -> None:
        other = User.objects.create_user("synthetic.b@example.com")
        for user in (self.user, other):
            UserProfile.objects.create(user=user)
            Allergy.objects.create(user=user, allergen="Synthetic")
            incident = HealthIncident.objects.create(
                user=user, incident_date="2026-01-05", description="Synthetic"
            )
            IncidentSymptom.objects.create(incident=incident, symptom_name="Synthetic")
        response = self.send("auth-delete-account", {"current_password": PASSWORD})
        self.assertEqual(response.status_code, 204)
        self.assertEqual(User.objects.get(), other)
        for model in (UserProfile, Allergy, HealthIncident):
            self.assertEqual(model.objects.get().user, other)
        self.assertEqual(IncidentSymptom.objects.count(), 1)
        self.assertEqual(self.me(self.access).status_code, 401)
        self.client.cookies[settings.REFRESH_COOKIE_NAME] = self.cookie
        self.assertEqual(self.refresh().status_code, 401)

    def test_needs_the_password(self) -> None:
        for body in ({}, {"current_password": "wrong"}):
            response = self.send("auth-delete-account", body)
            self.assertEqual(list(response.data), ["current_password"])
        response = self.send("auth-delete-account", {"current_password": PASSWORD}, signed_in=False)
        self.assertEqual(response.status_code, 401)
        self.assertTrue(User.objects.filter(pk=self.user.pk).exists())
