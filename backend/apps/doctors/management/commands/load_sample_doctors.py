from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils.text import slugify

from apps.doctors.models import Doctor, Specialty

SPECIALTIES = {
    "General Medicine": ("Physician", "General health concerns and first consultations."),
    "Cardiology": ("Cardiologist", "Heart and blood vessels."),
    "Dermatology": ("Dermatologist", "Skin, hair and nails."),
    "Neurology": ("Neurologist", "Brain, spine and nerves."),
    "Paediatrics": ("Paediatrician", "Health of infants, children and teenagers."),
    "Gynaecology": ("Gynaecologist", "Female reproductive health and pregnancy."),
    "Orthopaedics": ("Orthopaedist", "Bones, joints and muscles."),
    "Psychiatry": ("Psychiatrist", "Mental health."),
}
CITIES = ["Dhaka", "Chattogram", "Sylhet"]


class Command(BaseCommand):
    help = "Adds invented doctors, labelled as samples, for demonstrations. Safe to run again."

    @transaction.atomic
    def handle(self, *args, **options) -> None:
        for specialty_name, (title, description) in SPECIALTIES.items():
            specialty, _ = Specialty.objects.get_or_create(
                slug=slugify(specialty_name),
                defaults={"name": specialty_name, "description": description},
            )
            for number, city in enumerate(CITIES, start=1):
                # Names no real person or hospital, and gives no contact details.
                Doctor.objects.update_or_create(
                    name=f"Sample {title} {number}",
                    verification_status=Doctor.Status.SAMPLE,
                    defaults={
                        "specialty": specialty,
                        "facility": f"Sample Hospital {city}",
                        "city": city,
                    },
                )
        count = Doctor.objects.filter(verification_status=Doctor.Status.SAMPLE).count()
        self.stdout.write(self.style.SUCCESS(f"The directory has {count} sample doctors."))
