# SPDX-FileCopyrightText: 2026 OrganLMS
# SPDX-License-Identifier: Apache-2.0

"""Background jobs that belong to the project core."""

import logging

from celery import shared_task

logger = logging.getLogger(__name__)


@shared_task(bind=True, max_retries=3, default_retry_delay=60)
def send_html_email_task(
    self,
    *,
    subject,
    text_body,
    html_body,
    recipient_list,
    organization_id=None,
    reply_to=None,
):
    """Send one branded email off the request path and retry transient failures."""
    from lms_core.email_utils import EmailDeliveryError, send_html_email_via_ses

    organization = None
    if organization_id:
        from organizations.models import Organization

        organization = Organization.objects.filter(id=organization_id).first()

    try:
        return send_html_email_via_ses(
            subject=subject,
            text_body=text_body,
            html_body=html_body,
            recipient_list=recipient_list,
            organization=organization,
            reply_to=reply_to,
        )
    except EmailDeliveryError as exc:
        # 503 from the provider (throttling, outage) is worth a retry.
        logger.warning("Email delivery failed, retrying: %s", exc)
        raise self.retry(exc=exc)
