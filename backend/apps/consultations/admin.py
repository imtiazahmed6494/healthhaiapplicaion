from django.contrib import admin
from django.http import HttpRequest

from .models import Consultation


@admin.register(Consultation)
class ConsultationAdmin(admin.ModelAdmin):
    """Administrators can answer a request but not write or edit one."""

    list_display = ["doctor", "user", "preferred_date", "request_status", "created_at"]
    list_filter = ["request_status"]
    list_select_related = ["doctor", "user"]
    fields = [
        "user",
        "doctor",
        "preferred_date",
        "message",
        "consent_version",
        "created_at",
        "request_status",
    ]
    readonly_fields = fields[:-1]

    def has_add_permission(self, request: HttpRequest) -> bool:
        return False
