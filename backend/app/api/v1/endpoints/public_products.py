
from uuid import UUID

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.schemas.product import PublicProductResponse, ProductDetailResponse
from app.services.product_service import (
    get_public_products,
    get_public_product_by_slug,
)


router = APIRouter(
    prefix="/products",
    tags=["Public Products"],
)


@router.get(
    "",
    response_model=list[PublicProductResponse],
)
async def list_public_products(
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    search: str | None = Query(default=None, max_length=200),
    category_id: UUID | None = None,
    db: AsyncSession = Depends(get_db),
):
    return await get_public_products(
        db=db,
        skip=skip,
        limit=limit,
        search=search,
        category_id=category_id,
    )


@router.get(
    "/{slug}",
    response_model=ProductDetailResponse,
)
async def retrieve_public_product(
    slug: str,
    db: AsyncSession = Depends(get_db),
):
    return await get_public_product_by_slug(
        slug=slug,
        db=db,
    )
