from uuid import uuid4

from django.utils.text import slugify
from rest_framework import serializers

from apps.accounts.models import User
from apps.consultations.models import Consultation
from apps.doctors.models import Doctor, Specialty


class AccountSerializer(serializers.ModelSerializer):
    """An account without any profile or health details."""

    class Meta:
        model = User
        fields = ["id", "email", "date_joined", "is_active", "is_staff"]
        read_only_fields = ["id", "email", "date_joined", "is_staff"]
        extra_kwargs = {"is_active": {"required": True}}


class RequestSerializer(serializers.ModelSerializer):
    """A consultation request as its sender agreed to show it to administrators."""

    user_email = serializers.EmailField(source="user.email", read_only=True)
    doctor_name = serializers.CharField(source="doctor.name", read_only=True)
    specialty_name = serializers.CharField(source="doctor.specialty.name", read_only=True)
    facility = serializers.CharField(source="doctor.facility", read_only=True)

    class Meta:
        model = Consultation
        fields = [
            "id",
            "user_email",
            "doctor_name",
            "specialty_name",
            "facility",
            "message",
            "preferred_date",
            "request_status",
            "created_at",
        ]
        read_only_fields = fields


class AnswerSerializer(serializers.Serializer):
    request_status = serializers.ChoiceField(
        choices=[
            Consultation.Status.CONFIRMED,
            Consultation.Status.DECLINED,
            Consultation.Status.COMPLETED,
        ]
    )


class DirectoryDoctorSerializer(serializers.ModelSerializer):
    """A directory entry for editing. The specialty is read and written as its slug."""

    specialty = serializers.SlugRelatedField(
        slug_field="slug", queryset=Specialty.objects.all()
    )
    specialty_name = serializers.CharField(source="specialty.name", read_only=True)

    class Meta:
        model = Doctor
        fields = [
            "id",
            "name",
            "specialty",
            "specialty_name",
            "facility",
            "city",
            "address",
            "contact_information",
            "verification_status",
        ]


class DirectorySpecialtySerializer(serializers.ModelSerializer):
    class Meta:
        model = Specialty
        fields = ["id", "name", "description"]

    def create(self, validated_data: dict) -> Specialty:
        # The slug is part of search addresses, so it is set once and survives renaming.
        slug = slugify(validated_data["name"])
        if not slug or Specialty.objects.filter(slug=slug).exists():
            # Bangla names have no ASCII slug, and two names can share one.
            slug = f"{slug[:80] or 'specialty'}-{uuid4().hex[:8]}"
        return super().create({**validated_data, "slug": slug})


class SearchSerializer(serializers.Serializer):
    search = serializers.CharField(required=False, allow_blank=True, max_length=100)


class AccountFilterSerializer(SearchSerializer):
    status = serializers.ChoiceField(
        choices=["active", "inactive"], required=False, allow_blank=True
    )


class DirectorySearchSerializer(SearchSerializer):
    search_en = serializers.CharField(required=False, allow_blank=True, max_length=200)


class RequestFilterSerializer(serializers.Serializer):
    status = serializers.ChoiceField(
        choices=Consultation.Status.choices, required=False, allow_blank=True
    )
