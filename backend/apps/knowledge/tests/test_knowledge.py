"""The documents are synthetic and are not medical advice."""
from unittest.mock import patch

from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from django.urls import reverse
from rest_framework.test import APITestCase

from ai_engine.llm.base import LLMNotConfigured, LLMRateLimited
from ai_engine.rag import retrieval
from ai_engine.tests.fakes import FakeEmbedder, FakeProvider, calls, says
from ai_engine.tests.test_rag import LONG, make_pdf
from ai_engine.tools.catalogue import registry_for
from apps.accounts.models import User
from apps.knowledge.models import KnowledgeChunk, KnowledgeDocument

DIABETES = "Synthetic: diabetes can cause thirst. " * 3
DENGUE = "Synthetic: dengue can cause fever and headache. " * 3


class KnowledgeTestCase(APITestCase):
    def setUp(self) -> None:
        cache.clear()
        self.admin = User.objects.create_user("synthetic.admin@example.com", is_staff=True)
        self.user = User.objects.create_user("synthetic.user@example.com")
        self.client.force_authenticate(self.admin)
        self.use(FakeEmbedder())

    def use(self, embedder: FakeEmbedder) -> None:
        self.embedder = embedder
        for module in ("apps.knowledge.services", "ai_engine.rag.retrieval"):
            patcher = patch(f"{module}.get_embedder", return_value=embedder)
            patcher.start()
            self.addCleanup(patcher.stop)

    def add(self, text: str = DIABETES, format: str = "json", **fields):
        body = {
            "title": "Synthetic page",
            "source_name": "Synthetic source",
            "source_url": "https://example.org/page",
            "text": text,
            **fields,
        }
        return self.client.post(
            reverse("admin-documents-list"),
            {name: value for name, value in body.items() if value is not None},
            format=format,
        )

    def act(self, name: str, pk: str, **body):
        return self.client.post(reverse(f"admin-documents-{name}", args=[pk]), body)

    def approved(self, text: str = DIABETES, **fields) -> str:
        pk = self.add(text, **fields).data["id"]
        self.assertEqual(self.act("review", pk, status="approved").status_code, 200)
        return pk

    def found(self, query: str) -> list[str]:
        return [passage.title for passage in retrieval.search(query)]


class DocumentTests(KnowledgeTestCase):
    def test_only_staff_can_use_it(self) -> None:
        pk = self.add().data["id"]
        self.client.force_authenticate(self.user)
        self.assertEqual(self.client.get(reverse("admin-documents-list")).status_code, 403)
        self.assertEqual(self.add(DENGUE).status_code, 403)
        self.assertEqual(self.act("review", pk, status="approved").status_code, 403)

    def test_a_new_document_waits_for_review(self) -> None:
        document = self.add(category="Diabetes", publication_date="2025-01-02").data
        self.assertEqual(document["review_status"], "pending")
        self.assertEqual(document["processing_status"], "completed")
        self.assertEqual(document["passages"], 1)
        passages = self.client.get(reverse("admin-documents-passages", args=[document["id"]])).data
        self.assertEqual(passages[0]["chunk_text"], DIABETES.strip())

    def test_reads_a_pdf_whatever_its_name(self) -> None:
        file = SimpleUploadedFile("page.exe", make_pdf("Diabetes and thirst.", LONG))
        response = self.add(None, "multipart", file=file)
        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(KnowledgeChunk.objects.get().metadata, {"page": 1, "last_page": 2})

    def test_refuses_bad_input(self) -> None:
        def refused(response) -> list[str]:
            self.assertEqual(response.status_code, 400)
            return list(response.data)

        self.assertEqual(refused(self.add("")), ["text"])
        self.assertEqual(refused(self.add("Too short")), ["text"])
        for url in ("javascript:alert(1)", "ftp://example.org/"):
            self.assertEqual(refused(self.add(source_url=url)), ["source_url"])
        self.assertEqual(refused(self.add(publication_date="2999-01-01")), ["publication_date"])
        binary = SimpleUploadedFile("a.txt", b"\xff\xfe\x00")
        self.assertEqual(refused(self.add(None, "multipart", file=binary)), ["file"])
        self.assertEqual(KnowledgeDocument.objects.count(), 0)

    def test_refuses_the_same_text_twice(self) -> None:
        self.add()
        self.assertIn("text", self.add(title="Other title").data)

    @override_settings(RAG_CHUNK_WORDS=10, RAG_CHUNK_OVERLAP_WORDS=0)
    def test_a_rate_limit_keeps_finished_passages(self) -> None:
        self.use(FakeEmbedder(None, LLMRateLimited("429")))
        document = self.add("Synthetic words about blood and other things here. " * 30).data
        self.assertEqual(document["processing_status"], "failed")
        self.assertEqual(document["processing_error"], "rate_limited")
        self.assertEqual(KnowledgeChunk.objects.exclude(embedding=None).count(), 20)
        self.assertEqual(self.act("review", document["id"], status="approved").status_code, 400)

        document = self.act("prepare", document["id"]).data
        self.assertEqual(document["processing_status"], "completed")
        self.assertEqual(len(self.embedder.passages), document["passages"])  # none twice

    def test_editing_needs_a_new_review(self) -> None:
        pk = self.approved()
        url = reverse("admin-documents-detail", args=[pk])
        document = self.client.patch(url, {"category": "Diabetes"}).data
        self.assertEqual((document["review_status"], document["review_date"]), ("pending", None))
        self.assertEqual(len(self.embedder.passages), 1)
        self.client.patch(url, {"title": "New title", "review_status": "approved"})
        self.assertEqual(KnowledgeDocument.objects.get().review_status, "pending")
        self.assertEqual(len(self.embedder.passages), 2)  # the title is part of the embedding

    def test_filters_by_status_and_title(self) -> None:
        self.approved(title="Diabetes")
        self.add(DENGUE, title="Dengue")
        url = reverse("admin-documents-list")
        self.assertEqual(self.client.get(url, {"status": "pending"}).data["count"], 1)
        self.assertEqual(self.client.get(url, {"search": "diab"}).data["count"], 1)

    def test_deleting_removes_the_passages(self) -> None:
        pk = self.approved()
        self.client.delete(reverse("admin-documents-detail", args=[pk]))
        self.assertEqual(KnowledgeChunk.objects.count(), 0)


class RetrievalTests(KnowledgeTestCase):
    def test_the_closest_passage_comes_first(self) -> None:
        self.approved(title="Diabetes")
        self.approved(DENGUE, title="Dengue")
        self.assertEqual(self.found("dengue fever"), ["Dengue", "Diabetes"])
        self.assertEqual(self.found("thirst"), ["Diabetes", "Dengue"])

    @override_settings(RAG_TOP_K=1)
    def test_returns_only_the_closest_few(self) -> None:
        self.approved()
        self.approved(DENGUE)
        self.assertEqual(len(self.found("fever")), 1)

    def test_finds_only_approved_and_prepared_documents(self) -> None:
        pk = self.approved()
        self.add(DENGUE)
        self.assertEqual(len(self.found("dengue")), 1)
        self.act("review", pk, status="rejected")
        self.assertEqual(self.found("diabetes"), [])
        self.act("review", pk, status="approved")
        KnowledgeDocument.objects.filter(pk=pk).update(processing_status="failed")
        self.assertEqual(self.found("diabetes"), [])

    def test_ignores_vectors_of_another_model(self) -> None:
        pk = self.approved()
        with override_settings(EMBEDDING_MODEL="another-model"):
            self.assertEqual(self.found("diabetes"), [])
            detail = self.client.get(reverse("admin-documents-detail", args=[pk])).data
            self.assertEqual(detail["processing_status"], "pending")
            self.act("prepare", pk)
            self.assertEqual(len(self.found("diabetes")), 1)


class ChatTests(KnowledgeTestCase):
    def ask(self, *responses, conversation_id=None, message="What causes thirst?") -> dict:
        self.provider = FakeProvider(*responses)
        self.client.force_authenticate(self.user)
        with patch("apps.conversations.services.get_providers", return_value=[self.provider]):
            response = self.client.post(
                reverse("ai-chat"),
                {"message": message, "language": "en", "conversation_id": conversation_id},
                format="json",
            )
        self.client.force_authenticate(self.admin)
        self.assertEqual(response.status_code, 200, response.data)
        return response.data

    search = staticmethod(lambda: calls("search_medical_knowledge", query="thirst"))

    def test_the_tool_exists_only_with_an_approved_document(self) -> None:
        def names():
            return [spec.name for spec in registry_for(False).specs]

        self.add()
        self.assertNotIn("search_medical_knowledge", names())
        self.approved(DENGUE)
        self.assertIn("search_medical_knowledge", names())

    def test_shows_only_the_cited_and_retrieved_source(self) -> None:
        self.approved(title="Diabetes")
        self.approved(DENGUE, title="Dengue")
        data = self.ask(self.search(), says("Diabetes can cause thirst [S1]. Also this [S8]."))
        reply = data["reply"]
        self.assertEqual(reply["content"], "Diabetes can cause thirst [1]. Also this.")
        self.assertEqual([source["title"] for source in reply["sources"]], ["Diabetes"])
        self.assertEqual(reply["sources"][0]["url"], "https://example.org/page")
        system, messages, _ = self.provider.requests[1]
        self.assertIn("[S1]", system)
        self.assertEqual(messages[-1].tool_results[0].output["passages"][0]["title"], "Diabetes")

        self.ask(says("Yes."), conversation_id=data["conversation_id"])
        history = [message.text for message in self.provider.requests[0][1]]
        self.assertIn("Diabetes can cause thirst. Also this.", history)

    def test_a_citation_without_a_search_is_removed(self) -> None:
        self.approved()
        reply = self.ask(says("Diabetes can cause thirst [S1] [1]."))["reply"]
        self.assertEqual((reply["content"], reply["sources"]), ("Diabetes can cause thirst.", []))

    def test_a_withheld_answer_has_no_sources(self) -> None:
        self.approved()
        reply = self.ask(self.search(), says("You definitely have diabetes [S1]."))["reply"]
        self.assertEqual(reply["sources"], [])

    def test_answers_without_sources_when_the_search_fails(self) -> None:
        self.approved()
        self.use(FakeEmbedder(LLMNotConfigured("404 NOT_FOUND")))
        reply = self.ask(self.search(), says("In general, drink water."))["reply"]
        self.assertEqual((reply["sources"], reply["tools_used"]), ([], []))
