from collections.abc import Callable

from django.conf import settings
from django.http import HttpRequest, HttpResponse


class ClientAddressMiddleware:
    """Behind a proxy, puts the visitor's address where Django and the request limits look."""

    def __init__(self, get_response: Callable[[HttpRequest], HttpResponse]) -> None:
        self.get_response = get_response

    def __call__(self, request: HttpRequest) -> HttpResponse:
        if settings.CLIENT_IP_HEADER:
            # Visitors can write anything in X-Forwarded-For, and the request limits would trust it.
            request.META.pop("HTTP_X_FORWARDED_FOR", None)
            address = request.META.get(settings.CLIENT_IP_HEADER)
            if address:
                request.META["REMOTE_ADDR"] = address
        return self.get_response(request)
