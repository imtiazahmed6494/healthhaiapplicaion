from django.contrib.auth.backends import AllowAllUsersModelBackend
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import IntegrityError, models, transaction
from django.utils.translation import gettext_lazy as _
from rest_framework import serializers
from rest_framework.exceptions import AuthenticationFailed

from .models import User
from .password_reset import user_for_reset

EMAIL_TAKEN = _("An account with this email already exists.")


class UserSerializer(serializers.ModelSerializer):
    # Only for accounts that an administrator connected to a doctor in the directory.
    doctor_name = serializers.CharField(source="doctor.name", default=None, read_only=True)

    class Meta:
        model = User
        fields = ["id", "email", "date_joined", "is_staff", "is_superuser", "doctor_name"]
        read_only_fields = fields


class RegisterSerializer(serializers.Serializer):
    email = serializers.EmailField(max_length=254)
    password = serializers.CharField(
        write_only=True, max_length=128, trim_whitespace=False
    )

    def validate_email(self, value: str) -> str:
        value = value.lower()
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError(EMAIL_TAKEN)
        return value

    def validate(self, attrs: dict) -> dict:
        try:
            validate_password(attrs["password"], user=User(email=attrs["email"]))
        except DjangoValidationError as error:
            raise serializers.ValidationError({"password": error.messages}) from error
        return attrs

    def create(self, validated_data: dict) -> User:
        try:
            with transaction.atomic():
                return User.objects.register(**validated_data)
        except IntegrityError as error:
            # Two simultaneous sign-ups can both pass validate_email.
            raise serializers.ValidationError({"email": [EMAIL_TAKEN]}) from error


class LoginSerializer(serializers.Serializer):
    class Role(models.TextChoices):
        """The kind of account chosen on the login page."""

        USER = "user"
        DOCTOR = "doctor"
        ADMIN = "admin"

    email = serializers.EmailField(max_length=254)
    password = serializers.CharField(
        write_only=True, max_length=128, trim_whitespace=False
    )
    # Only refuses a wrong choice. The rights of an account never depend on it.
    role = serializers.ChoiceField(choices=Role.choices, default=Role.USER)

    def validate(self, attrs: dict) -> dict:
        # Unlike the default backend, this one also returns inactive accounts. They are refused below.
        user = AllowAllUsersModelBackend().authenticate(
            self.context.get("request"),
            username=attrs["email"].lower(),
            password=attrs["password"],
        )
        if user is None:
            # Same answer for an unknown email and a wrong password.
            raise AuthenticationFailed(_("Email or password is incorrect."))
        # Everything below is shown only after a correct password, so it tells strangers nothing.
        if user.awaiting_approval:
            raise serializers.ValidationError(
                {
                    "detail": _(
                        "Your account is waiting for an administrator to approve it. "
                        "You can log in after that."
                    )
                }
            )
        if not user.is_active:
            raise serializers.ValidationError(
                {"detail": _("This account is not active. Ask an administrator about it.")}
            )
        if attrs["role"] == self.Role.ADMIN and not user.is_staff:
            raise serializers.ValidationError(
                {"detail": _("This is not an administrator account. Choose User to log in.")}
            )
        if attrs["role"] == self.Role.DOCTOR and not hasattr(user, "doctor"):
            raise serializers.ValidationError(
                {
                    "detail": _(
                        "This account is not connected to a doctor yet. Ask an administrator to "
                        "connect it, or choose User to log in."
                    )
                }
            )
        attrs["user"] = user
        return attrs


class ConfirmPasswordSerializer(serializers.Serializer):
    """Asks signed-in users for their password again before a sensitive change."""

    current_password = serializers.CharField(
        write_only=True, max_length=128, trim_whitespace=False
    )

    def validate_current_password(self, value: str) -> str:
        if not self.context["request"].user.check_password(value):
            raise serializers.ValidationError(_("This password is incorrect."))
        return value


class ChangePasswordSerializer(ConfirmPasswordSerializer):
    new_password = serializers.CharField(write_only=True, max_length=128, trim_whitespace=False)

    def validate_new_password(self, value: str) -> str:
        validate_password(value, user=self.context["request"].user)
        return value


class PasswordResetSerializer(serializers.Serializer):
    email = serializers.EmailField(max_length=254)


class PasswordResetConfirmSerializer(serializers.Serializer):
    uid = serializers.CharField(max_length=100)
    token = serializers.CharField(max_length=100)
    new_password = serializers.CharField(write_only=True, max_length=128, trim_whitespace=False)

    def validate(self, attrs: dict) -> dict:
        user = user_for_reset(attrs["uid"], attrs["token"])
        if user is None:
            raise serializers.ValidationError(
                {"detail": _("This link is not valid or has expired. Ask for a new one.")}
            )
        try:
            validate_password(attrs["new_password"], user=user)
        except DjangoValidationError as error:
            raise serializers.ValidationError({"new_password": error.messages}) from error
        attrs["user"] = user
        return attrs
