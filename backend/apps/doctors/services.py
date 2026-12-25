from django.db.models import Q, QuerySet

from .models import Doctor


def _matching(search: str, fields: list[str]) -> Q:
    """Every word must appear in at least one of the fields."""
    matches = Q()
    for word in search.split():
        matches &= Q.create([(f"{field}__icontains", word) for field in fields], connector=Q.OR)
    return matches


def search_doctors(
    search: str = "", specialty: str = "", city: str = "", search_en: str = ""
) -> QuerySet[Doctor]:
    """Filters the directory by name or facility.

    `search_en` is the same search in English, if the user typed it in Bangla. The standard
    entries are stored in English, so it also looks at the specialty.
    """
    doctors = Doctor.objects.select_related("specialty")
    if specialty:
        doctors = doctors.filter(specialty__slug=specialty)
    if city:
        doctors = doctors.filter(city__iexact=city)
    matches = _matching(search, ["name", "facility"])
    if search_en:
        matches |= _matching(search_en, ["name", "facility", "specialty__name"])
    return doctors.filter(matches)
