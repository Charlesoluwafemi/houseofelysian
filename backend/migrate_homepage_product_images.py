
import asyncio
from pathlib import Path
from urllib.parse import quote

import httpx
from sqlalchemy import select

from app.core.config import settings
from app.db.session import SessionLocal, engine
from app.models.product import Product, ProductImage
from app.services.storage_service import create_product_image_upload


# Keep True for the first run.
# Change to False only after reviewing the dry-run output.
DRY_RUN = False

BUCKET = "product-images"

PROJECT_ROOT = Path(__file__).resolve().parent.parent
IMAGE_DIRECTORY = PROJECT_ROOT / "public" / "products"

PRODUCT_IMAGES = [
    {
        "slug": "luxury-bone-straight-5x5-hd-closure-wig",
        "image": "c1.1.jpg",
    },
    {
        "slug": "250-double-drawn-bone-straight-frontal-wig",
        "image": "c1.2.jpg",
    },
    {
        "slug": "glueless-burgundy-bob-human-hair-wig",
        "image": "c1.3.jpg",
    },
    {
        "slug": "natural-black-curly-hd-closure-wig",
        "image": "c1.4.jpg",
    },
    {
        "slug": "deep-curly-13x4-hd-lace-frontal-wig",
        "image": "curly1.jpg",
    },
    {
        "slug": "long-layered-bone-straight-human-hair-wig",
        "image": "image9.jpg",
    },
    {
        "slug": "water-wave-glueless-hd-lace-wig",
        "image": "curly3.jpg",
    },
    {
        "slug": "short-pixie-cut-human-hair-wig",
        "image": "image5.jpg",
    },
    {
        "slug": "13x4-hd-lace-frontal-straight-wig",
        "image": "image2.jpg",
    },
    {
        "slug": "natural-black-bouncy-curly-closure-wig",
        "image": "image7.jpg",
    },
    {
        "slug": "glueless-deep-wave-5x5-hd-lace-wig",
        "image": "image17.jpg",
    },
    {
        "slug": "super-double-drawn-bone-straight-wig",
        "image": "image4.jpg",
    },
    {
        "slug": "glueless-short-bob-hd-lace-wig",
        "image": "image13.jpg",
    },
    {
        "slug": "luxury-body-wave-13x4-frontal-wig",
        "image": "image14.jpg",
    },
    {
        "slug": "long-water-wave-human-hair-wig",
        "image": "image15.jpg",
    },
    {
        "slug": "hd-lace-natural-black-straight-wig",
        "image": "image16.jpg",
    },
]


CONTENT_TYPES = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
    ".gif": "image/gif",
    ".avif": "image/avif",
}


def get_public_url(storage_path: str) -> str:
    encoded_path = quote(storage_path, safe="/")

    return (
        f"{settings.SUPABASE_URL.rstrip('/')}"
        f"/storage/v1/object/public/{BUCKET}/{encoded_path}"
    )


async def upload_image(
    client: httpx.AsyncClient,
    image_path: Path,
) -> tuple[str, str]:
    content_type = CONTENT_TYPES.get(image_path.suffix.lower())

    if not content_type:
        raise RuntimeError(
            f"Unsupported image format: {image_path.name}"
        )

    upload = await create_product_image_upload(
        content_type=content_type,
    )

    storage_path = upload["path"]
    token = upload["token"]

    encoded_path = quote(storage_path, safe="/")

    upload_url = (
        f"{settings.SUPABASE_URL.rstrip('/')}"
        f"/storage/v1/object/upload/sign/"
        f"{BUCKET}/{encoded_path}"
        f"?token={quote(token, safe='')}"
    )

    headers = {
        "apikey": settings.SUPABASE_SERVICE_ROLE_KEY,
        "Authorization": (
            f"Bearer {settings.SUPABASE_SERVICE_ROLE_KEY}"
        ),
        "Content-Type": content_type,
        "x-upsert": "false",
    }

    response = await client.put(
        upload_url,
        content=image_path.read_bytes(),
        headers=headers,
    )

    response.raise_for_status()

    return get_public_url(storage_path), storage_path


async def main():
    uploaded = 0
    skipped = 0

    try:
        async with SessionLocal() as db:
            async with httpx.AsyncClient(timeout=120.0) as client:

                print("\nPRODUCT IMAGE MIGRATION")
                print("-" * 65)

                for index, item in enumerate(
                    PRODUCT_IMAGES,
                    start=1,
                ):
                    slug = item["slug"]
                    filename = item["image"]
                    local_url = f"/products/{filename}"

                    image_path = IMAGE_DIRECTORY / filename

                    if not image_path.is_file():
                        raise RuntimeError(
                            f"Image file missing: {image_path}"
                        )

                    result = await db.execute(
                        select(ProductImage)
                        .join(
                            Product,
                            Product.id == ProductImage.product_id,
                        )
                        .where(
                            Product.slug == slug,
                            ProductImage.is_primary.is_(True),
                        )
                    )

                    image_record = result.scalar_one_or_none()

                    if image_record is None:
                        raise RuntimeError(
                            f"No primary image record found for: {slug}"
                        )

                    if (
                        image_record.storage_path
                        and image_record.image_url.startswith(
                            f"{settings.SUPABASE_URL.rstrip('/')}/storage/v1/object/public/"
                        )
                    ):
                        print(
                            f"{index:02d}. ALREADY MIGRATED: {slug}"
                        )
                        skipped += 1
                        continue

                    if image_record.image_url != local_url:
                        raise RuntimeError(
                            f"Safety check failed for {slug}. "
                            f"Expected {local_url}, found "
                            f"{image_record.image_url}. "
                            "No replacement was made."
                        )

                    if DRY_RUN:
                        print(
                            f"{index:02d}. READY: {slug} "
                            f"-> {filename}"
                        )
                        continue

                    public_url, storage_path = await upload_image(
                        client=client,
                        image_path=image_path,
                    )

                    image_record.image_url = public_url
                    image_record.storage_path = storage_path

                    await db.commit()

                    uploaded += 1

                    print(
                        f"{index:02d}. UPLOADED: {slug}"
                    )

                print("-" * 65)

                if DRY_RUN:
                    print(
                        "\nDRY RUN COMPLETE. "
                        "No images were uploaded or changed."
                    )
                    print(
                        "Review all 16 READY entries before "
                        "setting DRY_RUN = False."
                    )
                else:
                    print("\nMIGRATION FINISHED")
                    print(f"New uploads: {uploaded}")
                    print(f"Already migrated: {skipped}")

    finally:
        await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())
