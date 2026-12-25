# AI engine

One orchestrator, not several agents. See [phase-3.md](../../documentation/phase-3.md) for the flow and
its limits.

| Part | Responsibility | State |
| --- | --- | --- |
| `orchestrator.py`, `prompts.py` | Bounded loop between the model and the tools | Phase 3 |
| `llm/` | Provider-independent interface, Gemini adapter | Phase 3 |
| `tools/` | Permitted tools, input schemas, limits | Phase 3 |
| `safety/` | Warning-sign rules that run without the LLM | Basic check, extended in Phase 6 |
| `validators/` | Checks on the model's answer | Phase 3, citations in Phase 5 |
| `memory/` | The signed-in user's own records, with consent checks | Not started, Phase 4 |
| `rag/` | Approved medical documents: ingestion, retrieval, citations | Not started, Phase 5 |

`memory/` and `rag/` stay separate: one holds private user data, the other shared documents.
`safety/` must never import from `llm/`.
