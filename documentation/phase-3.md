# Phase 3: AI assistant

## What happens to a message

1. The server checks the sign-in, the message length (2,000 characters) and who owns the chat.
2. `ai_engine/safety` looks for warning signs. A match returns fixed guidance at once. The AI, the
   rate limit and an API key are not involved.
3. Otherwise `ai_engine/orchestrator.py` asks the model, runs the tools it requests, and asks again.
   Limits: 4 requests to the model, 6 tool calls, 25 seconds per request, 60 seconds in total.
   If Google is busy (500 or 503), the request is sent once more after a second. If the model still
   fails, is too slow or has no quota left, `LLM_FALLBACK_MODEL` starts the message again. With a
   fallback set, the main model gets at most 30 of the 60 seconds.
4. `ai_engine/validators` checks the answer. A failed answer is replaced by a fixed text.
5. The question and the answer are stored together. If the AI fails, nothing is stored and the
   message returns to the message box.

## Tools

| Tool | What it does |
| --- | --- |
| `list_doctor_specialties` | Reads the specialties in the directory |
| `search_doctors` | Reads at most five directory entries, each with its verification status |
| `propose_health_incident` | Prepares a record. The user sees a card and must press **Save to my records** |

No tool writes to the database, accepts a user id, or reads health records. Unknown tools and unknown
arguments are refused. Tools that read health records need the user's
consent, see [phase-4.md](phase-4.md).

## Decisions

| Decision | Reason | Trade-off |
| --- | --- | --- |
| Google's SDK is used in one file only | Another provider needs one new adapter. | None significant. |
| `generateContent`, not the newer Interactions API | Google calls it legacy but fully supported. The conversation history is stored only in this app's database. | May need to change later. |
| Warning signs are checked before the rate limit | A limit must not hide emergency guidance. | Those messages are not limited. |
| "No chest pain" still shows a warning | Reading negation wrongly could hide a real emergency. | Some needless warnings, also for general questions about these symptoms. |
| Chats are kept until the user deletes them or the account | The user stays in control, and no scheduler is needed. | Old chats are not removed automatically. |
| Prompts and tool data are not stored, and logs hold no message text | Less private data to protect. | Problems are harder to investigate. |

## Privacy

Messages that match no warning sign go to Google, with up to 20 earlier messages of the same chat.
On the free tier Google may use them to improve its products and human reviewers may read them, and its
terms say not to submit sensitive or personal information. The
[terms](https://ai.google.dev/gemini-api/terms) also exclude clinical use, medical advice and users
under 18. This is a student demonstration: **use invented details only**. The message box says so.

## Limits

- The warning-sign rules in `warning_signs.toml` are illustrative. No clinician has reviewed them. The
  self-harm rule and its text need a qualified mental-health reviewer. A message without a match is not
  proven safe.
- The Bangla patterns and texts need a check by fluent speakers and a clinician.
- The output check recognises common wordings, not every unsafe answer.
- Answers have medical sources only when an approved document fits. See [phase-5.md](phase-5.md).
- The adapter is tested with the real SDK and a stand-in for Google's server. Real answers need a key and
  have not been tested.
