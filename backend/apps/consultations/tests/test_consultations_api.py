from datetime import timedelta

from django.db.models import ProtectedError
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APITestCase

from apps.accounts.models import User
from apps.consultations.models import CONSENT_VERSION, Consultation
from apps.doctors.models import Doctor, Specialty


class ConsultationTests(APITestCase):
    def setUp(self) -> None:
        self.user = User.objects.create_user("synthetic.a@example.com")
        self.other = User.objects.create_user("synthetic.b@example.com")
        specialty = Specialty.objects.create(name="Cardiology", slug="cardiology")
        self.doctor = Doctor.objects.create(
            name="Sample", specialty=specialty, facility="Sample", city="Dhaka"
        )
        self.client.force_authenticate(self.user)

    def ask(self, **changes):
        body = {"doctor_id": str(self.doctor.pk), "consent": True, **changes}
        return self.client.post(reverse("consultations-list"), body, format="json")

    def cancel(self, pk):
        return self.client.post(reverse("consultations-cancel", args=[pk]))

    def request_for(self, user: User) -> Consultation:
        return Consultation.objects.create(user=user, doctor=self.doctor, consent_version="x")

    def test_create_and_list(self) -> None:
        response = self.ask(message="Synthetic question", preferred_date="2999-01-01")
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["request_status"], "requested")
        self.assertEqual(response.data["doctor"]["name"], "Sample")
        saved = Consultation.objects.get()
        self.assertEqual((saved.user, saved.consent_version), (self.user, CONSENT_VERSION))
        listed = self.client.get(reverse("consultations-list")).data
        self.assertEqual(listed["results"], [response.data])

    def test_needs_consent(self) -> None:
        for consent in (False, None):
            self.assertEqual(list(self.ask(consent=consent).data), ["consent"])
        body = {"doctor_id": str(self.doctor.pk)}
        response = self.client.post(reverse("consultations-list"), body, format="json")
        self.assertEqual(list(response.data), ["consent"])
        self.assertFalse(Consultation.objects.exists())

    def test_rejects_past_dates_and_unknown_doctors(self) -> None:
        past = (timezone.now().date() - timedelta(days=2)).isoformat()
        self.assertEqual(list(self.ask(preferred_date=past).data), ["preferred_date"])
        self.assertEqual(list(self.ask(doctor_id=str(self.user.pk)).data), ["doctor_id"])

    def test_one_open_request_per_doctor(self) -> None:
        first = self.ask().data["id"]
        self.assertEqual(self.ask().status_code, 400)
        self.cancel(first)
        self.assertEqual(self.ask().status_code, 201)

    def test_user_cannot_set_the_status(self) -> None:
        self.assertEqual(self.ask(request_status="confirmed").data["request_status"], "requested")

    def test_cancel_only_while_open(self) -> None:
        consultation = self.request_for(self.user)
        for status, code in (
            ("requested", 200),
            ("confirmed", 200),
            ("declined", 400),
            ("completed", 400),
            ("cancelled", 400),
        ):
            with self.subTest(status=status):
                Consultation.objects.update(request_status=status)
                self.assertEqual(self.cancel(consultation.pk).status_code, code)
                consultation.refresh_from_db()
                self.assertEqual(
                    consultation.request_status, "cancelled" if code == 200 else status
                )

    def test_other_users_requests_are_invisible(self) -> None:
        consultation = self.request_for(self.other)
        url = reverse("consultations-detail", args=[consultation.pk])
        self.assertEqual(self.client.get(reverse("consultations-list")).data["count"], 0)
        self.assertEqual(self.client.get(url).status_code, 404)
        self.assertEqual(self.cancel(consultation.pk).status_code, 404)
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get(url).status_code, 401)
        self.assertEqual(self.ask().status_code, 401)

    def test_a_doctor_with_requests_cannot_be_deleted(self) -> None:
        self.request_for(self.user)
        with self.assertRaises(ProtectedError):
            self.doctor.delete()
        self.user.delete()
        self.doctor.delete()

    def test_admin_can_answer_but_not_rewrite_a_request(self) -> None:
        consultation = self.request_for(self.user)
        self.client.force_authenticate(None)
        self.client.force_login(User.objects.create_superuser("admin@example.com", "x"))
        url = reverse("admin:consultations_consultation_change", args=[consultation.pk])
        self.assertEqual(self.client.get(url).status_code, 200)
        response = self.client.post(url, {"request_status": "confirmed", "message": "Changed"})
        self.assertEqual(response.status_code, 302)
        consultation.refresh_from_db()
        self.assertEqual((consultation.request_status, consultation.message), ("confirmed", ""))
        add = reverse("admin:consultations_consultation_add")
        self.assertEqual(self.client.get(add).status_code, 403)
