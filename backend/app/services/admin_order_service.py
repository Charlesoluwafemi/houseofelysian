
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.order import Order
from app.models.order_item import OrderItem


ALLOWED_ORDER_STATUSES = {
    "pending",
    "processing",
    "shipped",
    "delivered",
    "cancelled",
}


async def list_admin_orders(
    db: AsyncSession,
    skip: int = 0,
    limit: int = 20,
    search: str | None = None,
    order_status: str | None = None,
    payment_status: str | None = None,
):
    query = select(Order)

    if search:
        search_term = search.strip()

        if search_term:
            conditions = [
                Order.recipient_name.ilike(f"%{search_term}%"),
                Order.customer_email.ilike(f"%{search_term}%"),
            ]

            try:
                order_id = UUID(search_term)
                conditions.append(Order.id == order_id)
            except ValueError:
                pass

            query = query.where(or_(*conditions))

    if order_status:
        query = query.where(Order.status == order_status)

    if payment_status:
        query = query.where(Order.payment_status == payment_status)

    count_query = select(func.count()).select_from(query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar_one()

    orders_query = (
        query
        .order_by(Order.created_at.desc())
        .offset(skip)
        .limit(limit)
    )

    result = await db.execute(orders_query)
    orders = result.scalars().all()

    return {
        "items": orders,
        "total": total,
        "skip": skip,
        "limit": limit,
    }


async def get_admin_order_detail(
    order_id: UUID,
    db: AsyncSession,
):
    order_result = await db.execute(
        select(Order).where(Order.id == order_id)
    )

    order = order_result.scalar_one_or_none()

    if order is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Order not found.",
        )

    items_result = await db.execute(
        select(OrderItem)
        .where(OrderItem.order_id == order_id)
        .order_by(OrderItem.id)
    )

    items = items_result.scalars().all()

    return {
        "id": order.id,
        "user_id": order.user_id,
        "customer_email": order.customer_email,
        "status": order.status,
        "payment_status": order.payment_status,
        "subtotal": order.subtotal,
        "shipping_fee": order.shipping_fee,
        "shipping_confirmed": order.shipping_confirmed,
        "total": order.total,
        "currency": order.currency,
        "recipient_name": order.recipient_name,
        "recipient_phone": order.recipient_phone,
        "address_line1": order.address_line1,
        "address_line2": order.address_line2,
        "city": order.city,
        "state": order.state,
        "country": order.country,
        "postal_code": order.postal_code,
        "created_at": order.created_at,
        "updated_at": order.updated_at,
        "items": items,
    }


async def update_admin_order_status(
    order_id: UUID,
    new_status: str,
    db: AsyncSession,
):
    if new_status not in ALLOWED_ORDER_STATUSES:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Invalid order status.",
        )

    result = await db.execute(
        select(Order)
        .where(Order.id == order_id)
        .with_for_update()
    )

    order = result.scalar_one_or_none()

    if order is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Order not found.",
        )

    if order.status == "cancelled" and new_status != "cancelled":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A cancelled order cannot be reopened.",
        )

    if order.status == "delivered" and new_status != "delivered":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A delivered order cannot be moved to another status.",
        )

    order.status = new_status

    await db.commit()
    await db.refresh(order)

    return order
