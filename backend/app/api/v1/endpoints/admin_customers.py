
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.dependencies import get_current_admin
from app.db.session import get_db
from app.models.user import UserProfile
from app.services.admin_customer_service import list_admin_customers


router = APIRouter(
    prefix="/admin/customers",
    tags=["Admin Customers"],
)


@router.get("")
async def get_customers(
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    search: str | None = Query(default=None, max_length=200),
    db: AsyncSession = Depends(get_db),
    current_admin: UserProfile = Depends(get_current_admin),
):
    return await list_admin_customers(
        db=db,
        skip=skip,
        limit=limit,
        search=search,
    )
