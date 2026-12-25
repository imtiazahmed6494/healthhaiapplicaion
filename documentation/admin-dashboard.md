# Admin dashboard

Pages inside the app, under `/admin-dashboard`, for accounts marked as staff. Section 3.2 of the plan
lists what an administrator does.

| Page | What it does |
| --- | --- |
| Overview | Totals for requests, users and doctors, new users each month, recent admin changes |
| Requests | Confirm, decline or complete consultation requests |
| Doctors, Specialties | Add, edit, delete and search directory entries |
| Users | Search accounts, deactivate and reactivate them |

## Decisions

| Decision | Reason |
| --- | --- |
| No page or endpoint reads or counts health records, profiles, reports or reminders | The plan gives administrators no access to personal health data. |
| Request messages are shown | The sender agreed to exactly that before sending. |
| The server checks `is_staff` on every request | Hiding a menu link protects nothing. |
| Accounts can be deactivated but not deleted | It can be undone. Only the owner can delete an account and its records. |
| Deactivating ends every session at once | A blocked account must not keep working. |
| Staff accounts cannot be changed here | Prevents lockouts and stops staff from giving themselves or others more rights. |
| Answers follow a fixed order, and a cancelled request cannot be answered | An answer never overwrites the user's cancellation. |
| Changes are kept in Django's admin log, without naming the account or request | Administrators can be held accountable without spreading personal details. |
| The address is not `/admin` | Django admin uses that path. |

## Limits

- Every staff account can use the whole dashboard, whatever its permissions in Django admin.
- Giving someone staff access is only possible in Django admin (`http://localhost:8000/admin/`), by a superuser.
- Users are not emailed when a request is answered or an account is deactivated.
- Managing knowledge documents belongs to Phase 5.
