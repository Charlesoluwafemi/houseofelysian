
from datetime import datetime, timedelta, timezone
from decimal import Decimal

from fastapi import APIRouter, Depends
from sqlalchemy import case, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.dependencies import get_current_admin
from app.db.session import get_db
from app.models.order import Order
from app.models.order_item import OrderItem
from app.models.user import UserProfile


router = APIRouter(
    prefix="/admin/dashboard",
    tags=["Admin Dashboard"],
)


@router.get("/stats")
async def get_dashboard_stats(
    db: AsyncSession = Depends(get_db),
    current_admin: UserProfile = Depends(get_current_admin),
):
    """
    Return real store statistics for the admin dashboard.

    Revenue and top-selling products include paid orders only.
    All order amounts are stored in NGN.
    """

    # Overall order and revenue statistics.
    summary_query = select(
        func.count(Order.id).label("total_orders"),
        func.coalesce(
            func.sum(
                case(
                    (Order.payment_status == "paid", Order.total),
                    else_=Decimal("0.00"),
                )
            ),
            Decimal("0.00"),
        ).label("total_revenue"),
        func.coalesce(
            func.sum(case((Order.payment_status == "paid", 1), else_=0)),
            0,
        ).label("paid_orders"),
        func.coalesce(
            func.sum(case((Order.status == "pending", 1), else_=0)),
            0,
        ).label("pending_orders"),
        func.coalesce(
            func.sum(case((Order.status == "processing", 1), else_=0)),
            0,
        ).label("processing_orders"),
        func.coalesce(
            func.sum(case((Order.status == "shipped", 1), else_=0)),
            0,
        ).label("shipped_orders"),
        func.coalesce(
            func.sum(case((Order.status == "delivered", 1), else_=0)),
            0,
        ).label("delivered_orders"),
        func.coalesce(
            func.sum(case((Order.status == "cancelled", 1), else_=0)),
            0,
        ).label("cancelled_orders"),
    )

    summary_result = await db.execute(summary_query)
    summary = summary_result.one()

    # Revenue for the last seven calendar days.
    now = datetime.now(timezone.utc)
    today = now.date()
    start_date = today - timedelta(days=6)

    start_datetime = datetime.combine(
        start_date,
        datetime.min.time(),
        tzinfo=timezone.utc,
    )

    revenue_query = (
        select(
            func.date(Order.created_at).label("day"),
            func.sum(Order.total).label("revenue"),
        )
        .where(
            Order.payment_status == "paid",
            Order.created_at >= start_datetime,
            Order.created_at <= now,
        )
        .group_by(func.date(Order.created_at))
        .order_by(func.date(Order.created_at))
    )

    revenue_result = await db.execute(revenue_query)
    revenue_rows = revenue_result.all()

    daily_revenue = {
        row.day: row.revenue
        for row in revenue_rows
    }

    revenue_chart = []

    for offset in range(7):
        day = start_date + timedelta(days=offset)

        revenue_chart.append(
            {
                "date": day.isoformat(),
                "revenue": str(
                    daily_revenue.get(day, Decimal("0.00"))
                ),
            }
        )

    # Top five products by quantity sold in paid orders.
    top_products_query = (
        select(
            OrderItem.product_id,
            OrderItem.product_name,
            func.sum(OrderItem.quantity).label("units_sold"),
            func.sum(OrderItem.subtotal).label("revenue"),
        )
        .join(Order, Order.id == OrderItem.order_id)
        .where(Order.payment_status == "paid")
        .group_by(
            OrderItem.product_id,
            OrderItem.product_name,
        )
        .order_by(func.sum(OrderItem.quantity).desc())
        .limit(5)
    )

    top_products_result = await db.execute(top_products_query)
    top_products_rows = top_products_result.all()

    top_products = [
        {
            "product_id": str(row.product_id),
            "product_name": row.product_name,
            "units_sold": row.units_sold,
            "revenue": str(row.revenue),
        }
        for row in top_products_rows
    ]

    # Eight most recently created orders.
    recent_orders_query = (
        select(Order)
        .order_by(Order.created_at.desc())
        .limit(8)
    )

    recent_orders_result = await db.execute(recent_orders_query)
    recent_orders_rows = recent_orders_result.scalars().all()

    recent_orders = [
        {
            "id": str(order.id),
            "customer_name": order.recipient_name,
            "customer_email": order.customer_email,
            "total": str(order.total),
            "currency": order.currency,
            "status": order.status,
            "payment_status": order.payment_status,
            "created_at": order.created_at.isoformat(),
        }
        for order in recent_orders_rows
    ]

    return {
        "summary": {
            "total_orders": summary.total_orders,
            "total_revenue": str(summary.total_revenue),
            "paid_orders": summary.paid_orders,
            "pending_orders": summary.pending_orders,
            "processing_orders": summary.processing_orders,
            "shipped_orders": summary.shipped_orders,
            "delivered_orders": summary.delivered_orders,
            "cancelled_orders": summary.cancelled_orders,
            "currency": "NGN",
        },
        "revenue_chart": revenue_chart,
        "top_products": top_products,
        "recent_orders": recent_orders,
    }
