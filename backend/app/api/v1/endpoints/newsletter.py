
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.models.newsletter_subscriber import NewsletterSubscriber
from app.schemas.newsletter import (
    NewsletterSubscribeRequest,
    NewsletterSubscribeResponse,
)
from app.services.brevo_service import add_contact_to_brevo


router = APIRouter(
    prefix="/newsletter",
    tags=["Newsletter"],
)


@router.post(
    "/subscribe",
    response_model=NewsletterSubscribeResponse,
    status_code=status.HTTP_200_OK,
)
async def subscribe_to_newsletter(
    payload: NewsletterSubscribeRequest,
    db: AsyncSession = Depends(get_db),
):
    email = str(payload.email).strip().lower()

    existing_subscriber = await db.scalar(
        select(NewsletterSubscriber).where(
            NewsletterSubscriber.email == email
        )
    )

    if existing_subscriber:
        return NewsletterSubscribeResponse(
            message="Thank you! You're already subscribed."
        )

    subscriber = NewsletterSubscriber(email=email)

    try:
        db.add(subscriber)
        await db.commit()

    except IntegrityError:
        await db.rollback()

        return NewsletterSubscribeResponse(
            message="Thank you! You're already subscribed."
        )

    except Exception:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to complete your subscription. Please try again.",
        )

    # Synchronize the new subscriber with Brevo.
    # Supabase remains the primary database.
    await add_contact_to_brevo(email)

    return NewsletterSubscribeResponse(
        message="Thank you for subscribing!"
    )
