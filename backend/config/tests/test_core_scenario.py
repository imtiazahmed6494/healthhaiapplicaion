"""The core scenario of the project plan, through the real API with real sign-ins.

Google is replaced by prepared answers. All names, records and documents are invented.
"""
from unittest.mock import patch

from django.core.cache import cache
from rest_framework.test import APIClient, APITestCase

from ai_engine.tests.fakes import FakeEmbedder, FakeProvider, calls, says
from apps.accounts.models import User

PASSWORD = "correct-Horse-battery-9"
DOCUMENT = "Synthetic text: a headache can have many causes, such as fever or thirst. " * 3


class CoreScenarioTests(APITestCase):
    def setUp(self) -> None:
        cache.clear()
        for module in ("apps.knowledge.services", "ai_engine.rag.retrieval"):
            patcher = patch(f"{module}.get_embedder", return_value=FakeEmbedder())
            patcher.start()
            self.addCleanup(patcher.stop)

    def sign_in(self, email: str, role: str = "user") -> APIClient:
        client = APIClient()
        body = {"email": email, "password": PASSWORD, "role": role}
        response = client.post("/api/auth/login/", body, format="json")
        self.assertEqual(response.status_code, 200, response.data)
        client.credentials(HTTP_AUTHORIZATION=f"Bearer {response.data['access']}")
        return client

    def post(self, client: APIClient, path: str, body: dict, status: int = 201) -> dict:
        response = client.post(path, body, format="json")
        self.assertEqual(response.status_code, status, response.data)
        return response.data

    def new_user(self, admin: APIClient, email: str) -> APIClient:
        self.post(APIClient(), "/api/auth/register/", {"email": email, "password": PASSWORD})
        waiting = admin.get("/api/admin/users/", {"status": "waiting"}).data["results"]
        self.assertEqual([account["email"] for account in waiting], [email])
        path = f"/api/admin/users/{waiting[0]['id']}/"
        self.assertEqual(admin.patch(path, {"is_active": True}, format="json").status_code, 200)
        return self.sign_in(email)

    def ask(self, client: APIClient, message: str, provider: FakeProvider, **body) -> dict:
        with patch("apps.conversations.services.get_providers", return_value=[provider]):
            return self.post(client, "/api/ai/chat/", {"message": message, **body}, 200)

    def test_core_scenario(self) -> None:
        User.objects.create_superuser("synthetic.admin@example.com", PASSWORD)
        admin = self.sign_in("synthetic.admin@example.com", "admin")
        user = self.new_user(admin, "synthetic.a@example.com")
        other = self.new_user(admin, "synthetic.b@example.com")

        # The administrator approves a medical document.
        document = self.post(
            admin,
            "/api/admin/documents/",
            {
                "title": "Synthetic headache page",
                "source_name": "Synthetic source",
                "source_url": "https://example.org/headache",
                "text": DOCUMENT,
            },
        )
        review = f"/api/admin/documents/{document['id']}/review/"
        self.post(admin, review, {"status": "approved"}, 200)

        # Both users have an earlier headache on record. Only the first lets the assistant read it.
        for client, text in ((user, "Headache after travel"), (other, "Headache of another user")):
            incident = {"description": text, "incident_date": "2026-01-10", "symptoms": []}
            self.post(client, "/api/health/incidents/", incident)
        memory = user.get("/api/consents/ai-memory/").data
        self.assertFalse(memory["enabled"])
        consent = {"enabled": True, "policy_version": memory["policy_version"]}
        self.assertEqual(
            user.put("/api/consents/ai-memory/", consent, format="json").status_code, 200
        )

        # One message uses the records, the documents and the save card together.
        provider = FakeProvider(
            calls("search_health_incidents", keywords=["headache"]),
            calls("search_medical_knowledge", query="causes of headache"),
            calls("propose_health_incident", description="Headache since this morning"),
            says("Your records show an earlier headache. It can have many causes [S1]."),
        )
        chat = self.ask(user, "I have a headache again. Please record it.", provider)
        reply = chat["reply"]
        self.assertEqual(reply["urgency"], "none_matched")
        self.assertEqual(
            [record["title"] for record in reply["personal_context"]], ["Headache after travel"]
        )
        self.assertNotIn("another user", str(provider.requests))
        self.assertEqual(
            [source["title"] for source in reply["sources"]], ["Synthetic headache page"]
        )
        self.assertIn("[1]", reply["content"])

        # Nothing is saved before the user confirms.
        self.assertEqual(user.get("/api/health/incidents/").data["count"], 1)
        save = f"/api/ai/messages/{reply['id']}/save-incident/"
        self.post(other, save, {"incident_date": "2026-02-01"}, 404)
        self.post(user, save, {"incident_date": "2026-02-01"})
        saved = user.get("/api/health/incidents/").data["results"][0]
        self.assertEqual(saved["source_type"], "ai_conversation")
        self.assertEqual(saved["verification_status"], "user_confirmed")
        titles = [entry["title"] for entry in user.get("/api/health/timeline/").data["results"]]
        self.assertEqual(titles, ["Headache since this morning", "Headache after travel"])

        # Without the consent, the same question gives the model no access to records.
        provider = FakeProvider(calls("search_health_incidents"), says("I cannot see records."))
        reply = self.ask(other, "Did I have a headache before?", provider)["reply"]
        self.assertFalse(reply["personal_context_used"])
        self.assertNotIn("Headache of another user", str(provider.requests))

        # A warning sign is answered by the rules, in the same chat, without the model.
        provider = FakeProvider(says("Should not be used."))
        urgent = self.ask(
            user, "Now I have chest pain", provider, conversation_id=chat["conversation_id"]
        )
        self.assertEqual(urgent["reply"]["urgency"], "emergency")
        self.assertEqual(provider.requests, [])

        # Deleting the account removes the records and chats of that user only.
        self.post(user, "/api/auth/delete-account/", {"current_password": PASSWORD}, 204)
        self.assertEqual(user.get("/api/health/incidents/").status_code, 401)
        self.assertEqual(other.get("/api/health/incidents/").data["count"], 1)
