from django.urls import reverse
from rest_framework.test import APITestCase

from apps.accounts.models import User
from apps.consultations.models import VERSIONS_FOR_DOCTORS, Consultation, consent_version
from apps.doctors.models import Doctor, Specialty


class DoctorRequestTests(APITestCase):
    def setUp(self) -> None:
        self.client.default_format = "json"
        self.user = User.objects.create_user("synthetic.a@example.com")
        self.account = User.objects.create_user("doctor@example.com", "synthetic-pass-1")
        specialty = Specialty.objects.create(name="Cardiology", slug="cardiology")
        entry = {"specialty": specialty, "facility": "Sample", "city": "Dhaka"}
        self.doctor = Doctor.objects.create(name="Own", account=self.account, **entry)
        self.other = Doctor.objects.create(name="Other", **entry)
        self.client.force_authenticate(self.account)

    def request_to(self, doctor: Doctor, **changes) -> Consultation:
        values = {"consent_version": consent_version(), "message": "Synthetic", **changes}
        return Consultation.objects.create(user=self.user, doctor=doctor, **values)

    def listed(self, **params) -> list[str]:
        response = self.client.get(reverse("doctor-consultations-list"), params)
        self.assertEqual(response.status_code, 200)
        return [row["id"] for row in response.data["results"]]

    def answer(self, consultation: Consultation, status: str = "confirmed"):
        url = reverse("doctor-consultations-answer", args=[consultation.pk])
        return self.client.post(url, {"request_status": status})

    def test_new_requests_use_a_consent_that_names_the_doctor(self) -> None:
        self.assertIn(consent_version(), VERSIONS_FOR_DOCTORS)

    def test_sees_and_answers_only_own_requests(self) -> None:
        own, foreign = self.request_to(self.doctor), self.request_to(self.other)
        self.assertEqual(self.listed(), [str(own.pk)])
        self.assertEqual(self.listed(status="confirmed"), [])
        self.assertEqual(self.answer(foreign).status_code, 404)
        response = self.answer(own)
        self.assertEqual((response.status_code, response.data["request_status"]), (200, "confirmed"))
        self.assertEqual(self.answer(own).status_code, 400)

    def test_requests_agreed_for_administrators_only_stay_hidden(self) -> None:
        old = self.request_to(self.doctor, consent_version="2026-12-26-bn")
        self.assertEqual(self.listed(), [])
        self.assertEqual(self.answer(old).status_code, 404)

    def test_other_accounts_are_refused(self) -> None:
        own = self.request_to(self.doctor)
        for user, status in ((self.user, 403), (None, 401)):
            self.client.force_authenticate(user)
            url = reverse("doctor-consultations-list")
            self.assertEqual(self.client.get(url).status_code, status)
            self.assertEqual(self.answer(own).status_code, status)

    def test_access_ends_when_the_account_is_disconnected(self) -> None:
        self.request_to(self.doctor)
        Doctor.objects.update(account=None)
        self.client.force_authenticate(User.objects.get(pk=self.account.pk))
        self.assertEqual(self.client.get(reverse("doctor-consultations-list")).status_code, 403)

    def test_doctor_login_needs_a_connected_account(self) -> None:
        self.client.force_authenticate(None)
        body = {"email": self.account.email, "password": "synthetic-pass-1", "role": "doctor"}
        response = self.client.post(reverse("auth-login"), body)
        self.assertEqual(response.data["user"]["doctor_name"], "Own")
        Doctor.objects.update(account=None)
        response = self.client.post(reverse("auth-login"), body)
        self.assertEqual(response.status_code, 400)
        self.assertIn("not connected", response.data["detail"][0])

    def test_deleting_the_account_keeps_the_directory_entry(self) -> None:
        self.account.delete()
        self.doctor.refresh_from_db()
        self.assertIsNone(self.doctor.account)
