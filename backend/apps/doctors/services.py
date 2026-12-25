from django.db.models import Q, QuerySet

from .models import Doctor


def search_doctors(search: str = "", specialty: str = "", city: str = "") -> QuerySet[Doctor]:
    """Filters the directory. Every word of `search` must match the name or facility."""
    doctors = Doctor.objects.select_related("specialty")
    if specialty:
        doctors = doctors.filter(specialty__slug=specialty)
    if city:
        doctors = doctors.filter(city__iexact=city)
    for word in search.split():
        doctors = doctors.filter(Q(name__icontains=word) | Q(facility__icontains=word))
    return doctors
