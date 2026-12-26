# Admin dashboard

Pages inside the app, under `/admin-dashboard`, for accounts marked as staff. Section 3.2 of the plan
lists what an administrator does.

| Page | What it does |
| --- | --- |
| Overview | Totals for requests, users and doctors, new users each month, recent admin changes |
| Requests | Confirm, decline or complete consultation requests |
| Doctors, Specialties | Add, edit, delete and search directory entries |
| Users | Approve or reject new accounts. Search, deactivate and reactivate accounts |
| Database | View, add, edit, search and delete the rows of every table. Superusers only |

## Decisions

| Decision | Reason |
| --- | --- |
| Only the Database section reads health records and chats | See below. |
| Request messages are shown | The sender agreed to exactly that before sending. |
| The server checks `is_staff` on every request | Hiding a menu link protects nothing. |
| New accounts cannot log in until an administrator approves them | The project owner asked for it on 2026-12-26. Accounts from before that stay approved. |
| A new account is stored as inactive | Every existing check already refuses inactive accounts, so none can be forgotten. |
| Rejecting keeps the account, deactivated | It can be undone, and the same email cannot simply register again. |
| Login explains a waiting or inactive account only after a correct password | It tells strangers nothing about an account. |
| Accounts can be deactivated but not deleted | It can be undone. Only the owner can delete an account and its records. |
| Deactivating ends every session at once | A blocked account must not keep working. |
| Staff accounts cannot be changed here | Prevents lockouts and stops staff from giving themselves or others more rights. |
| Answers follow a fixed order, and a cancelled request cannot be answered | An answer never overwrites the user's cancellation. |
| Changes are kept in Django's admin log, without naming the account or request | Administrators can be held accountable without spreading personal details. |
| The login page asks for a role | See [doctor login](doctor-login.md). |
| The address is not `/admin` | Django admin uses that path. |

## Database section

It replaces the Supabase table editor for everyday changes.

**This departs from the project plan**, which gives administrators no unrestricted access to personal
health records. The project owner decided on 2026-12-26 to include health records and chats. The
register page, the health records page and the chat history now tell users so.

| Decision | Reason |
| --- | --- |
| Only superusers can open it | It can change anything, including who is an administrator. |
| Changes go through Django, not raw SQL | The app's own checks, file clean-up and password hashing still apply. |
| Tables themselves cannot be created or changed | Only Django migrations may do that. Otherwise the code and the database disagree. |
| Sign-in tokens, sessions, migrations and the admin log are not listed | Editing them would break sign-in or updates, or hide what administrators did. |
| Passwords are never shown, only replaced | The database holds only hashes. |
| Deleting first lists what else disappears | Deleting an account also deletes its records and chats. |
| Superusers cannot remove their own access | Prevents lockouts. |
| Report files cannot be opened or replaced here, only their details edited | Files stay with their owner. |
| Every change is logged, without the content | Viewing is not logged. |

A new model appears here after it is added to `TABLES` in `backend/apps/administration/tables.py`. Its
labels go in `frontend/src/features/admin/database/labels.js`.

## Limits

- Every staff account can use the whole dashboard, whatever its permissions in Django admin.
- Giving someone staff access is only possible in Django admin (`http://localhost:8000/admin/`), by a superuser.
- Users are not emailed when a request is answered or an account is approved, rejected or deactivated.
- Administrators are not emailed about a new account. The Overview page counts those waiting.
- Medical documents are described in [phase-5.md](phase-5.md).
