# Phase 5: answers from approved medical documents

Administrators add medical documents, read the extracted text and approve it. The assistant can then
search the approved documents and show which passages an answer cites.

## From a document to an answer

1. In **Admin > Documents**, an administrator pastes text or chooses a PDF or text file, and enters
   its title, source and web address.
2. The server reads and cleans the text and splits it into overlapping passages. Page numbers and
   headings (lines that start with `#`) are kept. The original file is not stored.
3. The embedding model turns each passage into 768 numbers, stored in PostgreSQL with pgvector.
4. An administrator reads the text and approves or rejects it. Editing a document asks for a new review.
5. For a medical question, the model may call `search_medical_knowledge`. It returns the closest
   passages of documents that are approved and fully prepared, each with a source ID such as `S1`.
6. The server checks the IDs in the answer. An ID it did not hand out for this message is removed. The
   others become numbers such as `[1]`, with the title, link and passage from the database.

Without an approved document, the assistant does not get the tool and says that no source was checked.

## Settings

Nothing has to be set: embeddings use `LLM_API_KEY` and `gemini-embedding-2`. The optional settings are
in `backend/.env.example`. After changing `EMBEDDING_MODEL`, press **Prepare** on every document.

## API, for administrators only

| Endpoint | Purpose |
| --- | --- |
| `GET, POST /api/admin/documents/` | List, search and add |
| `GET, PATCH, DELETE /api/admin/documents/{id}/` | One document |
| `GET /api/admin/documents/{id}/passages/` | The text, for review |
| `POST /api/admin/documents/{id}/prepare/` | Get the missing embeddings |
| `POST /api/admin/documents/{id}/review/` | `{"status": "approved"}` or `"rejected"` |

## Decisions

| Decision | Reason | Trade-off |
| --- | --- | --- |
| No documents are included | A person has to choose, check and approve them. | Sources appear only after the first approval. |
| Preparation happens while the administrator waits | No background service to run. | At most 200 passages for each document. |
| Finished passages are kept when Google's limit is reached | **Prepare** continues where it stopped. | A long document can need several tries. |
| Exact search without a vector index | Never misses an approved passage, and is fast for a small collection. | Tens of thousands of passages would need an index. |
| Passage size is counted in words | No tokenizer is needed. | Bangla passages use more tokens than English ones. |
| Cited sources are stored with the answer | The user can see later what it was based on. | Rejecting a document does not remove it from earlier chats. |

## Choosing documents

Check that the terms allow reuse, that the text is current and that it suits the readers. For example,
[MedlinePlus](https://medlineplus.gov/about/using/usingcontent/) allows reuse of its health topic
summaries with the credit "MedlinePlus, National Library of Medicine". Its medical encyclopedia and
drug pages are copyrighted and must not be added.

## Limits

- The citation check proves that a passage was retrieved. It does not prove that the passage supports
  the sentence. The interface asks the user to check.
- Search always returns the closest passages, even if none fits. The model is told to say so.
- Approval is a decision of the administrator. The app cannot check medical knowledge, and nothing here
  is clinically validated.
- Scanned PDFs are refused. Text from Bangla PDFs is often damaged, so read it before approving.
- Document text and search queries are sent to Google.
- Tested with a stand-in for Google's server, not with real embeddings or Supabase.
