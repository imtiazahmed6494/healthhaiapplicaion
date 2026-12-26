# Architecture

## Parts

```mermaid
flowchart LR
    U[User, doctor or administrator] --> R[React app<br/>GitHub Pages]
    R -->|HTTPS, access token| D[Django REST API<br/>Render]
    subgraph D1[Backend]
        D --> A[apps/<br/>accounts, records, doctors, administration]
        D --> E[ai_engine/<br/>safety, orchestrator, tools, memory, RAG]
    end
    A --> P[(PostgreSQL with pgvector<br/>Supabase)]
    E --> P
    A --> S[(Private report files<br/>Supabase Storage)]
    E -->|messages, permitted records, passages| G[Google Gemini<br/>answers and embeddings]
```

The browser never talks to Google or the database. The hosts are those of the
[public site](../documentation/hosting.md). On a computer, everything but Gemini can run locally.

## One chat message

```mermaid
flowchart TD
    M[Message from the signed-in user] --> W{Warning sign<br/>in the text?}
    W -->|yes| F[Fixed emergency guidance<br/>no AI involved]
    W -->|no| O[Orchestrator]
    O <-->|at most 4 requests| L[Gemini]
    O <-->|at most 6 calls| T[Permitted tools]
    T --> C{Consent given?}
    C -->|yes| H[(The user's own records)]
    T --> K[(Approved medical documents)]
    T --> DD[(Doctor directory)]
    T --> I[Incident card<br/>nothing saved yet]
    O --> V{Output check<br/>dose, diagnosis, links...}
    V -->|fails| X[Fixed replacement text]
    V -->|passes| Q[Citation check<br/>invented sources removed]
    Q --> B[Answer with records used and sources]
    I -.->|user presses Save| N[(New incident)]
```

There is one orchestrator and no autonomous agents. The tools cannot write to the database or choose a
user. Details: [phase-3.md](../documentation/phase-3.md), [phase-4.md](../documentation/phase-4.md) and
[phase-5.md](../documentation/phase-5.md).
