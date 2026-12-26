from django.urls import reverse
from rest_framework.test import APITestCase

from apps.accounts.models import User
from apps.consents import ai_memory
from apps.consents.models import UserConsent
from apps.health_records.models import Allergy


class AiMemoryTests(APITestCase):
    def setUp(self) -> None:
        self.user = User.objects.create_user("synthetic.a@example.com")
        self.other = User.objects.create_user("synthetic.b@example.com")
        self.client.force_authenticate(self.user)
        self.url = reverse("ai-memory")

    def put(self, **body):
        return self.client.put(self.url, body, format="json")

    def test_off_until_the_user_agrees(self) -> None:
        Allergy.objects.create(user=self.user, allergen="Synthetic")
        Allergy.objects.create(user=self.other, allergen="Synthetic")
        state = self.client.get(self.url).data
        self.assertFalse(state["enabled"])
        self.assertEqual(state["records"]["allergies"], 1)

        response = self.put(enabled=True, policy_version=state["policy_version"])
        self.assertTrue(response.data["enabled"])
        self.assertTrue(ai_memory.is_allowed(self.user))
        self.assertFalse(ai_memory.is_allowed(self.other))

        self.assertFalse(self.put(enabled=False).data["enabled"])
        self.assertFalse(ai_memory.is_allowed(self.user))
        self.assertEqual(UserConsent.objects.count(), 1)

    def test_needs_the_current_text(self) -> None:
        for body in ({"enabled": True}, {"enabled": True, "policy_version": "2020-01-01"}, {}):
            self.assertEqual(self.put(**body).status_code, 400)
        self.assertFalse(UserConsent.objects.exists())

    def test_the_bangla_text_has_its_own_version(self) -> None:
        self.client.credentials(HTTP_ACCEPT_LANGUAGE="bn")
        state = self.client.get(self.url).data
        self.assertIn("সহকারী", state["text"])
        self.assertTrue(state["policy_version"].endswith("-bn"))
        self.assertTrue(self.put(enabled=True, policy_version=state["policy_version"]).data["enabled"])

    def test_requires_sign_in(self) -> None:
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get(self.url).status_code, 401)
