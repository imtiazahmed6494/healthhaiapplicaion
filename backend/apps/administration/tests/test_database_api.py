from datetime import date
from uuid import uuid4

from django.contrib.admin.models import LogEntry
from django.db import connection
from django.test.utils import CaptureQueriesContext
from django.urls import reverse
from rest_framework.test import APITestCase

from apps.accounts.models import User
from apps.administration.tables import TABLES
from apps.consultations.models import Consultation
from apps.conversations.models import Conversation, Message
from apps.doctors.models import Doctor, Specialty
from apps.health_records.models import Allergy
from apps.incidents.models import HealthIncident, IncidentSymptom

PASSWORD = "Synthetic-pass-9"


class DatabaseTests(APITestCase):
    def setUp(self) -> None:
        self.client.default_format = "json"
        self.admin = User.objects.create_superuser("admin@example.com", PASSWORD)
        self.user = User.objects.create_user("synthetic.a@example.com", PASSWORD)
        self.allergy = Allergy.objects.create(user=self.user, allergen="Synthetic pollen")
        self.client.force_authenticate(self.admin)

    def rows(self, model) -> str:
        return reverse("admin-rows", args=[model._meta.db_table])

    def row(self, instance) -> str:
        return f"{self.rows(type(instance))}{instance.pk}/"

    def test_only_superusers_may_use_it(self) -> None:
        staff = User.objects.create_user("staff@example.com", is_staff=True)
        for user, code in ((staff, 403), (self.user, 403), (None, 401)):
            self.client.force_authenticate(user)
            for method, url in (
                ("get", reverse("admin-database")),
                ("get", self.rows(Allergy)),
                ("post", self.rows(Allergy)),
                ("get", self.row(self.allergy)),
                ("patch", self.row(self.allergy)),
                ("delete", self.row(self.allergy)),
            ):
                with self.subTest(code=code, method=method, url=url):
                    self.assertEqual(getattr(self.client, method)(url).status_code, code)
        self.assertTrue(Allergy.objects.exists())

    def test_describes_and_lists_every_table_without_secrets(self) -> None:
        with CaptureQueriesContext(connection) as queries:
            tables = self.client.get(reverse("admin-database")).data
        self.assertEqual(len(queries), 1)
        self.assertEqual([table["name"] for table in tables], list(TABLES))
        self.assertEqual(tables[0]["count"], 2)
        for table in tables:
            with self.subTest(table=table["name"]):
                self.assertLessEqual(
                    set(table["columns"]), {field["name"] for field in table["fields"]}
                )
                response = self.client.get(reverse("admin-rows", args=[table["name"]]))
                self.assertEqual(response.status_code, 200)
        values = self.client.get(self.row(self.user)).data["values"]
        self.assertNotIn("password", values)
        for hidden in ("token_blacklist_outstandingtoken", "django_admin_log", "unknown"):
            url = reverse("admin-rows", args=[hidden])
            self.assertEqual(self.client.get(url).status_code, 404)

    def test_add_edit_search_and_delete(self) -> None:
        url = self.rows(Allergy)
        body = {"user": str(self.user.pk), "allergen": "Synthetic dust", "source_type": "admin"}
        created = self.client.post(url, body)
        self.assertEqual(created.status_code, 201, created.data)
        self.assertEqual(created.data["labels"], {"user": self.user.email})
        found = self.client.get(url, {"search": "dust synthetic.a"}).data
        self.assertEqual([row["label"] for row in found["results"]], ["Synthetic dust"])

        row = self.row(self.allergy)
        self.assertEqual(self.client.patch(row, {"severity": "mild"}).status_code, 200)
        self.assertEqual(list(self.client.patch(row, {"severity": "x"}).data), ["severity"])
        self.allergy.refresh_from_db()
        self.assertEqual(self.allergy.severity, "mild")
        self.assertEqual(self.client.delete(row).status_code, 204)
        self.assertEqual(self.client.get(row).status_code, 404)
        flags = list(LogEntry.objects.values_list("action_flag", "object_repr"))
        # The log says that a record changed, never what it holds.
        self.assertEqual(flags, [(3, ""), (2, ""), (1, "")])

    def test_checks_values_like_the_app_does(self) -> None:
        reminders = reverse("admin-rows", args=["reminders_reminder"])
        body = {
            "user": str(self.user.pk),
            "title": "Synthetic",
            "time_of_day": "08:30",
            "start_date": "2026-01-02",
            "end_date": "2026-01-01",
        }
        self.assertEqual(list(self.client.post(reminders, body).data), ["end_date"])
        body = {"user": str(uuid4()), "allergen": "x"}
        self.assertEqual(list(self.client.post(self.rows(Allergy), body).data), ["user"])

        doctor = self.make_doctor()
        request = {"user": str(self.user.pk), "doctor": str(doctor.pk), "consent_version": "x"}
        self.assertEqual(self.client.post(self.rows(Consultation), request).status_code, 201)
        again = self.client.post(self.rows(Consultation), request)
        self.assertEqual((again.status_code, Consultation.objects.count()), (400, 1))

    @staticmethod
    def make_doctor() -> Doctor:
        specialty = Specialty.objects.create(name="Cardiology", slug="cardiology")
        return Doctor.objects.create(
            name="Test Alpha", specialty=specialty, facility="North", city="Dhaka"
        )

    def test_says_what_else_a_delete_removes(self) -> None:
        chat = Conversation.objects.create(user=self.user, title="Synthetic")
        Message.objects.create(conversation=chat, role="user", content="Synthetic")
        incident = HealthIncident.objects.create(
            user=self.user, incident_date=date(2026, 1, 1), description="Synthetic"
        )
        IncidentSymptom.objects.create(incident=incident, symptom_name="Synthetic")
        data = self.client.get(self.row(self.user)).data
        self.assertEqual(
            {other["model"]: other["count"] for other in data["deletes"]},
            {
                "allergy": 1,
                "conversation": 1,
                "message": 1,
                "healthincident": 1,
                "incidentsymptom": 1,
            },
        )
        self.assertFalse(data["protected"])
        self.assertEqual(self.client.delete(self.row(self.user)).status_code, 204)
        self.assertFalse(Message.objects.exists())

    def test_rows_in_use_are_protected(self) -> None:
        specialty = self.make_doctor().specialty
        self.assertTrue(self.client.get(self.row(specialty)).data["protected"])
        self.assertEqual(self.client.delete(self.row(specialty)).status_code, 400)
        self.assertTrue(Specialty.objects.exists())

    def test_accounts_get_a_hashed_password_and_changing_it_ends_sessions(self) -> None:
        url = self.rows(User)
        body = {"email": "New.Account@example.com"}
        self.assertEqual(list(self.client.post(url, body).data), ["password"])
        self.assertEqual(
            list(self.client.post(url, {**body, "password": "123"}).data), ["password"]
        )
        self.assertEqual(self.client.post(url, {**body, "password": PASSWORD}).status_code, 201)
        # Emails are stored in lower case, so this one is taken.
        self.assertEqual(self.client.post(url, {**body, "password": PASSWORD}).status_code, 400)
        user = User.objects.get(email="new.account@example.com")
        self.assertTrue(user.check_password(PASSWORD))

        self.client.force_authenticate(None)
        self.client.post(reverse("auth-login"), {"email": user.email, "password": PASSWORD})
        self.client.force_authenticate(self.admin)
        self.client.patch(self.row(user), {"password": "Another-pass-7"})
        # An empty password keeps the current one.
        self.assertEqual(self.client.patch(self.row(user), {"password": ""}).status_code, 200)
        user.refresh_from_db()
        self.assertTrue(user.check_password("Another-pass-7"))
        self.client.force_authenticate(None)
        self.assertEqual(self.client.post(reverse("auth-refresh")).status_code, 401)

    def test_activating_a_new_account_here_also_approves_it(self) -> None:
        user = User.objects.register("new@example.com", PASSWORD)
        url = f"{self.rows(User)}{user.pk}/"
        # The approval itself is read-only. It follows from the active state.
        self.client.patch(url, {"awaiting_approval": False}, format="json")
        user.refresh_from_db()
        self.assertEqual((user.is_active, user.awaiting_approval), (False, True))
        self.client.patch(url, {"is_active": True}, format="json")
        user.refresh_from_db()
        self.assertEqual((user.is_active, user.awaiting_approval), (True, False))

    def test_superusers_cannot_lock_themselves_out(self) -> None:
        row = self.row(self.admin)
        for change in ({"is_superuser": False}, {"is_active": False}, {"password": "Another-7x"}):
            self.assertEqual(self.client.patch(row, change).status_code, 400)
        self.assertEqual(self.client.delete(row).status_code, 400)
        self.assertEqual(self.client.patch(row, {"is_active": True}).status_code, 200)

    def test_report_files_cannot_be_added_or_replaced(self) -> None:
        url = reverse("admin-rows", args=["reports_medicalreport"])
        self.assertEqual(self.client.post(url, {"title": "x"}).status_code, 400)

    def test_listing_does_not_query_per_row(self) -> None:
        for number in range(5):
            Allergy.objects.create(user=self.user, allergen=f"Synthetic {number}")
        with self.assertNumQueries(2):  # count, rows with their users
            self.client.get(self.rows(Allergy))
