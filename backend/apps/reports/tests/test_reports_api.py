import tempfile
from pathlib import Path
from unittest.mock import patch

from django.conf import settings
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from django.urls import reverse
from rest_framework.test import APITestCase
from rest_framework.throttling import ScopedRateThrottle

from apps.accounts.models import User
from apps.reports.models import MedicalReport

PDF = b"%PDF-1.7 synthetic report"
PNG = b"\x89PNG\r\n\x1a\n synthetic"
JPEG = b"\xff\xd8\xff\xe0 synthetic"


class ReportTests(APITestCase):
    def setUp(self) -> None:
        cache.clear()
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.folder = Path(folder.name)
        # Always a temporary folder, even if backend/.env names a Supabase bucket.
        local = {"BACKEND": "django.core.files.storage.FileSystemStorage"}
        files = override_settings(
            MEDIA_ROOT=folder.name, STORAGES={**settings.STORAGES, "default": local}
        )
        files.enable()
        self.addCleanup(files.disable)
        self.user = User.objects.create_user("synthetic.a@example.com")
        self.other = User.objects.create_user("synthetic.b@example.com")
        self.client.force_authenticate(self.user)

    def upload(self, content: bytes = PDF, name: str = "Blood test.pdf", **fields):
        body = {"title": "Synthetic", "file": SimpleUploadedFile(name, content), **fields}
        return self.client.post(reverse("reports-list"), body, format="multipart")

    def download(self, pk):
        return self.client.get(reverse("reports-file", args=[pk]))

    def stored(self) -> list[Path]:
        return [path for path in self.folder.rglob("*") if path.is_file()]

    def test_upload_and_download(self) -> None:
        for content, content_type, extension in (
            (PDF, "application/pdf", ".pdf"),
            (PNG, "image/png", ".png"),
            (JPEG, "image/jpeg", ".jpg"),
        ):
            with self.subTest(content_type=content_type):
                created = self.upload(content, report_date="2026-01-05")
                self.assertEqual(created.status_code, 201)
                self.assertEqual(created.data["content_type"], content_type)
                self.assertEqual(created.data["file_size"], len(content))
                self.assertNotIn("file", created.data)
                response = self.download(created.data["id"])
                self.assertEqual(b"".join(response.streaming_content), content)
                self.assertEqual(response["Content-Type"], content_type)
                self.assertEqual(response["X-Content-Type-Options"], "nosniff")
                self.assertEqual(response["Cache-Control"], "private, no-store")
                self.assertIn(f'attachment; filename="Blood test{extension}"', response["Content-Disposition"])

    def test_optional_fields_may_be_empty(self) -> None:
        response = self.upload(report_date="", notes="")
        self.assertEqual(response.status_code, 201)
        self.assertIsNone(response.data["report_date"])

    def test_checks_the_content_and_not_the_name(self) -> None:
        for content in (b"<html><script>1</script>", b"MZ program", b"<svg/>"):
            response = self.upload(content, "report.pdf")
            self.assertEqual(response.status_code, 400)
            self.assertEqual(list(response.data), ["file"])
        self.assertEqual(self.upload(PDF, "page.html").data["file_name"], "page.pdf")
        self.assertEqual(len(self.stored()), 1)

    def test_rejects_large_empty_and_missing_files(self) -> None:
        with patch("apps.reports.serializers.MAX_FILE_BYTES", len(PDF) - 1):
            self.assertEqual(list(self.upload().data), ["file"])
        self.assertEqual(list(self.upload(b"").data), ["file"])
        response = self.client.post(reverse("reports-list"), {"title": "No file"}, format="json")
        self.assertEqual(list(response.data), ["file"])
        self.assertEqual(self.stored(), [])

    def test_limits_reports_per_user_and_upload_rate(self) -> None:
        with patch("apps.reports.serializers.MAX_REPORTS_PER_USER", 1):
            self.assertEqual(self.upload().status_code, 201)
            self.assertEqual(self.upload().status_code, 400)
        cache.clear()
        with patch.object(ScopedRateThrottle, "THROTTLE_RATES", {"uploads": "1/hour"}):
            self.assertEqual([self.upload().status_code for _ in range(2)], [201, 429])
            self.assertEqual(self.client.get(reverse("reports-list")).status_code, 200)

    def test_editing_never_changes_the_file(self) -> None:
        pk = self.upload().data["id"]
        url = reverse("reports-detail", args=[pk])
        response = self.client.patch(
            url, {"title": "Renamed", "file_name": "x.exe", "content_type": "text/html"}, format="json"
        )
        self.assertEqual(response.data["title"], "Renamed")
        self.assertEqual(response.data["file_name"], "Blood test.pdf")
        self.client.patch(url, {"file": SimpleUploadedFile("b.png", PNG)}, format="multipart")
        self.assertEqual(b"".join(self.download(pk).streaming_content), PDF)

    def test_other_users_reports_are_invisible(self) -> None:
        pk = self.upload().data["id"]
        self.client.force_authenticate(self.other)
        url = reverse("reports-detail", args=[pk])
        self.assertEqual(self.client.get(reverse("reports-list")).data["count"], 0)
        for response in (
            self.download(pk),
            self.client.get(url),
            self.client.patch(url, {"title": "Changed"}, format="json"),
            self.client.delete(url),
        ):
            self.assertEqual(response.status_code, 404)
        self.client.force_authenticate(None)
        self.assertEqual(self.download(pk).status_code, 401)
        self.assertEqual(self.upload().status_code, 401)
        self.assertEqual(len(self.stored()), 1)

    def test_files_are_deleted_with_the_record_or_account(self) -> None:
        first = self.upload().data["id"]
        self.upload()
        with self.captureOnCommitCallbacks(execute=True):
            self.client.delete(reverse("reports-detail", args=[first]))
        self.assertEqual(len(self.stored()), 1)
        with self.captureOnCommitCallbacks(execute=True):
            self.user.delete()
        self.assertEqual(self.stored(), [])
        self.assertFalse(MedicalReport.objects.exists())

    def test_missing_file_is_a_404(self) -> None:
        pk = self.upload().data["id"]
        self.stored()[0].unlink()
        self.assertEqual(self.download(pk).status_code, 404)

    def test_stored_name_reveals_nothing(self) -> None:
        self.upload()
        self.assertRegex(self.stored()[0].name, r"^[0-9a-f]{32}$")
