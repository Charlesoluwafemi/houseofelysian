
import hashlib
import json
import secrets

from collections import Counter
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.order import Order
from app.models.order_item import OrderItem
from app.models.product import (
    ProductOptionValue,
    ProductVariant,
    ProductVariantOption,
)
from app.schemas.order import (
    CheckoutCreate,
    GuestOrderDetailResponse,
    OrderDetailResponse,
    OrderItemResponse,
)
from app.services.shipping_service import get_shipping_fee


async def create_order(
    payload: CheckoutCreate,
    db: AsyncSession,
    user_id: UUID | None = None,
) -> OrderDetailResponse | GuestOrderDetailResponse:
    """
    Create a pending customer order.

    Product prices, names, SKUs, options and stock are obtained
    from the database, never trusted from the frontend.

    Guest customers receive a secure checkout token.
    Only its SHA-256 hash is stored in the database.

    Shipping is calculated and confirmed automatically.
    Stock is validated but not deducted at order creation.
    """

    try:
        # Calculate shipping before acquiring database locks.
        # All shipping amounts are stored in NGN.
        shipping_fee = await get_shipping_fee(payload.country)

        # Reject duplicate variant IDs to avoid ambiguous quantities.
        variant_ids = [item.variant_id for item in payload.items]

        duplicates = [
            variant_id
            for variant_id, count in Counter(variant_ids).items()
            if count > 1
        ]

        if duplicates:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Each product variant can only appear once in an order.",
            )

        # Fetch and lock the requested variants.
        result = await db.execute(
            select(ProductVariant)
            .where(ProductVariant.id.in_(variant_ids))
            .options(
                selectinload(ProductVariant.product),
                selectinload(ProductVariant.option_selections)
                .selectinload(ProductVariantOption.option_value)
                .selectinload(ProductOptionValue.option),
            )
            .with_for_update()
        )

        variants = result.scalars().all()
        variants_by_id = {
            variant.id: variant
            for variant in variants
        }

        # Ensure every submitted variant exists.
        missing_variants = [
            str(variant_id)
            for variant_id in variant_ids
            if variant_id not in variants_by_id
        ]

        if missing_variants:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={
                    "message": "One or more product variants were not found.",
                    "variant_ids": missing_variants,
                },
            )

        subtotal = Decimal("0.00")
        order_items = []

        # Validate each variant and calculate prices from the database.
        for requested_item in payload.items:
            variant = variants_by_id[requested_item.variant_id]
            product = variant.product

            if not product.is_active or not variant.is_active:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail=f"{product.name} is currently unavailable.",
                )

            if variant.stock_quantity < requested_item.quantity:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail=(
                        f"Insufficient stock for {product.name}. "
                        f"Available quantity: {variant.stock_quantity}."
                    ),
                )

            unit_price = variant.price
            item_subtotal = unit_price * requested_item.quantity

            # Capture selected options as an order-time snapshot.
            selected_options = {
                selection.option_value.option.name:
                    selection.option_value.value
                for selection in variant.option_selections
            }

            order_items.append(
                OrderItem(
                    product_id=product.id,
                    variant_id=variant.id,
                    product_name=product.name,
                    variant_sku=variant.sku,
                    selected_options=json.dumps(
                        selected_options,
                        ensure_ascii=False,
                    ),
                    quantity=requested_item.quantity,
                    unit_price=unit_price,
                    subtotal=item_subtotal,
                )
            )

            subtotal += item_subtotal

        # Generate a guest checkout token only for guest orders.
        guest_token: str | None = None
        guest_token_hash: str | None = None
        guest_token_expires_at: datetime | None = None

        if user_id is None:
            guest_token = secrets.token_urlsafe(32)

            guest_token_hash = hashlib.sha256(
                guest_token.encode("utf-8")
            ).hexdigest()

            guest_token_expires_at = (
                datetime.now(timezone.utc) + timedelta(hours=24)
            )

        # Create the order with shipping automatically confirmed.
        order = Order(
            user_id=user_id,
            customer_email=str(payload.customer_email).lower(),
            status="pending",
            payment_status="pending",
            subtotal=subtotal,
            shipping_fee=shipping_fee,
            shipping_confirmed=True,
            total=subtotal + shipping_fee,
            currency="NGN",
            recipient_name=payload.recipient_name,
            recipient_phone=payload.recipient_phone,
            address_line1=payload.address_line1,
            address_line2=payload.address_line2,
            city=payload.city,
            state=payload.state,
            country=payload.country,
            postal_code=payload.postal_code,
            guest_checkout_token_hash=guest_token_hash,
            guest_checkout_token_expires_at=guest_token_expires_at,
        )

        db.add(order)
        await db.flush()

        # Attach each item to the newly created order.
        for item in order_items:
            item.order_id = order.id

        db.add_all(order_items)

        await db.flush()
        await db.commit()

        # Refresh database-generated fields.
        await db.refresh(order)

        order_response = OrderDetailResponse(
            id=order.id,
            user_id=order.user_id,
            customer_email=order.customer_email,
            status=order.status,
            payment_status=order.payment_status,
            subtotal=order.subtotal,
            shipping_fee=order.shipping_fee,
            shipping_confirmed=order.shipping_confirmed,
            total=order.total,
            currency=order.currency,
            recipient_name=order.recipient_name,
            recipient_phone=order.recipient_phone,
            address_line1=order.address_line1,
            address_line2=order.address_line2,
            city=order.city,
            state=order.state,
            country=order.country,
            postal_code=order.postal_code,
            created_at=order.created_at,
            updated_at=order.updated_at,
            items=[
                OrderItemResponse.model_validate(item)
                for item in order_items
            ],
        )

        # Return the raw token once, only to the guest customer.
        if user_id is None:
            return GuestOrderDetailResponse(
                **order_response.model_dump(),
                guest_checkout_token=guest_token,
                guest_checkout_token_expires_at=guest_token_expires_at,
            )

        return order_response

    except HTTPException:
        await db.rollback()
        raise

    except IntegrityError as exc:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="The order could not be created because of a data conflict.",
        ) from exc

    except Exception:
        await db.rollback()
        raise


async def confirm_order_shipping(
    order_id: UUID,
    db: AsyncSession,
) -> Order:
    """
    Confirm shipping for an unpaid pending order.

    The shipping fee is calculated on the backend.
    All stored order amounts remain in NGN.
    """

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

    if order.status != "pending" or order.payment_status != "pending":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Shipping can only be confirmed for pending unpaid orders.",
        )

    # Avoid recalculating shipping for an already confirmed order.
    if order.shipping_confirmed:
        return order

    shipping_fee = await get_shipping_fee(order.country)

    order.shipping_fee = shipping_fee
    order.total = order.subtotal + shipping_fee
    order.shipping_confirmed = True

    await db.commit()
    await db.refresh(order)

    return order
