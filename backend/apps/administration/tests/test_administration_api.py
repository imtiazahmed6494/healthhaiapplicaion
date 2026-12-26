from uuid import uuid4

from django.contrib.admin.models import LogEntry
from django.urls import reverse
from rest_framework.test import APITestCase

from apps.accounts.models import User
from apps.consultations.models import Consultation
from apps.doctors.models import Doctor, Specialty


class AdministrationTests(APITestCase):
    def setUp(self) -> None:
        self.client.default_format = "json"
        self.admin = User.objects.create_user("admin@example.com", "x", is_staff=True)
        self.user = User.objects.create_user("synthetic.a@example.com", "synthetic-pass-1")
        self.specialty = Specialty.objects.create(name="Cardiology", slug="cardiology")
        self.doctor = Doctor.objects.create(
            name="Test Alpha", specialty=self.specialty, facility="North Hospital", city="Dhaka"
        )
        self.client.force_authenticate(self.admin)

    def request_with(self, status: str = "requested") -> Consultation:
        return Consultation.objects.create(
            user=self.user,
            doctor=self.doctor,
            message="Synthetic message",
            consent_version="x",
            request_status=status,
        )

    def answer(self, consultation: Consultation, status: str):
        url = reverse("admin-consultations-answer", args=[consultation.pk])
        return self.client.post(url, {"request_status": status})

    def set_active(self, user: User, value: bool):
        url = reverse("admin-users-detail", args=[user.pk])
        return self.client.patch(url, {"is_active": value})

    def test_only_staff_may_use_any_route(self) -> None:
        routes = [
            ("get", reverse("admin-overview")),
            ("get", reverse("admin-users-list")),
            ("patch", reverse("admin-users-detail", args=[self.user.pk])),
            ("get", reverse("admin-consultations-list")),
            ("post", reverse("admin-consultations-answer", args=[self.request_with().pk])),
            ("get", reverse("admin-doctors-list")),
            ("post", reverse("admin-doctors-list")),
            ("delete", reverse("admin-doctors-detail", args=[self.doctor.pk])),
            ("get", reverse("admin-specialties-list")),
            ("post", reverse("admin-specialties-list")),
            ("delete", reverse("admin-specialties-detail", args=[self.specialty.pk])),
        ]
        for user, code in ((self.user, 403), (None, 401)):
            self.client.force_authenticate(user)
            for method, url in routes:
                with self.subTest(code=code, method=method, url=url):
                    self.assertEqual(getattr(self.client, method)(url).status_code, code)

    def test_overview(self) -> None:
        self.request_with()
        self.set_active(self.user, False)
        User.objects.register("waiting@example.com", "x")
        data = self.client.get(reverse("admin-overview")).data
        self.assertEqual(
            data["users"],
            {"total": 3, "inactive": 1, "awaiting_approval": 1, "new_this_week": 3},
        )
        self.assertEqual(data["doctors"], {"sample": 0, "unverified": 1, "verified": 0})
        self.assertEqual(data["consultations"]["requested"], 1)
        self.assertEqual(data["consultations"]["declined"], 0)
        self.assertEqual([month["count"] for month in data["sign_ups"]], [0, 0, 0, 0, 0, 3])
        self.assertEqual(data["activity"][0]["detail"], "Deactivated")
        # The activity list says that an account changed, never whose.
        self.assertNotIn(self.user.email, str(data))

    def test_users_are_searchable_and_show_no_personal_details(self) -> None:
        url = reverse("admin-users-list")
        results = self.client.get(url, {"search": "SYNTHETIC", "status": "active"}).data["results"]
        self.assertEqual([user["email"] for user in results], [self.user.email])
        self.assertEqual(
            set(results[0]),
            {"id", "email", "date_joined", "is_active", "awaiting_approval", "is_staff"},
        )
        self.assertEqual(self.client.get(url, {"status": "inactive"}).data["count"], 0)
        self.assertEqual(self.client.get(url, {"status": "unknown"}).status_code, 400)

    def test_deactivating_ends_the_session_and_activating_restores_the_account(self) -> None:
        self.client.force_authenticate(None)
        login = {"email": self.user.email, "password": "synthetic-pass-1"}
        access = self.client.post(reverse("auth-login"), login).data["access"]
        self.client.force_authenticate(self.admin)
        self.assertEqual(self.set_active(self.user, False).status_code, 200)

        self.client.force_authenticate(None)
        header = {"HTTP_AUTHORIZATION": f"Bearer {access}"}
        self.assertEqual(self.client.get(reverse("auth-me"), **header).status_code, 401)
        self.assertEqual(self.client.post(reverse("auth-refresh")).status_code, 401)
        self.assertEqual(self.client.post(reverse("auth-login"), login).status_code, 400)

        self.client.force_authenticate(self.admin)
        self.assertEqual(self.set_active(self.user, True).status_code, 200)
        self.client.force_authenticate(None)
        # The old session stays ended. Only a new sign-in works.
        self.assertEqual(self.client.post(reverse("auth-refresh")).status_code, 401)
        self.assertEqual(self.client.post(reverse("auth-login"), login).status_code, 200)

    def test_new_accounts_can_log_in_only_after_approval(self) -> None:
        login = {"email": "new@example.com", "password": "correct-Horse-battery-9"}
        guest = self.client_class()

        def log_in() -> int:
            return guest.post(reverse("auth-login"), login, format="json").status_code

        guest.post(reverse("auth-register"), login, format="json")
        user = User.objects.get(email=login["email"])
        self.assertEqual(log_in(), 400)

        url = reverse("admin-users-list")
        self.assertEqual(self.client.get(url).data["results"][0]["email"], user.email)
        for status, emails in (("waiting", [user.email]), ("inactive", [])):
            results = self.client.get(url, {"status": status}).data["results"]
            self.assertEqual([account["email"] for account in results], emails)

        self.assertFalse(self.set_active(user, True).data["awaiting_approval"])
        self.assertEqual(log_in(), 200)
        self.assertEqual(LogEntry.objects.latest("pk").change_message, "Approved")

    def test_a_rejected_account_can_still_be_activated(self) -> None:
        user = User.objects.register("new@example.com", "x")
        for value, detail in ((False, "Rejected"), (True, "Activated")):
            self.assertEqual(self.set_active(user, value).status_code, 200)
            user.refresh_from_db()
            self.assertEqual((user.is_active, user.awaiting_approval), (value, False))
            self.assertEqual(LogEntry.objects.latest("pk").change_message, detail)

    def test_only_the_active_state_of_ordinary_accounts_can_change(self) -> None:
        self.assertEqual(self.set_active(self.admin, False).status_code, 400)
        url = reverse("admin-users-detail", args=[self.user.pk])
        self.assertEqual(self.client.patch(url, {"is_staff": True}).status_code, 400)
        self.client.patch(url, {"is_active": True, "is_staff": True, "email": "x@example.com"})
        self.user.refresh_from_db()
        self.assertEqual((self.user.is_staff, self.user.email), (False, "synthetic.a@example.com"))
        self.assertEqual(self.client.delete(url).status_code, 405)

    def test_requests_can_be_filtered(self) -> None:
        self.request_with("declined")
        waiting = self.request_with()
        url = reverse("admin-consultations-list")
        self.assertEqual(self.client.get(url).data["count"], 2)
        results = self.client.get(url, {"status": "requested"}).data["results"]
        self.assertEqual([item["id"] for item in results], [str(waiting.pk)])
        self.assertEqual(results[0]["user_email"], self.user.email)

    def test_answers_follow_the_allowed_order(self) -> None:
        allowed = {
            ("requested", "confirmed"),
            ("requested", "declined"),
            ("confirmed", "declined"),
            ("confirmed", "completed"),
        }
        consultation = self.request_with()
        for before in Consultation.Status.values:
            for after in Consultation.Status.values:
                with self.subTest(before=before, after=after):
                    Consultation.objects.update(request_status=before)
                    ok = (before, after) in allowed
                    self.assertEqual(
                        self.answer(consultation, after).status_code, 200 if ok else 400
                    )
                    consultation.refresh_from_db()
                    self.assertEqual(consultation.request_status, after if ok else before)

    def test_manage_doctors(self) -> None:
        body = {
            "name": "Test Beta",
            "specialty": "cardiology",
            "facility": "South Clinic",
            "city": "Sylhet",
            "verification_status": "verified",
        }
        url = reverse("admin-doctors-list")
        created = self.client.post(url, body)
        self.assertEqual(created.status_code, 201)
        self.assertEqual(created.data["specialty_name"], "Cardiology")
        self.assertEqual(self.client.get(url, {"search": "south"}).data["count"], 1)
        missing = self.client.post(url, {**body, "specialty": "unknown"})
        self.assertEqual(list(missing.data), ["specialty"])

        detail = reverse("admin-doctors-detail", args=[created.data["id"]])
        self.assertEqual(self.client.patch(detail, {"city": "Dhaka"}).data["city"], "Dhaka")
        self.assertEqual(self.client.delete(detail).status_code, 204)
        self.assertEqual(self.client.delete(detail).status_code, 404)
        flags = list(LogEntry.objects.values_list("action_flag", "object_repr"))
        self.assertEqual(flags, [(3, "Test Beta"), (2, "Test Beta"), (1, "Test Beta")])

    def test_connect_a_doctor_to_an_account(self) -> None:
        entry = {"specialty": self.doctor.specialty, "facility": "Sample", "city": "Dhaka"}
        other = Doctor.objects.create(name="Other", **entry)
        self.client.force_authenticate(self.admin)

        def connect(doctor: Doctor, email: str | None):
            url = reverse("admin-doctors-detail", args=[doctor.pk])
            return self.client.patch(url, {"account_email": email}, format="json")

        response = connect(self.doctor, self.user.email.upper())
        self.assertEqual(response.data["account_email"], self.user.email)
        self.assertEqual(connect(self.doctor, self.user.email).status_code, 200)
        self.assertIn("already connected", connect(other, self.user.email).data["account_email"][0])
        self.assertIn("approved first", connect(other, "no@example.com").data["account_email"][0])
        self.assertIsNone(connect(self.doctor, "").data["account_email"])
        # The public directory does not reveal it.
        url = reverse("doctor-detail", args=[self.doctor.pk])
        self.assertNotIn("account_email", self.client.get(url).data)

    def test_entries_in_use_cannot_be_deleted(self) -> None:
        self.request_with()
        for name, pk in (("doctors", self.doctor.pk), ("specialties", self.specialty.pk)):
            response = self.client.delete(reverse(f"admin-{name}-detail", args=[pk]))
            self.assertEqual(response.status_code, 400)
            self.assertIn("cannot be deleted", str(response.data["detail"]))
        self.assertTrue(Doctor.objects.exists())
        self.assertFalse(LogEntry.objects.exists())

    def test_specialties_get_a_slug_that_survives_renaming(self) -> None:
        url = reverse("admin-specialties-list")
        for name in ("Eye care", "Eye-care", "হৃদরোগ"):
            self.assertEqual(self.client.post(url, {"name": name}).status_code, 201)
        self.assertEqual(self.client.post(url, {"name": "Eye care"}).status_code, 400)
        slugs = set(Specialty.objects.values_list("slug", flat=True))
        self.assertEqual(len(slugs), 4)
        self.assertIn("eye-care", slugs)
        detail = reverse("admin-specialties-detail", args=[self.specialty.pk])
        self.client.patch(detail, {"name": "Heart"})
        self.specialty.refresh_from_db()
        self.assertEqual((self.specialty.name, self.specialty.slug), ("Heart", "cardiology"))

    def test_unknown_ids_are_404(self) -> None:
        url = reverse("admin-users-detail", args=[uuid4()])
        self.assertEqual(self.client.patch(url, {"is_active": False}).status_code, 404)
