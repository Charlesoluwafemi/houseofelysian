
"""redesign product catalog with variants

Revision ID: c3f87e16a585
Revises: cfd1aeee02b1
Create Date: 2026-11-11 17:35:53.937343

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'c3f87e16a585'
down_revision: Union[str, Sequence[str], None] = 'cfd1aeee02b1'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""

    op.create_table(
        'product_images',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('product_id', sa.Uuid(), nullable=False),
        sa.Column('image_url', sa.Text(), nullable=False),
        sa.Column('storage_path', sa.Text(), nullable=True),
        sa.Column('alt_text', sa.String(length=255), nullable=True),
        sa.Column('is_primary', sa.Boolean(), server_default='false', nullable=False),
        sa.Column('sort_order', sa.Integer(), server_default='0', nullable=False),
        sa.ForeignKeyConstraint(['product_id'], ['products.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(
        op.f('ix_product_images_product_id'),
        'product_images',
        ['product_id'],
        unique=False,
    )

    op.create_table(
        'product_options',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('product_id', sa.Uuid(), nullable=False),
        sa.Column('name', sa.String(length=100), nullable=False),
        sa.Column('sort_order', sa.Integer(), server_default='0', nullable=False),
        sa.ForeignKeyConstraint(['product_id'], ['products.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('product_id', 'name', name='uq_product_options_product_name'),
    )
    op.create_index(
        op.f('ix_product_options_product_id'),
        'product_options',
        ['product_id'],
        unique=False,
    )

    op.create_table(
        'product_variants',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('product_id', sa.Uuid(), nullable=False),
        sa.Column('sku', sa.String(length=100), nullable=False),
        sa.Column('price', sa.Numeric(precision=12, scale=2), nullable=False),
        sa.Column('compare_at_price', sa.Numeric(precision=12, scale=2), nullable=True),
        sa.Column('stock_quantity', sa.Integer(), server_default='0', nullable=False),
        sa.Column('is_active', sa.Boolean(), server_default='true', nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.CheckConstraint(
            'compare_at_price IS NULL OR compare_at_price >= 0',
            name='ck_product_variants_compare_price_nonnegative',
        ),
        sa.CheckConstraint('price >= 0', name='ck_product_variants_price_nonnegative'),
        sa.CheckConstraint(
            'stock_quantity >= 0',
            name='ck_product_variants_stock_nonnegative',
        ),
        sa.ForeignKeyConstraint(['product_id'], ['products.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('sku'),
    )
    op.create_index(
        op.f('ix_product_variants_product_id'),
        'product_variants',
        ['product_id'],
        unique=False,
    )

    op.create_table(
        'product_option_values',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('option_id', sa.Uuid(), nullable=False),
        sa.Column('value', sa.String(length=100), nullable=False),
        sa.Column('sort_order', sa.Integer(), server_default='0', nullable=False),
        sa.ForeignKeyConstraint(['option_id'], ['product_options.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint(
            'option_id',
            'value',
            name='uq_product_option_values_option_value',
        ),
    )
    op.create_index(
        op.f('ix_product_option_values_option_id'),
        'product_option_values',
        ['option_id'],
        unique=False,
    )

    op.create_table(
        'product_variant_options',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('variant_id', sa.Uuid(), nullable=False),
        sa.Column('option_id', sa.Uuid(), nullable=False),
        sa.Column('option_value_id', sa.Uuid(), nullable=False),
        sa.ForeignKeyConstraint(['option_id'], ['product_options.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(
            ['option_value_id'],
            ['product_option_values.id'],
            ondelete='RESTRICT',
        ),
        sa.ForeignKeyConstraint(['variant_id'], ['product_variants.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('variant_id', 'option_id', name='uq_variant_option'),
    )
    op.create_index(
        op.f('ix_product_variant_options_option_id'),
        'product_variant_options',
        ['option_id'],
        unique=False,
    )
    op.create_index(
        op.f('ix_product_variant_options_option_value_id'),
        'product_variant_options',
        ['option_value_id'],
        unique=False,
    )
    op.create_index(
        op.f('ix_product_variant_options_variant_id'),
        'product_variant_options',
        ['variant_id'],
        unique=False,
    )

    op.add_column('order_items', sa.Column('variant_id', sa.Uuid(), nullable=False))
    op.add_column('order_items', sa.Column('product_name', sa.String(length=200), nullable=False))
    op.add_column('order_items', sa.Column('variant_sku', sa.String(length=100), nullable=False))
    op.add_column('order_items', sa.Column('selected_options', sa.Text(), nullable=False))

    op.create_index(
        op.f('ix_order_items_variant_id'),
        'order_items',
        ['variant_id'],
        unique=False,
    )

    op.create_foreign_key(
        'fk_order_items_variant_id_product_variants',
        'order_items',
        'product_variants',
        ['variant_id'],
        ['id'],
        ondelete='RESTRICT',
    )

    op.drop_constraint(
        op.f('products_sku_key'),
        'products',
        type_='unique',
    )
    op.drop_column('products', 'image_url')
    op.drop_column('products', 'sku')
    op.drop_column('products', 'price')
    op.drop_column('products', 'compare_at_price')
    op.drop_column('products', 'stock_quantity')


def downgrade() -> None:
    """Downgrade schema."""

    op.add_column(
        'products',
        sa.Column('stock_quantity', sa.INTEGER(), autoincrement=False, nullable=False),
    )
    op.add_column(
        'products',
        sa.Column('compare_at_price', sa.NUMERIC(precision=12, scale=2), autoincrement=False, nullable=True),
    )
    op.add_column(
        'products',
        sa.Column('price', sa.NUMERIC(precision=12, scale=2), autoincrement=False, nullable=False),
    )
    op.add_column(
        'products',
        sa.Column('sku', sa.VARCHAR(length=100), autoincrement=False, nullable=True),
    )
    op.add_column(
        'products',
        sa.Column('image_url', sa.TEXT(), autoincrement=False, nullable=True),
    )

    op.create_unique_constraint(
        op.f('products_sku_key'),
        'products',
        ['sku'],
        postgresql_nulls_not_distinct=False,
    )

    op.drop_constraint(
        'fk_order_items_variant_id_product_variants',
        'order_items',
        type_='foreignkey',
    )
    op.drop_index(op.f('ix_order_items_variant_id'), table_name='order_items')
    op.drop_column('order_items', 'selected_options')
    op.drop_column('order_items', 'variant_sku')
    op.drop_column('order_items', 'product_name')
    op.drop_column('order_items', 'variant_id')

    op.drop_index(
        op.f('ix_product_variant_options_variant_id'),
        table_name='product_variant_options',
    )
    op.drop_index(
        op.f('ix_product_variant_options_option_value_id'),
        table_name='product_variant_options',
    )
    op.drop_index(
        op.f('ix_product_variant_options_option_id'),
        table_name='product_variant_options',
    )
    op.drop_table('product_variant_options')

    op.drop_index(
        op.f('ix_product_option_values_option_id'),
        table_name='product_option_values',
    )
    op.drop_table('product_option_values')

    op.drop_index(
        op.f('ix_product_variants_product_id'),
        table_name='product_variants',
    )
    op.drop_table('product_variants')

    op.drop_index(
        op.f('ix_product_options_product_id'),
        table_name='product_options',
    )
    op.drop_table('product_options')

    op.drop_index(
        op.f('ix_product_images_product_id'),
        table_name='product_images',
    )
    op.drop_table('product_images')
