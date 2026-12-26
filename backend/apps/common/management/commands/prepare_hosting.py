"""Runs at every deployment, after migrate. See documentation/hosting.md."""
import uuid

from botocore.exceptions import BotoCoreError, ClientError
from django.core.files.base import ContentFile
from django.core.files.storage import default_storage, storages
from django.core.management.base import BaseCommand, CommandError
from django.db import connection
from storages.backends.s3 import S3Storage

# The roles behind Supabase's public Data API. This app never uses them.
API_ROLES = ("anon", "authenticated")


class Command(BaseCommand):
    help = "Closes Supabase's Data API for the app's tables and checks the report storage."

    def handle(self, *args, **options) -> None:
        self.close_data_api()
        self.check_storage()

    def close_data_api(self) -> None:
        with connection.cursor() as cursor:
            cursor.execute("SELECT rolname FROM pg_roles WHERE rolname = ANY(%s)", [list(API_ROLES)])
            roles = [name for (name,) in cursor.fetchall()]
            if not roles:
                self.stdout.write("Data API: this database has none.")
                return
            names = ", ".join(roles)
            for kind in ("TABLES", "SEQUENCES"):
                cursor.execute(f"REVOKE ALL ON ALL {kind} IN SCHEMA public FROM {names}")
                cursor.execute(
                    f"ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON {kind} FROM {names}"
                )
            cursor.execute(
                """
                SELECT DISTINCT c.relname
                FROM pg_class c CROSS JOIN unnest(%s::text[]) AS role
                WHERE c.relnamespace = 'public'::regnamespace AND c.relkind IN ('r', 'p', 'v', 'm', 'f')
                  AND has_table_privilege(role, c.oid, 'SELECT, INSERT, UPDATE, DELETE, TRUNCATE')
                """,
                [roles],
            )
            still_open = sorted(name for (name,) in cursor.fetchall())
        if still_open:
            raise CommandError(
                f"Supabase's Data API can still reach: {', '.join(still_open)}. "
                "Turn the Data API off in the Supabase dashboard's API settings."
            )
        self.stdout.write("Data API: closed for every table.")

    def check_storage(self) -> None:
        if not isinstance(storages["default"], S3Storage):
            self.stdout.write("Report storage: a local folder.")
            return
        try:
            content = b"storage check"
            name = default_storage.save(f"checks/{uuid.uuid4().hex}", ContentFile(content))
            with default_storage.open(name) as file:
                if file.read() != content:
                    raise CommandError("Report storage: a test file came back different.")
            default_storage.delete(name)
        except (BotoCoreError, ClientError, OSError) as error:
            raise CommandError(
                "Report storage does not work. Check the SUPABASE_S3_ values, and that Supabase "
                f"Storage has a private bucket named {default_storage.bucket_name}. {error}"
            ) from error
        self.stdout.write("Report storage: works.")
