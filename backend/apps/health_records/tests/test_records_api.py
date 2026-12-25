"""Behaviour shared by every record type, plus the rules specific to each."""
from datetime import datetime, timedelta, timezone
from unittest.mock import patch

from django.test import SimpleTestCase
from django.core.exceptions import ValidationError
from django.urls import reverse
from rest_framework.test import APITestCase

from apps.accounts.models import User
from apps.common.validators import validate_not_future
from apps.health_records.models import Allergy, Medication, MedicalHistory
from apps.incidents.models import HealthIncident

# route name: (model, valid body, one edit)
RECORD_TYPES = {
    "history": (MedicalHistory, {"condition_name": "Synthetic condition"}, {"description": "Edited"}),
    "allergies": (Allergy, {"allergen": "Synthetic pollen"}, {"severity": "mild"}),
    "medications": (Medication, {"medication_name": "Synthetic tablet"}, {"status": "stopped"}),
    "incidents": (
        HealthIncident,
        {"description": "Synthetic headache", "incident_date": "2026-01-05"},
        {"duration": "Two hours"},
    ),
}


class RecordTestCase(APITestCase):
    def setUp(self) -> None:
        self.user = User.objects.create_user("synthetic.a@example.com")
        self.other = User.objects.create_user("synthetic.b@example.com")
        self.client.force_authenticate(self.user)

    def create(self, route: str, body: dict):
        return self.client.post(reverse(f"{route}-list"), body, format="json")

    def patch_record(self, route: str, pk, body: dict):
        return self.client.patch(reverse(f"{route}-detail", args=[pk]), body, format="json")


class SharedRecordTests(RecordTestCase):
    def test_create_read_update_delete(self) -> None:
        for route, (model, body, edit) in RECORD_TYPES.items():
            with self.subTest(route=route):
                created = self.create(route, body)
                self.assertEqual(created.status_code, 201)
                self.assertEqual(created.data["source_type"], "user")
                self.assertEqual(created.data["verification_status"], "unverified")
                self.assertEqual(model.objects.get().user, self.user)

                url = reverse(f"{route}-detail", args=[created.data["id"]])
                self.assertEqual(self.client.get(url).data, created.data)
                listed = self.client.get(reverse(f"{route}-list")).data
                self.assertEqual((listed["count"], listed["results"]), (1, [created.data]))

                edited = self.client.patch(url, edit, format="json")
                self.assertEqual(edited.status_code, 200)
                self.assertEqual({**edited.data, **edit, **body}, edited.data)

                self.assertEqual(self.client.delete(url).status_code, 204)
                self.assertFalse(model.objects.exists())

    def test_other_users_records_are_invisible(self) -> None:
        for route, (model, body, edit) in RECORD_TYPES.items():
            with self.subTest(route=route):
                record = model.objects.create(user=self.other, **body)
                url = reverse(f"{route}-detail", args=[record.pk])
                self.assertEqual(self.client.get(reverse(f"{route}-list")).data["count"], 0)
                self.assertEqual(self.client.get(url).status_code, 404)
                self.assertEqual(self.client.patch(url, edit, format="json").status_code, 404)
                self.assertEqual(self.client.delete(url).status_code, 404)
                unchanged = model.objects.get(pk=record.pk)
                self.assertEqual(unchanged.updated_at, record.updated_at)

    def test_requires_sign_in(self) -> None:
        self.client.force_authenticate(None)
        for route, (_, body, _) in RECORD_TYPES.items():
            with self.subTest(route=route):
                self.assertEqual(self.client.get(reverse(f"{route}-list")).status_code, 401)
                self.assertEqual(self.create(route, body).status_code, 401)

    def test_owner_and_provenance_cannot_be_set_by_the_client(self) -> None:
        forged = {
            "user": str(self.other.id),
            "source_type": "doctor",
            "verification_status": "clinician_verified",
        }
        for route, (model, body, _) in RECORD_TYPES.items():
            with self.subTest(route=route):
                pk = self.create(route, {**body, **forged}).data["id"]
                self.patch_record(route, pk, forged)
                record = model.objects.get(pk=pk)
                self.assertEqual(record.user, self.user)
                self.assertEqual(record.source_type, "user")
                self.assertEqual(record.verification_status, "unverified")

    def test_editing_a_verified_record_removes_its_verification(self) -> None:
        for route, (model, body, edit) in RECORD_TYPES.items():
            with self.subTest(route=route):
                record = model.objects.create(
                    user=self.user,
                    source_type="doctor",
                    verification_status="clinician_verified",
                    **body,
                )
                response = self.patch_record(route, record.pk, edit)
                self.assertEqual(response.data["verification_status"], "unverified")
                self.assertEqual(response.data["source_type"], "user")

    def test_lists_are_paginated(self) -> None:
        Allergy.objects.bulk_create(
            Allergy(user=self.user, allergen=f"Synthetic {n:02}") for n in range(21)
        )
        first = self.client.get(reverse("allergies-list")).data
        second = self.client.get(reverse("allergies-list"), {"page": 2}).data
        self.assertEqual((first["count"], len(first["results"])), (21, 20))
        self.assertEqual(second["results"][0]["allergen"], "Synthetic 20")
        self.assertIsNone(second["next"])

    def test_deleting_an_account_deletes_its_records(self) -> None:
        for model, body, _ in RECORD_TYPES.values():
            model.objects.create(user=self.user, **body)
        self.user.delete()
        for model, _, _ in RECORD_TYPES.values():
            self.assertFalse(model.objects.exists())


class ValidationTests(RecordTestCase):
    def test_rejects_invalid_input(self) -> None:
        cases = [
            ("history", "condition_name", " "),
            ("history", "diagnosed_date", "2999-01-01"),
            ("history", "description", "x" * 2001),
            ("allergies", "allergen", ""),
            ("allergies", "severity", "fatal"),
            ("medications", "medication_name", None),
            ("medications", "status", "unknown"),
            ("incidents", "incident_date", "2999-01-01"),
            ("incidents", "incident_date", None),
            ("incidents", "description", ""),
        ]
        for route, field, value in cases:
            with self.subTest(route=route, field=field, value=value):
                response = self.create(route, {**RECORD_TYPES[route][1], field: value})
                self.assertEqual(response.status_code, 400)
                self.assertEqual(list(response.data), [field])

    def test_medication_dates_must_be_in_order(self) -> None:
        body = {"medication_name": "Synthetic tablet", "start_date": "2026-02-01"}
        self.assertIn("end_date", self.create("medications", {**body, "end_date": "2026-01-01"}).data)
        pk = self.create("medications", body).data["id"]
        response = self.patch_record("medications", pk, {"end_date": "2026-01-31"})
        self.assertEqual(response.status_code, 400)
        response = self.patch_record("medications", pk, {"end_date": "2026-02-01"})
        self.assertEqual(response.status_code, 200)


class DateValidatorTests(SimpleTestCase):
    def test_accepts_today_in_time_zones_ahead_of_utc(self) -> None:
        # 20:00 UTC on 5 January is already 6 January in Bangladesh.
        now = datetime(2026, 1, 5, 20, tzinfo=timezone.utc)
        with patch("apps.common.validators.timezone.now", return_value=now):
            validate_not_future(now.date() + timedelta(days=1))
            with self.assertRaises(ValidationError):
                validate_not_future(now.date() + timedelta(days=2))
