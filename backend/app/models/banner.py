
import uuid
from datetime import datetime

from sqlalchemy import (
    Boolean,
    DateTime,
    Integer,
    String,
    Text,
    Uuid,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


class Banner(Base):
    __tablename__ = "banners"

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )

    title: Mapped[str | None] = mapped_column(
        String(200),
        nullable=True,
    )

    subtitle: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    image_url: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    storage_path: Mapped[str | None] = mapped_column(
        String(500),
        nullable=True,
    )

    mobile_image_url: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    mobile_storage_path: Mapped[str | None] = mapped_column(
        String(500),
        nullable=True,
    )

    button_text: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True,
    )

    button_link: Mapped[str | None] = mapped_column(
        String(500),
        nullable=True,
    )

    section: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        index=True,
    )

    sort_order: Mapped[int] = mapped_column(
        Integer,
        default=0,
        nullable=False,
    )

    is_active: Mapped[bool] = mapped_column(
        Boolean,
        default=True,
        nullable=False,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    products: Mapped[list["BannerProduct"]] = relationship(
        back_populates="banner",
        cascade="all, delete-orphan",
        order_by="BannerProduct.sort_order",
    )
