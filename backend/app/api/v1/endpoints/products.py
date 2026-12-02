
from uuid import UUID

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.dependencies import get_current_admin
from app.db.session import get_db
from app.models.user import UserProfile
from app.schemas.product import (
    ProductAdminResponse,
    ProductCreate,
    ProductCreateResponse,
    ProductDetailResponse,
    ProductUpdate,
)
from app.services.product_service import (
    create_product,
    get_product_by_id,
    get_products,
    update_product,
)


router = APIRouter(
    prefix="/admin/products",
    tags=["Admin Products"],
)


@router.post(
    "",
    response_model=ProductCreateResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_admin_product(
    payload: ProductCreate,
    db: AsyncSession = Depends(get_db),
    current_admin: UserProfile = Depends(get_current_admin),
):
    return await create_product(payload=payload, db=db)


@router.get(
    "",
    response_model=list[ProductAdminResponse],
)
async def list_admin_products(
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    search: str | None = Query(default=None, max_length=200),
    is_active: bool | None = None,
    category_id: UUID | None = None,
    db: AsyncSession = Depends(get_db),
    current_admin: UserProfile = Depends(get_current_admin),
):
    return await get_products(
        db=db,
        skip=skip,
        limit=limit,
        search=search,
        is_active=is_active,
        category_id=category_id,
    )


@router.get(
    "/{product_id}",
    response_model=ProductDetailResponse,
)
async def retrieve_admin_product(
    product_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_admin: UserProfile = Depends(get_current_admin),
):
    return await get_product_by_id(
        product_id=product_id,
        db=db,
    )


@router.patch(
    "/{product_id}",
    response_model=ProductDetailResponse,
)
async def update_admin_product(
    product_id: UUID,
    payload: ProductUpdate,
    db: AsyncSession = Depends(get_db),
    current_admin: UserProfile = Depends(get_current_admin),
):
    return await update_product(
        product_id=product_id,
        payload=payload,
        db=db,
    )
