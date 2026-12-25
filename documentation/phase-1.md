# Phase 1: assessment and decisions

## Repository assessment

The repository had no commits, so nothing was overwritten. `PROJECT_PLAN.md` is an unchanged copy of
the uploaded detailed project plan.

## Gaps and risks in the specification

| Topic | Issue | Proposed handling |
| --- | --- | --- |
| Safety rules | No clinically reviewed rules are available. | Configurable rules labelled as illustrative. Find a clinician to review them before Phase 6 is presented as more than a demo. |
| Phase order | Chat (Phase 3) comes before the safety engine (Phase 6). | Add a minimal warning-sign check in front of chat in Phase 3, then extend it. |
| Consent | The plan uses consent from Phase 4 but does not schedule its model. | Create `UserConsent` in Phase 4, where it first controls something, with memory use off by default. |
| Privacy | Chat messages go to an external LLM provider. | Check the provider's data-use terms before Phase 3. Use synthetic data only. |
| Medical sources | WHO, NHS, MedlinePlus and DGHS have different reuse terms. | Check and record the terms for each document before ingesting it. |
| Retention | A policy is required but not defined. | Decide in Phase 3, when conversations are first stored. |
| Bangla | Warning-sign matching and retrieval may be weaker than in English. | Evaluate each language separately. |
| Crisis disclosures | The plan requires a separate, reviewed mental-health policy. | Needs a qualified reviewer. Do not improvise it. |
| Account recovery | No password reset is specified. | Built after Phase 7. Real emails need a mail provider. |

## Decisions

| Decision | Reason | Trade-off |
| --- | --- | --- |
| Django 5.2 LTS, not 6.x | Longest support period. | Newer features are unavailable. |
| Custom user model with UUID key and email login | Changing the user model later is difficult. | None significant. |
| 15-minute access token in memory, 7-day refresh token in an HttpOnly cookie | Scripts cannot read the long-lived token, and nothing sensitive is in `localStorage`. | A page reload makes one extra request. |
| Refresh tokens are not rotated | Avoids random logouts when several tabs refresh together. | A stolen token works until logout or expiry. |
| Logout revokes the refresh token only | Avoids a database lookup on every request. | An access token already issued works for up to 15 minutes. |
| `Origin` check plus `SameSite=Lax` | Protects the cookie endpoints from cross-site requests. | `FRONTEND_ORIGINS` must be correct in each environment. |
| Vite proxies `/api` | One origin, so no CORS package is needed. | In production, serve both parts under one site or forward `/api` from the frontend host. |
| Endpoints are private by default | A forgotten permission fails closed. | Public views must opt out. |
| Profile left for Phase 2 | The master prompt places it with health records. | Registration asks only for email and password. |

## Authentication plan as built

1. Registration validates the email and password, hashes the password and signs the user in.
2. Login gives the same answer for an unknown email, a wrong password and a disabled account.
   Registration does reveal that an email is taken.
3. The frontend restores the session from the cookie on load, and renews an expired access token once
   before retrying a request.
4. Frontend route guards only improve navigation. The backend authorizes every request.

See [the sign-in diagram](../diagrams/authentication.md).

## Checklist

- [x] Project structure, `.gitignore`, environment template
- [x] Django REST Framework and PostgreSQL
- [x] Custom user model and first migration
- [x] Register, login, refresh, logout and current-account endpoints
- [x] React, Tailwind, routing, protected routes, session persistence
- [x] Backend and frontend tests
- [x] README with setup steps

## Before any deployment

- Set `DEBUG=False`, a new `SECRET_KEY`, `ALLOWED_HOSTS` and `FRONTEND_ORIGINS`.
- Configure HTTPS redirects and HSTS.
- Request limits use per-process memory and the client IP. With several workers or a reverse proxy,
  configure a shared cache and DRF's `NUM_PROXIES`.
- Schedule `python manage.py flushexpiredtokens` to remove old token records.
