
import asyncio
from uuid import UUID

from sqlalchemy import select

from app.db.session import SessionLocal, engine
from app.models.product import Product
from app.schemas.product import ProductCreate
from app.services.product_service import create_product


# Keep True for the first run.
# Change to False only after reviewing the dry-run output.
DRY_RUN = False


BONE_STRAIGHT_CATEGORY_ID = UUID(
    "8bf406dd-68e1-46f3-b9f1-3f1c71d7f555"
)

LACE_WIGS_CATEGORY_ID = UUID(
    "4a9e4dd9-8797-4970-bdc9-4d4e0f290c2a"
)


# All six existing records must remain untouched.
EXISTING_PRODUCT_IDS = {
    UUID("4115b798-25d1-4f39-ab55-b422301ca9b9"),
    UUID("0624dc84-4a33-4030-bf88-5385442ff188"),
    UUID("ff1ec6c1-8b2f-412d-bfc6-df501b33e40d"),
    UUID("dc8425ba-8329-4c3d-bdac-4ddc09c2cc54"),
    UUID("fc2402cc-9499-4176-a6b9-96ae62529991"),
    UUID("71507b8e-9809-4968-b450-f63784ef8d21"),
}


# Exactly 16 campaign products.
# Prices are in NGN.
PRODUCTS = [
    # CAMPAIGN 1
    {
        "name": "Luxury Bone Straight 5x5 HD Closure Wig",
        "slug": "luxury-bone-straight-5x5-hd-closure-wig",
        "image": "/products/c1.1.jpg",
        "price": 85000,
        "compare_at_price": 110000,
    },
    {
        "name": "250% Double Drawn Bone Straight Frontal Wig",
        "slug": "250-double-drawn-bone-straight-frontal-wig",
        "image": "/products/c1.2.jpg",
        "price": 95000,
        "compare_at_price": 125000,
    },
    {
        "name": "Glueless Burgundy Bob Human Hair Wig",
        "slug": "glueless-burgundy-bob-human-hair-wig",
        "image": "/products/c1.3.jpg",
        "price": 65000,
        "compare_at_price": 80000,
    },
    {
        "name": "Natural Black Curly HD Closure Wig",
        "slug": "natural-black-curly-hd-closure-wig",
        "image": "/products/c1.4.jpg",
        "price": 78000,
        "compare_at_price": 95000,
    },

    # CAMPAIGN 2
    {
        "name": "Deep Curly 13x4 HD Lace Frontal Wig",
        "slug": "deep-curly-13x4-hd-lace-frontal-wig",
        "image": "/products/curly1.jpg",
        "price": 105000,
        "compare_at_price": 130000,
    },
    {
        "name": "Long Layered Bone Straight Human Hair Wig",
        "slug": "long-layered-bone-straight-human-hair-wig",
        "image": "/products/image9.jpg",
        "price": 120000,
        "compare_at_price": 145000,
    },
    {
        "name": "Water Wave Glueless HD Lace Wig",
        "slug": "water-wave-glueless-hd-lace-wig",
        "image": "/products/curly3.jpg",
        "price": 89000,
        "compare_at_price": 110000,
    },
    {
        "name": "Short Pixie Cut Human Hair Wig",
        "slug": "short-pixie-cut-human-hair-wig",
        "image": "/products/image5.jpg",
        "price": 58000,
        "compare_at_price": 75000,
    },

    # CAMPAIGN 3
    {
        "name": "13x4 HD Lace Frontal Straight Wig",
        "slug": "13x4-hd-lace-frontal-straight-wig",
        "image": "/products/image2.jpg",
        "price": 115000,
        "compare_at_price": 140000,
    },
    {
        "name": "Natural Black Bouncy Curly Closure Wig",
        "slug": "natural-black-bouncy-curly-closure-wig",
        "image": "/products/image7.jpg",
        "price": 92000,
        "compare_at_price": 115000,
    },
    {
        "name": "Glueless Deep Wave 5x5 HD Lace Wig",
        "slug": "glueless-deep-wave-5x5-hd-lace-wig",
        "image": "/products/image17.jpg",
        "price": 98000,
        "compare_at_price": 120000,
    },
    {
        "name": "Super Double Drawn Bone Straight Wig",
        "slug": "super-double-drawn-bone-straight-wig",
        "image": "/products/image4.jpg",
        "price": 135000,
        "compare_at_price": 165000,
    },

    # CAMPAIGN 4
    {
        "name": "Glueless Short Bob HD Lace Wig",
        "slug": "glueless-short-bob-hd-lace-wig",
        "image": "/products/image13.jpg",
        "price": 62000,
        "compare_at_price": 79000,
    },
    {
        "name": "Luxury Body Wave 13x4 Frontal Wig",
        "slug": "luxury-body-wave-13x4-frontal-wig",
        "image": "/products/image14.jpg",
        "price": 108000,
        "compare_at_price": 135000,
    },
    {
        "name": "Long Water Wave Human Hair Wig",
        "slug": "long-water-wave-human-hair-wig",
        "image": "/products/image15.jpg",
        "price": 99000,
        "compare_at_price": 125000,
    },
    {
        "name": "HD Lace Natural Black Straight Wig",
        "slug": "hd-lace-natural-black-straight-wig",
        "image": "/products/image16.jpg",
        "price": 118000,
        "compare_at_price": 150000,
    },
]


def get_category_id(name: str) -> UUID:
    if "straight" in name.lower():
        return BONE_STRAIGHT_CATEGORY_ID

    return LACE_WIGS_CATEGORY_ID


def build_payload(item: dict, index: int) -> ProductCreate:
    return ProductCreate(
        name=item["name"],
        slug=item["slug"],
        description=None,
        category_id=get_category_id(item["name"]),
        is_active=True,
        images=[
            {
                "image_url": item["image"],
                "storage_path": None,
                "alt_text": item["name"],
                "is_primary": True,
                "sort_order": 0,
            }
        ],
        options=[],
        variants=[
            {
                "sku": f"EH-HOME-{index:03d}",
                "price": item["price"],
                "compare_at_price": item["compare_at_price"],
                "stock_quantity": 0,
                "is_active": True,
                "option_values": {},
            }
        ],
    )


async def main():
    try:
        async with SessionLocal() as db:
            rows = (
                await db.execute(
                    select(Product.id, Product.slug)
                )
            ).all()

            existing_ids = {row.id for row in rows}
            existing_slugs = {row.slug for row in rows}

            missing_originals = EXISTING_PRODUCT_IDS - existing_ids

            if missing_originals:
                raise RuntimeError(
                    "Safety check failed: an original product "
                    "is missing. Nothing was created."
                )

            expected_slugs = {
                item["slug"] for item in PRODUCTS
            }

            already_created = (
                existing_slugs.intersection(expected_slugs)
            )

            unexpected_products = [
                row for row in rows
                if row.id not in EXISTING_PRODUCT_IDS
                and row.slug not in expected_slugs
            ]

            if unexpected_products:
                print("\nUnexpected database products:")
                for row in unexpected_products:
                    print(f"- {row.slug}")

                raise RuntimeError(
                    "Safety check failed: unexpected products "
                    "exist. Nothing was created."
                )

            expected_count = (
                len(EXISTING_PRODUCT_IDS)
                + len(already_created)
            )

            if len(rows) != expected_count:
                raise RuntimeError(
                    "Safety check failed: product count does "
                    "not match the original six plus seeded "
                    "products. Nothing was created."
                )

            pending = [
                item for item in PRODUCTS
                if item["slug"] not in already_created
            ]

            print("\nHOMEPAGE CAMPAIGN PRODUCT CHECK")
            print("-" * 55)
            print("Existing products preserved: 6")
            print(f"Campaign products already created: {len(already_created)}")
            print(f"Campaign products remaining: {len(pending)}")
            print(f"Expected final database total: 22")
            print("-" * 55)

            for index, item in enumerate(PRODUCTS, start=1):
                status = (
                    "ALREADY EXISTS"
                    if item["slug"] in already_created
                    else "WILL CREATE"
                )

                print(
                    f"{index:02d}. [{status}] "
                    f"{item['name']} - NGN {item['price']:,}"
                )

            if DRY_RUN:
                print("\nDRY RUN ONLY. No products were created.")
                print("Review the list before enabling creation.")
                return

            print("\nCreating missing campaign products...\n")

            for item in pending:
                index = PRODUCTS.index(item) + 1

                await create_product(
                    payload=build_payload(item, index),
                    db=db,
                )

                print(f"Created: {item['name']}")

            final_count = len(
                (
                    await db.scalars(
                        select(Product.id)
                    )
                ).all()
            )

            print("\nCreation finished.")
            print(f"Final database product count: {final_count}")

            if final_count != 22:
                print(
                    "WARNING: Expected 22 total database records."
                )

    finally:
        await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())
