
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.dependencies import get_current_admin
from app.db.session import get_db
from app.models.user import UserProfile
from app.schemas.category import CategoryCreate, CategoryResponse
from app.services.category_service import create_category, get_categories


router = APIRouter(
    prefix="/admin/categories",
    tags=["Admin Categories"],
)


@router.post(
    "",
    response_model=CategoryResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_admin_category(
    payload: CategoryCreate,
    db: AsyncSession = Depends(get_db),
    current_admin: UserProfile = Depends(get_current_admin),
):
    return await create_category(payload=payload, db=db)


@router.get(
    "",
    response_model=list[CategoryResponse],
)
async def list_admin_categories(
    is_active: bool | None = Query(default=None),
    db: AsyncSession = Depends(get_db),
    current_admin: UserProfile = Depends(get_current_admin),
):
    return await get_categories(
        db=db,
        is_active=is_active,
    )
