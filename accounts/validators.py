# SPDX-FileCopyrightText: 2026 OrganLMS
# SPDX-License-Identifier: Apache-2.0

from django.contrib.auth import password_validation
from django.core.exceptions import ValidationError
from rest_framework import serializers


DUMMY_EMAIL_DOMAINS = {
    "example.com",
    "example.org",
    "example.net",
    "example.test",
    "test.com",
    "test.org",
    "test.net",
    "invalid.com",
    "invalid.org",
    "invalid.net",
    "dummy.com",
    "dummy.org",
    "dummy.net",
    "fake.com",
    "fake.org",
    "mailinator.com",
    "tempmail.com",
}

DUMMY_EMAIL_LOCAL_PARTS = {
    "test",
    "example",
    "dummy",
    "fake",
    "invalid",
    "noreply",
    "no-reply",
}


def validate_non_dummy_email(value):
    if not isinstance(value, str):
        raise serializers.ValidationError("Enter a valid email address.")

    value = value.strip()
    try:
        local_part, domain = value.rsplit("@", 1)
    except ValueError:
        raise serializers.ValidationError("Enter a valid email address.")

    local_part = local_part.lower()
    domain = domain.lower()

    if local_part in DUMMY_EMAIL_LOCAL_PARTS or domain in DUMMY_EMAIL_DOMAINS:
        raise serializers.ValidationError("Dummy email addresses are not allowed.")

    return value


def validate_password_for_user(password, user=None):
    """Run the project password validators (``AUTH_PASSWORD_VALIDATORS``).

    Single source of truth for password strength: every view that sets a
    password must call this, directly or through ``PasswordField``.
    Raises Django ``ValidationError``.
    """
    password_validation.validate_password(password, user)


class PasswordField(serializers.CharField):
    """Write-only password input that applies the project password policy."""

    def __init__(self, **kwargs):
        kwargs.setdefault("write_only", True)
        kwargs.setdefault("trim_whitespace", False)
        kwargs.setdefault("style", {"input_type": "password"})
        super().__init__(**kwargs)

    def to_internal_value(self, data):
        value = super().to_internal_value(data)
        try:
            validate_password_for_user(value)
        except ValidationError as exc:
            raise serializers.ValidationError(list(exc.messages)) from exc
        return value
