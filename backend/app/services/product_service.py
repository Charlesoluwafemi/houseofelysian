
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.category import Category
from app.models.banner import Banner
from app.models.banner_product import BannerProduct
from app.models.order_item import OrderItem
from app.models.product import (
    Product,
    ProductImage,
    ProductOption,
    ProductOptionValue,
    ProductOptionValueImage,
    ProductVariant,
    ProductVariantOption,
)
from app.schemas.product import (
    ProductCreate,
    ProductCreateResponse,
    ProductUpdate,
)


async def _sync_product_banner_assignments(
    product: Product,
    banner_ids: list[UUID],
    db: AsyncSession,
) -> None:
    if len(banner_ids) != len(set(banner_ids)):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Duplicate banner assignments are not allowed.",
        )

    if banner_ids and not product.is_active:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Only active products can be assigned to homepage sections.",
        )

    # Lock target banners so concurrent assignments cannot exceed four.
    if banner_ids:
        result = await db.execute(
            select(Banner)
            .where(Banner.id.in_(banner_ids))
            .order_by(Banner.id)
            .with_for_update()
        )
        banners = result.scalars().all()

        banners_by_id = {banner.id: banner for banner in banners}

        if len(banners_by_id) != len(banner_ids):
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="One or more selected homepage sections do not exist.",
            )

        for banner_id in banner_ids:
            banner = banners_by_id[banner_id]

            if banner.section not in {"campaign", "product_section"}:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail=(
                        f"'{banner.title}' does not support product assignments."
                    ),
                )
    else:
        banners_by_id = {}

    # Load only assignments belonging to this product.
    existing_assignments = (
        await db.scalars(
            select(BannerProduct).where(
                BannerProduct.product_id == product.id
            )
        )
    ).all()

    existing_by_banner = {
        assignment.banner_id: assignment
        for assignment in existing_assignments
    }

    # Validate every requested addition before changing any assignments.
    next_sort_orders = {}

    for banner_id in banner_ids:
        if banner_id in existing_by_banner:
            continue

        banner = banners_by_id[banner_id]

        assigned_count = await db.scalar(
            select(func.count(BannerProduct.id)).where(
                BannerProduct.banner_id == banner_id,
                BannerProduct.product_id != product.id,
            )
        )

        if assigned_count >= 4:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=(
                    f"'{banner.title}' already has four products. "
                    "Remove a product from that section before adding another."
                ),
            )

        maximum_sort_order = await db.scalar(
            select(func.max(BannerProduct.sort_order)).where(
                BannerProduct.banner_id == banner_id
            )
        )

        next_sort_orders[banner_id] = (
            maximum_sort_order + 1
            if maximum_sort_order is not None
            else 0
        )

    requested_banner_ids = set(banner_ids)

    # Remove only this product's assignments that were deselected.
    for assignment in existing_assignments:
        if assignment.banner_id not in requested_banner_ids:
            await db.delete(assignment)

    # Add newly selected assignments without disturbing existing products.
    for banner_id in banner_ids:
        if banner_id in existing_by_banner:
            continue

        db.add(
            BannerProduct(
                banner_id=banner_id,
                product_id=product.id,
                sort_order=next_sort_orders[banner_id],
            )
        )

    await db.flush()


async def create_product(
    payload: ProductCreate,
    db: AsyncSession,
) -> ProductCreateResponse:
    try:
        product_name = payload.name.strip()
        product_slug = payload.slug.strip().lower()

        if not product_name or not product_slug:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Product name and slug cannot be empty.",
            )

        existing_slug = await db.scalar(
            select(Product.id).where(
                func.lower(Product.slug) == product_slug
            )
        )

        if existing_slug:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="A product with this slug already exists.",
            )

        if payload.category_id is not None:
            category = await db.scalar(
                select(Category).where(
                    Category.id == payload.category_id,
                    Category.is_active.is_(True),
                )
            )

            if category is None:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="The selected category does not exist or is inactive.",
                )

        primary_images = [
            image for image in payload.images if image.is_primary
        ]

        if len(primary_images) > 1:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="A product can have only one primary image.",
            )

        option_definitions = {}
        normalized_option_names = set()

        for option_data in payload.options:
            option_name = option_data.name.strip()
            normalized_name = option_name.casefold()

            if not option_name:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail="Product option names cannot be empty.",
                )

            if normalized_name in normalized_option_names:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail="Product option names must be unique.",
                )

            normalized_option_names.add(normalized_name)

            values_by_key = {}

            for value_data in option_data.values:
                value = value_data.value.strip()
                normalized_value = value.casefold()

                if not value:
                    raise HTTPException(
                        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                        detail=f"Option '{option_name}' contains an empty value.",
                    )

                if normalized_value in values_by_key:
                    raise HTTPException(
                        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                        detail=f"Option '{option_name}' contains duplicate values.",
                    )

                values_by_key[normalized_value] = {
                    "value": value,
                    "images": value_data.images,
                }

            option_definitions[normalized_name] = {
                "name": option_name,
                "is_image_option": option_data.is_image_option,
                "values": values_by_key,
            }

        normalized_skus = set()
        variant_combinations = set()

        for variant_data in payload.variants:
            sku = variant_data.sku.strip()
            normalized_sku = sku.casefold()

            if not sku:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail="Variant SKUs cannot be empty.",
                )

            if normalized_sku in normalized_skus:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail=f"Duplicate SKU in this product: {sku}.",
                )

            normalized_skus.add(normalized_sku)

            supplied_options = {
                name.strip().casefold(): value.strip()
                for name, value in variant_data.option_values.items()
            }

            if set(supplied_options) != set(option_definitions):
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail=f"Variant '{sku}' must select a value for every product option.",
                )

            combination = []

            for option_name, selected_value in supplied_options.items():
                allowed_values = option_definitions[option_name]["values"]

                if selected_value.casefold() not in allowed_values:
                    raise HTTPException(
                        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                        detail=(
                            f"'{selected_value}' is not a valid value "
                            f"for option '{option_definitions[option_name]['name']}'."
                        ),
                    )

                combination.append(
                    (option_name, selected_value.casefold())
                )

            combination_key = tuple(sorted(combination))

            if combination_key in variant_combinations:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Duplicate variant combination detected.",
                )

            variant_combinations.add(combination_key)

        existing_skus = set(
            (
                await db.scalars(
                    select(func.lower(ProductVariant.sku)).where(
                        func.lower(ProductVariant.sku).in_(normalized_skus)
                    )
                )
            ).all()
        )

        duplicate_skus = normalized_skus.intersection(existing_skus)

        if duplicate_skus:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"SKU already exists: {', '.join(sorted(duplicate_skus))}.",
            )

        product = Product(
            name=product_name,
            slug=product_slug,
            short_description=payload.short_description,
            description=payload.description,
            category_id=payload.category_id,
            is_active=payload.is_active,
        )

        db.add(product)
        await db.flush()

        for image_data in payload.images:
            image_url = image_data.image_url.strip()

            if not image_url:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail="Image URLs cannot be empty.",
                )

            db.add(
                ProductImage(
                    product_id=product.id,
                    image_url=image_url,
                    storage_path=image_data.storage_path,
                    alt_text=image_data.alt_text,
                    is_primary=image_data.is_primary,
                    sort_order=image_data.sort_order,
                )
            )

        option_lookup = {}

        for normalized_name, definition in option_definitions.items():
            option = ProductOption(
                product_id=product.id,
                name=definition["name"],
                is_image_option=definition["is_image_option"],
            )

            db.add(option)
            await db.flush()

            option_lookup[normalized_name] = {
                "option": option,
                "values": {},
            }

            for normalized_value, value_definition in definition["values"].items():
                option_value = ProductOptionValue(
                    option_id=option.id,
                    value=value_definition["value"],
                )

                db.add(option_value)
                await db.flush()

                for image_data in value_definition["images"]:
                    image_url = image_data.image_url.strip()

                    if not image_url:
                        raise HTTPException(
                            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                            detail=(
                                f"An image URL for option value "
                                f"'{value_definition['value']}' cannot be empty."
                            ),
                        )

                    db.add(
                        ProductOptionValueImage(
                            option_value_id=option_value.id,
                            image_url=image_url,
                            storage_path=image_data.storage_path,
                            alt_text=image_data.alt_text,
                            is_primary=image_data.is_primary,
                            sort_order=image_data.sort_order,
                        )
                    )

                option_lookup[normalized_name]["values"][
                    normalized_value
                ] = option_value

        for variant_data in payload.variants:
            variant = ProductVariant(
                product_id=product.id,
                sku=variant_data.sku.strip(),
                price=variant_data.price,
                compare_at_price=variant_data.compare_at_price,
                stock_quantity=variant_data.stock_quantity,
                is_active=variant_data.is_active,
            )

            db.add(variant)
            await db.flush()

            for raw_name, raw_value in variant_data.option_values.items():
                normalized_name = raw_name.strip().casefold()
                normalized_value = raw_value.strip().casefold()

                option_entry = option_lookup[normalized_name]
                option = option_entry["option"]
                option_value = option_entry["values"][normalized_value]

                db.add(
                    ProductVariantOption(
                        variant_id=variant.id,
                        option_id=option.id,
                        option_value_id=option_value.id,
                    )
                )

        await db.flush()

        await _sync_product_banner_assignments(
            product,
            payload.banner_ids,
            db,
        )

        response = ProductCreateResponse.model_validate(product)

        await db.commit()

        return response

    except IntegrityError as exc:
        await db.rollback()

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A product with conflicting data already exists.",
        ) from exc

    except Exception:
        await db.rollback()
        raise


async def update_product(
    product_id: UUID,
    payload: ProductUpdate,
    db: AsyncSession,
):
    try:
        query = (
            select(Product)
            .options(
                selectinload(Product.images),
                selectinload(Product.options)
                .selectinload(ProductOption.values)
                .selectinload(ProductOptionValue.images),
                selectinload(Product.variants)
                .selectinload(ProductVariant.option_selections),
            )
            .where(Product.id == product_id)
            .with_for_update()
        )

        result = await db.execute(query)
        product = result.scalar_one_or_none()

        if product is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Product not found.",
            )

        product_name = payload.name.strip()
        product_slug = payload.slug.strip().lower()

        if not product_name or not product_slug:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Product name and slug cannot be empty.",
            )

        duplicate_slug = await db.scalar(
            select(Product.id).where(
                func.lower(Product.slug) == product_slug,
                Product.id != product_id,
            )
        )

        if duplicate_slug:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Another product already uses this slug.",
            )

        if payload.category_id is not None:
            category = await db.scalar(
                select(Category).where(
                    Category.id == payload.category_id,
                    Category.is_active.is_(True),
                )
            )

            if category is None:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="The selected category does not exist or is inactive.",
                )

        # Validate primary product images.
        if sum(image.is_primary for image in payload.images) > 1:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="A product can have only one primary image.",
            )

        # Validate image IDs and synchronize general product images.
        existing_images = {image.id: image for image in product.images}
        supplied_image_ids = [
            image.id for image in payload.images if image.id is not None
        ]

        if len(supplied_image_ids) != len(set(supplied_image_ids)):
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Duplicate product image IDs were supplied.",
            )

        if not set(supplied_image_ids).issubset(existing_images):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="One or more product images do not belong to this product.",
            )

        retained_image_ids = set(supplied_image_ids)

        for image in product.images:
            if image.id not in retained_image_ids:
                await db.delete(image)

        for image_data in payload.images:
            image_url = image_data.image_url.strip()

            if not image_url:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail="Image URLs cannot be empty.",
                )

            image = (
                existing_images.get(image_data.id)
                if image_data.id is not None
                else None
            )

            if image is None:
                image = ProductImage(product_id=product.id)
                db.add(image)

            image.image_url = image_url
            image.storage_path = image_data.storage_path
            image.alt_text = image_data.alt_text
            image.is_primary = image_data.is_primary
            image.sort_order = image_data.sort_order

        # Prepare existing options and variants.
        existing_options = {
            option.id: option for option in product.options
        }

        existing_variants = {
            variant.id: variant for variant in product.variants
        }

        # Validate option IDs and value IDs.
        supplied_option_ids = [
            option.id for option in payload.options if option.id is not None
        ]

        if len(supplied_option_ids) != len(set(supplied_option_ids)):
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Duplicate product option IDs were supplied.",
            )

        if not set(supplied_option_ids).issubset(existing_options):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="One or more options do not belong to this product.",
            )

        option_lookup = {}
        retained_option_ids = set()
        normalized_option_names = set()
        image_option_count = 0

        for option_data in payload.options:
            option_name = option_data.name.strip()
            normalized_name = option_name.casefold()

            if not option_name:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail="Product option names cannot be empty.",
                )

            if normalized_name in normalized_option_names:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail="Product option names must be unique.",
                )

            normalized_option_names.add(normalized_name)

            if option_data.is_image_option:
                image_option_count += 1

            option = (
                existing_options.get(option_data.id)
                if option_data.id is not None
                else None
            )

            if option is None:
                option = ProductOption(product_id=product.id)
                db.add(option)
                await db.flush()

            option.name = option_name
            option.is_image_option = option_data.is_image_option

            retained_option_ids.add(option.id)

            existing_values = {
                value.id: value for value in option.values
            }

            supplied_value_ids = [
                value.id
                for value in option_data.values
                if value.id is not None
            ]

            if len(supplied_value_ids) != len(set(supplied_value_ids)):
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail=f"Duplicate values were supplied for option '{option_name}'.",
                )

            if not set(supplied_value_ids).issubset(existing_values):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"One or more values do not belong to option '{option_name}'.",
                )

            value_lookup = {}
            normalized_values = set()

            for value_data in option_data.values:
                value_text = value_data.value.strip()
                normalized_value = value_text.casefold()

                if not value_text:
                    raise HTTPException(
                        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                        detail=f"Option '{option_name}' contains an empty value.",
                    )

                if normalized_value in normalized_values:
                    raise HTTPException(
                        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                        detail=f"Option '{option_name}' contains duplicate values.",
                    )

                normalized_values.add(normalized_value)

                value = (
                    existing_values.get(value_data.id)
                    if value_data.id is not None
                    else None
                )

                if value is None:
                    value = ProductOptionValue(option_id=option.id)
                    db.add(value)
                    await db.flush()

                value.value = value_text

                # Synchronize images belonging to this option value.
                existing_value_images = {
                    image.id: image for image in value.images
                }

                supplied_value_image_ids = [
                    image.id
                    for image in value_data.images
                    if image.id is not None
                ]

                if len(supplied_value_image_ids) != len(
                    set(supplied_value_image_ids)
                ):
                    raise HTTPException(
                        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                        detail=f"Duplicate image IDs for option value '{value_text}'.",
                    )

                if not set(supplied_value_image_ids).issubset(
                    existing_value_images
                ):
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail=f"An image does not belong to option value '{value_text}'.",
                    )

                if sum(
                    image.is_primary for image in value_data.images
                ) > 1:
                    raise HTTPException(
                        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                        detail=f"Option value '{value_text}' can have only one primary image.",
                    )

                retained_value_image_ids = set(
                    supplied_value_image_ids
                )

                for old_image in value.images:
                    if old_image.id not in retained_value_image_ids:
                        await db.delete(old_image)

                if not option.is_image_option and value_data.images:
                    raise HTTPException(
                        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                        detail=(
                            f"Only image options can contain images. "
                            f"Option '{option_name}' is not an image option."
                        ),
                    )

                for image_data in value_data.images:
                    image_url = image_data.image_url.strip()

                    if not image_url:
                        raise HTTPException(
                            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                            detail="Option image URLs cannot be empty.",
                        )

                    image = (
                        existing_value_images.get(image_data.id)
                        if image_data.id is not None
                        else None
                    )

                    if image is None:
                        image = ProductOptionValueImage(
                            option_value_id=value.id
                        )
                        db.add(image)

                    image.image_url = image_url
                    image.storage_path = image_data.storage_path
                    image.alt_text = image_data.alt_text
                    image.is_primary = image_data.is_primary
                    image.sort_order = image_data.sort_order

                value_lookup[normalized_value] = value

            option_lookup[normalized_name] = {
                "option": option,
                "values": value_lookup,
                "existing_values": existing_values,
                "retained_value_ids": {
                    value.id for value in value_lookup.values()
                },
            }

        if image_option_count > 1:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="A product can have only one image option.",
            )

        # Validate variants and SKU combinations.
        supplied_variant_ids = [
            variant.id
            for variant in payload.variants
            if variant.id is not None
        ]

        if len(supplied_variant_ids) != len(set(supplied_variant_ids)):
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Duplicate variant IDs were supplied.",
            )

        if not set(supplied_variant_ids).issubset(existing_variants):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="One or more variants do not belong to this product.",
            )

        normalized_skus = set()
        combinations = set()

        for variant_data in payload.variants:
            sku = variant_data.sku.strip()
            normalized_sku = sku.casefold()

            if not sku:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail="Variant SKUs cannot be empty.",
                )

            if normalized_sku in normalized_skus:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail=f"Duplicate SKU in this product: {sku}.",
                )

            normalized_skus.add(normalized_sku)

            supplied_options = {
                name.strip().casefold(): value.strip()
                for name, value in variant_data.option_values.items()
            }

            if set(supplied_options) != set(option_lookup):
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail=f"Variant '{sku}' must select a value for every product option.",
                )

            combination = []

            for option_name, selected_value in supplied_options.items():
                option_entry = option_lookup[option_name]
                normalized_value = selected_value.casefold()

                if normalized_value not in option_entry["values"]:
                    raise HTTPException(
                        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                        detail=(
                            f"'{selected_value}' is not a valid value "
                            f"for option '{option_entry['option'].name}'."
                        ),
                    )

                combination.append(
                    (option_name, normalized_value)
                )

            combination_key = tuple(sorted(combination))

            if combination_key in combinations:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Duplicate variant combination detected.",
                )

            combinations.add(combination_key)

        # Check SKUs against other products.
        sku_query = select(func.lower(ProductVariant.sku)).where(
            func.lower(ProductVariant.sku).in_(normalized_skus),
            ProductVariant.product_id != product_id,
        )

        existing_other_skus = set(
            (await db.scalars(sku_query)).all()
        )

        duplicate_skus = normalized_skus.intersection(
            existing_other_skus
        )

        if duplicate_skus:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"SKU already exists: {', '.join(sorted(duplicate_skus))}.",
            )

        # Determine which existing variants are being removed.
        retained_variant_ids = set(supplied_variant_ids)

        removed_variant_ids = (
            set(existing_variants) - retained_variant_ids
        )

        # Never delete a variant referenced by an order.
        if removed_variant_ids:
            referenced_variant = await db.scalar(
                select(OrderItem.id)
                .where(
                    OrderItem.variant_id.in_(removed_variant_ids)
                )
                .limit(1)
            )

            if referenced_variant is not None:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail=(
                        "One or more variants cannot be removed because "
                        "they are referenced by existing orders. "
                        "You can deactivate them instead."
                    ),
                )

        # Remove variants that are no longer supplied.
        for variant_id in removed_variant_ids:
            await db.delete(existing_variants[variant_id])

        await db.flush()

        # Update existing variants and create new variants.
        for variant_data in payload.variants:
            variant = (
                existing_variants.get(variant_data.id)
                if variant_data.id is not None
                else None
            )

            if variant is None:
                variant = ProductVariant(product_id=product.id)
                db.add(variant)
                await db.flush()

            variant.sku = variant_data.sku.strip()
            variant.price = variant_data.price
            variant.compare_at_price = variant_data.compare_at_price
            variant.stock_quantity = variant_data.stock_quantity
            variant.is_active = variant_data.is_active

            selected_option_ids = set()
            existing_selections = {
                selection.option_id: selection
                for selection in variant.option_selections
            }

            for raw_name, raw_value in variant_data.option_values.items():
                normalized_name = raw_name.strip().casefold()
                normalized_value = raw_value.strip().casefold()

                option_entry = option_lookup[normalized_name]
                option = option_entry["option"]
                option_value = option_entry["values"][normalized_value]

                selected_option_ids.add(option.id)

                selection = existing_selections.get(option.id)

                if selection is None:
                    selection = ProductVariantOption(
                        variant_id=variant.id,
                        option_id=option.id,
                        option_value_id=option_value.id,
                    )
                    db.add(selection)
                else:
                    selection.option_value_id = option_value.id

            # Remove obsolete option selections.
            for option_id, selection in existing_selections.items():
                if option_id not in selected_option_ids:
                    await db.delete(selection)

        await db.flush()

        # Remove option values omitted from the update.
        for option_entry in option_lookup.values():
            for value_id, value in option_entry[
                "existing_values"
            ].items():
                if value_id not in option_entry["retained_value_ids"]:
                    await db.delete(value)

        # Remove options omitted from the update.
        for option_id, option in existing_options.items():
            if option_id not in retained_option_ids:
                await db.delete(option)

        # Update product fields.
        product.name = product_name
        product.slug = product_slug
        product.short_description = payload.short_description
        product.description = payload.description
        product.category_id = payload.category_id
        product.is_active = payload.is_active

        if payload.banner_ids is not None:
            await _sync_product_banner_assignments(
                product,
                payload.banner_ids,
                db,
            )

        await db.flush()
        await db.commit()

        return await get_product_by_id(product_id, db)

    except IntegrityError as exc:
        await db.rollback()

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                "The product update conflicts with existing data. "
                "Check duplicate option names, values, SKUs, or records "
                "referenced by orders."
            ),
        ) from exc

    except Exception:
        await db.rollback()
        raise



async def get_products(
    db: AsyncSession,
    skip: int = 0,
    limit: int = 20,
    search: str | None = None,
    is_active: bool | None = None,
    category_id: UUID | None = None,
):
    query = (
        select(Product)
        .options(
            selectinload(Product.images),
            selectinload(Product.variants),
        )
    )

    if search:
        search_term = f"%{search.strip()}%"
        query = query.where(
            Product.name.ilike(search_term)
            | Product.slug.ilike(search_term)
        )

    if is_active is not None:
        query = query.where(Product.is_active == is_active)

    if category_id is not None:
        query = query.where(Product.category_id == category_id)

    query = (
        query
        .order_by(Product.created_at.desc())
        .offset(skip)
        .limit(limit)
    )

    result = await db.execute(query)

    return result.scalars().all()


async def get_public_products(
    db: AsyncSession,
    skip: int = 0,
    limit: int = 20,
    search: str | None = None,
    category_id: UUID | None = None,
):
    query = (
        select(Product)
        .options(
            selectinload(Product.images),
            selectinload(
                Product.variants.and_(
                    ProductVariant.is_active.is_(True)
                )
            ),
        )
        .where(Product.is_active.is_(True))
    )

    if search:
        search_term = f"%{search.strip()}%"
        query = query.where(
            Product.name.ilike(search_term)
            | Product.slug.ilike(search_term)
        )

    if category_id is not None:
        query = query.where(Product.category_id == category_id)

    query = (
        query
        .order_by(Product.created_at.desc())
        .offset(skip)
        .limit(limit)
    )

    result = await db.execute(query)

    return result.scalars().all()

async def get_product_by_id(
    product_id: UUID,
    db: AsyncSession,
):
    query = (
        select(Product)
        .options(
            selectinload(Product.images),
            selectinload(Product.options)
            .selectinload(ProductOption.values)
            .selectinload(ProductOptionValue.images),
            selectinload(Product.variants)
            .selectinload(ProductVariant.option_selections)
            .selectinload(ProductVariantOption.option_value)
            .selectinload(ProductOptionValue.images),
        )
        .where(Product.id == product_id)
        .execution_options(populate_existing=True)
    )

    result = await db.execute(query)
    product = result.scalar_one_or_none()

    if product is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found.",
        )

    return product


async def get_public_product_by_slug(
    slug: str,
    db: AsyncSession,
):
    query = (
        select(Product)
        .options(
            selectinload(Product.images),
            selectinload(Product.options)
            .selectinload(ProductOption.values)
            .selectinload(ProductOptionValue.images),
            selectinload(Product.variants)
            .selectinload(ProductVariant.option_selections)
            .selectinload(ProductVariantOption.option_value)
            .selectinload(ProductOptionValue.images),
        )
        .where(
            Product.slug == slug,
            Product.is_active.is_(True),
        )
        .execution_options(populate_existing=True)
    )

    result = await db.execute(query)
    product = result.scalar_one_or_none()

    if product is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found.",
        )

    return product
