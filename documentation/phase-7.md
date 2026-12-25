# Phase 7: doctor directory, and account settings

Built before Phases 3 to 6 because it does not depend on AI.

## Decisions

| Decision | Reason |
| --- | --- |
| Entries are `sample`, `unverified` or `verified`, and the status is shown everywhere | Users can always tell invented or unchecked entries apart. |
| Sample doctors are named "Sample Cardiologist 1" and have no contact details | An invented realistic name or number could belong to a real person. |
| Administrators manage doctors and specialties in Django admin | It already provides the forms and permissions. |
| Changing the password ends every other session | Someone who knew the old password is signed out. |
| Deleting an account deletes all its records immediately | Users keep control over their health data. |

## Limits

- `verified` means an administrator checked the entry. The app does not check it against a register.
- After a password change, an access token already issued to another device works for up to 15 minutes.
- Consultation requests (`/api/consultations/`) are not built. The plan lists consultation workflows as a
  semester extension, and sample doctors cannot receive requests.
- Password reset by email is not built because it needs an email service.

## Left for the AI phases

Chat, memory settings and consent, knowledge document administration, and the safety engine.
