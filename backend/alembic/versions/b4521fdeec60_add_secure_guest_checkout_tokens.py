
"""add secure guest checkout tokens

Revision ID: b4521fdeec60
Revises: a80206a52006
Create Date: 2026-11-18 14:48:17.081264

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "b4521fdeec60"
down_revision: Union[str, Sequence[str], None] = "a80206a52006"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "orders",
        sa.Column(
            "guest_checkout_token_hash",
            sa.String(length=64),
            nullable=True,
        ),
    )

    op.add_column(
        "orders",
        sa.Column(
            "guest_checkout_token_expires_at",
            sa.DateTime(timezone=True),
            nullable=True,
        ),
    )

    op.create_unique_constraint(
        "uq_orders_guest_checkout_token_hash",
        "orders",
        ["guest_checkout_token_hash"],
    )


def downgrade() -> None:
    op.drop_constraint(
        "uq_orders_guest_checkout_token_hash",
        "orders",
        type_="unique",
    )

    op.drop_column("orders", "guest_checkout_token_expires_at")
    op.drop_column("orders", "guest_checkout_token_hash")
