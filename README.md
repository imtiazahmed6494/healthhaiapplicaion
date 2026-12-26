# SwasthoBondhu AI

A web-based personal health companion, built as an honours semester project. It combines
personal health records, an AI assistant with checked sources, and a rule-based safety engine.

> **This is an educational prototype, not a medical device.** It does not diagnose, prescribe or
> replace professional care, and it has not been clinically validated. Use synthetic data only.

## Status

| Phase | Scope | State |
| --- | --- | --- |
| 1 | Project foundation and authentication | Done |
| 2 | Profile, health records, incidents, timeline | Done |
| 3 | AI assistant, controlled tool calling, basic warning-sign check | Done, needs your own Gemini key |
| 4 | Personal health memory, off until the user allows it | Done, without meaning-based search |
| 5 | Answers from approved medical documents, with checked sources (RAG with pgvector) | Done, you add and approve the documents |
| 6 | Safety engine | Only the basic check from Phase 3 |
| 7 | Doctor directory and consultation requests | Done, with sample data |
| - | Password reset, account settings, reminders, trends | Done |
| - | Admin dashboard | Done |
| - | Medical report upload | Done, without reading text from files |
| - | Bangla and English interface | Done, Bangla first. The wording needs a fluent reader |
| - | Phone app layout and home screen installation | Done, needs https to install fully |
| 8 | End-to-end testing and demo guide | Done, except checks with a real AI key. See [testing.md](documentation/testing.md) |

**To learn how to use the app, read the [user guide](documentation/user-guide.md) with pictures of each step.**

**To show the app to someone, follow the [demo guide](documentation/demo-guide.md).** Diagrams of the
[architecture](diagrams/architecture.md), the [database](diagrams/data-model.md) and
[sign-in](diagrams/authentication.md) are in `diagrams/`.

The full specification is in [PROJECT_PLAN.md](PROJECT_PLAN.md). The assessment, risks and
decisions are in [documentation/phase-1.md](documentation/phase-1.md), with later
decisions in [phase-2.md](documentation/phase-2.md), [phase-3.md](documentation/phase-3.md),
[phase-4.md](documentation/phase-4.md), [phase-5.md](documentation/phase-5.md),
[phase-7.md](documentation/phase-7.md),
[report-upload.md](documentation/report-upload.md),
[phone-app.md](documentation/phone-app.md),
[languages.md](documentation/languages.md),
[doctor-login.md](documentation/doctor-login.md),
[hosting.md](documentation/hosting.md)
and [admin-dashboard.md](documentation/admin-dashboard.md). The non-AI features were built before the AI phases (3 to 6).

## Structure

```
backend/
  config/        Django settings and root URLs
  apps/          One Django app per domain (accounts, profiles, doctors and so on)
  ai_engine/     LLM, tools, memory, RAG, safety, validators
frontend/src/
  pages/         One component per route
  features/      Components belonging to one feature
  components/    Shared layout and form components
  context/       Signed-in user state
  services/      All API calls
  i18n/          Bangla texts and the language switch
documentation/   Decisions and phase notes
diagrams/        Architecture, database and sign-in diagrams
e2e/             Browser tests of the whole app
research/        Evaluation plans and results
```

## Setup

You need Python 3.12 or newer, Node.js 22.22.2 or newer, and Docker Desktop (or your own
PostgreSQL 16).

### 1. PostgreSQL

With Docker, from the project root:

```bash
docker compose up -d
```

Or, with PostgreSQL already installed, run this in `psql` as an administrator:

```sql
CREATE ROLE swasthobondhu LOGIN CREATEDB CREATEROLE PASSWORD 'swasthobondhu_dev';
CREATE DATABASE swasthobondhu OWNER swasthobondhu;
\c template1
CREATE EXTENSION vector;
\c swasthobondhu
CREATE EXTENSION vector;
```

This needs [pgvector](https://github.com/pgvector/pgvector#installation). In `template1`, it also reaches
the temporary test database. On Supabase, `migrate` enables pgvector. If that is refused, turn on
**vector** under Database > Extensions in the Supabase dashboard and run `migrate` again.

`CREATEDB` and `CREATEROLE` are only needed for the tests, which create a temporary database and a
temporary role. Docker is the easier choice because the
image already includes pgvector.

### 2. Backend

macOS and Linux:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

Windows PowerShell:

```powershell
cd backend
py -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```

Generate a secret key and paste it after `SECRET_KEY=` in `backend/.env`:

```bash
python -c "import secrets; print(secrets.token_urlsafe(64))"
```

Then create the tables and start the API:

```bash
python manage.py migrate
python manage.py load_sample_doctors   # invented doctors for demos
python manage.py createsuperuser       # an administrator account, needed to approve new users
python manage.py runserver
```

<http://localhost:8000/api/status/> should answer `{"status":"ok","database":"ok"}`.

Password reset emails are printed in this terminal. To send real ones, set `EMAIL_URL` in
`backend/.env`; the template shows how. To answer consultation requests and
manage doctors and users, log in to the app with the superuser account and open **Admin**.

### 3. AI key (optional)

The assistant needs a Gemini API key. Create one at <https://aistudio.google.com/apikey>, then set it in
`backend/.env` and restart the backend:

```
LLM_PROVIDER=gemini
LLM_API_KEY=paste-your-key-here
LLM_MODEL=gemini-3.8-flash
LLM_FALLBACK_MODEL=gemini-3.5-flash-lite
```

The fallback model answers when the main one is busy. Never commit or share the key. Without one, the assistant only answers messages that match a warning
sign. Messages go to Google, so use invented details only.

### 4. Frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open <http://localhost:5173>.

### Open it on a phone

The phone must be on the same Wi-Fi. Find the computer's IPv4 address with `ipconfig` (Windows) or
`ip addr` (Linux), for example 192.168.0.105. In Command Prompt, start the backend with that address
allowed to sign in:

```bat
set FRONTEND_ORIGINS=http://localhost:5173,http://192.168.0.105:5173
python manage.py runserver
```

Start the frontend with `npm run dev -- --host`, then open `http://192.168.0.105:5173` on the phone. If
the page does not load, allow Node.js through the computer's firewall for private networks. Anyone
on that Wi-Fi can reach the app meanwhile, and traffic is not encrypted, so use synthetic data only.

## Public site

The frontend can run on GitHub Pages and the backend on Render, both free. Setup and limits are in
[documentation/hosting.md](documentation/hosting.md).

## Checks

GitHub runs all tests for every pull request and every merge to `main`. How to run them yourself, and
what they do and do not prove, is in [documentation/testing.md](documentation/testing.md).

## API

| Method | Path | Access |
| --- | --- | --- |
| GET | `/api/status/` | Public |
| POST | `/api/auth/register/` | Public, 10 requests a minute per IP, shared with login. The account waits for approval |
| POST | `/api/auth/login/` | Public, same limit. Optional `role`: `user`, `doctor` or `admin` |
| POST | `/api/auth/refresh/` | Refresh cookie, or `refresh` in the body on the public site |
| POST | `/api/auth/logout/` | The same |
| GET | `/api/auth/me/` | Access token |
| POST | `/api/auth/change-password/` | Access token and current password |
| POST | `/api/auth/delete-account/` | Access token and current password |
| POST | `/api/auth/password-reset/` | Public, 5 requests an hour per IP |
| POST | `/api/auth/password-reset/confirm/` | Emailed link |
| GET, PATCH | `/api/profile/` | Own profile |
| GET, POST | `/api/health/history/` | Own records |
| GET, POST | `/api/health/allergies/` | Own records |
| GET, POST | `/api/health/medications/` | Own records |
| GET, POST | `/api/health/incidents/` | Own records, with a `symptoms` list |
| GET, POST | `/api/health/reports/` | Own reports. Upload as form data with a `file`, 60 an hour |
| GET | `/api/health/reports/<id>/file/` | Own file |
| GET, PATCH, DELETE | `/api/health/<type>/<id>/` | Own record. Anyone else's is a 404 |
| GET | `/api/health/timeline/` | Own dated records, newest first |
| GET | `/api/health/trends/` | Own incident counts for twelve months. Optional `until` date |
| GET, POST | `/api/reminders/` | Own reminders. `on` lists those for one day |
| GET, PATCH, DELETE | `/api/reminders/<id>/` | Own reminder |
| GET, POST | `/api/consultations/` | Own requests |
| GET | `/api/consultations/<id>/` | Own request |
| POST | `/api/consultations/<id>/cancel/` | Own request, while open |
| GET | `/api/consultations/consent/` | Signed in |
| GET | `/api/doctor/consultations/` | Connected doctor. Requests sent to them. Filter: `status` |
| POST | `/api/doctor/consultations/<id>/answer/` | Connected doctor. Same answers as for staff |
| GET | `/api/doctors/` | Signed in. Filters: `search`, `search_en`, `specialty` (slug), `city` |
| GET | `/api/doctors/<id>/` | Signed in |
| GET | `/api/doctors/cities/`, `/api/specialties/` | Signed in, not paginated |
| POST | `/api/ai/chat/` | Signed in. `message`, optional `conversation_id`, `language` and `use_personal_memory`. 60 AI answers an hour |
| GET, PUT | `/api/consents/ai-memory/` | Own setting: whether the assistant may read health records |
| GET | `/api/ai/conversations/` | Own chats |
| GET, DELETE | `/api/ai/conversations/<id>/` | Own chat with its messages |
| POST | `/api/ai/feedback/` | Own chat. `message_id` and `feedback` |
| POST | `/api/ai/messages/<id>/save-incident/` | Own chat. The user's confirmation, with `incident_date` |
| GET | `/api/admin/overview/` | Staff. Totals and recent admin changes |
| GET | `/api/admin/database/` | Superuser. Every table with its size and fields |
| GET, POST | `/api/admin/database/<table>/` | Superuser. Filter: `search` |
| GET, PATCH, DELETE | `/api/admin/database/<table>/<id>/` | Superuser |
| GET | `/api/admin/users/` | Staff. Filters: `search`, `status` (`waiting`, `active` or `inactive`) |
| PATCH | `/api/admin/users/<id>/` | Staff. `is_active` of an ordinary account. Also approves or rejects a new one |
| GET | `/api/admin/consultations/` | Staff. Filter: `status` |
| POST | `/api/admin/consultations/<id>/answer/` | Staff. `request_status`: `confirmed`, `declined` or `completed` |
| GET, POST | `/api/admin/doctors/`, `/api/admin/specialties/` | Staff. Doctors have a `search` filter and an `account_email` |
| GET, PATCH, DELETE | `/api/admin/doctors/<id>/`, `/api/admin/specialties/<id>/` | Staff |
| GET, POST | `/api/admin/documents/` | Staff. Medical documents. Filters: `search`, `status`. Details: [phase-5.md](documentation/phase-5.md) |

Send `Accept-Language: bn` or `en` to choose the language of messages.

Lists return 20 records a page as `count`, `next`, `previous` and `results`. Use `?page=2` for more.
