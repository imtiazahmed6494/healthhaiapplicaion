# Phase 2: health records

## Decisions

| Decision | Reason |
| --- | --- |
| Every query is limited to the signed-in user in one shared class (`apps/common/api.py`) | A new record type cannot forget the ownership check. |
| Someone else's record returns 404, not 403 | The answer does not reveal that the record exists. |
| `source_type` and `verification_status` are read-only in the API | Users cannot mark their own entries as clinician-verified. |
| Editing a record resets it to user-reported and unverified | A clinician's check does not cover later changes. |
| Health records are not registered in Django admin | Administrators do not need to browse private health data. Changed later: see the [Database section](admin-dashboard.md#database-section). |
| Symptoms are saved together with their incident | An incident cannot be half-saved. |
| Dates may be one day ahead of UTC | Otherwise "today" would be rejected in Bangladesh between midnight and 6 AM. |
| The timeline is computed from the records, not stored | It cannot become out of date. |
| `UserConsent` is left for Phase 4 | A consent switch that controls nothing yet would mislead users. |

## Limits

- Records without a date do not appear on the timeline.
- There is no code path that sets `clinician_verified` yet.
- If two devices edit the same record, the last save wins.
- The interface was in English only. Changed later: see [languages.md](languages.md).
