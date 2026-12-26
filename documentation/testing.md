# Testing

All tests use invented people, records and documents. **They show that the software follows its rules.
They do not show that an answer is medically correct or that the app is safe for patients.**

## Automatic tests

| Tests | What they cover | Last result |
| --- | --- | --- |
| Backend, `backend/**/tests/` | Every API, access rules, tools, memory, documents, warning signs, provider failures | 235 passed |
| Frontend, `frontend/src/**/*.test.*` | Pages, forms, languages, error messages | 82 passed |
| Browser, `e2e/` | The real app in Chromium, from the login page to the database | 6 passed |

Results of 2026-12-26. GitHub runs all three for each pull request and each merge to `main`: see the
**Tests** workflow under [Actions](https://github.com/imtiazahmed6494/healthhaiapplicaion/actions).

Three of them check the app as a whole:

- `backend/config/tests/test_access_rules.py` calls every API address with every method. All but
  the server status and six sign-in addresses refuse visitors, and users, doctors and administrators each get only their own part.
  A new address is included automatically.
- `backend/config/tests/test_core_scenario.py` runs the core scenario of the plan with two users, to
  prove that neither the API nor the AI model ever gets the other user's records.
- `e2e/tests/app.spec.js` does the same in a browser. It also covers consultation requests, report files,
  every main page at computer and phone size, logout and the language switch.

## Is the MVP done?

Section 21 of the [plan](../PROJECT_PLAN.md) lists what must work.

| Requirement | State | Evidence |
| --- | --- | --- |
| Register and sign in | Works | Browser tests. New accounts also need an administrator's approval |
| Create and manage health records | Works | Backend, frontend and browser tests |
| Save and view incidents | Works | Browser tests |
| Chat with a real LLM | **To be confirmed** | Works with a stand-in for Google's server. See below |
| The orchestrator calls controlled tools | Works | Backend and browser tests, with prepared model replies |
| Memory reads only own records, only with consent | Works | Backend and browser tests |
| RAG retrieves approved documents | Works | Backend tests. How well it finds the right passage with real embeddings is not measured |
| Only verified source references are shown | Works | Backend tests |
| Configured warning signs come first | Works | Backend and browser tests. This is the basic check, not the full engine of Phase 6 |
| Saving an incident needs confirmation | Works | Backend and browser tests |
| Cross-user access tests pass | Works | Backend and browser tests |
| The demo works from React to the LLM | **To be confirmed** | Everything except the real model |

## What the tests cannot show

- **Real AI answers.** The browser tests use Google's real SDK, but a small server in
  `e2e/google-stand-in.js` answers instead of Google. On 2026-12-26 Google's real server accepted the format of
  our request and refused only the invented key. The [demo guide](demo-guide.md#before-the-day) has a
  five-minute check with your own key.
- **The public site.** Its login, report storage and AI answers need a check by hand after a deployment.
- **Answer quality.** The evaluation set in section 18 of the plan (about 100 labelled cases, with
  measures such as Recall@K) has not been made. It needs a real key and a person to label the answers.
- **Medical correctness.** No clinician has reviewed the warning-sign rules or the texts.
- **Other browsers.** Safari, Firefox and a real iPhone were not tested.

## Running the tests yourself

You do not have to: GitHub runs them. To run them on Windows, open **Command Prompt**.

> **If `backend\.env` points to Supabase, always run the `set DATABASE_URL` line first**, in the same
> window. Otherwise the backend tests try to create their temporary database there.

Start Docker Desktop, then, in the project folder:

```bat
docker compose up -d
cd backend
.venv\Scripts\activate
set DATABASE_URL=postgresql://swasthobondhu:swasthobondhu_dev@localhost:5432/swasthobondhu
python manage.py test
```

Frontend tests, in the `frontend` folder. They need no database:

```bat
npm test
npm run lint
```

Browser tests, in the `e2e` folder. Close the app first, because they use the same ports. They ignore
`backend\.env` and always use an empty local database:

```bat
npm install
npx playwright install chromium
npm test
```

On macOS or Linux, use `export` instead of `set` and `source .venv/bin/activate`.
