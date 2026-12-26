import uuid

from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.db import models


class UserManager(BaseUserManager):
    use_in_migrations = True

    def _create(self, email: str, password: str | None, **extra) -> "User":
        if not email:
            raise ValueError("An email address is required.")
        user = self.model(email=email, **extra)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_user(self, email: str, password: str | None = None, **extra) -> "User":
        extra.setdefault("is_staff", False)
        extra.setdefault("is_superuser", False)
        return self._create(email, password, **extra)

    def register(self, email: str, password: str) -> "User":
        """An account that cannot be used until an administrator approves it."""
        return self.create_user(email, password, is_active=False, awaiting_approval=True)

    def create_superuser(self, email: str, password: str | None = None, **extra) -> "User":
        extra["is_staff"] = True
        extra["is_superuser"] = True
        return self._create(email, password, **extra)


class User(AbstractUser):
    """Account that signs in with an email address.

    Only credentials live here. Personal details belong to the profile (Phase 2).
    """

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    username = None
    first_name = None
    last_name = None
    email = models.EmailField(unique=True)
    # True from registration until an administrator decides. Such an account is also inactive,
    # and that is what blocks it everywhere. This only tells it apart from a deactivated one.
    awaiting_approval = models.BooleanField(default=False)

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = []

    objects = UserManager()

    def save(self, *args, **kwargs) -> None:
        # Stored in lower case so that uniqueness ignores letter case.
        self.email = self.email.strip().lower()
        if self.is_active:
            # Activating an account anywhere, such as in the Database section, approves it.
            self.awaiting_approval = False
        super().save(*args, **kwargs)

    def get_full_name(self) -> str:
        return self.email

    def get_short_name(self) -> str:
        return self.email

    def __str__(self) -> str:
        return self.email
