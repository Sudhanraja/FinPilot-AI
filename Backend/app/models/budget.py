"""
FinPilot AI – Budget model.

SQLAlchemy 2.x ORM model representing a user's spending limit for a given
category and month (e.g. "Food", limit 8000, "2026-06"). Maps to the
`budget` table and links back to the owning user.

This module defines schema only — no CRUD, schemas, or routers.
"""

from datetime import datetime

from sqlalchemy import DateTime, Float, ForeignKey, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Budget(Base):
    """Represents one budget (spending limit) belonging to a user."""

    __tablename__ = "budget"

    # Primary key — auto-incrementing, indexed unique identifier.
    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        autoincrement=True,
        index=True,
    )

    # Owning user — foreign key to users.id; every budget must have an owner.
    user_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("users.id"),
        nullable=False,
        index=True,
    )

    # Budget category (e.g. "Food", "Rent", "Transport"). Required.
    category: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
    )

    # The spending limit for this category/month. Required.
    limit_amount: Mapped[float] = mapped_column(
        Float,
        nullable=False,
    )

    # The month this budget applies to (e.g. "2026-06" or "June 2026"). Required.
    month: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
    )

    # Creation timestamp — set by the database on insert.
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    # Last-updated timestamp — refreshed by the database on every update.
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    # Relationship — the user who owns this budget entry.
    # Pairs with `User.budgets` (back_populates) on the User model.
    user = relationship("User", back_populates="budgets")

    def __repr__(self) -> str:
        """Concise representation for logs and debugging."""
        return (
            f"<Budget id={self.id} user_id={self.user_id} "
            f"category={self.category!r} month={self.month!r}>"
        )
