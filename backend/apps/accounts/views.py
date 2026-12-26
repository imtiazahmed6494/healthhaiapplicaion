from django.db import transaction
from django.utils.translation import gettext as _
from rest_framework import status
from rest_framework.exceptions import NotAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.settings import api_settings as jwt_settings

from .models import User
from .password_reset import send_reset_email
from .permissions import IsTrustedOrigin
from .serializers import (
    ChangePasswordSerializer,
    ConfirmPasswordSerializer,
    LoginSerializer,
    PasswordResetConfirmSerializer,
    PasswordResetSerializer,
    RegisterSerializer,
    UserSerializer,
)
from .sessions import (
    clear_session_cookie,
    read_refresh_token,
    revoke_all_sessions,
    session_payload,
    start_session,
)


class PublicAuthView(APIView):
    """Base for endpoints that work without an access token."""

    authentication_classes = []
    permission_classes = [IsTrustedOrigin]

    def get_authenticate_header(self, request: Request) -> str:
        # Without this, DRF turns 401 into 403 on views with no authenticator.
        return 'Bearer realm="api"'


class RegisterView(PublicAuthView):
    """Creates an account that waits for an administrator. It does not sign in."""

    throttle_scope = "credentials"

    def post(self, request: Request) -> Response:
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response({"email": user.email}, status=status.HTTP_201_CREATED)


class LoginView(PublicAuthView):
    throttle_scope = "credentials"

    def post(self, request: Request) -> Response:
        serializer = LoginSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        return start_session(serializer.validated_data["user"], status.HTTP_200_OK)


class RefreshView(PublicAuthView):
    """Exchanges the refresh cookie for a new access token."""

    throttle_scope = "session"

    def post(self, request: Request) -> Response:
        refresh = read_refresh_token(request)
        user = None
        if refresh is not None:
            user_id = refresh[jwt_settings.USER_ID_CLAIM]
            user = User.objects.filter(pk=user_id, is_active=True).first()
        if user is None:
            raise NotAuthenticated(_("Please sign in."))
        return Response(session_payload(user, refresh))


class LogoutView(PublicAuthView):
    """Revokes the refresh token. Succeeds even if the session already ended."""

    throttle_scope = "session"

    def post(self, request: Request) -> Response:
        refresh = read_refresh_token(request)
        if refresh is not None:
            refresh.blacklist()
        response = Response(status=status.HTTP_204_NO_CONTENT)
        clear_session_cookie(response)
        return response


class ChangePasswordView(APIView):
    """Changes the password and signs out every other device."""

    throttle_scope = "credentials"

    @transaction.atomic
    def post(self, request: Request) -> Response:
        serializer = ChangePasswordSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        user = request.user
        user.set_password(serializer.validated_data["new_password"])
        user.save(update_fields=["password"])
        revoke_all_sessions(user)
        return start_session(user, status.HTTP_200_OK)


class DeleteAccountView(APIView):
    """Permanently deletes the account and every record that belongs to it."""

    throttle_scope = "credentials"

    @transaction.atomic
    def post(self, request: Request) -> Response:
        serializer = ConfirmPasswordSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        revoke_all_sessions(request.user)
        request.user.delete()
        response = Response(status=status.HTTP_204_NO_CONTENT)
        clear_session_cookie(response)
        return response


class PasswordResetView(PublicAuthView):
    """Emails a reset link. Answers the same whether or not the account exists."""

    throttle_scope = "password_reset"

    def post(self, request: Request) -> Response:
        serializer = PasswordResetSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        send_reset_email(serializer.validated_data["email"])
        return Response(status=status.HTTP_204_NO_CONTENT)


class PasswordResetConfirmView(PublicAuthView):
    """Sets a new password from an emailed link and signs out every device."""

    throttle_scope = "credentials"

    @transaction.atomic
    def post(self, request: Request) -> Response:
        serializer = PasswordResetConfirmSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data["user"]
        user.set_password(serializer.validated_data["new_password"])
        user.save(update_fields=["password"])
        revoke_all_sessions(user)
        return Response(status=status.HTTP_204_NO_CONTENT)


class MeView(APIView):
    """Returns the signed-in account."""

    def get(self, request: Request) -> Response:
        return Response(UserSerializer(request.user).data)
