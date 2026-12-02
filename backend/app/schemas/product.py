
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator


# =========================================================
# PRODUCT CREATE SCHEMAS
# =========================================================

class ProductImageCreate(BaseModel):
    image_url: str = Field(min_length=1)
    storage_path: str | None = None
    alt_text: str | None = None
    is_primary: bool = False
    sort_order: int = Field(default=0, ge=0)


class ProductOptionValueCreate(BaseModel):
    value: str = Field(min_length=1, max_length=100)
    images: list[ProductImageCreate] = Field(default_factory=list)


class ProductOptionCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    is_image_option: bool = False
    values: list[ProductOptionValueCreate] = Field(min_length=1)

    @model_validator(mode="before")
    @classmethod
    def accept_legacy_string_values(cls, data):
        if not isinstance(data, dict):
            return data

        data = data.copy()
        values = data.get("values", [])

        if isinstance(values, list):
            data["values"] = [
                {"value": value} if isinstance(value, str) else value
                for value in values
            ]

        return data


class ProductVariantCreate(BaseModel):
    sku: str = Field(min_length=1, max_length=100)
    price: Decimal = Field(ge=0)
    compare_at_price: Decimal | None = Field(default=None, ge=0)
    stock_quantity: int = Field(default=0, ge=0)
    is_active: bool = True
    option_values: dict[str, str] = Field(default_factory=dict)


class ProductCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    slug: str = Field(min_length=1, max_length=220)
    short_description: str | None = Field(default=None, max_length=300)
    description: str | None = None
    category_id: UUID | None = None
    is_active: bool = True

    images: list[ProductImageCreate] = Field(default_factory=list)
    options: list[ProductOptionCreate] = Field(default_factory=list)
    variants: list[ProductVariantCreate] = Field(min_length=1)

    # Homepage campaign and product-section assignments.
    banner_ids: list[UUID] = Field(default_factory=list)

    @model_validator(mode="after")
    def validate_product_configuration(self):
        option_names = [
            option.name.strip().casefold()
            for option in self.options
        ]

        if any(not name for name in option_names):
            raise ValueError("Product option names cannot be empty.")

        if len(option_names) != len(set(option_names)):
            raise ValueError("Product option names must be unique.")

        image_options = [
            option
            for option in self.options
            if option.is_image_option
        ]

        if len(image_options) > 1:
            raise ValueError(
                "Only one product option can control the image gallery."
            )

        for option in self.options:
            value_names = [
                item.value.strip().casefold()
                for item in option.values
            ]

            if any(not value for value in value_names):
                raise ValueError(
                    f"Option '{option.name}' contains an empty value."
                )

            if len(value_names) != len(set(value_names)):
                raise ValueError(
                    f"Option '{option.name}' contains duplicate values."
                )

            if (
                not option.is_image_option
                and any(item.images for item in option.values)
            ):
                raise ValueError(
                    "Only the image option can contain option-value images."
                )

            for item in option.values:
                primary_count = sum(
                    image.is_primary for image in item.images
                )

                if primary_count > 1:
                    raise ValueError(
                        f"Option value '{item.value}' can have "
                        "only one primary image."
                    )

        if not self.options:
            if len(self.variants) != 1:
                raise ValueError(
                    "A product without options must have exactly one variant."
                )

            if self.variants[0].option_values:
                raise ValueError(
                    "A simple product cannot have variant option selections."
                )

        else:
            expected_options = set(option_names)

            for variant in self.variants:
                supplied_options = {
                    name.strip().casefold()
                    for name in variant.option_values
                }

                if supplied_options != expected_options:
                    raise ValueError(
                        "Every variant must select exactly one value "
                        "for each product option."
                    )

        return self


# =========================================================
# PRODUCT UPDATE SCHEMAS
# =========================================================

class ProductImageUpdate(BaseModel):
    id: UUID | None = None
    image_url: str = Field(min_length=1)
    storage_path: str | None = None
    alt_text: str | None = None
    is_primary: bool = False
    sort_order: int = Field(default=0, ge=0)


class ProductOptionValueUpdate(BaseModel):
    id: UUID | None = None
    value: str = Field(min_length=1, max_length=100)
    images: list[ProductImageUpdate] = Field(default_factory=list)


class ProductOptionUpdate(BaseModel):
    id: UUID | None = None
    name: str = Field(min_length=1, max_length=100)
    is_image_option: bool = False
    values: list[ProductOptionValueUpdate] = Field(min_length=1)


class ProductVariantUpdate(BaseModel):
    id: UUID | None = None
    sku: str = Field(min_length=1, max_length=100)
    price: Decimal = Field(ge=0)
    compare_at_price: Decimal | None = Field(default=None, ge=0)
    stock_quantity: int = Field(default=0, ge=0)
    is_active: bool = True
    option_values: dict[str, str] = Field(default_factory=dict)


class ProductUpdate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    slug: str = Field(min_length=1, max_length=220)
    short_description: str | None = Field(default=None, max_length=300)
    description: str | None
    category_id: UUID | None
    is_active: bool

    images: list[ProductImageUpdate]
    options: list[ProductOptionUpdate]
    variants: list[ProductVariantUpdate] = Field(min_length=1)

    # None means preserve existing assignments.
    # An empty list means intentionally clear all assignments.
    banner_ids: list[UUID] | None = None

    @model_validator(mode="after")
    def validate_product_configuration(self):
        ProductCreate.model_validate({
            "name": self.name,
            "slug": self.slug,
            "short_description": self.short_description,
            "description": self.description,
            "category_id": self.category_id,
            "is_active": self.is_active,
            "images": [
                image.model_dump(exclude={"id"})
                for image in self.images
            ],
            "options": [
                {
                    "name": option.name,
                    "is_image_option": option.is_image_option,
                    "values": [
                        {
                            "value": item.value,
                            "images": [
                                image.model_dump(exclude={"id"})
                                for image in item.images
                            ],
                        }
                        for item in option.values
                    ],
                }
                for option in self.options
            ],
            "variants": [
                {
                    "sku": variant.sku,
                    "price": variant.price,
                    "compare_at_price": variant.compare_at_price,
                    "stock_quantity": variant.stock_quantity,
                    "is_active": variant.is_active,
                    "option_values": variant.option_values,
                }
                for variant in self.variants
            ],
        })

        if self.banner_ids is not None:
            if len(self.banner_ids) != len(set(self.banner_ids)):
                raise ValueError("Duplicate banner assignments are not allowed.")

        return self


# =========================================================
# PRODUCT RESPONSE SCHEMAS
# =========================================================

class ProductImageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    image_url: str
    storage_path: str | None
    alt_text: str | None
    is_primary: bool
    sort_order: int


class ProductCreateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    slug: str
    short_description: str | None
    description: str | None
    is_active: bool


class ProductVariantResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    sku: str
    price: Decimal
    compare_at_price: Decimal | None
    stock_quantity: int
    is_active: bool


class ProductAdminResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    slug: str
    short_description: str | None
    description: str | None
    category_id: UUID | None
    is_active: bool
    images: list[ProductImageResponse]
    variants: list[ProductVariantResponse]


class ProductOptionValueResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    value: str
    images: list[ProductImageResponse] = Field(default_factory=list)


class ProductOptionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    is_image_option: bool
    values: list[ProductOptionValueResponse]


class ProductVariantOptionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    option_id: UUID
    option_value_id: UUID
    option_value: ProductOptionValueResponse


class ProductVariantDetailResponse(ProductVariantResponse):
    option_selections: list[ProductVariantOptionResponse]


class ProductDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    slug: str
    short_description: str | None
    description: str | None
    category_id: UUID | None
    is_active: bool
    images: list[ProductImageResponse]
    options: list[ProductOptionResponse]
    variants: list[ProductVariantDetailResponse]


class PublicProductResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    orders_count: int
    id: UUID
    name: str
    slug: str
    category_id: UUID | None
    short_description: str | None
    description: str | None
    images: list[ProductImageResponse]
    variants: list[ProductVariantResponse]
