# Medical report upload

Users can upload PDF, PNG and JPEG files up to 10 MB, open them, edit their details and delete them.

## Decisions

| Decision | Reason |
| --- | --- |
| Files have no public address | An endpoint checks the owner on every download. |
| Files are stored in `backend/private_files`, or online in a private Supabase bucket ([hosting.md](hosting.md)), under random names, and Git ignores the folder | Neither the path nor the repository reveals health data. |
| The first bytes decide the file type, not the name or the browser's claim | A renamed web page or program is refused. |
| Downloads are sent with the detected type, `nosniff` and `no-store` | Browsers cannot run a file as a web page, and do not keep a cached copy. |
| Deleting a report or an account deletes the files too | Nothing is left behind. |
| A file cannot be replaced after upload | The details always describe the file they were saved with. |
| 100 reports per user and 60 uploads an hour | Limits how much disk space one account can fill. |

## Limits

- Files are not scanned for viruses and not encrypted by the app. Use an encrypted disk for real data.
- Text is not read from files yet, so reports are not searchable and add nothing to other records.
- Django accepts the whole upload before checking its size. In production, also set a body size limit
  of about 11 MB in the web server.
- Back up `private_files` together with the database. One is not useful without the other.
