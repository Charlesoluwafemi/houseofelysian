
from datetime import datetime
from uuid import UUID

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    ValidationInfo,
    field_validator,
    model_validator,
)

from app.schemas.product import PublicProductResponse


PRODUCT_ASSIGNMENT_SECTIONS = {"campaign", "product_section"}
MAX_PRODUCTS_PER_SECTION = 4


class BannerCreate(BaseModel):
    title: str | None = Field(default=None, max_length=200)
    subtitle: str | None = None

    image_url: str = Field(min_length=1)
    storage_path: str | None = Field(default=None, max_length=500)

    mobile_image_url: str | None = None
    mobile_storage_path: str | None = Field(default=None, max_length=500)

    button_text: str | None = Field(default=None, max_length=100)
    button_link: str | None = Field(default=None, max_length=500)

    section: str = Field(min_length=1, max_length=50)
    sort_order: int = Field(default=0, ge=0)
    is_active: bool = True

    product_ids: list[UUID] = Field(default_factory=list)

    @field_validator(
        "title",
        "subtitle",
        "image_url",
        "storage_path",
        "mobile_image_url",
        "mobile_storage_path",
        "button_text",
        "button_link",
        "section",
    )
    @classmethod
    def clean_string_fields(cls, value, info: ValidationInfo):
        if value is None:
            return None

        value = value.strip()

        if not value:
            if info.field_name in {"image_url", "section"}:
                raise ValueError("This field cannot be empty.")
            return None

        return value

    @model_validator(mode="after")
    def validate_product_ids(self):
        if len(set(self.product_ids)) != len(self.product_ids):
            raise ValueError("Duplicate products are not allowed.")

        if self.section not in PRODUCT_ASSIGNMENT_SECTIONS:
            if self.product_ids:
                raise ValueError(
                    "Products can only be assigned to campaign or product sections."
                )
            return self

        if len(self.product_ids) > MAX_PRODUCTS_PER_SECTION:
            raise ValueError("A section cannot contain more than four products.")

        if self.is_active and len(self.product_ids) != MAX_PRODUCTS_PER_SECTION:
            raise ValueError(
                "An active campaign or product section must contain exactly four products."
            )

        return self


class BannerUpdate(BaseModel):
    title: str | None = Field(default=None, max_length=200)
    subtitle: str | None = None

    image_url: str | None = Field(default=None, min_length=1)
    storage_path: str | None = Field(default=None, max_length=500)

    mobile_image_url: str | None = None
    mobile_storage_path: str | None = Field(default=None, max_length=500)

    button_text: str | None = Field(default=None, max_length=100)
    button_link: str | None = Field(default=None, max_length=500)

    section: str | None = Field(default=None, min_length=1, max_length=50)
    sort_order: int | None = Field(default=None, ge=0)
    is_active: bool | None = None

    product_ids: list[UUID] | None = None

    @field_validator(
        "title",
        "subtitle",
        "image_url",
        "storage_path",
        "mobile_image_url",
        "mobile_storage_path",
        "button_text",
        "button_link",
        "section",
    )
    @classmethod
    def clean_string_fields(cls, value, info: ValidationInfo):
        if value is None:
            if info.field_name in {"image_url", "section"}:
                raise ValueError("This field cannot be null.")
            return None

        value = value.strip()

        if not value:
            if info.field_name in {"image_url", "section"}:
                raise ValueError("This field cannot be empty.")
            return None

        return value

    @field_validator("product_ids")
    @classmethod
    def validate_product_ids(cls, value):
        if value is None:
            return None

        if len(set(value)) != len(value):
            raise ValueError("Duplicate products are not allowed.")

        if len(value) > MAX_PRODUCTS_PER_SECTION:
            raise ValueError("A section cannot contain more than four products.")

        return value


class BannerResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    title: str | None
    subtitle: str | None

    image_url: str
    storage_path: str | None

    mobile_image_url: str | None
    mobile_storage_path: str | None

    button_text: str | None
    button_link: str | None

    section: str
    sort_order: int
    is_active: bool

    products: list[PublicProductResponse] = Field(default_factory=list)

    created_at: datetime
    updated_at: datetime

    @field_validator("products", mode="before")
    @classmethod
    def extract_assigned_products(cls, value):
        if not value:
            return []

        return [
            assignment.product
            if hasattr(assignment, "product")
            else assignment
            for assignment in value
        ]
