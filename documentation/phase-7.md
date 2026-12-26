# Phase 7 and the other features without AI

Covers the doctor directory, consultation requests, account settings, password reset, reminders and
trends. Built before Phases 3 to 6 because none of it depends on AI.

## Decisions

| Decision | Reason |
| --- | --- |
| Entries are `sample`, `unverified` or `verified`, and the status is shown everywhere | Users can always tell invented or unchecked entries apart. |
| Sample doctors are named "Sample Cardiologist 1" and have no contact details | An invented realistic name or number could belong to a real person. |
| Administrators first managed doctors and specialties in Django admin | It already provides the forms and permissions. The [admin dashboard](admin-dashboard.md) came later. |
| Changing the password ends every other session | Someone who knew the old password is signed out. |
| Deleting an account deletes all its records immediately | Users keep control over their health data. |
| Password reset gives the same answer whether or not the account exists | It does not reveal who uses the app. |
| Reset links work once, for one hour, and end every session | Limits the damage from a leaked email. |
| A consultation request needs consent, and the agreed wording's version is saved | The doctor and administrators read the message, so the user must agree first. |
| A consultation request never includes health records | Sharing records would need its own consent and access rules. |
| Reminders are shown on the dashboard, without alerts | Reliable alerts need a background service. The page says not to rely on them. |
| Trends count incidents and symptoms and draw no conclusion | Judging whether health is improving would be a medical claim. |

## Limits

- `verified` means an administrator checked the entry. The app does not check it against a register.
- After a password change, an access token already issued to another device works for up to 15 minutes.
- A doctor or an administrator answers requests, and the user sees the new status but gets no email. See
  [doctor login](doctor-login.md).
- Reset emails are sent while the visitor waits, so response time could hint that an account exists.
  Registration already reveals whether an email is taken.

## Left for the AI phases

Chat, memory settings and consent, knowledge document administration, and the safety engine.

## Other extensions in the plan, not started

Text extraction from uploaded reports and sharing records with a doctor.
