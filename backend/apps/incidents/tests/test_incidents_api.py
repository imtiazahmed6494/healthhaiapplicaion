from django.urls import reverse
from rest_framework.test import APITestCase

from apps.accounts.models import User
from apps.health_records.models import Medication, MedicalHistory
from apps.incidents.models import HealthIncident, IncidentSymptom
from apps.reports.models import MedicalReport

SYMPTOMS = [
    {"symptom_name": "Headache", "onset_description": "Morning", "user_reported_severity": "mild"},
    {"symptom_name": "Dizziness", "onset_description": "", "user_reported_severity": ""},
]
BODY = {"incident_date": "2026-01-05", "description": "Synthetic incident", "symptoms": SYMPTOMS}


class IncidentTestCase(APITestCase):
    def setUp(self) -> None:
        self.user = User.objects.create_user("synthetic.a@example.com")
        self.other = User.objects.create_user("synthetic.b@example.com")
        self.client.force_authenticate(self.user)


class SymptomTests(IncidentTestCase):
    def save(self, body: dict):
        return self.client.post(reverse("incidents-list"), body, format="json")

    def edit(self, pk: str, body: dict):
        return self.client.patch(reverse("incidents-detail", args=[pk]), body, format="json")

    def test_symptoms_are_saved_in_order(self) -> None:
        response = self.save(BODY)
        self.assertEqual(response.status_code, 201)
        self.assertEqual([dict(item) for item in response.data["symptoms"]], SYMPTOMS)

    def test_edit_keeps_replaces_or_clears_symptoms(self) -> None:
        pk = self.save(BODY).data["id"]
        self.assertEqual(len(self.edit(pk, {"duration": "1 day"}).data["symptoms"]), 2)
        replaced = self.edit(pk, {"symptoms": [{"symptom_name": "Nausea"}]}).data["symptoms"]
        self.assertEqual([item["symptom_name"] for item in replaced], ["Nausea"])
        self.assertEqual(self.edit(pk, {"symptoms": []}).data["symptoms"], [])
        self.assertFalse(IncidentSymptom.objects.exists())

    def test_invalid_symptoms_save_nothing(self) -> None:
        for symptoms in ([{"symptom_name": ""}], [{"symptom_name": "Same"}] * 21, "text"):
            response = self.save({**BODY, "symptoms": symptoms})
            self.assertEqual(response.status_code, 400)
            self.assertIn("symptoms", response.data)
        self.assertFalse(HealthIncident.objects.exists())

    def test_listing_does_not_query_per_incident(self) -> None:
        for _ in range(5):
            self.save(BODY)
        with self.assertNumQueries(3):  # count, incidents, symptoms
            self.client.get(reverse("incidents-list"))


class TimelineTests(IncidentTestCase):
    def setUp(self) -> None:
        super().setUp()
        incident = HealthIncident.objects.create(
            user=self.user, incident_date="2026-03-01", description="Synthetic incident"
        )
        IncidentSymptom.objects.create(incident=incident, symptom_name="Headache")
        MedicalHistory.objects.create(
            user=self.user, condition_name="Dated", diagnosed_date="2025-01-01"
        )
        MedicalHistory.objects.create(user=self.user, condition_name="Undated")
        Medication.objects.create(
            user=self.user,
            medication_name="Tablet",
            start_date="2026-02-01",
            end_date="2026-04-01",
            status="stopped",
        )
        HealthIncident.objects.create(
            user=self.other, incident_date="2026-03-02", description="Private to B"
        )
        MedicalHistory.objects.create(
            user=self.other, condition_name="Private to B", diagnosed_date="2026-03-02"
        )
        Medication.objects.create(
            user=self.other, medication_name="Private to B", start_date="2026-03-02"
        )

    def test_merges_own_dated_records_newest_first(self) -> None:
        data = self.client.get(reverse("timeline")).data
        self.assertEqual(data["count"], 4)
        self.assertEqual(
            [(str(item["date"]), item["kind"], item["title"]) for item in data["results"]],
            [
                ("2026-04-01", "medication_ended", "Tablet"),
                ("2026-03-01", "incident", "Synthetic incident"),
                ("2026-02-01", "medication_started", "Tablet"),
                ("2025-01-01", "condition", "Dated"),
            ],
        )
        self.assertEqual(data["results"][1]["symptoms"], ["Headache"])
        self.assertEqual(data["results"][1]["verification"], "unverified")

    def test_includes_dated_reports(self) -> None:
        for user, title in ((self.user, "Blood test"), (self.other, "Private to B")):
            MedicalReport.objects.create(
                user=user, title=title, report_date="2026-05-01", file="x", file_size=1
            )
        data = self.client.get(reverse("timeline")).data
        self.assertEqual(data["count"], 5)
        self.assertEqual((data["results"][0]["kind"], data["results"][0]["title"]), ("report", "Blood test"))

    def test_is_paginated(self) -> None:
        HealthIncident.objects.bulk_create(
            HealthIncident(user=self.user, incident_date="2020-01-01", description=str(n))
            for n in range(20)
        )
        page = self.client.get(reverse("timeline"), {"page": 2}).data
        self.assertEqual((page["count"], len(page["results"])), (24, 4))

    def test_requires_sign_in(self) -> None:
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get(reverse("timeline")).status_code, 401)
