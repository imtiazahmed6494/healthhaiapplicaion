from django.utils import timezone
from django.utils.translation import gettext as _
from rest_framework.exceptions import ValidationError

from .models import Consultation

Status = Consultation.Status

# The statuses a request may have before each answer.
ANSWERS_FROM = {
    Status.CONFIRMED: [Status.REQUESTED],
    Status.DECLINED: [Status.REQUESTED, Status.CONFIRMED],
    Status.COMPLETED: [Status.CONFIRMED],
}


def answer_request(consultation: Consultation, value: str) -> Consultation.Status:
    """Saves the answer of a doctor or an administrator, if the request still allows it."""
    answer = Status(value)
    # A single conditional update, so it cannot overwrite a cancellation by the user.
    answered = Consultation.objects.filter(
        pk=consultation.pk, request_status__in=ANSWERS_FROM[answer]
    ).update(request_status=answer, updated_at=timezone.now())
    if not answered:
        raise ValidationError(
            {"detail": _("This request has changed. Reload the page to see its current status.")}
        )
    consultation.refresh_from_db()
    return answer
