from pathlib import Path

from django.conf import settings
from django.core import mail
from django.test import override_settings
from django.urls import reverse
from django.utils.translation import gettext, override
from rest_framework.test import APITestCase

from apps.accounts.models import User
from apps.consultations.models import CONSENT_VERSION, Consultation
from apps.doctors.models import Doctor, Specialty

ORIGIN = settings.FRONTEND_ORIGINS[0] if settings.FRONTEND_ORIGINS else "http://localhost:5173"


@override_settings(FRONTEND_ORIGINS=[ORIGIN], FRONTEND_URL=ORIGIN)
class BanglaTests(APITestCase):
    def setUp(self) -> None:
        self.user = User.objects.create_user("synthetic.a@example.com", "Synthetic-pass-9")
        self.client.credentials(HTTP_ACCEPT_LANGUAGE="bn", HTTP_ORIGIN=ORIGIN)

    def test_messages_of_the_app_and_its_libraries(self) -> None:
        wrong = {"email": self.user.email, "password": "wrong"}
        response = self.client.post(reverse("auth-login"), wrong, format="json")
        self.assertEqual(response.data["detail"], "ইমেইল বা পাসওয়ার্ড সঠিক নয়।")
        response = self.client.post(reverse("auth-login"), {}, format="json")
        self.assertEqual(response.data["email"], ["এই ঘরটি পূরণ করতে হবে।"])

    def test_reset_email(self) -> None:
        self.client.post(
            reverse("auth-password-reset"), {"email": self.user.email}, format="json"
        )
        self.assertIn("পাসওয়ার্ড রিসেট", mail.outbox[0].subject)
        self.assertIn(f"{ORIGIN}/reset-password#", mail.outbox[0].body)

    def test_consent_records_that_the_bangla_text_was_shown(self) -> None:
        self.client.force_authenticate(self.user)
        text = self.client.get(reverse("consultations-consent")).data["text"]
        self.assertIn("স্বাস্থ্য রেকর্ড", str(text))
        doctor = Doctor.objects.create(
            name="Sample",
            specialty=Specialty.objects.create(name="Cardiology", slug="cardiology"),
            facility="Sample",
            city="Dhaka",
        )
        body = {"doctor_id": str(doctor.pk), "consent": True}
        self.client.post(reverse("consultations-list"), body, format="json")
        self.assertEqual(Consultation.objects.get().consent_version, f"{CONSENT_VERSION}-bn")

    def test_every_message_is_translated_and_compiled(self) -> None:
        path = Path(settings.LOCALE_PATHS[0]) / "bn/LC_MESSAGES/django.po"
        blocks = path.read_text(encoding="utf-8").split("\n\n")[1:]
        self.assertGreater(len(blocks), 50)
        for block in blocks:
            self.assertNotIn("fuzzy", block)
            self.assertFalse(block.rstrip().endswith('msgstr ""'), block)
        with override("bn"):
            self.assertEqual(gettext("Not found."), "পাওয়া যায়নি।")
