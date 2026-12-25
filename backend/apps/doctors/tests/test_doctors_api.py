from io import StringIO
from uuid import uuid4

from django.core.management import call_command
from django.urls import reverse
from rest_framework.test import APITestCase

from apps.accounts.models import User
from apps.doctors.models import Doctor, Specialty


class DoctorDirectoryTests(APITestCase):
    @classmethod
    def setUpTestData(cls) -> None:
        cls.user = User.objects.create_user("synthetic.a@example.com")
        cls.heart = Specialty.objects.create(name="Cardiology", slug="cardiology")
        cls.skin = Specialty.objects.create(name="Dermatology", slug="dermatology")
        cls.first = cls.add("Test Alpha", cls.heart, "North Clinic", "Dhaka")
        cls.add("Test Beta", cls.heart, "South Clinic", "Sylhet")
        cls.add("Test Gamma", cls.skin, "North Clinic", "Dhaka")

    @staticmethod
    def add(name: str, specialty: Specialty, facility: str, city: str) -> Doctor:
        return Doctor.objects.create(name=name, specialty=specialty, facility=facility, city=city)

    def setUp(self) -> None:
        self.client.force_authenticate(self.user)

    def names(self, **filters) -> list[str]:
        response = self.client.get(reverse("doctor-list"), filters)
        self.assertEqual(response.status_code, 200)
        return [doctor["name"] for doctor in response.data["results"]]

    def test_search_in_bangla_also_uses_its_english_version(self) -> None:
        self.assertEqual(self.names(search="চর্মরোগ"), [])
        self.assertEqual(self.names(search="চর্মরোগ", search_en="Dermatology"), ["Test Gamma"])

    def test_filters_combine(self) -> None:
        self.assertEqual(self.names(), ["Test Alpha", "Test Beta", "Test Gamma"])
        self.assertEqual(self.names(specialty="cardiology"), ["Test Alpha", "Test Beta"])
        self.assertEqual(self.names(city="dhaka"), ["Test Alpha", "Test Gamma"])
        self.assertEqual(self.names(search="north test"), ["Test Alpha", "Test Gamma"])
        self.assertEqual(
            self.names(search="north", specialty="cardiology", city="Dhaka"), ["Test Alpha"]
        )
        self.assertEqual(self.names(search="", specialty="", city=""), self.names())
        self.assertEqual(self.names(specialty="unknown"), [])

    def test_rejects_invalid_filters(self) -> None:
        for filters in ({"search": "a\x00b"}, {"search": "x" * 101}, {"specialty": "not a slug"}):
            with self.subTest(filters=filters):
                response = self.client.get(reverse("doctor-list"), filters)
                self.assertEqual(response.status_code, 400)

    def test_details(self) -> None:
        response = self.client.get(reverse("doctor-detail", args=[self.first.pk]))
        self.assertEqual(response.data["specialty"]["name"], "Cardiology")
        self.assertEqual(response.data["verification_status"], "unverified")
        missing = self.client.get(reverse("doctor-detail", args=[uuid4()]))
        self.assertEqual(missing.status_code, 404)

    def test_menus(self) -> None:
        specialties = self.client.get(reverse("specialty-list")).data
        self.assertEqual([item["slug"] for item in specialties], ["cardiology", "dermatology"])
        self.assertEqual(self.client.get(reverse("doctor-cities")).data, ["Dhaka", "Sylhet"])

    def test_is_read_only_and_requires_sign_in(self) -> None:
        url = reverse("doctor-detail", args=[self.first.pk])
        self.assertEqual(self.client.post(reverse("doctor-list"), {}).status_code, 405)
        self.assertEqual(self.client.delete(url).status_code, 405)
        self.client.force_authenticate(None)
        for path in (
            url,
            reverse("doctor-list"),
            reverse("doctor-cities"),
            reverse("specialty-list"),
        ):
            self.assertEqual(self.client.get(path).status_code, 401)

    def test_listing_does_not_query_per_doctor(self) -> None:
        with self.assertNumQueries(2):  # count, doctors with specialties
            self.names()


class SampleDataTests(APITestCase):
    def test_samples_are_labelled_and_loading_twice_adds_nothing(self) -> None:
        for _ in range(2):
            call_command("load_sample_doctors", stdout=StringIO())
        self.assertEqual(Doctor.objects.count(), 24)
        for doctor in Doctor.objects.all():
            self.assertEqual(doctor.verification_status, "sample")
            self.assertTrue(doctor.name.startswith("Sample "))
            self.assertEqual(doctor.contact_information, "")
