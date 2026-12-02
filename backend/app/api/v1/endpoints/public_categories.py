
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.schemas.category import CategoryResponse
from app.services.category_service import (
    get_categories,
    get_category_by_slug,
)


router = APIRouter(
    prefix="/categories",
    tags=["Public Categories"],
)


@router.get(
    "",
    response_model=list[CategoryResponse],
)
async def list_public_categories(
    db: AsyncSession = Depends(get_db),
):
    return await get_categories(
        db=db,
        is_active=True,
    )


@router.get(
    "/{slug}",
    response_model=CategoryResponse,
)
async def retrieve_public_category(
    slug: str,
    db: AsyncSession = Depends(get_db),
):
    return await get_category_by_slug(
        slug=slug,
        db=db,
    )
