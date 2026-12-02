
from uuid import UUID

from fastapi import APIRouter, Depends, Query, status

from app.api.dependencies import get_current_admin
from app.db.session import get_db
from app.models.user import UserProfile
from app.schemas.banner import (
    BannerCreate,
    BannerResponse,
    BannerUpdate,
)
from app.services.banner_service import (
    create_banner,
    delete_banner,
    get_banner_by_id,
    get_banners,
    get_public_banners,
    update_banner,
)
from app.services.storage_service import create_banner_image_upload


from fastapi import HTTPException
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession


router = APIRouter(tags=["Banners"])


# --------------------------------------------------
# BANNER IMAGE UPLOAD
# --------------------------------------------------

class BannerImageUploadRequest(BaseModel):
    content_type: str


class BannerImageUploadResponse(BaseModel):
    bucket: str
    path: str
    token: str


@router.post(
    "/admin/storage/banner-image-upload-url",
    response_model=BannerImageUploadResponse,
)
async def create_banner_image_upload_url(
    payload: BannerImageUploadRequest,
    current_admin: UserProfile = Depends(get_current_admin),
):
    try:
        return await create_banner_image_upload(
            content_type=payload.content_type,
        )

    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        )

    except RuntimeError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        )


# --------------------------------------------------
# ADMIN BANNER MANAGEMENT
# --------------------------------------------------

@router.post(
    "/admin/banners",
    response_model=BannerResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_admin_banner(
    payload: BannerCreate,
    db: AsyncSession = Depends(get_db),
    current_admin: UserProfile = Depends(get_current_admin),
):
    return await create_banner(
        payload=payload,
        db=db,
    )


@router.get(
    "/admin/banners",
    response_model=list[BannerResponse],
)
async def list_admin_banners(
    section: str | None = Query(default=None, max_length=50),
    is_active: bool | None = None,
    db: AsyncSession = Depends(get_db),
    current_admin: UserProfile = Depends(get_current_admin),
):
    return await get_banners(
        db=db,
        section=section,
        is_active=is_active,
    )


@router.get(
    "/admin/banners/{banner_id}",
    response_model=BannerResponse,
)
async def retrieve_admin_banner(
    banner_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_admin: UserProfile = Depends(get_current_admin),
):
    return await get_banner_by_id(
        banner_id=banner_id,
        db=db,
    )


@router.patch(
    "/admin/banners/{banner_id}",
    response_model=BannerResponse,
)
async def update_admin_banner(
    banner_id: UUID,
    payload: BannerUpdate,
    db: AsyncSession = Depends(get_db),
    current_admin: UserProfile = Depends(get_current_admin),
):
    return await update_banner(
        banner_id=banner_id,
        payload=payload,
        db=db,
    )


@router.delete(
    "/admin/banners/{banner_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_admin_banner(
    banner_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_admin: UserProfile = Depends(get_current_admin),
):
    await delete_banner(
        banner_id=banner_id,
        db=db,
    )


# --------------------------------------------------
# PUBLIC STOREFRONT BANNERS
# --------------------------------------------------

@router.get(
    "/banners",
    response_model=list[BannerResponse],
)
async def list_public_banners(
    section: str | None = Query(default=None, max_length=50),
    db: AsyncSession = Depends(get_db),
):
    return await get_public_banners(
        db=db,
        section=section,
    )
