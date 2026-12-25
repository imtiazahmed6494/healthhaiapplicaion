# Languages

The app opens in Bangla. The **English / বাংলা** button on every page switches the language, and the
browser remembers the choice. The language in the profile changes the same setting.

## Where the texts are

| Texts | File |
| --- | --- |
| Interface | `frontend/src/i18n/bn.js`. The English text is the key |
| Standard specialties, cities and sample doctors | `frontend/src/i18n/directory.js` |
| Server messages, emails and the consultation consent | `backend/locale/bn/LC_MESSAGES/django.po` |
| Warning-sign guidance | `backend/ai_engine/safety/warning_signs.toml` |

## Adding a text

In the frontend, write `t('English text')` and add the Bangla to `bn.js`. For a label in a constant, mark
it with `msg('…')` and call `t` where it is shown. `i18n.test.jsx` fails if a marked text has no
translation.

In the backend, wrap the text in `gettext`, then run these in `backend/` (they need GNU gettext):

```bash
python manage.py makemessages -l bn --no-location --no-obsolete
python manage.py compilemessages -l bn
```

Commit the `.mo` file too, so that nobody needs gettext to run the app.

## Decisions

| Decision | Reason |
| --- | --- |
| No translation library | One small file is enough for two languages. |
| The page is rebuilt when the language changes | Texts from the server are loaded again too. Unsaved form input is lost. |
| The frontend sends its language with each request | Messages, emails and AI answers match the screen. The assistant still answers in Bangla when a message is in Bangla letters. |
| The Bangla consent text has its own version, ending in `-bn` | A request shows which text its sender agreed to. |
| Names typed by users and administrators are not translated | They are data. |

## Limits

- Date fields and the file button are drawn by the browser, in the browser's own language.
- A fluent reader and a clinician should check the health and emergency wording.
