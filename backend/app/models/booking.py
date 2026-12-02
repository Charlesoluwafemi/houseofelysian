
import uuid
from datetime import date, datetime

from sqlalchemy import Date, DateTime, String, Text, Uuid, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class Booking(Base):
    __tablename__ = "revamp_bookings"

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )

    customer_name: Mapped[str] = mapped_column(
        String(150),
        nullable=False,
    )

    whatsapp_phone: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
    )

    service_type: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
    )

    preferred_date: Mapped[date] = mapped_column(
        Date,
        nullable=False,
        index=True,
    )

    wig_length_condition: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    status: Mapped[str] = mapped_column(
        String(20),
        default="pending",
        server_default="pending",
        nullable=False,
        index=True,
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
