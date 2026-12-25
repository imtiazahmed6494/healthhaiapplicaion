from unittest.mock import patch

from django.core.cache import cache
from django.test import override_settings
from django.urls import reverse
from rest_framework.test import APITestCase
from rest_framework.throttling import ScopedRateThrottle

from ai_engine.llm.base import LLMRateLimited, LLMUnavailable, Role
from ai_engine.tests.fakes import FakeProvider, calls, says
from apps.accounts.models import User
from apps.conversations import services
from apps.conversations.models import Conversation, Message
from apps.incidents.models import HealthIncident
from apps.profiles.models import UserProfile


class ChatTestCase(APITestCase):
    def setUp(self) -> None:
        cache.clear()
        self.user = User.objects.create_user("synthetic.a@example.com")
        self.other = User.objects.create_user("synthetic.b@example.com")
        self.client.force_authenticate(self.user)

    def send(self, text: str, provider: FakeProvider | None = None, **body):
        provider = provider or FakeProvider(says("Synthetic answer."))
        with patch.object(services, "get_providers", return_value=[provider]):
            return self.client.post(
                reverse("ai-chat"), {"message": text, **body}, format="json"
            )


class ChatTests(ChatTestCase):
    def test_keeps_a_conversation(self) -> None:
        first = self.send("  Hello   there ")
        self.assertEqual(first.status_code, 200)
        self.assertEqual(first.data["reply"]["content"], "Synthetic answer.")
        self.assertEqual(first.data["reply"]["urgency"], "none_matched")
        self.assertEqual(first.data["reply"]["sources"], [])

        provider = FakeProvider(says("Second answer."))
        conversation_id = first.data["conversation_id"]
        self.send("And now?", provider, conversation_id=conversation_id)
        sent = [(message.role, message.text) for message in provider.requests[0][1]]
        self.assertEqual(
            sent,
            [
                (Role.USER, "Hello   there"),
                (Role.ASSISTANT, "Synthetic answer."),
                (Role.USER, "And now?"),
            ],
        )
        detail = self.client.get(reverse("conversations-detail", args=[conversation_id]))
        self.assertEqual(detail.data["title"], "Hello there")
        self.assertEqual(len(detail.data["messages"]), 4)

    def test_warning_sign_never_reaches_the_ai(self) -> None:
        provider = FakeProvider(says("Should not be used."))
        response = self.send("I have chest pain", provider)
        self.assertEqual(response.data["reply"]["urgency"], "emergency")
        self.assertIn("999", response.data["reply"]["content"])
        self.assertEqual(provider.requests, [])
        self.assertEqual(Message.objects.count(), 2)

    @override_settings(LLM_API_KEY="")
    def test_without_a_key(self) -> None:
        with self.assertLogs("apps.conversations", "WARNING"):
            response = self.client.post(reverse("ai-chat"), {"message": "Hi"}, format="json")
        self.assertEqual((response.status_code, response.data["code"]), (503, "not_configured"))
        response = self.client.post(reverse("ai-chat"), {"message": "chest pain"}, format="json")
        self.assertEqual(response.data["reply"]["urgency"], "emergency")

    def test_provider_failure_stores_nothing(self) -> None:
        for error, code in ((LLMRateLimited("429"), "busy"), (LLMUnavailable("x"), "unavailable")):
            with self.assertLogs("apps.conversations", "WARNING") as logs:
                response = self.send("Private words", FakeProvider(error))
            self.assertEqual((response.status_code, response.data["code"]), (503, code))
            self.assertNotIn("Private words", str(logs.output))
        self.assertFalse(Conversation.objects.exists())

    def test_rate_limit_does_not_hide_emergency_guidance(self) -> None:
        with patch.dict(ScopedRateThrottle.THROTTLE_RATES, {"ai_chat": "1/hour"}):
            self.assertEqual(self.send("Hello").status_code, 200)
            self.assertEqual(self.send("Hello again").status_code, 429)
            self.assertEqual(self.send("I can't breathe").status_code, 200)

    def test_rejects_bad_input(self) -> None:
        for body in ({"message": " "}, {"message": "x" * 2001}, {"message": "Hi", "language": "fr"}):
            response = self.client.post(reverse("ai-chat"), body, format="json")
            self.assertEqual(response.status_code, 400)

    def test_language_follows_the_profile_and_the_script(self) -> None:
        UserProfile.objects.update_or_create(
            user=self.user, defaults={"preferred_language": "bn"}
        )
        self.assertIn("৯৯৯", self.send("chest pain").data["reply"]["content"])
        self.assertIn("call 999", self.send("chest pain", language="en").data["reply"]["content"])
        self.assertIn("৯৯৯", self.send("বুকে ব্যথা", language="en").data["reply"]["content"])

    def test_a_full_conversation(self) -> None:
        conversation_id = self.send("Hello").data["conversation_id"]
        with patch.object(services, "MAX_MESSAGES", 2):
            response = self.send("More", conversation_id=conversation_id)
        self.assertEqual(response.status_code, 400)

    def test_requires_sign_in(self) -> None:
        self.client.force_authenticate(None)
        self.assertEqual(self.send("chest pain").status_code, 401)


class ConversationTests(ChatTestCase):
    def test_other_users_get_404(self) -> None:
        provider = FakeProvider(
            calls("propose_health_incident", description="Synthetic"), says("Shown below.")
        )
        sent = self.send("Save this", provider).data
        detail = reverse("conversations-detail", args=[sent["conversation_id"]])
        self.client.force_authenticate(self.other)
        self.assertEqual(self.client.get(reverse("conversations-list")).data["count"], 0)
        self.assertEqual(self.client.get(detail).status_code, 404)
        self.assertEqual(self.client.delete(detail).status_code, 404)
        self.assertEqual(
            self.send("Hi", conversation_id=sent["conversation_id"]).status_code, 404
        )
        reply_id = sent["reply"]["id"]
        feedback = {"message_id": reply_id, "feedback": "helpful"}
        self.assertEqual(
            self.client.post(reverse("ai-feedback"), feedback, format="json").status_code, 404
        )
        save = reverse("ai-save-incident", args=[reply_id])
        self.assertEqual(
            self.client.post(save, {"incident_date": "2026-01-10"}, format="json").status_code, 404
        )

    def test_newest_activity_first_and_delete(self) -> None:
        first = self.send("First").data["conversation_id"]
        second = self.send("Second").data["conversation_id"]
        self.send("Again", conversation_id=first)
        listed = self.client.get(reverse("conversations-list")).data["results"]
        self.assertEqual([item["id"] for item in listed], [str(first), str(second)])
        self.assertNotIn("messages", listed[0])
        self.client.delete(reverse("conversations-detail", args=[first]))
        self.assertEqual(Message.objects.count(), 2)

    def test_feedback(self) -> None:
        reply_id = self.send("Hello").data["reply"]["id"]
        for value in ("helpful", "not_helpful", ""):
            response = self.client.post(
                reverse("ai-feedback"), {"message_id": reply_id, "feedback": value}, format="json"
            )
            self.assertEqual(response.data["feedback"], value)


class SaveIncidentTests(ChatTestCase):
    def propose(self, **arguments) -> dict:
        provider = FakeProvider(
            calls("propose_health_incident", **arguments), says("Please check it below.")
        )
        return self.send("Please record my headache", provider).data["reply"]

    def save(self, reply: dict, day: str = "2026-01-10"):
        url = reverse("ai-save-incident", args=[reply["id"]])
        return self.client.post(url, {"incident_date": day}, format="json")

    def test_saved_only_after_confirmation(self) -> None:
        reply = self.propose(description="Synthetic headache", severity="mild", symptoms=["headache"])
        self.assertEqual(reply["incident_proposal"]["symptoms"], ["headache"])
        self.assertFalse(HealthIncident.objects.exists())

        self.assertEqual(self.save(reply).status_code, 201)
        incident = HealthIncident.objects.get()
        self.assertEqual(incident.user, self.user)
        self.assertEqual(incident.source_type, "ai_conversation")
        self.assertEqual(incident.verification_status, "user_confirmed")
        self.assertEqual(incident.symptoms.get().symptom_name, "headache")

        self.assertEqual(self.save(reply).status_code, 400)
        self.assertEqual(HealthIncident.objects.count(), 1)

    def test_rejects_a_future_date_and_messages_without_a_proposal(self) -> None:
        self.assertEqual(self.save(self.propose(description="x"), "2999-01-01").status_code, 400)
        self.assertEqual(self.save(self.send("Hello").data["reply"]).status_code, 400)
        self.assertFalse(HealthIncident.objects.exists())
