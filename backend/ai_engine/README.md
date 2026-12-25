# AI engine

**Nothing here is implemented yet.** The packages mark where each responsibility will live.

| Package | Responsibility | Phase |
| --- | --- | --- |
| `llm/` | Provider-independent interface, Gemini adapter | 3 |
| `tools/` | Permitted tools, input schemas, limits | 3 |
| `memory/` | The signed-in user's own records, with consent checks | 4 |
| `rag/` | Approved medical documents: ingestion, retrieval, citations | 5 |
| `safety/` | Warning-sign rules that run without the LLM | 6 |
| `validators/` | Tool input, output and citation checks | 3 to 6 |

`memory/` and `rag/` stay separate: one holds private user data, the other shared documents.
`safety/` must never import from `llm/`.
