"""Extraction, chunking and citations. The passages are synthetic."""
from unittest.mock import patch

from django.test import SimpleTestCase
from google.genai import errors, types

from ai_engine.llm.base import LLMRateLimited, LLMUnavailable
from ai_engine.rag import extraction
from ai_engine.rag.chunking import split
from ai_engine.rag.citations import Citations, strip_numbers
from ai_engine.rag.extraction import ExtractionError, Page
from ai_engine.rag.gemini_embedder import GeminiEmbedder
from ai_engine.rag.retrieval import Passage


def make_pdf(*pages: str) -> bytes:
    """A minimal PDF with one line of ASCII text for each line of a page."""
    objects = [b"<< /Type /Catalog /Pages 2 0 R >>", b"", b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"]
    kids = []
    for text in pages:
        lines = "".join(f"({line}) Tj T* " for line in text.splitlines())
        stream = f"BT /F1 12 Tf 14 TL 50 750 Td {lines}ET".encode()
        objects.append(b"<< /Length %d >>\nstream\n%s\nendstream" % (len(stream), stream))
        objects.append(
            b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents %d 0 R "
            b"/Resources << /Font << /F1 3 0 R >> >> >>" % len(objects)
        )
        kids.append(b"%d 0 R" % len(objects))
    objects[1] = b"<< /Type /Pages /Count %d /Kids [%s] >>" % (len(kids), b" ".join(kids))
    result, offsets = b"%PDF-1.4\n", []
    for number, body in enumerate(objects, start=1):
        offsets.append(len(result))
        result += b"%d 0 obj\n%s\nendobj\n" % (number, body)
    table = b"".join(b"%010d 00000 n \n" % offset for offset in offsets)
    return result + b"xref\n0 %d\n0000000000 65535 f \n%strailer\n<< /Size %d /Root 1 0 R >>\nstartxref\n%d\n%%%%EOF" % (
        len(objects) + 1, table, len(objects) + 1, len(result)
    )


LONG = "Synthetic text about thirst and other signs, long enough to count as a page."


class ExtractionTests(SimpleTestCase):
    def assert_refused(self, code: str, function, content) -> None:
        with self.assertRaises(ExtractionError) as caught:
            function(content)
        self.assertEqual(caught.exception.code, code)

    def test_reads_pdf_pages_and_joins_wrapped_lines(self) -> None:
        pages = extraction.from_pdf(make_pdf("Drink water when\nthe weather is hot.", LONG))
        self.assertEqual([page.number for page in pages], [1, 2])
        self.assertEqual(pages[0].text, "Drink water when the weather is hot.")

    def test_refuses_what_it_cannot_read(self) -> None:
        self.assert_refused("unreadable", extraction.from_pdf, b"%PDF-1.7 broken")
        self.assert_refused("no_text", extraction.from_pdf, make_pdf("1", "2"))
        self.assert_refused("not_text", extraction.from_text_file, b"\xff\xfe\x00binary")
        self.assert_refused("no_text", extraction.from_text, "Too short")

    def test_cleaning_keeps_paragraphs_and_bangla_joiners(self) -> None:
        self.assertEqual(extraction.clean("a \x00 b\r\n\r\n\r\n\r\nc"), "a b\n\nc")
        self.assertEqual(extraction.clean("র\u200d্যাশ"), "র\u200d্যাশ")


class ChunkingTests(SimpleTestCase):
    def test_overlap_and_no_lost_words(self) -> None:
        words = [f"w{n}" for n in range(250)]
        chunks = split([Page(" ".join(words))], size=100, overlap=20)
        self.assertEqual([len(chunk.text.split()) for chunk in chunks], [100, 100, 90])
        self.assertEqual(chunks[0].text.split()[-20:], chunks[1].text.split()[:20])
        self.assertEqual({w for chunk in chunks for w in chunk.text.split()}, set(words))

    def test_ends_at_a_sentence_near_the_limit(self) -> None:
        text = " ".join(["word"] * 89 + ["end."] + ["next"] * 60)
        self.assertTrue(split([Page(text)], size=100, overlap=10)[0].text.endswith("end."))

    def test_keeps_page_numbers_and_sections(self) -> None:
        pages = [Page("# Signs\none two", 1), Page("three four\n# Care\nfive", 2)]
        chunks = split(pages, size=50, overlap=5)
        self.assertEqual([chunk.text for chunk in chunks], ["one two three four", "five"])
        self.assertEqual(chunks[0].metadata, {"page": 1, "last_page": 2, "section": "Signs"})
        self.assertEqual(chunks[1].metadata, {"page": 2, "section": "Care"})


def passage(chunk_id: int, text: str = "Synthetic passage.") -> Passage:
    return Passage(chunk_id, text, f"Title {chunk_id}", "Source", "https://example.org/", 3, "", None)


class CitationTests(SimpleTestCase):
    def setUp(self) -> None:
        self.citations = Citations()
        self.given = self.citations.add([passage(10), passage(20), passage(30)])

    def test_the_same_passage_keeps_its_id(self) -> None:
        again = self.citations.add([passage(20), passage(40)])
        self.assertEqual([item["source_id"] for item in self.given], ["S1", "S2", "S3"])
        self.assertEqual([item["source_id"] for item in again], ["S2", "S4"])

    def test_numbers_valid_citations_in_order_of_use(self) -> None:
        text, sources = self.citations.verify("First [S3]. Second [S1, S3]. Bangla [S১]।")
        self.assertEqual(text, "First [1]. Second [2] [1]. Bangla [2]।")
        self.assertEqual([s["title"] for s in sources], ["Title 30", "Title 10"])
        self.assertEqual((sources[0]["number"], sources[0]["page"]), (1, 3))

    def test_removes_invented_citations(self) -> None:
        text, sources = self.citations.verify("A [S9]. B [S1, S7]. C [1]. D [2, 3].")
        self.assertEqual(text, "A. B [1]. C. D.")
        self.assertEqual([s["title"] for s in sources], ["Title 10"])

    def test_the_model_does_not_see_links(self) -> None:
        given = Citations().add([passage(1, "See https://example.org/a for more.")])
        self.assertNotIn("http", str(given))

    def test_long_excerpts_are_cut(self) -> None:
        citations = Citations()
        citations.add([passage(1, "word " * 500)])
        excerpt = citations.verify("A [S1].")[1][0]["excerpt"]
        self.assertLessEqual(len(excerpt), 701)
        self.assertTrue(excerpt.endswith("word…"))

    def test_strips_numbers(self) -> None:
        self.assertEqual(strip_numbers("A [1]. B [1] [2]. [note]"), "A. B. [note]")


class GeminiEmbedderTests(SimpleTestCase):
    """Checks the adapter against the real SDK types. No request leaves the computer."""

    def setUp(self) -> None:
        self.embedder = GeminiEmbedder("not-a-real-key", "test-model", 2)
        patcher = patch.object(self.embedder._client.models, "embed_content")
        self.request = patcher.start()
        self.addCleanup(patcher.stop)

    def answer(self, *vectors: list[float]) -> None:
        self.request.return_value = types.EmbedContentResponse(
            embeddings=[types.ContentEmbedding(values=vector) for vector in vectors]
        )

    def test_sends_each_passage_as_its_own_content(self) -> None:
        self.answer([1, 2], [3, 4])
        self.assertEqual(self.embedder.embed_passages("Title", ["a", "b"], 30), [[1, 2], [3, 4]])
        sent = self.request.call_args.kwargs
        texts = [content.parts[0].text for content in sent["contents"]]
        self.assertEqual(texts, ["title: Title | text: a", "title: Title | text: b"])
        self.assertEqual(sent["config"].output_dimensionality, 2)

    def test_refuses_a_wrong_number_or_size(self) -> None:
        for vectors in ([[1, 2]], [[1, 2], [3]]):
            self.answer(*vectors)
            with self.assertRaises(LLMUnavailable):
                self.embedder.embed_passages("Title", ["a", "b"], 30)

    def test_translates_errors(self) -> None:
        self.request.side_effect = errors.ClientError(429, {"error": {"status": "EXHAUSTED"}})
        with self.assertRaises(LLMRateLimited):
            self.embedder.embed_query("a", 5)
