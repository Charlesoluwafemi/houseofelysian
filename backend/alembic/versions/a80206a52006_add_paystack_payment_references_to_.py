
"""add Paystack payment references to orders

Revision ID: a80206a52006
Revises: d3f7f01d87ab
Create Date: 2026-11-18 14:24:45.345049

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "a80206a52006"
down_revision: Union[str, Sequence[str], None] = "d3f7f01d87ab"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "orders",
        sa.Column(
            "payment_reference",
            sa.String(length=100),
            nullable=True,
        ),
    )

    op.add_column(
        "orders",
        sa.Column(
            "payment_authorization_url",
            sa.String(length=500),
            nullable=True,
        ),
    )

    op.create_unique_constraint(
        "uq_orders_payment_reference",
        "orders",
        ["payment_reference"],
    )


def downgrade() -> None:
    op.drop_constraint(
        "uq_orders_payment_reference",
        "orders",
        type_="unique",
    )

    op.drop_column("orders", "payment_authorization_url")
    op.drop_column("orders", "payment_reference")
