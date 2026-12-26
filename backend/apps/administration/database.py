"""Lets superusers view, add, edit and delete rows of the app's own tables.

The project owner decided on 2026-12-26 that this includes health records and chats, so the
interface tells users that administrators can see and change what they save.
"""
from functools import lru_cache

from django.contrib.admin.models import ADDITION, CHANGE, DELETION
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import IntegrityError, models, transaction
from django.db.models import Model, ProtectedError
from django.http import Http404
from django.utils.functional import cached_property
from django.utils.translation import gettext_lazy as _
from rest_framework import serializers, viewsets
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import BasePermission
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import User
from apps.accounts.sessions import revoke_all_sessions
from apps.common.models import SourceType
from apps.common.validators import validate_date_order

from .activity import record
from .serializers import SearchSerializer
from .tables import BY_MODEL, TABLES, Table, count_rows, deleted_with


class IsSuperuser(BasePermission):
    """Raw access to every table needs more than an ordinary staff account."""

    def has_permission(self, request: Request, view: APIView) -> bool:
        return bool(request.user and request.user.is_superuser)


class RowSerializer(serializers.ModelSerializer):
    """Base for one table's rows. `label` names the row, `labels` the rows it refers to."""

    def to_representation(self, instance: Model) -> dict:
        labels = {}
        for name in BY_MODEL[type(instance)].references():
            related = getattr(instance, name)
            labels[name] = BY_MODEL[type(related)].label(related) if related else ""
        return {
            "id": str(instance.pk),
            "label": BY_MODEL[type(instance)].label(instance),
            "values": super().to_representation(instance),
            "labels": labels,
        }

    def validate(self, attrs: dict) -> dict:
        if "end_date" in self.fields:
            validate_date_order(attrs, self.instance)
        return attrs


class UserRowSerializer(RowSerializer):
    password = serializers.CharField(
        write_only=True, required=False, allow_blank=True, max_length=128, trim_whitespace=False
    )

    def validate(self, attrs: dict) -> dict:
        password = attrs.get("password")
        if not password and self.instance is None:
            raise ValidationError({"password": _("A new account needs a password.")})
        if password:
            try:
                validate_password(password, self.instance or User(email=attrs["email"]))
            except DjangoValidationError as error:
                raise ValidationError({"password": error.messages}) from error
        if self.instance == self.context["request"].user:
            rights = ("is_active", "is_staff", "is_superuser")
            if password or any(attrs.get(name) is False for name in rights):
                raise ValidationError(
                    {
                        "detail": _(
                            "You cannot remove your own access here. "
                            "Change your own password in Settings."
                        )
                    }
                )
        return attrs

    def create(self, validated_data: dict) -> User:
        return User.objects.create_user(**validated_data)

    def update(self, instance: User, validated_data: dict) -> User:
        password = validated_data.pop("password", "")
        if password:
            instance.set_password(password)
        user = super().update(instance, validated_data)
        if password or not user.is_active:
            revoke_all_sessions(user)
        return user


@lru_cache(maxsize=None)
def serializer_for(table: Table) -> type[RowSerializer]:
    is_user = table.model is User
    names = [f.name for f in table.model._meta.concrete_fields if f.name not in table.hidden]
    names.sort(key=lambda name: name not in table.columns)  # the main ones first in the form
    names = [*table.columns, *names[len(table.columns) :]]
    meta = type(
        "Meta",
        (),
        {
            "model": table.model,
            "fields": [*names, "password"] if is_user else names,
            "read_only_fields": table.read_only,
        },
    )
    base = UserRowSerializer if is_user else RowSerializer
    return type(f"{table.model.__name__}RowSerializer", (base,), {"Meta": meta})


# The first match wins, so subclasses come before their parents.
FIELD_TYPES = (
    (serializers.PrimaryKeyRelatedField, "reference"),
    (serializers.BooleanField, "boolean"),
    (serializers.ChoiceField, "choice"),
    (serializers.IntegerField, "number"),
    (serializers.DateTimeField, "datetime"),
    (serializers.DateField, "date"),
    (serializers.TimeField, "time"),
    (serializers.JSONField, "json"),
    (serializers.EmailField, "email"),
)


def describe_field(table: Table, name: str, field: serializers.Field) -> dict:
    """What the interface needs to draw a form control."""
    if name == "password":
        return {"name": name, "type": "password", "read_only": False, "required": False}
    column = table.model._meta.get_field(name)
    kind = next((kind for cls, kind in FIELD_TYPES if isinstance(field, cls)), "text")
    if kind == "text" and isinstance(column, models.TextField):
        kind = "textarea"
    result = {
        "name": name,
        "type": kind,
        "read_only": field.read_only,
        # A choice always has a value, so only an empty one can be optional.
        "required": not field.read_only and not (column.blank or column.null),
        "nullable": column.null,
        "max_length": getattr(field, "max_length", None),
    }
    if kind == "reference":
        result["table"] = BY_MODEL[column.related_model].name
    if column.choices:
        result["type"] = "choice"
        result["choices"] = [{"value": value, "label": str(text)} for value, text in column.choices]
    if name == "source_type":
        result["default"] = SourceType.ADMIN
    elif column.has_default() and not callable(column.default):
        result["default"] = column.default
    return result


def describe_table(table: Table, count: int) -> dict:
    fields = serializer_for(table)().fields
    return {
        "name": table.name,
        "model": table.model._meta.model_name,
        "count": count,
        "can_add": table.can_add,
        "columns": table.columns,
        "fields": [describe_field(table, name, field) for name, field in fields.items()],
    }


class DatabaseView(APIView):
    """Every table with its size and fields."""

    permission_classes = [IsSuperuser]

    def get(self, request: Request) -> Response:
        counts = count_rows()
        return Response([describe_table(table, counts[name]) for name, table in TABLES.items()])


class RowViewSet(viewsets.ModelViewSet):
    """The rows of one table. Every change is written to the admin log."""

    permission_classes = [IsSuperuser]
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]

    @cached_property
    def table(self) -> Table:
        try:
            return TABLES[self.kwargs["table"]]
        except KeyError as error:
            raise Http404 from error

    def get_serializer_class(self) -> type[RowSerializer]:
        return serializer_for(self.table)

    def get_queryset(self) -> models.QuerySet:
        if self.action != "list":
            return self.table.rows()
        filters = SearchSerializer(data=self.request.query_params)
        filters.is_valid(raise_exception=True)
        return self.table.rows(filters.validated_data.get("search", ""))

    def retrieve(self, request: Request, *args, **kwargs) -> Response:
        """One row, with what deleting it would also delete."""
        row = self.get_object()
        others, protected = deleted_with(row)
        return Response(
            {**self.get_serializer(row).data, "deletes": others, "protected": protected}
        )

    def create(self, request: Request, *args, **kwargs) -> Response:
        if not self.table.can_add:
            raise ValidationError({"detail": _("Rows of this table cannot be added here.")})
        return super().create(request, *args, **kwargs)

    def save(self, serializer: RowSerializer, action: int) -> None:
        try:
            with transaction.atomic():
                record(self.request.user, action, serializer.save())
        except IntegrityError as error:
            raise ValidationError(
                {"detail": _("An entry with the same values already exists.")}
            ) from error

    def perform_create(self, serializer: RowSerializer) -> None:
        self.save(serializer, ADDITION)

    def perform_update(self, serializer: RowSerializer) -> None:
        self.save(serializer, CHANGE)

    def perform_destroy(self, instance: Model) -> None:
        if instance == self.request.user:
            raise ValidationError({"detail": _("You cannot delete your own account here.")})
        try:
            with transaction.atomic():
                record(self.request.user, DELETION, instance)
                if isinstance(instance, User):
                    revoke_all_sessions(instance)
                instance.delete()
        except ProtectedError as error:
            raise ValidationError(
                {"detail": _("Other entries use this one, so it cannot be deleted.")}
            ) from error
