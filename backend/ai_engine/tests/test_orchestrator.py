from unittest.mock import patch

from django.core.management import call_command
from django.test import TestCase

from ai_engine import orchestrator, prompts
from ai_engine.llm.base import FinishReason, LLMUnavailable, ToolCall
from ai_engine.tools.catalogue import registry
from apps.accounts.models import User
from apps.incidents.models import HealthIncident

from .fakes import FakeProvider, calls, says


class ToolTests(TestCase):
    @classmethod
    def setUpTestData(cls) -> None:
        cls.user = User.objects.create_user("synthetic.a@example.com")
        call_command("load_sample_doctors", stdout=open("/dev/null", "w"))

    def run_tool(self, name: str, **arguments):
        return registry.execute(ToolCall(name, arguments), self.user)

    def test_schemas_match_the_checked_arguments(self) -> None:
        for spec in registry.specs:
            tool = registry._tools[spec.name]
            fields = tool.arguments().fields
            self.assertEqual(set(spec.parameters["properties"]), set(fields), spec.name)
            required = {name for name, field in fields.items() if field.required}
            self.assertEqual(set(spec.parameters.get("required", [])), required, spec.name)

    def test_search_labels_sample_doctors(self) -> None:
        output = self.run_tool("search_doctors", specialty="cardiology", city="dhaka").output
        self.assertEqual(output["total"], 1)
        self.assertEqual(output["doctors"][0]["status"], "Sample, not a real doctor")

    def test_search_is_limited(self) -> None:
        output = self.run_tool("search_doctors").output
        self.assertEqual((output["total"], len(output["doctors"])), (24, 5))

    def test_rejects_unknown_tools_and_arguments(self) -> None:
        self.assertFalse(self.run_tool("run_sql", query="select 1").ok)
        self.assertFalse(self.run_tool("search_doctors", user_id="1").ok)
        self.assertFalse(self.run_tool("search_doctors", city="x" * 101).ok)
        self.assertFalse(self.run_tool("propose_health_incident").ok)
        self.assertFalse(
            self.run_tool("propose_health_incident", description="x", severity="deadly").ok
        )

    def test_a_crash_becomes_a_result(self) -> None:
        with patch("ai_engine.tools.catalogue.search_doctors", side_effect=RuntimeError("secret")):
            with self.assertLogs("ai_engine", "ERROR") as logs:
                outcome = self.run_tool("search_doctors")
        self.assertFalse(outcome.ok)
        self.assertNotIn("secret", str(outcome.output) + str(logs.output))

    def test_proposing_an_incident_saves_nothing(self) -> None:
        outcome = self.run_tool("propose_health_incident", description="Synthetic headache")
        self.assertEqual(outcome.incident_proposal["description"], "Synthetic headache")
        self.assertFalse(HealthIncident.objects.exists())


class OrchestratorTests(TestCase):
    @classmethod
    def setUpTestData(cls) -> None:
        cls.user = User.objects.create_user("synthetic.a@example.com")

    def answer(self, provider: FakeProvider) -> orchestrator.Answer:
        return orchestrator.answer(
            user=self.user,
            message="Synthetic question",
            history=[],
            language="en",
            provider=provider,
            registry=registry,
        )

    def test_returns_tool_results_to_the_model(self) -> None:
        provider = FakeProvider(calls("list_doctor_specialties"), says("Here is the list."))
        result = self.answer(provider)
        self.assertEqual(result.text, "Here is the list.")
        self.assertEqual(result.tools_used, ["list_doctor_specialties"])
        tool_message = provider.requests[1][1][-1]
        self.assertEqual(tool_message.tool_results[0].output, {"specialties": []})

    def test_failed_tools_are_not_listed_as_used(self) -> None:
        self.assertEqual(self.answer(FakeProvider(calls("run_sql"), says("Hello."))).tools_used, [])

    def test_stops_a_model_that_never_answers(self) -> None:
        provider = FakeProvider(calls("list_doctor_specialties"))
        with self.assertRaises(LLMUnavailable):
            self.answer(provider)
        self.assertEqual(len(provider.requests), orchestrator.MAX_ROUNDS)
        self.assertEqual(provider.requests[-1][2], [])  # no tools in the last round

    def test_stops_at_the_deadline(self) -> None:
        with patch.object(orchestrator, "DEADLINE_SECONDS", -1), self.assertRaises(LLMUnavailable):
            self.answer(FakeProvider(says("Too late.")))

    def test_withholds_unsafe_and_blocked_answers(self) -> None:
        for response in (says("Take 500 mg now."), says("", FinishReason.BLOCKED)):
            with self.assertLogs("ai_engine", "WARNING") as logs:
                result = self.answer(FakeProvider(response))
            self.assertTrue(result.withheld)
            self.assertEqual(result.text, prompts.WITHHELD["en"])
            self.assertNotIn("500", str(logs.output))

    def test_marks_a_shortened_answer(self) -> None:
        result = self.answer(FakeProvider(says("Rest and", FinishReason.LENGTH)))
        self.assertIn(prompts.CUT_SHORT["en"], result.text)
