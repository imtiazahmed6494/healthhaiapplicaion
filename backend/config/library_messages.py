"""Messages of Django and Django REST framework that this app shows in Bangla.

The libraries have no Bangla text for them. Nothing imports this file. It only makes
`makemessages` keep them in locale/bn/LC_MESSAGES/django.po.
"""
from django.utils.translation import gettext_noop as _
from django.utils.translation import ngettext_lazy

_("This field is required.")
_("This field may not be blank.")
_("This field may not be null.")
_("This list may not be empty.")
_("This field must be unique.")
# The Bangla leaves the English names out. xgettext:no-python-format
_("%(model_name)s with this %(field_label)s already exists.")
_("Enter a valid email address.")
_("Ensure this field has no more than {max_length} characters.")
_("Ensure this field has no more than {max_length} elements.")
_("Date has wrong format. Use one of these formats instead: {format}.")
_("Time has wrong format. Use one of these formats instead: {format}.")
_('"{input}" is not a valid choice.')
_("Object with {slug_name}={value} does not exist.")
_("Must be a valid UUID.")
_("Not a valid string.")
_("No file was submitted.")
_("The submitted file is empty.")
_("Ensure this filename has at most {max_length} characters (it has {length}).")
_("Not found.")
_("Invalid page.")
_("Malformed request.")
_("Authentication credentials were not provided.")
_("You do not have permission to perform this action.")
_("Request was throttled.")
_("This password is too common.")
_("This password is entirely numeric.")
# The Bangla leaves the English names out. xgettext:no-python-format
_("The password is too similar to the %(verbose_name)s.")
ngettext_lazy(
    "This password is too short. It must contain at least %d character.",
    "This password is too short. It must contain at least %d characters.",
    8,
)
