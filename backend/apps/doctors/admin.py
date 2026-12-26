from django.contrib import admin

from .models import Doctor, Specialty


@admin.register(Specialty)
class SpecialtyAdmin(admin.ModelAdmin):
    list_display = ["name", "description"]
    search_fields = ["name"]
    prepopulated_fields = {"slug": ["name"]}


@admin.register(Doctor)
class DoctorAdmin(admin.ModelAdmin):
    list_display = ["name", "specialty", "facility", "city", "verification_status"]
    list_filter = ["verification_status", "specialty", "city"]
    list_select_related = ["specialty"]
    raw_id_fields = ["account"]
    search_fields = ["name", "facility", "city"]
