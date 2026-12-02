
"""create categories table and link products

Revision ID: 08eee28f4a3f
Revises: 6a6b08b1a726
Create Date: 2026-11-11 16:15:13.084457

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "08eee28f4a3f"
down_revision: Union[str, Sequence[str], None] = "6a6b08b1a726"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""

    op.create_table(
        "categories",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("name", sa.String(length=150), nullable=False),
        sa.Column("slug", sa.String(length=170), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("is_active", sa.Boolean(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("name"),
    )

    op.create_index(
        "ix_categories_slug",
        "categories",
        ["slug"],
        unique=True,
    )

    op.add_column(
        "products",
        sa.Column("category_id", sa.Uuid(), nullable=True),
    )

    op.create_index(
        "ix_products_category_id",
        "products",
        ["category_id"],
        unique=False,
    )

    op.create_foreign_key(
        "fk_products_category_id_categories",
        "products",
        "categories",
        ["category_id"],
        ["id"],
        ondelete="RESTRICT",
    )


def downgrade() -> None:
    """Downgrade schema."""

    op.drop_constraint(
        "fk_products_category_id_categories",
        "products",
        type_="foreignkey",
    )

    op.drop_index(
        "ix_products_category_id",
        table_name="products",
    )

    op.drop_column("products", "category_id")

    op.drop_index(
        "ix_categories_slug",
        table_name="categories",
    )

    op.drop_table("categories")
