from rest_framework import status
from rest_framework.exceptions import NotAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.settings import api_settings as jwt_settings

from .models import User
from .permissions import IsTrustedOrigin
from .serializers import LoginSerializer, RegisterSerializer, UserSerializer
from .sessions import clear_session_cookie, read_refresh_token, session_payload, start_session


class PublicAuthView(APIView):
    """Base for endpoints that work without an access token."""

    authentication_classes = []
    permission_classes = [IsTrustedOrigin]

    def get_authenticate_header(self, request: Request) -> str:
        # Without this, DRF turns 401 into 403 on views with no authenticator.
        return 'Bearer realm="api"'


class RegisterView(PublicAuthView):
    throttle_scope = "credentials"

    def post(self, request: Request) -> Response:
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        return start_session(serializer.save(), status.HTTP_201_CREATED)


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
            raise NotAuthenticated("Please sign in.")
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


class MeView(APIView):
    """Returns the signed-in account."""

    def get(self, request: Request) -> Response:
        return Response(UserSerializer(request.user).data)
