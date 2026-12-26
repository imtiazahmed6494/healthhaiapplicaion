"""Issues, reads and revokes sign-in tokens.

The short-lived access token goes to the frontend in the response body. The refresh token is
sent as an HttpOnly cookie or, with CROSS_SITE_SESSIONS, in the bodies of requests and responses.
"""
from django.conf import settings
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken, OutstandingToken
from rest_framework_simplejwt.tokens import RefreshToken

from .models import User
from .serializers import UserSerializer


def session_payload(user: User, refresh: RefreshToken) -> dict:
    return {"access": str(refresh.access_token), "user": UserSerializer(user).data}


def start_session(user: User, status: int) -> Response:
    refresh = RefreshToken.for_user(user)
    payload = session_payload(user, refresh)
    if settings.CROSS_SITE_SESSIONS:
        return Response({**payload, "refresh": str(refresh)}, status=status)
    response = Response(payload, status=status)
    response.set_cookie(
        settings.REFRESH_COOKIE_NAME,
        str(refresh),
        max_age=int(settings.SIMPLE_JWT["REFRESH_TOKEN_LIFETIME"].total_seconds()),
        path=settings.REFRESH_COOKIE_PATH,
        secure=settings.REFRESH_COOKIE_SECURE,
        httponly=True,
        samesite="Lax",
    )
    return response


def read_refresh_token(request: Request) -> RefreshToken | None:
    """Returns the request's refresh token, or None if missing, expired or revoked."""
    if settings.CROSS_SITE_SESSIONS:
        raw = request.data.get("refresh") if isinstance(request.data, dict) else None
    else:
        raw = request.COOKIES.get(settings.REFRESH_COOKIE_NAME)
    if not raw or not isinstance(raw, str):
        return None
    try:
        return RefreshToken(raw)
    except TokenError:
        return None


def clear_session_cookie(response: Response) -> None:
    response.delete_cookie(
        settings.REFRESH_COOKIE_NAME, path=settings.REFRESH_COOKIE_PATH, samesite="Lax"
    )


def revoke_all_sessions(user: User) -> None:
    """Revokes every refresh token of this user, on all devices."""
    BlacklistedToken.objects.bulk_create(
        [BlacklistedToken(token=token) for token in OutstandingToken.objects.filter(user=user)],
        ignore_conflicts=True,
    )
