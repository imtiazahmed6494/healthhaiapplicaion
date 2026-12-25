"""Checks the adapter against the real SDK types. No request leaves the computer."""
from unittest.mock import patch

from django.test import SimpleTestCase, override_settings
from google.genai import errors, types

from ai_engine.llm.base import (
    FinishReason,
    LLMMessage,
    LLMNotConfigured,
    LLMOverloaded,
    LLMRateLimited,
    LLMUnavailable,
    Role,
    ToolResult,
    ToolSpec,
)
from ai_engine.llm.factory import get_providers
from ai_engine.llm.gemini_provider import GeminiProvider

TOOL = ToolSpec("find", "Finds.", {"type": "object", "properties": {}})


def reply(*parts: types.Part, finish: str = "STOP") -> types.GenerateContentResponse:
    content = types.Content(role="model", parts=list(parts))
    return types.GenerateContentResponse(
        candidates=[types.Candidate(content=content, finish_reason=finish)]
    )


class GeminiProviderTests(SimpleTestCase):
    def setUp(self) -> None:
        self.provider = GeminiProvider("not-a-real-key", "test-model")
        patcher = patch.object(self.provider._client.models, "generate_content")
        self.request = patcher.start()
        self.addCleanup(patcher.stop)

    def generate(self, *messages: LLMMessage):
        return self.provider.generate("System", list(messages), [TOOL], 12.5)

    def test_hides_reasoning_from_the_text(self) -> None:
        self.request.return_value = reply(
            types.Part(text="Thinking", thought=True), types.Part(text="Hello")
        )
        response = self.generate(LLMMessage(Role.USER, "Hi"))
        self.assertEqual((response.text, response.finish_reason), ("Hello", FinishReason.STOP))
        self.assertEqual(self.request.call_args.kwargs["config"].http_options.timeout, 12500)

    def test_tool_round_trip_keeps_id_and_signature(self) -> None:
        call = types.Part(
            function_call=types.FunctionCall(id="abc", name="find", args={"city": "Dhaka"}),
            thought_signature=b"signed",
        )
        self.request.return_value = reply(call)
        response = self.generate(LLMMessage(Role.USER, "Hi"))
        self.assertEqual(response.finish_reason, FinishReason.TOOL_CALLS)
        self.assertEqual(response.tool_calls[0].arguments, {"city": "Dhaka"})

        self.request.return_value = reply(types.Part(text="Done"))
        self.generate(
            LLMMessage(Role.USER, "Hi"),
            LLMMessage(Role.ASSISTANT, provider_data=response.provider_data),
            LLMMessage(Role.TOOL, tool_results=[ToolResult(response.tool_calls[0], {"n": 1})]),
        )
        contents = self.request.call_args.kwargs["contents"]
        self.assertEqual(contents[1].parts[0].thought_signature, b"signed")
        self.assertEqual(contents[2].parts[0].function_response.id, "abc")

    def test_finish_reasons(self) -> None:
        self.request.return_value = reply(types.Part(text="Half"), finish="MAX_TOKENS")
        self.assertEqual(self.generate().finish_reason, FinishReason.LENGTH)
        self.request.return_value = types.GenerateContentResponse(candidates=[])
        self.assertEqual(self.generate().finish_reason, FinishReason.BLOCKED)

    def test_errors_are_translated_without_their_details(self) -> None:
        for code, expected in (
            (400, LLMNotConfigured),
            (404, LLMNotConfigured),
            (429, LLMRateLimited),
            (503, LLMOverloaded),
            (504, LLMUnavailable),
        ):
            body = {"error": {"status": "FAILED", "message": "private text"}}
            self.request.side_effect = errors.APIError(code, body)
            with self.subTest(code=code), self.assertRaises(expected) as caught:
                self.generate()
            self.assertIs(type(caught.exception), expected)
            self.assertNotIn("private", str(caught.exception))
        self.request.side_effect = TimeoutError("private text")
        with self.assertRaises(LLMUnavailable):
            self.generate()


class FactoryTests(SimpleTestCase):
    @override_settings(LLM_API_KEY="", LLM_MODEL="test-model")
    def test_needs_a_key(self) -> None:
        with self.assertRaises(LLMNotConfigured):
            get_providers()

    @override_settings(LLM_API_KEY="not-a-real-key", LLM_MODEL="m", LLM_PROVIDER="other")
    def test_rejects_an_unknown_provider(self) -> None:
        with self.assertRaises(LLMNotConfigured):
            get_providers()

    @override_settings(LLM_API_KEY="not-a-real-key", LLM_MODEL="m", LLM_PROVIDER="gemini")
    def test_builds_the_main_and_the_fallback_model(self) -> None:
        for fallback, expected in (("", ["m"]), ("m", ["m"]), ("lite", ["m", "lite"])):
            with self.settings(LLM_FALLBACK_MODEL=fallback):
                self.assertEqual([provider.model for provider in get_providers()], expected)
