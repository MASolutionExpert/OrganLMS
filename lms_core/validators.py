# SPDX-FileCopyrightText: 2026 OrganLMS
# SPDX-License-Identifier: Apache-2.0

"""Upload validation shared by every serializer that accepts a file.

Without a size and extension check the API stored whatever the client sent,
under the client-chosen name, for any logged-in user.
"""

from pathlib import Path

from rest_framework import serializers

DEFAULT_MAX_UPLOAD_MB = 10

SPREADSHEET_EXTENSIONS = (".csv", ".xls", ".xlsx")
DOCUMENT_EXTENSIONS = (
    ".pdf", ".doc", ".docx", ".txt", ".rtf", ".odt",
    ".png", ".jpg", ".jpeg", ".gif", ".webp",
    ".zip", ".ppt", ".pptx", ".xls", ".xlsx", ".csv",
)


IMAGE_EXTENSIONS = (".png", ".jpg", ".jpeg", ".gif", ".webp")


def _extension(name):
    return Path(str(name or "")).suffix.lower()


def validate_upload(file_obj, allowed_extensions=None, max_mb=DEFAULT_MAX_UPLOAD_MB):
    """Raise ``ValidationError`` when the upload is too large or of the wrong type."""
    size = getattr(file_obj, "size", None)
    if size is not None and size > max_mb * 1024 * 1024:
        raise serializers.ValidationError(
            f"File is too large. Maximum size is {max_mb} MB."
        )

    if allowed_extensions:
        ext = _extension(getattr(file_obj, "name", ""))
        if ext not in allowed_extensions:
            allowed = ", ".join(sorted(allowed_extensions))
            raise serializers.ValidationError(
                f"Unsupported file type '{ext or 'unknown'}'. Allowed: {allowed}."
            )

    return file_obj


class SafeImageField(serializers.ImageField):
    """``ImageField`` with a size cap and an image-extension allow-list."""

    def __init__(self, *, allowed_extensions=IMAGE_EXTENSIONS, max_mb=2, **kwargs):
        self.allowed_extensions = allowed_extensions
        self.max_mb = max_mb
        super().__init__(**kwargs)

    def to_internal_value(self, data):
        image = super().to_internal_value(data)
        return validate_upload(image, self.allowed_extensions, self.max_mb)


class SafeFileField(serializers.FileField):
    """``FileField`` that enforces a size limit and an optional extension list."""

    def __init__(self, *, allowed_extensions=None, max_mb=DEFAULT_MAX_UPLOAD_MB, **kwargs):
        self.allowed_extensions = allowed_extensions
        self.max_mb = max_mb
        super().__init__(**kwargs)

    def to_internal_value(self, data):
        file_obj = super().to_internal_value(data)
        return validate_upload(file_obj, self.allowed_extensions, self.max_mb)
