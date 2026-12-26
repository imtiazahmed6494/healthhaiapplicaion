# Database

```mermaid
erDiagram
    User ||--o| UserProfile : has
    User ||--o{ MedicalHistory : owns
    User ||--o{ Allergy : owns
    User ||--o{ Medication : owns
    User ||--o{ HealthIncident : owns
    HealthIncident ||--o{ IncidentSymptom : has
    User ||--o{ MedicalReport : owns
    User ||--o{ Reminder : owns
    User ||--o{ UserConsent : gives
    User ||--o{ Conversation : owns
    Conversation ||--o{ Message : contains
    User ||--o{ Consultation : requests
    Doctor ||--o{ Consultation : receives
    Specialty ||--o{ Doctor : groups
    User |o--o| Doctor : "logs in as"
    KnowledgeDocument ||--o{ KnowledgeChunk : "is split into"
```

- Conditions, allergies, medications, incidents and reports also store where they came from
  (`source_type`) and whether anyone checked them (`verification_status`).
- `KnowledgeChunk` holds a passage and its 768-number embedding. Medical documents have no link to a user.
- Deleting a user deletes everything that user owns. A connected doctor stays in the directory.
- The timeline and the trends are calculated from the records and have no tables.
- The records an answer used, and its sources, are kept in the message's `metadata`.
