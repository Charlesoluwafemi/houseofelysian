
from uuid import UUID

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.dependencies import get_current_admin
from app.db.session import get_db
from app.models.user import UserProfile
from app.schemas.order import (
    OrderDetailResponse,
    OrderResponse,
    OrderStatusUpdate,
)
from app.services.admin_order_service import (
    get_admin_order_detail,
    list_admin_orders,
    update_admin_order_status,
)


router = APIRouter(
    prefix="/admin/orders",
    tags=["Admin Orders"],
)


@router.get("")
async def list_orders(
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    search: str | None = Query(default=None, max_length=200),
    order_status: str | None = Query(default=None, alias="status"),
    payment_status: str | None = Query(default=None),
    db: AsyncSession = Depends(get_db),
    current_admin: UserProfile = Depends(get_current_admin),
):
    return await list_admin_orders(
        db=db,
        skip=skip,
        limit=limit,
        search=search,
        order_status=order_status,
        payment_status=payment_status,
    )


@router.get(
    "/{order_id}",
    response_model=OrderDetailResponse,
)
async def retrieve_order(
    order_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_admin: UserProfile = Depends(get_current_admin),
):
    return await get_admin_order_detail(
        order_id=order_id,
        db=db,
    )


@router.patch(
    "/{order_id}/status",
    response_model=OrderResponse,
)
async def update_order_status(
    order_id: UUID,
    payload: OrderStatusUpdate,
    db: AsyncSession = Depends(get_db),
    current_admin: UserProfile = Depends(get_current_admin),
):
    return await update_admin_order_status(
        order_id=order_id,
        new_status=payload.status,
        db=db,
    )
