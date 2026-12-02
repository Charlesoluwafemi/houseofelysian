
from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field


# =========================================================
# CHECKOUT REQUEST SCHEMAS
# =========================================================

class CheckoutItemCreate(BaseModel):
    variant_id: UUID
    quantity: int = Field(ge=1, le=100)


class CheckoutCreate(BaseModel):
    customer_email: EmailStr

    recipient_name: str = Field(min_length=2, max_length=150)
    recipient_phone: str = Field(min_length=7, max_length=30)

    address_line1: str = Field(min_length=5, max_length=255)
    address_line2: str | None = Field(default=None, max_length=255)

    city: str = Field(min_length=2, max_length=100)
    state: str = Field(min_length=2, max_length=100)
    country: str = Field(min_length=2, max_length=100)
    postal_code: str | None = Field(default=None, max_length=20)

    items: list[CheckoutItemCreate] = Field(min_length=1, max_length=50)


# =========================================================
# ORDER ITEM RESPONSE SCHEMAS
# =========================================================

class OrderItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    product_id: UUID
    variant_id: UUID
    product_name: str
    variant_sku: str
    selected_options: str
    quantity: int
    unit_price: Decimal
    subtotal: Decimal


# =========================================================
# ORDER RESPONSE SCHEMAS
# =========================================================

class OrderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID | None
    customer_email: str | None

    status: str
    payment_status: str

    subtotal: Decimal
    shipping_fee: Decimal
    shipping_confirmed: bool
    total: Decimal
    currency: str

    recipient_name: str
    recipient_phone: str

    address_line1: str
    address_line2: str | None

    city: str
    state: str
    country: str
    postal_code: str | None

    created_at: datetime
    updated_at: datetime


class OrderDetailResponse(OrderResponse):
    items: list[OrderItemResponse] = Field(default_factory=list)

class GuestOrderDetailResponse(OrderDetailResponse):
    guest_checkout_token: str
    guest_checkout_token_expires_at: datetime

class OrderStatusUpdate(BaseModel):
    status: str = Field(
        min_length=1,
        max_length=30,
    )