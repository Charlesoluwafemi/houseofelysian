
import logging

import httpx

from app.core.config import settings


logger = logging.getLogger(__name__)


async def add_contact_to_brevo(email: str) -> bool:
    """
    Add a newsletter subscriber to the configured Brevo contact list.

    Returns True when Brevo accepts the contact, otherwise False.
    """

    if not settings.BREVO_API_KEY or not settings.BREVO_NEWSLETTER_LIST_ID:
        logger.warning(
            "Brevo is not configured. Subscriber %s was saved locally only.",
            email,
        )
        return False

    url = f"{settings.BREVO_BASE_URL}/contacts"

    headers = {
        "api-key": settings.BREVO_API_KEY,
        "accept": "application/json",
        "content-type": "application/json",
    }

    payload = {
        "email": email,
        "listIds": [settings.BREVO_NEWSLETTER_LIST_ID],
        "updateEnabled": True,
    }

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.post(
                url,
                headers=headers,
                json=payload,
            )

            response.raise_for_status()

        logger.info("Newsletter contact synchronized with Brevo: %s", email)
        return True

    except httpx.HTTPStatusError as exc:
        logger.error(
            "Brevo rejected newsletter contact %s. Status: %s, Response: %s",
            email,
            exc.response.status_code,
            exc.response.text,
        )
        return False

    except httpx.RequestError:
        logger.exception(
            "Could not connect to Brevo for newsletter contact %s.",
            email,
        )
        return False
