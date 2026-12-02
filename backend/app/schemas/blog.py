
from datetime import datetime
from typing import Any
from uuid import UUID

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_validator,
    model_validator,
)


class BlogPostCreate(BaseModel):
    title: str = Field(min_length=1, max_length=250)
    slug: str = Field(min_length=1, max_length=300)

    excerpt: str | None = None
    content: dict[str, Any] = Field(default_factory=dict)

    cover_image_url: str | None = None
    cover_image_storage_path: str | None = Field(
        default=None,
        max_length=500,
    )
    cover_image_alt: str | None = Field(
        default=None,
        max_length=300,
    )

    category: str | None = Field(default=None, max_length=100)
    tags: list[str] = Field(default_factory=list)

    author_name: str = Field(
        default="Everything Hair & Co.",
        min_length=1,
        max_length=150,
    )

    status: str = "draft"

    seo_title: str | None = Field(default=None, max_length=200)
    meta_description: str | None = Field(default=None, max_length=320)
    canonical_url: str | None = Field(default=None, max_length=1000)

    @field_validator(
        "title",
        "slug",
        "excerpt",
        "cover_image_url",
        "cover_image_storage_path",
        "cover_image_alt",
        "category",
        "author_name",
        "seo_title",
        "meta_description",
        "canonical_url",
    )
    @classmethod
    def clean_string_fields(cls, value):
        if value is None:
            return None

        value = value.strip()

        return value or None

    @field_validator("tags")
    @classmethod
    def clean_tags(cls, value):
        cleaned = [tag.strip() for tag in value if tag.strip()]

        if len(cleaned) != len(set(tag.lower() for tag in cleaned)):
            raise ValueError("Duplicate tags are not allowed.")

        return cleaned

    @field_validator("status")
    @classmethod
    def validate_status(cls, value):
        if value not in {"draft", "published"}:
            raise ValueError("Status must be draft or published.")

        return value

    @model_validator(mode="after")
    def validate_required_fields(self):
        if not self.title:
            raise ValueError("Title cannot be empty.")

        if not self.slug:
            raise ValueError("Slug cannot be empty.")

        if not self.author_name:
            raise ValueError("Author name cannot be empty.")

        return self


class BlogPostUpdate(BaseModel):
    title: str | None = Field(default=None, max_length=250)
    slug: str | None = Field(default=None, max_length=300)

    excerpt: str | None = None
    content: dict[str, Any] | None = None

    cover_image_url: str | None = None
    cover_image_storage_path: str | None = Field(
        default=None,
        max_length=500,
    )
    cover_image_alt: str | None = Field(
        default=None,
        max_length=300,
    )

    category: str | None = Field(default=None, max_length=100)
    tags: list[str] | None = None

    author_name: str | None = Field(default=None, max_length=150)
    status: str | None = None

    seo_title: str | None = Field(default=None, max_length=200)
    meta_description: str | None = Field(default=None, max_length=320)
    canonical_url: str | None = Field(default=None, max_length=1000)

    @field_validator(
        "title",
        "slug",
        "excerpt",
        "cover_image_url",
        "cover_image_storage_path",
        "cover_image_alt",
        "category",
        "author_name",
        "seo_title",
        "meta_description",
        "canonical_url",
    )
    @classmethod
    def clean_string_fields(cls, value):
        if value is None:
            return None

        value = value.strip()

        return value or None

    @field_validator("tags")
    @classmethod
    def clean_tags(cls, value):
        if value is None:
            return None

        cleaned = [tag.strip() for tag in value if tag.strip()]

        if len(cleaned) != len(set(tag.lower() for tag in cleaned)):
            raise ValueError("Duplicate tags are not allowed.")

        return cleaned

    @field_validator("status")
    @classmethod
    def validate_status(cls, value):
        if value is not None and value not in {"draft", "published"}:
            raise ValueError("Status must be draft or published.")

        return value

    @model_validator(mode="after")
    def validate_non_empty_fields(self):
        for field_name in ("title", "slug", "author_name"):
            if field_name in self.model_fields_set:
                if not getattr(self, field_name):
                    raise ValueError(
                        f"{field_name.replace('_', ' ').title()} "
                        "cannot be empty."
                    )

        return self


class BlogPostResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    title: str
    slug: str

    excerpt: str | None
    content: dict[str, Any]

    cover_image_url: str | None
    cover_image_storage_path: str | None
    cover_image_alt: str | None

    category: str | None
    tags: list[str]

    author_name: str
    status: str
    published_at: datetime | None

    seo_title: str | None
    meta_description: str | None
    canonical_url: str | None

    created_at: datetime
    updated_at: datetime
