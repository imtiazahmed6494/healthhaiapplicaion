# The public site

| Part | Where | Updates |
| --- | --- | --- |
| Frontend | GitHub Pages, `https://imtiazahmed6494.github.io/healthhaiapplicaion/` | After every merge to `main` that changes `frontend/` (`.github/workflows/pages.yml`) |
| Backend | Render, free web service | After every merge to `main` that changes `backend/` |
| Database and uploaded reports | Supabase | - |

Local development does not change. Both use the same Supabase database, so accounts and records are
the same in both places.

## Setup

### 1. Supabase Storage

1. In the Supabase dashboard, open **Storage** and create a bucket named `medical-reports`. Leave
   **Public bucket** off.
2. In the S3 section of Storage, turn on the S3 connection if it is off. Copy the **Endpoint** and **Region**.
3. Create an access key there. The secret is shown once. It opens every bucket, so treat it like a password.

### 2. Render

Create a **Web Service** from this repository. (Render has asked for a payment card when a service is
made from a Blueprint file, so this project has none.)

| Setting | Value |
| --- | --- |
| Name | `swasthobondhu-api` |
| Branch | `main` |
| Region | Frankfurt, the nearest one to the database in Ireland |
| Root Directory | `backend` |
| Build Command | `pip install -r requirements.txt && python manage.py migrate && python manage.py prepare_hosting` |
| Start Command | `gunicorn config.wsgi --bind 0.0.0.0:$PORT --workers 1 --threads 8 --timeout 120` |
| Instance Type | Free |
| Health Check Path | `/api/status/` |

Environment variables:

```
PYTHON_VERSION=3.13.18
SECRET_KEY=a new one, not the one from backend/.env
DATABASE_URL=the same as in backend/.env
FRONTEND_ORIGINS=https://imtiazahmed6494.github.io
FRONTEND_URL=https://imtiazahmed6494.github.io/healthhaiapplicaion
LLM_API_KEY=the same as in backend/.env
LLM_MODEL=gemini-3.5-flash-lite
LLM_FALLBACK_MODEL=gemini-3.8-flash
SUPABASE_S3_ENDPOINT=
SUPABASE_S3_REGION=
SUPABASE_S3_ACCESS_KEY_ID=
SUPABASE_S3_SECRET_ACCESS_KEY=
```

Keep one worker. The request limits are counted in its memory, and the free server has 512 MB.

### 3. GitHub Pages

In the repository's **Settings > Pages**, set **Source** to **GitHub Actions**. Then run **Publish website** in the
**Actions** tab. If Render gave the backend another address than
`https://swasthobondhu-api.onrender.com`, first add it as a repository variable named `API_URL` under
**Settings > Secrets and variables > Actions > Variables**.

### Reports from local development

To see the same report files locally and online, put the four `SUPABASE_S3_` lines in `backend/.env`
too. Files uploaded before that stay on the computer, and the public site says they are missing.

## Decisions

| Decision | Reason |
| --- | --- |
| Online, the refresh token is in the response and kept in `sessionStorage`, not in a cookie | The two parts are on different sites, and Safari, so every iPhone, blocks such cookies. |
| It lasts one day and one browser tab | A script that got into the page could read it, unlike the cookie. A content security policy also allows only the app's own scripts. Local development still uses the cookie. |
| Only the origins in `FRONTEND_ORIGINS` may read the API's answers | Other websites cannot use a visitor's session. All GitHub Pages sites of one account share one origin, so do not publish untrusted code there. |
| Without a token in the tab, the login page opens at once and only wakes the backend | Nobody waits for a sleeping server just to see the form. |
| Pages that need an account are one separate file (`frontend/src/signed-in-pages.js`), fetched in the background | The login page loads less. New pages must be added there and in `App.jsx`. |
| The build copies `index.html` for every main page | GitHub Pages then answers `/login` with status 200. Deeper addresses, such as `/doctors/5`, still work but get a 404 status. |
| Request limits use Cloudflare's `CF-Connecting-IP` header | Visitors can fake `X-Forwarded-For`. |
| Django admin is off online | It has no limit on login attempts. Use it locally, with the same database. |
| `prepare_hosting` closes Supabase's Data API for every table at each deployment, and stops the deployment if it cannot | That API would bypass the app's own access checks. |
| The backend refuses to start on Render without the storage settings | Its disk is wiped at every restart, so reports would vanish. |

## Limits of the free plans

- [Render](https://render.com/docs/free) stops the backend after 15 quiet minutes. The next visitor waits about
  a minute, and the site says so.
- Render blocks the usual email ports (25, 465 and 587). Until `EMAIL_URL` names a provider on another port,
  such as 2525, password reset links only appear in Render's log. Anyone who can read that log can use them.
- Supabase pauses a free project after about a week without use. Open its dashboard to resume it.
- Use invented data only.
