# SwasthoBondhu AI

## Detailed Project Plan, System Specification, AI Integration and RAG Implementation

**Project type:** Honours semester project\
**Product:** AI-powered personal healthcare information companion\
**Primary architecture:** React frontend + Django REST Framework
backend + PostgreSQL + single AI orchestrator + controlled tools +
medical RAG + personal health memory\
**Initial delivery target:** Seven-day MVP, followed by semester
enhancements\
**Important limitation:** This is an educational prototype, not a
clinically validated medical device or a replacement for a qualified
healthcare professional.

------------------------------------------------------------------------

# 1. Executive Summary

SwasthoBondhu AI is a web-based personal healthcare companion designed
to help users organize their health information and understand general
health concerns through a context-aware AI assistant.

Unlike a basic chatbot, the application combines:

1.  **Personal Health Records (PHR):** user-managed profile, medical
    history, allergies, medications and health incidents.
2.  **Personal Health Memory:** retrieval of relevant, user-authorized
    previous health information.
3.  **Medical Retrieval-Augmented Generation (RAG):** retrieval of
    relevant information from a curated, reviewed medical knowledge
    base.
4.  **AI Tool Calling:** controlled access to backend functions such as
    searching health records, retrieving medical knowledge and finding
    doctors.
5.  **Independent Safety Engine:** deterministic warning-sign rules that
    operate separately from the LLM.
6.  **Doctor Discovery:** directory search by specialty and location,
    using verified or clearly labelled sample data.

The application uses one central AI assistant/orchestrator. It is not a
collection of autonomous agents. The orchestrator decides which
permitted tools are relevant, calls them through backend functions,
combines their results, and asks the LLM to produce a grounded response.

## 1.1 Proposed academic title

**Design and Development of a Context-Aware AI Healthcare Assistant
Using Personal Health Memory, Retrieval-Augmented Generation, and
Tool-Based AI Integration**

## 1.2 Main objective

To design and implement a web application that combines user-authorized
personal health information with reviewed general medical knowledge to
provide contextual healthcare information, while maintaining clear
safety, privacy and uncertainty boundaries.

## 1.3 Research focus

Evaluate whether combining personal health-memory retrieval and medical
RAG improves the relevance and source-grounding of AI-generated
healthcare information compared with a basic LLM-only response.

Do not claim that the system diagnoses diseases or is clinically safe
based only on software tests or synthetic evaluation.

------------------------------------------------------------------------

# 2. Scope and Delivery Strategy

The project has two delivery levels.

## 2.1 Seven-day MVP

Build a small but complete vertical slice:

-   Registration, login and user profile.
-   Medical history, allergies and medication records.
-   Health incident creation and timeline.
-   AI chat connected to an actual LLM API.
-   One central AI orchestrator.
-   At least three controlled tools: personal history retrieval,
    incident retrieval and medical knowledge search.
-   Basic personal-memory retrieval.
-   Basic RAG using a small set of reviewed documents.
-   Source references in AI responses.
-   Independent, clinician-reviewed warning-sign rules where available;
    for the prototype, label rules as illustrative and not clinically
    validated.
-   Basic doctor directory with sample records clearly labelled as
    sample.
-   User consent controls for memory use and saving incidents.

## 2.2 Semester extensions

After the MVP is stable:

-   Semantic personal memory using embeddings.
-   Hybrid keyword + vector retrieval.
-   Bangla and English retrieval evaluation.
-   Medical document upload and OCR.
-   Health trends and summaries.
-   Reminders and notifications.
-   Expanded doctor directory and consultation workflows.
-   RAG reranking and retrieval evaluation.
-   More extensive privacy, usability and AI-quality evaluation.

## 2.3 Explicitly out of scope for the first MVP

-   Custom training a medical foundation model.
-   Autonomous diagnosis or treatment.
-   Autonomous medication prescribing or dosage recommendations.
-   Real hospital/EHR integration.
-   Production clinical triage.
-   Wearable-device integrations.
-   Real-time telemedicine/video consultations.
-   Payments and insurance claims.
-   Multiple autonomous agents.
-   Unrestricted LLM access to SQL or the database.

------------------------------------------------------------------------

# 3. Users and Roles

## 3.1 General user

Can:

-   Register and sign in.
-   Maintain a personal profile.
-   Add, view, edit and delete their own health records.
-   View their health timeline.
-   Chat with the AI assistant.
-   Control whether personal memory may be used.
-   View the sources returned by RAG.
-   Confirm or reject saving an AI-assisted incident.
-   Search the doctor directory.
-   Control consent for sharing records.

## 3.2 Administrator

Can:

-   Manage users where required.
-   Add knowledge documents.
-   Review document metadata and processing status.
-   Approve or reject knowledge documents.
-   Trigger document ingestion and re-indexing.
-   Manage doctor directory records.
-   Review system-level operational logs without unnecessarily exposing
    health content.

## 3.3 Doctor role --- future scope

A future doctor portal may allow a doctor to view records that a user
has explicitly shared for a specific purpose and period. Do not
implement broad or default doctor access.

------------------------------------------------------------------------

# 4. Functional Requirements

  -----------------------------------------------------------------------
  ID                      Requirement             Priority
  ----------------------- ----------------------- -----------------------
  FR-01                   User can register and   Must
                          log in                  

  FR-02                   User can maintain a     Must
                          personal profile        

  FR-03                   User can manage medical Must
                          history                 

  FR-04                   User can manage allergy Must
                          records                 

  FR-05                   User can manage         Must
                          medication records      

  FR-06                   User can create and     Must
                          view health incidents   

  FR-07                   User can view a         Must
                          chronological health    
                          timeline                

  FR-08                   User can send messages  Must
                          to the AI assistant     

  FR-09                   AI can retrieve         Must
                          authorized personal     
                          records                 

  FR-10                   AI can retrieve         Must
                          relevant approved       
                          medical knowledge       

  FR-11                   AI responses can show   Must
                          verified retrieved      
                          source references       

  FR-12                   A separate safety layer Must
                          can prioritize          
                          configured warning      
                          signs                   

  FR-13                   User can control        Must
                          personal-memory usage   

  FR-14                   User must confirm       Must
                          before an AI-assisted   
                          incident is saved       

  FR-15                   User can search doctors Should
                          by specialty/location   

  FR-16                   Admin can manage        Should
                          knowledge documents     

  FR-17                   User can submit         Should
                          response feedback       

  FR-18                   System supports Bangla  Later
                          and English             

  FR-19                   User can upload medical Later
                          reports for extraction  

  FR-20                   User can view trends    Later
                          and reminders           
  -----------------------------------------------------------------------

# 5. Non-Functional Requirements

-   **Security:** protected APIs, authentication, object-level
    authorization and secure secrets.
-   **Privacy:** minimum necessary personal information is sent to the
    LLM provider.
-   **Reliability:** failures in the LLM or vector search must produce
    controlled fallback behavior.
-   **Maintainability:** modular Django apps and a provider-independent
    LLM interface.
-   **Traceability:** source documents and user-record provenance are
    retained.
-   **Usability:** responsive interface, clear language and visible
    uncertainty.
-   **Performance:** pagination, bounded retrieval and API timeouts.
-   **Accessibility:** readable contrast, keyboard navigation and clear
    labels.
-   **Auditability:** record sensitive actions such as consent changes
    and record sharing.

------------------------------------------------------------------------

# 6. Recommended Technology Stack

  -----------------------------------------------------------------------
  Layer                   Technology              Notes
  ----------------------- ----------------------- -----------------------
  Frontend                React                   Component-based web
                                                  interface

  Styling                 Tailwind CSS            Responsive styling

  Backend                 Python + Django REST    APIs and business logic
                          Framework               

  Database                PostgreSQL              Structured application
                                                  data

  Vector extension        pgvector                Semantic retrieval

  LLM                     Gemini API initially,   Verify current model
                          provider replaceable    and API availability

  Embeddings              Multilingual embedding  Evaluate English and
                          model                   Bangla separately

  Document processing     Python PDF/text         Extract and normalize
                          extraction libraries    approved content

  Authentication          Django authentication + Enforce authorization
                          DRF permissions         separately

  Version control         GitHub                  Branches and pull
                                                  requests

  Testing                 Django tests + frontend Test components and
                          tests + AI evaluation   end-to-end flows
                          scripts                 
  -----------------------------------------------------------------------

Do not hard-code a specific model name throughout the application. Store
provider/model configuration in environment variables and isolate
provider-specific SDK code behind an interface.

## 6.1 Suggested environment variables

``` env
DEBUG=True
SECRET_KEY=replace-with-local-secret
DATABASE_URL=postgresql://user:password@localhost:5432/swasthobondhu

LLM_PROVIDER=gemini
LLM_API_KEY=replace-with-secret
LLM_MODEL=configure-supported-model

EMBEDDING_PROVIDER=sentence_transformers
EMBEDDING_MODEL=configure-multilingual-model
EMBEDDING_DIMENSION=configure-dimension

FRONTEND_ORIGIN=http://localhost:5173
```

Never commit `.env` files or API keys. Do not expose server-side LLM
credentials to the React application.

------------------------------------------------------------------------

# 7. High-Level Architecture

``` text
                         USER
                           |
                           v
                  REACT WEB APPLICATION
                           |
                           v
                  DJANGO REST API
                           |
                 Authentication / ACL
                           |
                           v
                 AI CHAT CONTROLLER
                           |
                           v
                  SAFETY GATEWAY
                           |
                           v
                 AI ORCHESTRATOR
                  /      |       \
                 /       |        \
                v        v         v
       PERSONAL MEMORY  MEDICAL   CONTROLLED
          SERVICE        RAG       APP TOOLS
                \        |         /
                 \       |        /
                  v      v       v
                    CONTEXT BUILDER
                           |
                           v
                       LLM CLIENT
                           |
                           v
                  OUTPUT VALIDATOR
                           |
                           v
                 RESPONSE + SOURCES
                           |
                           v
                    REACT CHAT UI
```

## 7.1 Architectural principles

1.  The frontend never calls the LLM provider directly.
2.  The backend authenticates the user before processing a request.
3.  The LLM never receives unrestricted database credentials.
4.  Tools are predefined backend functions with validated inputs.
5.  Every personal-data tool derives the user identity from the
    authenticated request, not from an LLM-supplied user ID.
6.  Personal memory and general medical RAG are separate services.
7.  The safety engine is independent of the LLM.
8.  RAG only searches approved, active knowledge documents.
9.  Saving or sharing personal health information requires explicit user
    action.
10. All LLM and retrieval operations have timeouts, limits and error
    handling.

------------------------------------------------------------------------

# 8. Frontend Plan

## 8.1 Pages

  Route                Page               Main functions
  -------------------- ------------------ --------------------------------------
  `/login`             Login              Authenticate user
  `/register`          Registration       Create account
  `/dashboard`         Dashboard          Health summary and shortcuts
  `/profile`           Profile            Personal information
  `/health-records`    Health records     History, allergies, medications
  `/health-timeline`   Timeline           Previous health incidents
  `/assistant`         AI assistant       Chat, sources and safety notices
  `/memories`          Memory settings    View/manage AI memory and preference
  `/doctors`           Doctor discovery   Search directory
  `/settings`          Settings           Privacy and account preferences

## 8.2 Frontend structure

``` text
frontend/
  src/
    app/
    components/
      layout/
      common/
      forms/
      chat/
      source-citations/
      safety-notices/
    pages/
    features/
      auth/
      profile/
      health-records/
      incidents/
      assistant/
      memories/
      doctors/
    services/
      api-client.js
      auth-service.js
      health-service.js
      chat-service.js
      doctor-service.js
    context/
    hooks/
    utils/
    App.jsx
    main.jsx
```

## 8.3 AI chat UI requirements

Each assistant response should support:

-   Message text.
-   Safety notice, when applicable.
-   Personal context indicator, when used.
-   Source list with document title and source link.
-   Clear indication when no source was retrieved.
-   Suggested follow-up question, if useful.
-   Save incident action, only after explicit user confirmation.
-   Loading, timeout and retry states.
-   Feedback action.

Do not present an AI-generated confidence score as a clinically
meaningful probability.

------------------------------------------------------------------------

# 9. Backend Plan

## 9.1 Django app structure

``` text
backend/
  config/
    settings.py
    urls.py
  apps/
    accounts/
    profiles/
    health_records/
    incidents/
    conversations/
    doctors/
    consultations/
    consents/
    knowledge/
  ai_engine/
    orchestrator.py
    context_builder.py
    llm/
      base.py
      factory.py
      gemini_provider.py
    tools/
      registry.py
      health_tools.py
      memory_tools.py
      rag_tools.py
      doctor_tools.py
    memory/
      service.py
      retrieval.py
      summarizer.py
    rag/
      ingestion.py
      extraction.py
      chunking.py
      embeddings.py
      retrieval.py
      citations.py
    safety/
      engine.py
      rules.py
      response_policy.py
    validators/
      output_validator.py
      schemas.py
  tests/
  requirements.txt
  manage.py
```

Keep the application as a modular monolith for the project. Do not
introduce microservices for the MVP.

## 9.2 Backend responsibilities

-   Validate API input.
-   Authenticate the caller.
-   Enforce ownership and consent.
-   Read/write application records.
-   Execute permitted AI tools.
-   Call the LLM provider.
-   Ingest and retrieve approved knowledge.
-   Apply safety and output policies.
-   Persist conversations and appropriate audit events.

------------------------------------------------------------------------

# 10. Database Design

Use UUID primary keys where practical. Add `created_at` and `updated_at`
to mutable records. Add indexes for user ownership, incident dates,
document status, and retrieval filters.

## 10.1 Core tables

### User

Use Django's user model or a carefully designed custom user model.

### UserProfile

-   id
-   user_id (one-to-one)
-   display_name
-   date_of_birth (optional)
-   preferred_language
-   blood_group (optional, user-entered)
-   created_at
-   updated_at

Avoid collecting information that is not necessary for the feature.

### MedicalHistory

-   id
-   user_id
-   condition_name
-   description
-   diagnosed_date (optional)
-   source_type
-   verification_status
-   created_at
-   updated_at

### Allergy

-   id
-   user_id
-   allergen
-   reaction_description
-   severity (optional)
-   source_type
-   verification_status
-   created_at

### Medication

-   id
-   user_id
-   medication_name
-   strength (optional)
-   frequency (user-entered)
-   start_date (optional)
-   end_date (optional)
-   status
-   source_type
-   verification_status
-   created_at

The application must not infer or prescribe medication dosage.

### HealthIncident

-   id
-   user_id
-   incident_date
-   description
-   duration (optional)
-   user_reported_severity (optional)
-   source_type
-   verification_status
-   created_at
-   updated_at

### IncidentSymptom

-   id
-   incident_id
-   symptom_name
-   onset_description (optional)
-   user_reported_severity (optional)

### Conversation

-   id
-   user_id
-   title
-   created_at
-   updated_at

### Message

-   id
-   conversation_id
-   role
-   content
-   metadata (JSON)
-   created_at

Do not store unnecessary sensitive prompts or provider payloads.
Establish a retention policy.

### HealthMemory

-   id
-   user_id
-   memory_text or structured summary
-   source_record_type
-   source_record_id
-   verification_status
-   embedding (optional, later)
-   created_at
-   updated_at

A memory must be traceable to its original source. Do not convert an AI
inference into a verified medical fact.

### KnowledgeDocument

-   id
-   title
-   source_name
-   source_url
-   category
-   language
-   publication_date (optional)
-   review_date
-   review_status
-   processing_status
-   checksum
-   created_at
-   updated_at

### KnowledgeChunk

-   id
-   document_id
-   chunk_index
-   chunk_text
-   embedding
-   metadata (JSON)
-   created_at

### Doctor

-   id
-   name
-   specialty
-   facility
-   city
-   address (optional)
-   contact_information (optional)
-   verification_status
-   created_at

### Consultation

-   id
-   user_id
-   doctor_id
-   request_status
-   requested_at
-   consent_snapshot/reference (where applicable)

### UserConsent

-   id
-   user_id
-   consent_type
-   enabled
-   policy_version
-   updated_at

## 10.2 Provenance and verification

Use explicit values such as:

-   `source_type`: `user`, `doctor`, `imported_report`,
    `ai_conversation`, `admin`.
-   `verification_status`: `unverified`, `user_confirmed`,
    `clinician_verified`.

Do not imply that an imported report or user-entered record has been
clinically verified.

## 10.3 Data isolation

Every user-owned query must be scoped to the authenticated user. Never
accept a user ID from the LLM as authority to retrieve personal records.
Add tests proving that one account cannot read, edit or delete another
account's data.

------------------------------------------------------------------------

# 11. AI Integration and Orchestration

## 11.1 LLM provider abstraction

Create a provider interface so that Gemini, Groq or another compatible
service can be changed without rewriting business logic.

Example conceptual interface:

``` python
class BaseLLMProvider:
    def generate(self, messages, tools=None):
        raise NotImplementedError
```

Implement provider-specific adapters and normalize responses into an
internal format:

-   assistant text
-   tool-call requests
-   provider/model metadata
-   token usage, if available
-   finish/error status

Use the current official SDK and current function-calling schema. Do not
assume that every provider has identical tool-calling behavior.

## 11.2 Tool registry

Create a registry of permitted tools. Each tool needs:

-   Stable name.
-   Description.
-   Input schema.
-   Permission requirements.
-   Backend implementation.
-   Output schema.
-   Timeout and error behavior.
-   Audit policy.

Suggested tools:

  ------------------------------------------------------------------------------
  Tool                           Purpose                 Permission
  ------------------------------ ----------------------- -----------------------
  `get_health_profile`           Retrieve limited        Authenticated user
                                 profile context         

  `get_medical_history`          Retrieve user medical   Memory consent
                                 history                 

  `get_allergies`                Retrieve allergy        Memory consent
                                 records                 

  `get_medications`              Retrieve medication     Memory consent
                                 records                 

  `search_health_incidents`      Find relevant previous  Memory consent
                                 incidents               

  `search_medical_knowledge`     Search approved RAG     Authenticated user
                                 corpus                  

  `assess_current_symptoms`      Evaluate structured     Authenticated user
                                 symptom answers         

  `check_warning_signs`          Apply configured safety Safety workflow
                                 rules                   

  `search_doctors`               Search directory        Authenticated user

  `recommend_doctor_specialty`   Provide general         Authenticated user
                                 specialty information   

  `save_health_incident`         Save a user-confirmed   Explicit confirmation
                                 incident                
  ------------------------------------------------------------------------------

The LLM can request a tool, but the backend validates every call. For
`save_health_incident`, the user must confirm through the UI; a
model-generated statement is not sufficient authorization.

## 11.3 Orchestration workflow

1.  Receive the chat request.
2.  Authenticate user and validate conversation ownership.
3.  Apply rate limits and input-size limits.
4.  Run immediate safety checks on the current message using the
    configured rules.
5.  If an emergency rule is triggered, return prioritized emergency
    guidance without waiting for normal RAG or LLM generation.
6.  Determine whether personal memory is permitted.
7.  Retrieve only relevant, minimum-necessary personal context.
8.  Retrieve approved medical knowledge where relevant.
9.  Build a bounded context package with source IDs.
10. Call the LLM with the user message, context and only relevant tool
    definitions.
11. If the LLM requests tools, validate and execute permitted tools.
12. Return tool results to the LLM within a bounded tool-call loop.
13. Validate the final response.
14. Verify that source references correspond to retrieved chunks.
15. Persist the conversation according to retention policy.
16. Return structured JSON to the frontend.

Use a strict maximum number of tool-call rounds to prevent loops. Handle
provider failures and malformed tool calls safely.

## 11.4 Example pseudocode

``` python
def process_chat_request(request, authenticated_user):
    data = validate_chat_request(request)

    conversation = get_or_create_owned_conversation(
        user=authenticated_user,
        conversation_id=data.conversation_id
    )

    safety = safety_engine.evaluate_current_message(
        data.message
    )

    if safety.emergency_triggered:
        return build_emergency_response(safety)

    permissions = consent_service.get_permissions(
        authenticated_user
    )

    personal_context = None
    if permissions.allow_personal_memory:
        personal_context = memory_service.retrieve(
            user=authenticated_user,
            query=data.message
        )

    medical_context = rag_service.retrieve(
        query=data.message,
        language=data.language,
        approved_only=True
    )

    result = orchestrator.generate(
        user_message=data.message,
        conversation=conversation,
        personal_context=personal_context,
        medical_context=medical_context,
        safety_result=safety
    )

    validated = output_validator.validate(
        result,
        safety_result=safety,
        retrieved_sources=medical_context.sources
    )

    return response_serializer.serialize(validated)
```

This is architectural pseudocode, not production-ready code. The
implementation must include permission enforcement inside every service
and tool, not only in the controller.

------------------------------------------------------------------------

# 12. Personal Health Memory

Personal memory and medical RAG must remain separate.

## 12.1 Structured memory --- MVP

Retrieve records from PostgreSQL:

-   Profile details that are relevant to the current request.
-   Medical history.
-   Allergies.
-   Medication records.
-   Previous health incidents.

Do not retrieve the entire health record for every message. Use
relevance filtering and minimum necessary context.

## 12.2 Semantic memory --- later phase

For incident descriptions, generate embeddings and store them in
pgvector. At query time:

1.  Embed the current query.
2.  Filter memory records by authenticated user.
3.  Apply consent and retention filters.
4.  Rank relevant records.
5.  Return a small number of relevant records.
6.  Include source and verification status.

Always filter by user ownership before ranking or returning results.

## 12.3 Example

Previous user-reported incident:

``` json
{
  "description": "Headache and dizziness yesterday",
  "source_type": "ai_conversation",
  "verification_status": "unverified"
}
```

Later query:

> "Why am I having headaches again?"

The assistant may say that a previous headache and dizziness incident
was reported. It must not infer that the previous incident explains the
current one or claim a diagnosis.

## 12.4 User memory controls

-   View saved memory.
-   Correct a memory.
-   Delete a memory or source record.
-   Disable memory retrieval.
-   Choose whether a new incident is saved.
-   Review records before sharing.

------------------------------------------------------------------------

# 13. Medical RAG Implementation

## 13.1 Knowledge source policy

Use a small, curated corpus from reputable sources such as:

-   WHO publications: https://www.who.int/publications
-   NHS conditions: https://www.nhs.uk/conditions/
-   MedlinePlus: https://medlineplus.gov/
-   Bangladesh Directorate General of Health Services:
    https://dghs.gov.bd/

Check each source's terms, date, population relevance and content reuse
permissions. Keep source attribution. Have healthcare subject-matter
reviewers assess the content before presenting it as approved medical
guidance.

Do not ingest random web pages or unreviewed documents as authoritative
clinical content.

## 13.2 Ingestion pipeline

``` text
Admin selects document
        |
        v
Validate file type and size
        |
        v
Extract text
        |
        v
Normalize and clean
        |
        v
Preserve headings and page/section metadata
        |
        v
Split into overlapping chunks
        |
        v
Generate embeddings
        |
        v
Store chunks + vectors + metadata
        |
        v
Admin review / approval
        |
        v
Searchable approved corpus
```

## 13.3 Initial chunking experiment

Start with:

-   500--800 tokens per chunk.
-   80--120 token overlap.
-   Top-K 4--6.
-   Multilingual embedding model if Bangla and English are required.
-   Metadata filters for language, category, source and approval status.

These are initial experimental values, not universal optimal settings.
Evaluate multiple configurations.

## 13.4 Metadata

Each chunk should retain:

-   document ID
-   title
-   source name
-   source URL
-   page or section, if available
-   language
-   topic/category
-   publication date
-   review date
-   approval status
-   chunk index

## 13.5 Retrieval workflow

1.  Normalize the user query.
2.  Detect or accept language.
3.  Generate query embedding.
4.  Search only approved and active documents.
5.  Apply metadata filters.
6.  Rank passages.
7.  Optionally combine vector and keyword retrieval.
8.  Return passage text and provenance.
9.  Pass retrieved text to the LLM.
10. Verify citations against the retrieved source set.

## 13.6 Retrieval pseudocode

``` python
def retrieve(query, language, top_k=5):
    query_vector = embedding_model.embed_query(query)

    candidates = KnowledgeChunk.objects.filter(
        document__review_status="approved",
        document__processing_status="completed",
        document__language=language
    )

    results = vector_search(
        queryset=candidates,
        query_vector=query_vector,
        limit=top_k
    )

    return [
        {
            "chunk_id": item.id,
            "text": item.chunk_text,
            "document_title": item.document.title,
            "source_name": item.document.source_name,
            "source_url": item.document.source_url,
            "page_or_section": item.metadata.get("page_or_section")
        }
        for item in results
    ]
```

Adapt the vector search to the chosen pgvector/Django integration.
Ensure the embedding dimensions match the selected model.

## 13.7 Grounded generation

The LLM prompt should explicitly say:

-   Use retrieved passages only as supporting context, not as
    unquestionable truth.
-   Do not invent citations.
-   Cite only supplied source IDs.
-   State when retrieved context is insufficient.
-   Do not diagnose or prescribe.
-   Distinguish general information from individualized medical advice.
-   Follow the independent safety result.

The backend should map any displayed citation to the actual retrieved
document/chunk. Do not trust free-form citation URLs generated by the
LLM.

## 13.8 Hybrid retrieval --- later enhancement

After baseline vector retrieval works, compare:

-   Keyword/full-text search.
-   Vector similarity search.
-   Hybrid search combining both.
-   Optional reranking.

Measure retrieval quality on a labelled test set before choosing the
final strategy.

------------------------------------------------------------------------

# 14. Safety Architecture

The safety engine must not be implemented as an LLM prompt alone.

## 14.1 Safety workflow

-   Check current user-reported warning signs.
-   Apply deterministic, reviewed rules.
-   Prioritize emergency instructions when a rule is triggered.
-   Do not delay urgent guidance while retrieving RAG or calling an LLM.
-   Ask structured follow-up questions only when appropriate and safe.
-   Do not use the absence of a matched rule as proof that the user is
    safe.

For Bangladesh, emergency information may include the locally applicable
emergency service number, after verifying current official guidance.
Display emergency instructions clearly and avoid promising that the
application itself contacts emergency services.

## 14.2 Safety response policy

-   No definitive diagnosis.
-   No medication prescribing or invented dosage.
-   No recommendation to stop prescribed medication.
-   No unsupported treatment instructions.
-   No false reassurance.
-   No claim that previous symptoms explain current symptoms.
-   Clear uncertainty and recommendation for qualified care when
    appropriate.
-   Mental-health crisis disclosures require a separate, reviewed
    support and escalation policy.

The prototype's safety rules must be labelled as educational and not
clinically validated. Seek qualified clinical review before any
real-world deployment.

------------------------------------------------------------------------

# 15. API Design

## 15.1 Authentication

``` text
POST   /api/auth/register/
POST   /api/auth/login/
POST   /api/auth/logout/
POST   /api/auth/refresh/
GET    /api/profile/
PATCH  /api/profile/
```

## 15.2 Health records

``` text
GET/POST       /api/health/history/
GET/PATCH/DELETE /api/health/history/{id}/

GET/POST       /api/health/allergies/
GET/PATCH/DELETE /api/health/allergies/{id}/

GET/POST       /api/health/medications/
GET/PATCH/DELETE /api/health/medications/{id}/

GET/POST       /api/health/incidents/
GET/PATCH/DELETE /api/health/incidents/{id}/

GET            /api/health/timeline/
```

## 15.3 AI

``` text
POST   /api/ai/chat/
GET    /api/ai/conversations/
GET    /api/ai/conversations/{id}/
POST   /api/ai/feedback/
GET    /api/ai/memories/
PATCH  /api/ai/memories/{id}/
DELETE /api/ai/memories/{id}/
GET    /api/ai/preferences/
PATCH  /api/ai/preferences/
```

## 15.4 Knowledge administration

``` text
GET    /api/admin/knowledge/
POST   /api/admin/knowledge/
GET    /api/admin/knowledge/{id}/
POST   /api/admin/knowledge/{id}/ingest/
POST   /api/admin/knowledge/{id}/approve/
POST   /api/admin/knowledge/{id}/reindex/
DELETE /api/admin/knowledge/{id}/
```

All admin routes must require explicit staff permissions.

## 15.5 Doctor directory

``` text
GET    /api/doctors/
GET    /api/doctors/{id}/
GET    /api/specialties/
POST   /api/consultations/
GET    /api/consultations/
```

## 15.6 Chat request example

``` json
{
  "conversation_id": null,
  "message": "I have a headache again.",
  "language": "en",
  "use_personal_memory": true
}
```

The server must enforce the user's stored preference and consent. A
client-provided `true` value cannot override a disabled consent setting.

## 15.7 Chat response example

``` json
{
  "conversation_id": "uuid",
  "message_id": "uuid",
  "response": "I can provide general information...",
  "urgency": "routine_or_needs_follow_up",
  "personal_context_used": true,
  "sources": [
    {
      "document_id": "uuid",
      "title": "Reviewed source title",
      "source_name": "Source organization",
      "source_url": "https://example.org/source"
    }
  ],
  "tools_used": [
    "search_health_incidents",
    "search_medical_knowledge"
  ],
  "save_incident_prompt": true
}
```

The urgency value must be determined by the safety workflow, not freely
invented by the LLM.

------------------------------------------------------------------------

# 16. End-to-End Example Workflow

Scenario: A user previously reported headache and dizziness. Later they
report another headache.

1.  User sends a message through React.
2.  Django authenticates the user and verifies conversation ownership.
3.  Safety engine checks the current message for configured warning
    signs.
4.  Consent service checks whether personal memory may be used.
5.  Memory service retrieves relevant previous incidents.
6.  RAG service retrieves approved passages related to the query.
7.  Context builder packages only relevant, minimum-necessary data.
8.  LLM receives the user message, permitted tools and retrieved
    context.
9.  LLM produces a response that acknowledges the previous user-reported
    incident without inferring a cause.
10. Output validator checks safety, uncertainty and citations.
11. React displays the answer, context indicator and source references.
12. User chooses whether to save a new incident.
13. If confirmed, backend saves it as user-reported/unverified unless
    independently verified.

------------------------------------------------------------------------

# 17. Seven-Day MVP Plan

  -----------------------------------------------------------------------------------------
  Day            Backend         Frontend         AI/RAG              Deliverable
  -------------- --------------- ---------------- ------------------- ---------------------
  1              Django,         React shell,     Provider research   Running foundation
                 database, auth  login                                

  2              Profile and     Profile and      None                Personal records
                 health          records UI                           
                 models/APIs                                          

  3              Chat and        Chat UI          LLM client and      AI chat
                 conversation                     orchestrator        
                 APIs                                                 

  4              Memory and      Context/source   Personal retrieval  Context-aware AI
                 knowledge       UI               and basic RAG       
                 models                                               

  5              Safety rules    Safety notices   Tool                Safety-enabled
                 and consent     and save         validation/output   assistant
                                 confirmation     checks              

  6              Doctor          Doctor search    Integration fixes   Complete MVP
                 directory APIs  and dashboard                        

  7              Authorization   UI polish        AI/RAG evaluation   Demonstration-ready
                 and bug fixes                                        prototype
  -----------------------------------------------------------------------------------------

## 17.1 Team allocation

For three students:

-   **Member 1 --- Frontend:** React, Tailwind, authentication screens,
    dashboard, health records, chat UI, source display.
-   **Member 2 --- Backend:** Django, PostgreSQL, authentication,
    models, serializers, APIs, permissions and doctor directory.
-   **Member 3 --- AI:** LLM provider, orchestrator, tools, personal
    memory, RAG ingestion/retrieval, safety integration and AI
    evaluation.

All members should review integration contracts and test the complete
user journey daily.

If there is only one developer, follow the same sequence serially and
reduce doctor discovery and optional UI polish before cutting the AI/RAG
vertical slice.

------------------------------------------------------------------------

# 18. Testing and Evaluation

## 18.1 Functional tests

-   Registration and login.
-   Profile creation and editing.
-   Create/read/update/delete health records.
-   Incident timeline.
-   Conversation persistence.
-   AI provider error handling.
-   Tool-call validation.
-   Personal memory consent.
-   RAG source retrieval.
-   Citation verification.
-   Safety rule behavior.
-   User-to-user data isolation.
-   User confirmation before saving an incident.

## 18.2 Suggested synthetic evaluation set

Create approximately 100 cases:

-   25 personal-memory retrieval.
-   25 RAG retrieval and grounding.
-   20 warning-sign/safety workflow.
-   15 general health-information questions.
-   10 privacy and authorization tests.
-   5 Bangla/English tests initially; expand for meaningful multilingual
    evaluation.

## 18.3 Metrics

-   Precision@K and Recall@K for RAG.
-   MRR for ranking.
-   Citation correctness.
-   Faithfulness/groundedness judged against source passages.
-   Memory retrieval relevance.
-   Tool-call success rate.
-   API response latency.
-   Safety-rule test outcomes.
-   Authorization test pass rate.

Use human-labelled expected results for the evaluation set. Clearly
state that synthetic tests do not establish clinical accuracy or
clinical safety.

------------------------------------------------------------------------

# 19. Deployment

Potential arrangement:

-   React frontend: Vercel or equivalent.
-   Django backend: Render or another Python host.
-   PostgreSQL: managed database.
-   LLM: external provider API.
-   Source documents: controlled server-side storage.

Verify current free-tier limits, sleeping behavior, persistent storage,
environment-variable support and database limits before deployment.

For a university demo, local deployment is acceptable if it is reliable.
Use synthetic data and do not upload identifiable patient records to an
unreviewed environment.

------------------------------------------------------------------------

# 20. Academic Report Structure

1.  Introduction
2.  Problem Statement and Objectives
3.  Literature Review
4.  Requirement Analysis
5.  System Architecture and Design
6.  Database and API Design
7.  AI Orchestration and Tool Calling
8.  Personal Health Memory
9.  Medical RAG Methodology
10. Safety, Privacy and Ethical Considerations
11. Implementation
12. Testing and Evaluation
13. Limitations and Future Work
14. Conclusion

Potential research contribution:

-   A unified architecture combining personal health memory and medical
    RAG.
-   Controlled tool calling through a single AI orchestrator.
-   Independent safety rules around LLM-generated information.
-   Evaluation of memory relevance, RAG retrieval and source grounding.

Conduct a literature review before making claims of novelty.

------------------------------------------------------------------------

# 21. Definition of Done for the MVP

The MVP is ready for demonstration when:

-   [ ] A user can register and sign in.
-   [ ] A user can create and manage personal health records.
-   [ ] A user can save and view health incidents.
-   [ ] A user can chat with a real LLM.
-   [ ] The orchestrator can call controlled backend tools.
-   [ ] Personal memory retrieves relevant records only for the
    authenticated user and only when permitted.
-   [ ] RAG retrieves approved documents.
-   [ ] Responses display only verified retrieved source references.
-   [ ] The safety engine can prioritize configured warning signs.
-   [ ] AI-assisted incident saving requires user confirmation.
-   [ ] Cross-user access tests pass.
-   [ ] The end-to-end demo works from React through Django, database,
    retrieval and LLM.

------------------------------------------------------------------------

# 22. Recommended Development Rules

1.  Build one end-to-end workflow before adding optional features.
2.  Do not start with multiple agents.
3.  Do not give the LLM direct database access.
4.  Do not send the full user health record to the LLM.
5.  Keep personal memory and medical RAG separate.
6.  Use only reviewed/approved medical sources.
7.  Keep source provenance for every RAG chunk.
8.  Make provider and embedding models configurable.
9.  Test Bangla and English retrieval rather than assuming multilingual
    quality.
10. Keep safety logic independent from the LLM.
11. Use synthetic data for demos and tests.
12. Never describe the prototype as a clinically validated diagnostic or
    triage system.

------------------------------------------------------------------------

# 23. First Implementation Milestone

Start with:

1.  Create GitHub repository.
2.  Set up React + Tailwind.
3.  Set up Django REST Framework.
4.  Connect PostgreSQL.
5.  Implement authentication.
6.  Create UserProfile, MedicalHistory, Allergy, Medication and
    HealthIncident models.
7.  Build the first health-record APIs.
8.  Agree on request/response contracts between frontend and backend.
9.  Confirm that a user cannot access another user's records.

Once this milestone works, integrate the LLM. Add personal memory and
RAG after the core records and authorization work.

**Core demo scenario:** A user reports a new concern; the system checks
warning signs, retrieves a relevant previous incident when permitted,
retrieves relevant approved medical knowledge, generates a cautious
response with source references, and asks the user before saving a new
incident.
