"""Password reset by email, using Django's signed one-time tokens."""
import logging

from django.conf import settings
from django.contrib.auth.tokens import default_token_generator
from django.core.exceptions import ValidationError
from django.core.mail import send_mail
from django.utils.encoding import force_bytes
from django.utils.http import urlencode, urlsafe_base64_decode, urlsafe_base64_encode
from django.utils.translation import gettext_lazy as _

from .models import User

logger = logging.getLogger(__name__)

SUBJECT = _("Reset your SwasthoBondhu AI password")
MESSAGE = _("""Someone asked to reset the SwasthoBondhu AI password for this email address.

To choose a new password, open this link within {minutes} minutes:

{link}

If this was not you, ignore this email. Your password has not changed.
""")


def send_reset_email(email: str) -> None:
    """Emails a reset link if an active account exists. Never reveals whether one does."""
    user = User.objects.filter(email=email.lower(), is_active=True).first()
    if user is None:
        return
    values = {
        "uid": urlsafe_base64_encode(force_bytes(user.pk)),
        "token": default_token_generator.make_token(user),
    }
    # After "#", so browsers never send the token to a server or in a Referer header.
    link = f"{settings.FRONTEND_URL}/reset-password#{urlencode(values)}"
    minutes = settings.PASSWORD_RESET_TIMEOUT // 60
    try:
        send_mail(
            str(SUBJECT),
            MESSAGE.format(link=link, minutes=minutes),
            None,
            [user.email],
        )
    except OSError:  # includes SMTP errors
        # Reporting this to the visitor would reveal that the account exists.
        logger.exception("Could not send a password reset email")


def user_for_reset(uid: str, token: str) -> User | None:
    """Returns the account a reset link belongs to, or None if the link is not valid."""
    try:
        user = User.objects.get(pk=urlsafe_base64_decode(uid).decode(), is_active=True)
    except (ValueError, ValidationError, User.DoesNotExist):
        return None
    return user if default_token_generator.check_token(user, token) else None
