
from sqlalchemy import and_, case, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.order import Order
from app.models.user import UserProfile, auth_users


async def list_admin_customers(
    db: AsyncSession,
    skip: int = 0,
    limit: int = 20,
    search: str | None = None,
):
    # Match orders to registered customers by email.
    # Fall back to user_id only when the order has no email.
    email_match = and_(
        Order.customer_email.is_not(None),
        func.trim(Order.customer_email) != "",
        func.lower(func.trim(Order.customer_email))
        == func.lower(func.trim(auth_users.c.email)),
    )

    missing_email_user_match = and_(
        or_(
            Order.customer_email.is_(None),
            func.trim(Order.customer_email) == "",
        ),
        Order.user_id == UserProfile.id,
    )

    registered_order_stats = (
        select(
            UserProfile.id.label("user_id"),
            func.count(Order.id).label("total_orders"),
            func.coalesce(
                func.sum(
                    case(
                        (Order.payment_status == "paid", Order.total),
                        else_=0,
                    )
                ),
                0,
            ).label("total_spent"),
            func.min(Order.created_at).label("first_order_at"),
            func.max(Order.created_at).label("last_order_at"),
        )
        .select_from(UserProfile)
        .join(auth_users, UserProfile.id == auth_users.c.id)
        .join(
            Order,
            or_(email_match, missing_email_user_match),
        )
        .where(UserProfile.is_admin.is_(False))
        .group_by(UserProfile.id)
        .subquery()
    )

    registered_query = (
        select(
            UserProfile.id.label("id"),
            UserProfile.first_name.label("first_name"),
            UserProfile.last_name.label("last_name"),
            UserProfile.phone.label("phone"),
            UserProfile.created_at.label("joined_at"),
            auth_users.c.email.label("email"),
            registered_order_stats.c.total_orders,
            registered_order_stats.c.total_spent,
            registered_order_stats.c.first_order_at,
            registered_order_stats.c.last_order_at,
        )
        .join(auth_users, UserProfile.id == auth_users.c.id)
        .outerjoin(
            registered_order_stats,
            UserProfile.id == registered_order_stats.c.user_id,
        )
        .where(UserProfile.is_admin.is_(False))
    )

    registered_result = await db.execute(registered_query)
    registered_rows = registered_result.mappings().all()

    customers = []
    registered_emails = {}

    for row in registered_rows:
        email = row["email"]
        email_key = email.strip().lower() if email else None

        customer = {
            "id": str(row["id"]),
            "name": f"{row['first_name']} {row['last_name']}".strip(),
            "email": email,
            "phone": row["phone"],
            "customer_type": "registered",
            "joined_at": row["joined_at"],
            "first_order_at": row["first_order_at"],
            "last_order_at": row["last_order_at"],
            "total_orders": row["total_orders"] or 0,
            "total_spent": row["total_spent"] or 0,
        }

        customers.append(customer)

        if email_key:
            registered_emails[email_key] = customer

    # Group guest orders by email, falling back to phone.
    guest_customer_key = func.coalesce(
        func.nullif(
            func.lower(func.trim(Order.customer_email)),
            "",
        ),
        func.concat(
            "phone:",
            func.regexp_replace(
                Order.recipient_phone,
                r"\D",
                "",
                "g",
            ),
        ),
    )

    guest_query = (
        select(
            guest_customer_key.label("customer_key"),
            func.max(Order.customer_email).label("email"),
            func.max(Order.recipient_name).label("name"),
            func.max(Order.recipient_phone).label("phone"),
            func.count(Order.id).label("total_orders"),
            func.coalesce(
                func.sum(
                    case(
                        (Order.payment_status == "paid", Order.total),
                        else_=0,
                    )
                ),
                0,
            ).label("total_spent"),
            func.min(Order.created_at).label("first_order_at"),
            func.max(Order.created_at).label("last_order_at"),
        )
        .where(Order.user_id.is_(None))
        .group_by(guest_customer_key)
    )

    guest_result = await db.execute(guest_query)
    guest_rows = guest_result.mappings().all()

    # Merge guest orders into registered customers when emails match.
    for row in guest_rows:
        email = row["email"]
        email_key = email.strip().lower() if email else None

        registered_customer = (
            registered_emails.get(email_key) if email_key else None
        )

        if registered_customer:
            registered_customer["total_orders"] += row["total_orders"]
            registered_customer["total_spent"] += row["total_spent"]

            guest_first_order = row["first_order_at"]
            guest_last_order = row["last_order_at"]

            if guest_first_order and (
                not registered_customer["first_order_at"]
                or guest_first_order < registered_customer["first_order_at"]
            ):
                registered_customer["first_order_at"] = guest_first_order

            if guest_last_order and (
                not registered_customer["last_order_at"]
                or guest_last_order > registered_customer["last_order_at"]
            ):
                registered_customer["last_order_at"] = guest_last_order

            continue

        customers.append({
            "id": f"guest:{row['customer_key']}",
            "name": row["name"],
            "email": row["email"],
            "phone": row["phone"],
            "customer_type": "guest",
            "joined_at": None,
            "first_order_at": row["first_order_at"],
            "last_order_at": row["last_order_at"],
            "total_orders": row["total_orders"],
            "total_spent": row["total_spent"],
        })

    # Search by customer name, email or phone.
    if search and search.strip():
        search_term = search.strip().lower()

        customers = [
            customer
            for customer in customers
            if search_term in (customer["name"] or "").lower()
            or search_term in (customer["email"] or "").lower()
            or search_term in (customer["phone"] or "").lower()
        ]

    customers.sort(
        key=lambda customer: (
            customer["last_order_at"] or customer["joined_at"]
        ),
        reverse=True,
    )

    total = len(customers)
    paginated_customers = customers[skip:skip + limit]

    return {
        "items": paginated_customers,
        "total": total,
        "skip": skip,
        "limit": limit,
    }
