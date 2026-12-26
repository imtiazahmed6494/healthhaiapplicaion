# Phase 4: personal health memory

The assistant can read the user's own health records, if the user allows it in **Settings**. It is off
until then.

## How a record reaches an answer

1. The server checks for warning signs first, as in Phase 3.
2. It looks up the stored consent. The switch above the message box can only turn records off for a
   message. It cannot turn them on without the consent.
3. With permission, the model may call the tools below. Without it, the model is not told that they exist.
4. `ai_engine/memory/records.py` checks the consent again, reads only the signed-in user's rows, and
   returns each one with its source and verification status.
5. The records that were read appear under the answer.

| Tool | Returns |
| --- | --- |
| `get_health_profile` | Age and blood group |
| `get_medical_history` | Up to 20 conditions |
| `get_allergies` | Up to 20 allergies |
| `get_medications` | Up to 20 medicines, without strength or frequency |
| `search_health_incidents` | Up to 10 incidents, by keywords and dates |

Names, email addresses, dates of birth, reports and reminders are never read.

## Decisions

| Decision | Reason | Trade-off |
| --- | --- | --- |
| Records are read directly. There is no `HealthMemory` table | Editing or deleting a record changes what the assistant can read at once. | Meaning-based search needs a store of its own later. |
| The consent stores the version of the text. A new text switches the feature off | The user has agreed only to what they read. | Everyone is asked again after a change. |
| After the permission is turned off, earlier answers that used records are not sent to the AI | They repeat the records. | The assistant forgets those parts of a chat. |
| Medicine strength and frequency are left out | An answer must not repeat a dose. | The user has to open the record to see it. |
| The titles, dates and sources of the records used are kept with the answer | The user can check later what was used. | Deleting a record does not remove it from earlier chats. Delete the chat too. |
| Only the current choice is stored, with its time and version | Simple, and deleting the row switches the feature off. | There is no history of every change. |
| Administrators can see the consent in the Database section but cannot grant it | Only the user can agree. | Administrators can still turn it off by deleting the row. |

## Limits

- Keyword search depends on the words the model chooses. It is asked to give them in English and in Bangla.
- What the user types into a chat is sent to Google whether or not this setting is on.
- If the main model reads records and then fails, and the backup model answers without them, the answer
  says that no records were used, although the main model received them.
- The assistant's use of these tools is tested with a stand-in for Google's server, not with real answers.
- The consent text has not had a legal review, and its Bangla version needs a check by a fluent reader.
