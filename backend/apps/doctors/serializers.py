from rest_framework import serializers

from .models import Doctor, Specialty


class SpecialtySerializer(serializers.ModelSerializer):
    class Meta:
        model = Specialty
        fields = ["slug", "name", "description"]


class DoctorSerializer(serializers.ModelSerializer):
    specialty = SpecialtySerializer(read_only=True)

    class Meta:
        model = Doctor
        fields = [
            "id",
            "name",
            "specialty",
            "facility",
            "city",
            "address",
            "contact_information",
            "verification_status",
        ]


class DoctorFilterSerializer(serializers.Serializer):
    """Validates the query string of the doctor list."""

    search = serializers.CharField(required=False, allow_blank=True, max_length=100)
    search_en = serializers.CharField(required=False, allow_blank=True, max_length=200)
    specialty = serializers.SlugField(required=False, allow_blank=True, max_length=100)
    city = serializers.CharField(required=False, allow_blank=True, max_length=100)
