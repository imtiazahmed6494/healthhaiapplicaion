from datetime import date

from django.urls import reverse
from rest_framework.test import APITestCase

from apps.accounts.models import User
from apps.incidents.models import HealthIncident, IncidentSymptom
from apps.incidents.trends import months_ending


class TrendTests(APITestCase):
    def setUp(self) -> None:
        self.user = User.objects.create_user("synthetic.a@example.com")
        self.client.force_authenticate(self.user)

    def add(self, day: str, *symptoms: str, user: User | None = None) -> None:
        incident = HealthIncident.objects.create(
            user=user or self.user, incident_date=day, description="Synthetic"
        )
        for name in symptoms:
            IncidentSymptom.objects.create(incident=incident, symptom_name=name)

    def trends(self, until: str = "2026-03-15"):
        return self.client.get(reverse("trends"), {"until": until})

    def test_months_cross_a_year_boundary(self) -> None:
        months = months_ending(date(2026, 3, 15))
        self.assertEqual((len(months), months[0], months[-1]), (12, date(2025, 4, 1), date(2026, 3, 1)))
        self.assertIn(date(2025, 12, 1), months)

    def test_counts_own_incidents_and_symptoms(self) -> None:
        self.add("2026-03-01", "Headache", "headache")
        self.add("2026-03-15", "HEADACHE", "Nausea")
        self.add("2025-04-01")
        self.add("2025-03-31", "Too old")
        self.add("2026-03-16", "After the last day")
        other = User.objects.create_user("synthetic.b@example.com")
        self.add("2026-03-02", "Private to B", user=other)
        data = self.trends().data
        counts = {str(item["month"]): item["count"] for item in data["months"]}
        self.assertEqual((counts["2026-03-01"], counts["2025-04-01"]), (2, 1))
        self.assertEqual(sum(counts.values()), 3)
        self.assertEqual(
            data["symptoms"], [{"name": "headache", "count": 2}, {"name": "nausea", "count": 1}]
        )

    def test_empty_invalid_and_signed_out(self) -> None:
        self.assertEqual(self.client.get(reverse("trends")).data["symptoms"], [])
        self.assertEqual(self.trends("soon").status_code, 400)
        self.assertEqual(self.trends("0001-01-01").status_code, 400)
        self.client.force_authenticate(None)
        self.assertEqual(self.trends().status_code, 401)
