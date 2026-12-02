
from datetime import datetime, timezone
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.blog_post import BlogPost
from app.schemas.blog import BlogPostCreate, BlogPostUpdate


def _not_found() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail="Blog article not found.",
    )


async def _get_post_by_id(
    post_id: UUID,
    db: AsyncSession,
) -> BlogPost:
    result = await db.execute(
        select(BlogPost).where(BlogPost.id == post_id)
    )

    post = result.scalar_one_or_none()

    if post is None:
        raise _not_found()

    return post


async def _get_post_by_slug(
    slug: str,
    db: AsyncSession,
) -> BlogPost:
    result = await db.execute(
        select(BlogPost).where(
            BlogPost.slug == slug,
            BlogPost.status == "published",
        )
    )

    post = result.scalar_one_or_none()

    if post is None:
        raise _not_found()

    return post


async def create_blog_post(
    payload: BlogPostCreate,
    db: AsyncSession,
) -> BlogPost:
    try:
        data = payload.model_dump()

        if data["status"] == "published":
            data["published_at"] = datetime.now(timezone.utc)

        post = BlogPost(**data)

        db.add(post)

        await db.commit()
        await db.refresh(post)

        return post

    except IntegrityError as exc:
        await db.rollback()

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An article with this slug already exists.",
        ) from exc

    except Exception:
        await db.rollback()
        raise


async def get_blog_posts(
    db: AsyncSession,
    article_status: str | None = None,
    category: str | None = None,
):
    query = select(BlogPost).order_by(
        BlogPost.created_at.desc()
    )

    if article_status is not None:
        query = query.where(BlogPost.status == article_status)

    if category:
        query = query.where(BlogPost.category == category)

    result = await db.execute(query)

    return result.scalars().all()


async def get_blog_post_by_id(
    post_id: UUID,
    db: AsyncSession,
) -> BlogPost:
    return await _get_post_by_id(post_id, db)


async def get_public_blog_posts(
    db: AsyncSession,
    category: str | None = None,
):
    query = (
        select(BlogPost)
        .where(BlogPost.status == "published")
        .order_by(
            BlogPost.published_at.desc(),
            BlogPost.created_at.desc(),
        )
    )

    if category:
        query = query.where(BlogPost.category == category)

    result = await db.execute(query)

    return result.scalars().all()


async def get_public_blog_post_by_slug(
    slug: str,
    db: AsyncSession,
) -> BlogPost:
    return await _get_post_by_slug(slug, db)


async def update_blog_post(
    post_id: UUID,
    payload: BlogPostUpdate,
    db: AsyncSession,
) -> BlogPost:
    try:
        post = await _get_post_by_id(post_id, db)

        update_data = payload.model_dump(exclude_unset=True)

        new_status = update_data.get("status", post.status)

        if new_status == "published" and post.status != "published":
            update_data["published_at"] = datetime.now(timezone.utc)

        elif new_status == "draft":
            update_data["published_at"] = None

        for field, value in update_data.items():
            setattr(post, field, value)

        await db.flush()
        await db.commit()
        await db.refresh(post)

        return post

    except IntegrityError as exc:
        await db.rollback()

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An article with this slug already exists.",
        ) from exc

    except Exception:
        await db.rollback()
        raise


async def delete_blog_post(
    post_id: UUID,
    db: AsyncSession,
) -> None:
    post = await _get_post_by_id(post_id, db)

    try:
        await db.delete(post)
        await db.commit()

    except Exception:
        await db.rollback()
        raise
