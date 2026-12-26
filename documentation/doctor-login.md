# Login roles and doctor accounts

The login page has three options. Each one opens its own start page.

| Option | Who can use it | Start page |
| --- | --- | --- |
| User | Every account | `/dashboard` |
| Doctor | Accounts connected to a doctor in the directory | `/doctor-dashboard` |
| Administrator | Staff accounts | `/admin-dashboard` |

## Giving a doctor access

1. The doctor creates an ordinary account.
2. An administrator approves the account in Admin, Users.
3. The administrator opens Admin, Doctors, edits the entry and writes the email of that account.
4. The doctor logs in with the Doctor option.

Emptying the email field ends the access at once.

## Decisions

| Decision | Reason |
| --- | --- |
| The server refuses an option that does not fit the account | The choice never gives rights. Every request is checked by itself. |
| The refusal appears only after a correct password | It tells strangers nothing about an account. |
| Doctors cannot register as doctors themselves | Anyone could then claim to be a doctor. |
| Doctors see the sender's email, message and date, never health records | Sharing records needs its own consent and time limit, as section 3.3 of the plan says. |
| Doctors do not see requests sent before this feature | Their senders agreed that administrators may read them, not doctors. Administrators still answer those. |
| Answers by doctors are not in the admin log | The log is for administrators. The request keeps its status. |

## Limits

- The app does not check that a person owns the email they register with. The administrator must do that
  before connecting an account.
- A doctor gets no email about a new request.
