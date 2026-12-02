
from uuid import uuid4
from urllib.parse import quote

import httpx

from app.core.config import settings


PRODUCT_IMAGES_BUCKET = "product-images"

ALLOWED_IMAGE_TYPES = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/gif": "gif",
    "image/avif": "avif",
}


async def _create_image_upload(
    content_type: str,
    folder: str,
) -> dict:
    """
    Generate a signed Supabase upload token for an image.
    Only supported image types are accepted.
    """

    extension = ALLOWED_IMAGE_TYPES.get(content_type)

    if extension is None:
        raise ValueError("Unsupported image format.")

    storage_path = f"{folder}/{uuid4()}.{extension}"

    encoded_path = quote(storage_path, safe="/")

    upload_url = (
        f"{settings.SUPABASE_URL.rstrip('/')}"
        f"/storage/v1/object/upload/sign/"
        f"{PRODUCT_IMAGES_BUCKET}/{encoded_path}"
    )

    headers = {
        "apikey": settings.SUPABASE_SERVICE_ROLE_KEY,
        "Authorization": (
            f"Bearer {settings.SUPABASE_SERVICE_ROLE_KEY}"
        ),
        "Content-Type": "application/json",
    }

    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            response = await client.post(
                upload_url,
                headers=headers,
                json={"upsert": False},
            )

            response.raise_for_status()

        data = response.json()

        token = data.get("token")

        if not token:
            raise RuntimeError(
                "Supabase did not return an upload token."
            )

        return {
            "bucket": PRODUCT_IMAGES_BUCKET,
            "path": storage_path,
            "token": token,
        }

    except httpx.HTTPError as exc:
        raise RuntimeError(
            "Unable to generate a Supabase upload token."
        ) from exc


async def create_product_image_upload(
    content_type: str,
) -> dict:
    """Generate a signed upload token for a product image."""

    return await _create_image_upload(
        content_type=content_type,
        folder="products",
    )


async def create_banner_image_upload(
    content_type: str,
) -> dict:
    """Generate a signed upload token for a homepage banner."""

    return await _create_image_upload(
        content_type=content_type,
        folder="banners",
    )

async def create_blog_image_upload(
    content_type: str,
) -> dict:
    """Generate a signed upload token for a blog image."""

    return await _create_image_upload(
        content_type=content_type,
        folder="blog",
    )