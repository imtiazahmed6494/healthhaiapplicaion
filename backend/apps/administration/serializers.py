from uuid import uuid4

from django.utils.text import slugify
from django.utils.translation import gettext_lazy as _
from rest_framework import serializers
from rest_framework.validators import UniqueValidator

from apps.accounts.models import User
from apps.doctors.models import Doctor, Specialty


class AccountSerializer(serializers.ModelSerializer):
    """An account without any profile or health details."""

    class Meta:
        model = User
        fields = ["id", "email", "date_joined", "is_active", "awaiting_approval", "is_staff"]
        read_only_fields = ["id", "email", "date_joined", "awaiting_approval", "is_staff"]
        extra_kwargs = {"is_active": {"required": True}}


class AccountEmailField(serializers.SlugRelatedField):
    """An account, read and written as its email address. Empty means no account."""

    default_error_messages = {
        "does_not_exist": _("No active account uses this email. The doctor must register and be approved first.")
    }

    def __init__(self, **kwargs) -> None:
        super().__init__(slug_field="email", **kwargs)

    def to_internal_value(self, data: str) -> User:
        return super().to_internal_value(str(data).strip().lower())


class DirectoryDoctorSerializer(serializers.ModelSerializer):
    """A directory entry for editing. The specialty is read and written as its slug."""

    specialty = serializers.SlugRelatedField(
        slug_field="slug", queryset=Specialty.objects.all()
    )
    specialty_name = serializers.CharField(source="specialty.name", read_only=True)
    account_email = AccountEmailField(
        source="account",
        queryset=User.objects.filter(is_active=True),
        required=False,
        allow_null=True,
        validators=[
            UniqueValidator(
                Doctor.objects.all(),
                message=_("This account is already connected to another doctor."),
            )
        ],
    )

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
            "account_email",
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
        choices=["active", "inactive", "waiting"], required=False, allow_blank=True
    )


class DirectorySearchSerializer(SearchSerializer):
    search_en = serializers.CharField(required=False, allow_blank=True, max_length=200)
