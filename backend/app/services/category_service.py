
import re

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.category import Category
from app.schemas.category import CategoryCreate


def generate_category_slug(name: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")

    if not slug:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unable to generate a valid slug from this category name.",
        )

    return slug


async def create_category(
    payload: CategoryCreate,
    db: AsyncSession,
) -> Category:
    name = payload.name.strip()
    slug = payload.slug or generate_category_slug(name)

    existing_name = await db.scalar(
        select(Category.id).where(
            func.lower(Category.name) == name.lower()
        )
    )

    if existing_name:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A category with this name already exists.",
        )

    existing_slug = await db.scalar(
        select(Category.id).where(Category.slug == slug)
    )

    if existing_slug:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A category with this slug already exists.",
        )

    category = Category(
        name=name,
        slug=slug,
        description=payload.description,
        is_active=payload.is_active,
    )

    db.add(category)

    try:
        await db.commit()
        await db.refresh(category)
    except IntegrityError as exc:
        await db.rollback()

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A category with this name or slug already exists.",
        ) from exc

    return category


async def get_categories(
    db: AsyncSession,
    is_active: bool | None = None,
) -> list[Category]:
    query = select(Category)

    if is_active is not None:
        query = query.where(Category.is_active == is_active)

    query = query.order_by(func.lower(Category.name))

    result = await db.scalars(query)

    return list(result.all())


async def get_category_by_slug(
    slug: str,
    db: AsyncSession,
) -> Category:
    category = await db.scalar(
        select(Category).where(
            Category.slug == slug,
            Category.is_active.is_(True),
        )
    )

    if category is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Category not found.",
        )

    return category
