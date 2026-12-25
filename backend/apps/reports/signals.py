from django.db import transaction
from django.db.models.signals import post_delete
from django.dispatch import receiver

from .models import MedicalReport


@receiver(post_delete, sender=MedicalReport)
def delete_stored_file(instance: MedicalReport, **kwargs) -> None:
    """Removes the file with its record, including when an account is deleted."""
    storage, name = instance.file.storage, instance.file.name
    # Only after the transaction commits, so a rollback never leaves a record without a file.
    transaction.on_commit(lambda: storage.delete(name))
