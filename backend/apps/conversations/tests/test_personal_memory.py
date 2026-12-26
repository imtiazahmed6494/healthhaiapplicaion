from ai_engine import prompts
from ai_engine.tests.fakes import FakeProvider, calls, says
from apps.consents import ai_memory
from apps.health_records.models import Allergy

from .test_chat_api import ChatTestCase


class PersonalMemoryTests(ChatTestCase):
    def setUp(self) -> None:
        super().setUp()
        self.allergy = Allergy.objects.create(user=self.user, allergen="Synthetic pollen")

    def ask(self, **body) -> tuple[dict, FakeProvider]:
        provider = FakeProvider(calls("get_allergies"), says("Your records list pollen."))
        return self.send("Which allergies do I have?", provider, **body).data, provider

    def test_without_consent_nothing_reaches_the_model(self) -> None:
        # The client asks for it, but the stored answer decides.
        data, provider = self.ask(use_personal_memory=True)
        self.assertFalse(data["reply"]["personal_context_used"])
        self.assertNotIn("Synthetic pollen", str(provider.requests))
        self.assertNotIn("get_allergies", [tool.name for tool in provider.requests[0][2]])

    def test_with_consent_shows_the_records_used(self) -> None:
        ai_memory.save(self.user, True)
        data, provider = self.ask()
        self.assertIn("Synthetic pollen", str(provider.requests[1][1]))
        reply = data["reply"]
        self.assertTrue(reply["personal_context_used"])
        self.assertEqual(
            reply["personal_context"],
            [
                {
                    "kind": "allergy",
                    "id": str(self.allergy.pk),
                    "title": "Synthetic pollen",
                    "date": None,
                    "source_type": "user",
                    "verification_status": "unverified",
                }
            ],
        )

    def test_can_be_turned_off_for_one_message(self) -> None:
        ai_memory.save(self.user, True)
        data, provider = self.ask(use_personal_memory=False)
        self.assertFalse(data["reply"]["personal_context_used"])
        self.assertNotIn("Synthetic pollen", str(provider.requests))

    def test_earlier_answers_from_records_are_left_out_after_turning_it_off(self) -> None:
        ai_memory.save(self.user, True)
        conversation_id = self.ask()[0]["conversation_id"]

        def history() -> str:
            provider = FakeProvider(says("Synthetic answer."))
            self.send("And now?", provider, conversation_id=conversation_id)
            return str(provider.requests[0][1])

        self.assertIn("Your records list pollen.", history())
        ai_memory.save(self.user, False)
        after = history()
        self.assertNotIn("pollen", after)
        self.assertIn(prompts.LEFT_OUT, after)
