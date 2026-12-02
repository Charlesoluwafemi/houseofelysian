
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.dependencies import get_current_admin
from app.db.session import get_db
from app.models.user import UserProfile
from app.schemas.blog import (
    BlogPostCreate,
    BlogPostResponse,
    BlogPostUpdate,
)
from app.services.blog_service import (
    create_blog_post,
    delete_blog_post,
    get_blog_post_by_id,
    get_blog_posts,
    get_public_blog_post_by_slug,
    get_public_blog_posts,
    update_blog_post,
)
from app.services.storage_service import create_blog_image_upload


router = APIRouter(tags=["Blog"])


# --------------------------------------------------
# BLOG COVER IMAGE UPLOAD
# --------------------------------------------------

class BlogImageUploadRequest(BaseModel):
    content_type: str


class BlogImageUploadResponse(BaseModel):
    bucket: str
    path: str
    token: str


@router.post(
    "/admin/storage/blog-image-upload-url",
    response_model=BlogImageUploadResponse,
)
async def create_blog_image_upload_url(
    payload: BlogImageUploadRequest,
    current_admin: UserProfile = Depends(get_current_admin),
):
    try:
        return await create_blog_image_upload(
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
# ADMIN BLOG MANAGEMENT
# --------------------------------------------------

@router.post(
    "/admin/blog",
    response_model=BlogPostResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_admin_blog_post(
    payload: BlogPostCreate,
    db: AsyncSession = Depends(get_db),
    current_admin: UserProfile = Depends(get_current_admin),
):
    return await create_blog_post(
        payload=payload,
        db=db,
    )


@router.get(
    "/admin/blog",
    response_model=list[BlogPostResponse],
)
async def list_admin_blog_posts(
    article_status: str | None = Query(
        default=None,
        alias="status",
        pattern="^(draft|published)$",
    ),
    category: str | None = Query(default=None, max_length=100),
    db: AsyncSession = Depends(get_db),
    current_admin: UserProfile = Depends(get_current_admin),
):
    return await get_blog_posts(
        db=db,
        article_status=article_status,
        category=category,
    )


@router.get(
    "/admin/blog/{post_id}",
    response_model=BlogPostResponse,
)
async def retrieve_admin_blog_post(
    post_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_admin: UserProfile = Depends(get_current_admin),
):
    return await get_blog_post_by_id(
        post_id=post_id,
        db=db,
    )


@router.patch(
    "/admin/blog/{post_id}",
    response_model=BlogPostResponse,
)
async def update_admin_blog_post(
    post_id: UUID,
    payload: BlogPostUpdate,
    db: AsyncSession = Depends(get_db),
    current_admin: UserProfile = Depends(get_current_admin),
):
    return await update_blog_post(
        post_id=post_id,
        payload=payload,
        db=db,
    )


@router.delete(
    "/admin/blog/{post_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_admin_blog_post(
    post_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_admin: UserProfile = Depends(get_current_admin),
):
    await delete_blog_post(
        post_id=post_id,
        db=db,
    )


# --------------------------------------------------
# PUBLIC STOREFRONT BLOG
# --------------------------------------------------

@router.get(
    "/blog",
    response_model=list[BlogPostResponse],
)
async def list_public_blog_posts(
    category: str | None = Query(default=None, max_length=100),
    db: AsyncSession = Depends(get_db),
):
    return await get_public_blog_posts(
        db=db,
        category=category,
    )


@router.get(
    "/blog/{slug}",
    response_model=BlogPostResponse,
)
async def retrieve_public_blog_post(
    slug: str,
    db: AsyncSession = Depends(get_db),
):
    return await get_public_blog_post_by_slug(
        slug=slug,
        db=db,
    )
