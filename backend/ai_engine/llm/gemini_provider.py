"""The Gemini adapter. Google's SDK is used only here and in rag/gemini_embedder.py."""
from google import genai
from google.genai import errors, types

from .base import (
    BaseLLMProvider,
    FinishReason,
    LLMMessage,
    LLMNotConfigured,
    LLMOverloaded,
    LLMRateLimited,
    LLMResponse,
    LLMUnavailable,
    Role,
    ToolCall,
    ToolSpec,
)

MAX_OUTPUT_TOKENS = 8192  # includes the model's hidden reasoning


class GeminiProvider(BaseLLMProvider):
    """Uses generateContent, which keeps no conversation on Google's side between requests."""

    name = "gemini"

    def __init__(self, api_key: str, model: str) -> None:
        self.model = model
        self._client = genai.Client(api_key=api_key)

    def generate(
        self,
        system: str,
        messages: list[LLMMessage],
        tools: list[ToolSpec],
        timeout_seconds: float,
    ) -> LLMResponse:
        config = types.GenerateContentConfig(
            http_options=types.HttpOptions(
                timeout=int(timeout_seconds * 1000),
                # The orchestrator decides about retries, because it knows the time left.
                retry_options=types.HttpRetryOptions(attempts=1),
            ),
            system_instruction=system,
            max_output_tokens=MAX_OUTPUT_TOKENS,
            thinking_config=types.ThinkingConfig(thinking_level=types.ThinkingLevel.LOW),
            tools=[types.Tool(function_declarations=[_declaration(tool) for tool in tools])]
            if tools
            else None,
            # The orchestrator runs tools itself, after checking them.
            automatic_function_calling=types.AutomaticFunctionCallingConfig(disable=True),
        )
        try:
            response = self._client.models.generate_content(
                model=self.model,
                contents=[_content(message) for message in messages],
                config=config,
            )
        except errors.APIError as error:
            raise translate_error(error) from None
        except Exception as error:
            # The SDK lets timeouts and connection errors of its HTTP library through unchanged.
            raise LLMUnavailable(type(error).__name__) from None
        return self._normalise(response)

    def _normalise(self, response: types.GenerateContentResponse) -> LLMResponse:
        candidate = (response.candidates or [None])[0]
        content = candidate.content if candidate else None
        parts = (content.parts if content else None) or []
        text = "".join(part.text for part in parts if part.text and not part.thought)
        calls = [
            ToolCall(name=call.name or "", arguments=dict(call.args or {}), id=call.id)
            for part in parts
            if (call := part.function_call)
        ]
        if calls:
            finish = FinishReason.TOOL_CALLS
        elif candidate and candidate.finish_reason == types.FinishReason.MAX_TOKENS:
            finish = FinishReason.LENGTH
        elif candidate and candidate.finish_reason == types.FinishReason.STOP:
            finish = FinishReason.STOP
        else:
            finish = FinishReason.BLOCKED
        usage = response.usage_metadata
        return LLMResponse(
            text=text.strip(),
            tool_calls=calls,
            finish_reason=finish,
            provider=self.name,
            model=self.model,
            input_tokens=(usage and usage.prompt_token_count) or 0,
            output_tokens=(usage and usage.candidates_token_count) or 0,
            # Kept whole: Gemini needs its thought signatures back during tool calls.
            provider_data=content,
        )


def _declaration(tool: ToolSpec) -> types.FunctionDeclaration:
    return types.FunctionDeclaration(
        name=tool.name, description=tool.description, parameters_json_schema=tool.parameters
    )


def _content(message: LLMMessage) -> types.Content:
    if message.provider_data is not None:
        return message.provider_data
    if message.role == Role.TOOL:
        return types.Content(
            role="user",
            parts=[
                types.Part(
                    function_response=types.FunctionResponse(
                        id=result.call.id, name=result.call.name, response=result.output
                    )
                )
                for result in message.tool_results
            ],
        )
    role = "model" if message.role == Role.ASSISTANT else "user"
    return types.Content(role=role, parts=[types.Part(text=message.text)])


def translate_error(error: errors.APIError) -> Exception:
    """Maps an API error to ours, keeping only its code: the details can repeat the request."""
    summary = f"{error.code} {error.status}"
    # Gemini answers 400 for an invalid key and 404 for an unknown model.
    if error.code in (400, 401, 403, 404):
        return LLMNotConfigured(summary)
    if error.code == 429:
        return LLMRateLimited(summary)
    if error.code in (500, 503):
        return LLMOverloaded(summary)
    return LLMUnavailable(summary)
