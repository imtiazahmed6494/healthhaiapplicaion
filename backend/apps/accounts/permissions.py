from django.conf import settings
from rest_framework.permissions import BasePermission
from rest_framework.request import Request
from rest_framework.views import APIView


class IsTrustedOrigin(BasePermission):
    """Blocks other websites from using the sign-in cookie (CSRF protection).

    Browsers always send Origin on cross-site POST requests. Requests without it
    come from non-browser clients, which hold no cookie belonging to a victim.
    """

    message = "This origin is not allowed."

    def has_permission(self, request: Request, view: APIView) -> bool:
        origin = request.headers.get("Origin")
        return origin is None or origin in settings.FRONTEND_ORIGINS
