from datetime import date

from django.test import TestCase

from ai_engine.llm.base import ToolCall
from ai_engine.memory import records
from ai_engine.tools.catalogue import registry_for
from apps.accounts.models import User
from apps.consents import ai_memory
from apps.consents.models import UserConsent
from apps.health_records.models import Allergy, MedicalHistory, Medication
from apps.incidents.models import HealthIncident, IncidentSymptom
from apps.profiles.models import UserProfile

PERSONAL_TOOLS = {
    "get_health_profile",
    "get_medical_history",
    "get_allergies",
    "get_medications",
    "search_health_incidents",
}


class MemoryTests(TestCase):
    @classmethod
    def setUpTestData(cls) -> None:
        cls.user = User.objects.create_user("synthetic.a@example.com")
        cls.other = User.objects.create_user("synthetic.b@example.com")
        for owner, name in ((cls.user, "mine"), (cls.other, "theirs")):
            Allergy.objects.create(user=owner, allergen=f"Synthetic {name}")
            MedicalHistory.objects.create(user=owner, condition_name=f"Synthetic {name}")
            Medication.objects.create(
                user=owner, medication_name=f"Synthetic {name}", strength="500 mg"
            )
            HealthIncident.objects.create(
                user=owner, incident_date=date(2026, 1, 10), description=f"Headache {name}"
            )
        ai_memory.save(cls.user, True)

    def run_tool(self, name: str, user: User | None = None, **arguments):
        return registry_for(True).execute(ToolCall(name, arguments), user or self.user)

    def test_tools_exist_only_with_permission(self) -> None:
        without = {spec.name for spec in registry_for(False).specs}
        self.assertFalse(without & PERSONAL_TOOLS)
        self.assertEqual({spec.name for spec in registry_for(True).specs} - without, PERSONAL_TOOLS)

    def test_every_tool_checks_the_consent_itself(self) -> None:
        for name in PERSONAL_TOOLS:
            with self.subTest(tool=name), self.assertLogs("ai_engine", "ERROR"):
                outcome = self.run_tool(name, user=self.other)
                self.assertFalse(outcome.ok)
                self.assertNotIn("theirs", str(outcome))

    def test_an_old_consent_text_does_not_count(self) -> None:
        self.assertTrue(ai_memory.is_allowed(self.user))
        UserConsent.objects.filter(user=self.user).update(policy_version="2020-01-01")
        self.assertFalse(ai_memory.is_allowed(self.user))

    def test_reads_only_own_records(self) -> None:
        for name in PERSONAL_TOOLS - {"get_health_profile"}:
            with self.subTest(tool=name):
                outcome = self.run_tool(name)
                self.assertEqual(outcome.output["total"], 1)
                self.assertIn("mine", str(outcome))
                self.assertNotIn("theirs", str(outcome))

    def test_the_model_cannot_choose_a_user(self) -> None:
        self.assertFalse(self.run_tool("get_allergies", user_id=str(self.other.pk)).ok)

    def test_keeps_source_and_verification(self) -> None:
        Allergy.objects.filter(user=self.user).update(
            source_type="doctor", verification_status="clinician_verified"
        )
        outcome = self.run_tool("get_allergies")
        sent = outcome.output["records"][0]
        self.assertEqual((sent["source"], sent["checked_by_clinician"]), ("doctor", True))
        shown = outcome.personal_context[0]
        self.assertEqual(shown["verification_status"], "clinician_verified")
        self.assertFalse(
            self.run_tool("get_medical_history").output["records"][0]["checked_by_clinician"]
        )

    def test_leaves_out_doses_and_identity(self) -> None:
        self.assertNotIn("500", str(self.run_tool("get_medications").output))
        UserProfile.objects.create(
            user=self.user, display_name="Synthetic Name", date_of_birth=date(2000, 1, 1)
        )
        output = str(self.run_tool("get_health_profile").output)
        self.assertIn("age", output)
        for private in ("Synthetic Name", "2000", self.user.email):
            self.assertNotIn(private, output)

    def test_searches_incidents(self) -> None:
        dizzy = HealthIncident.objects.create(
            user=self.user, incident_date=date(2026, 3, 1), description="Felt unwell"
        )
        IncidentSymptom.objects.create(incident=dizzy, symptom_name="Dizziness")
        IncidentSymptom.objects.create(incident=dizzy, symptom_name="Slight dizziness")

        def found(**arguments) -> list[str]:
            output = self.run_tool("search_health_incidents", **arguments).output
            return [record["name"] for record in output["records"]]

        self.assertEqual(found(), ["Felt unwell", "Headache mine"])
        self.assertEqual(found(keywords=["dizz", "মাথা ঘোরা"]), ["Felt unwell"])
        self.assertEqual(found(keywords=["fever"]), [])
        self.assertEqual(found(until="2026-02-01"), ["Headache mine"])
        self.assertEqual(found(since="2026-02-01"), ["Felt unwell"])

    def test_finds_both_encodings_of_a_bangla_letter(self) -> None:
        composed, decomposed = "পা\u09dfে", "পা\u09af\u09bcে"
        for stored, searched in ((composed, decomposed), (decomposed, composed)):
            HealthIncident.objects.filter(user=self.user).update(description=stored)
            self.assertEqual(records.incidents(self.user, [searched]).total, 1)

    def test_limits_the_number_of_records(self) -> None:
        Allergy.objects.bulk_create(
            Allergy(user=self.user, allergen=f"Synthetic {number}") for number in range(30)
        )
        output = self.run_tool("get_allergies").output
        self.assertEqual((output["total"], len(output["records"])), (31, records.MAX_RECORDS))
