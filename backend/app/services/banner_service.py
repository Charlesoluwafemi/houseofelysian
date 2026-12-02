
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.banner import Banner
from app.models.banner_product import BannerProduct
from app.models.product import Product
from app.schemas.banner import BannerCreate, BannerUpdate


PRODUCT_SECTION = "product_section"
CAMPAIGN_SECTION = "campaign"
PRODUCT_SECTION_SIZE = 4

PRODUCT_ASSIGNMENT_SECTIONS = {
    PRODUCT_SECTION,
    CAMPAIGN_SECTION,
}


def _validate_product_ids(product_ids: list[UUID]) -> None:
    if len(product_ids) != len(set(product_ids)):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Duplicate products are not allowed.",
        )


def _validate_product_count(
    product_ids: list[UUID],
    is_active: bool,
) -> None:
    _validate_product_ids(product_ids)

    if len(product_ids) > PRODUCT_SECTION_SIZE:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="A banner cannot contain more than four products.",
        )

    if is_active and len(product_ids) != PRODUCT_SECTION_SIZE:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="An active campaign or product section must contain exactly four products.",
        )


async def _get_active_products(
    product_ids: list[UUID],
    db: AsyncSession,
) -> list[Product]:
    if not product_ids:
        return []

    _validate_product_ids(product_ids)

    result = await db.execute(
        select(Product).where(
            Product.id.in_(product_ids),
            Product.is_active.is_(True),
        )
    )

    products = result.scalars().all()
    products_by_id = {product.id: product for product in products}

    if len(products_by_id) != len(product_ids):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="One or more selected products do not exist or are inactive.",
        )

    return [products_by_id[product_id] for product_id in product_ids]


async def _set_banner_products(
    banner: Banner,
    product_ids: list[UUID],
    db: AsyncSession,
) -> None:
    if banner.section not in PRODUCT_ASSIGNMENT_SECTIONS:
        if product_ids:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Products can only be assigned to campaign or product sections.",
            )
        return

    _validate_product_count(product_ids, banner.is_active)
    await _get_active_products(product_ids, db)

    existing_assignments = await db.scalars(
        select(BannerProduct).where(
            BannerProduct.banner_id == banner.id
        )
    )

    for assignment in existing_assignments:
        await db.delete(assignment)

    await db.flush()

    for position, product_id in enumerate(product_ids):
        db.add(
            BannerProduct(
                banner_id=banner.id,
                product_id=product_id,
                sort_order=position,
            )
        )

    await db.flush()


async def _load_banner(
    banner_id: UUID,
    db: AsyncSession,
) -> Banner:
    result = await db.execute(
        select(Banner)
        .options(
            selectinload(Banner.products)
            .selectinload(BannerProduct.product)
            .selectinload(Product.images),
            selectinload(Banner.products)
            .selectinload(BannerProduct.product)
            .selectinload(Product.variants),
        )
        .where(Banner.id == banner_id)
    )

    banner = result.scalar_one_or_none()

    if banner is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Banner not found.",
        )

    return banner


async def create_banner(
    payload: BannerCreate,
    db: AsyncSession,
) -> Banner:
    try:
        data = payload.model_dump(exclude={"product_ids"})
        product_ids = payload.product_ids

        if data["section"] in PRODUCT_ASSIGNMENT_SECTIONS:
            _validate_product_count(product_ids, data["is_active"])
        elif product_ids:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Products can only be assigned to campaign or product sections.",
            )

        banner = Banner(**data)
        db.add(banner)

        await db.flush()

        if data["section"] in PRODUCT_ASSIGNMENT_SECTIONS:
            await _set_banner_products(banner, product_ids, db)

        await db.commit()

        return await _load_banner(banner.id, db)

    except IntegrityError as exc:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Unable to create banner because of conflicting data.",
        ) from exc

    except Exception:
        await db.rollback()
        raise


async def get_banners(
    db: AsyncSession,
    section: str | None = None,
    is_active: bool | None = None,
):
    query = (
        select(Banner)
        .options(
            selectinload(Banner.products)
            .selectinload(BannerProduct.product)
            .selectinload(Product.images),
            selectinload(Banner.products)
            .selectinload(BannerProduct.product)
            .selectinload(Product.variants),
        )
        .order_by(
            Banner.section.asc(),
            Banner.sort_order.asc(),
            Banner.created_at.desc(),
        )
    )

    if section:
        query = query.where(Banner.section == section)

    if is_active is not None:
        query = query.where(Banner.is_active == is_active)

    result = await db.execute(query)
    return result.scalars().all()


async def get_banner_by_id(
    banner_id: UUID,
    db: AsyncSession,
) -> Banner:
    return await _load_banner(banner_id, db)


async def update_banner(
    banner_id: UUID,
    payload: BannerUpdate,
    db: AsyncSession,
) -> Banner:
    try:
        banner = await get_banner_by_id(banner_id, db)

        update_data = payload.model_dump(exclude_unset=True)
        product_ids = update_data.pop("product_ids", None)

        new_section = update_data.get("section", banner.section)

        for field, value in update_data.items():
            if isinstance(value, str):
                value = value.strip()

                if not value and field in {"image_url", "section"}:
                    raise HTTPException(
                        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                        detail=f"{field} cannot be empty.",
                    )

            setattr(banner, field, value)

        if new_section in PRODUCT_ASSIGNMENT_SECTIONS:
            if product_ids is not None:
                await _set_banner_products(
                    banner,
                    product_ids,
                    db,
                )
            else:
                existing_ids = [
                    assignment.product_id
                    for assignment in banner.products
                ]

                _validate_product_count(existing_ids, banner.is_active)
                await _get_active_products(existing_ids, db)

        else:
            if product_ids:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail="Products can only be assigned to campaign or product sections.",
                )

            for assignment in banner.products:
                await db.delete(assignment)

        await db.flush()
        await db.commit()

        return await _load_banner(banner.id, db)

    except IntegrityError as exc:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Unable to update banner because of conflicting data.",
        ) from exc

    except Exception:
        await db.rollback()
        raise


async def delete_banner(
    banner_id: UUID,
    db: AsyncSession,
) -> None:
    banner = await get_banner_by_id(banner_id, db)

    try:
        await db.delete(banner)
        await db.commit()

    except Exception:
        await db.rollback()
        raise


async def get_public_banners(
    db: AsyncSession,
    section: str | None = None,
):
    query = (
        select(Banner)
        .options(
            selectinload(Banner.products)
            .selectinload(BannerProduct.product)
            .selectinload(Product.images),
            selectinload(Banner.products)
            .selectinload(BannerProduct.product)
            .selectinload(Product.variants),
        )
        .where(Banner.is_active.is_(True))
        .order_by(
            Banner.section.asc(),
            Banner.sort_order.asc(),
            Banner.created_at.desc(),
        )
    )

    if section:
        query = query.where(Banner.section == section)

    result = await db.execute(query)
    return result.scalars().all()
