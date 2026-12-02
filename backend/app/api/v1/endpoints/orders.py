
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.dependencies import get_current_user
from app.db.session import get_db
from app.models.user import UserProfile
from app.schemas.order import (
    CheckoutCreate,
    GuestOrderDetailResponse,
    OrderDetailResponse,
    OrderResponse,
)
from app.services.order_service import (
    confirm_order_shipping,
    create_order,
)

router = APIRouter(
    prefix="/orders",
    tags=["Customer Orders"],
)


@router.post(
    "/guest",
    response_model=GuestOrderDetailResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_guest_order(
    payload: CheckoutCreate,
    db: AsyncSession = Depends(get_db),
):
    """
    Create an order for a guest customer.

    Authentication is not required.
    A secure checkout token is returned once.
    """
    return await create_order(
        payload=payload,
        db=db,
        user_id=None,
    )


@router.post(
    "",
    response_model=OrderDetailResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_customer_order(
    payload: CheckoutCreate,
    db: AsyncSession = Depends(get_db),
    current_user: UserProfile = Depends(get_current_user),
):
    """
    Create an order for an authenticated customer.
    """
    return await create_order(
        payload=payload,
        db=db,
        user_id=current_user.id,
    )


@router.patch(
    "/{order_id}/shipping/confirm",
    response_model=OrderResponse,
)
async def confirm_shipping(
    order_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: UserProfile = Depends(get_current_user),
):
    """
    Confirm shipping for an order.
    Admin access only.
    """
    if not current_user.is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrator access required.",
        )

    return await confirm_order_shipping(
        order_id=order_id,
        db=db,
    )
