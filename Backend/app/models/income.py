"""
FinPilot AI – Income model.

SQLAlchemy 2.x ORM model representing a single income entry recorded by a
user (e.g. salary, freelance payment, interest). Maps to the `income`
table and links back to the owning user.

This module defines schema only — no CRUD, schemas, or routers.
"""

from datetime import date, datetime

from sqlalchemy import Date, DateTime, Float, ForeignKey, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Income(Base):
    """Represents one income record belonging to a user."""

    __tablename__ = "income"

    # Primary key — auto-incrementing, indexed unique identifier.
    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        autoincrement=True,
        index=True,
    )

    # Owning user — foreign key to users.id; every income must have an owner.
    user_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("users.id"),
        nullable=False,
        index=True,
    )

    # Where the income came from (e.g. "Salary", "Freelance"). Required.
    source: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
    )

    # Optional free-text note describing the income entry.
    description: Mapped[str | None] = mapped_column(
        String(255),
        nullable=True,
    )

    # Monetary amount received. Required.
    amount: Mapped[float] = mapped_column(
        Float,
        nullable=False,
    )

    # Calendar date the income was received. Required.
    received_date: Mapped[date] = mapped_column(
        Date,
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

    # Relationship — the user who owns this income entry.
    # Pairs with `User.incomes` (back_populates) defined on the User model.
    user = relationship("User", back_populates="incomes")

    def __repr__(self) -> str:
        """Concise representation for logs and debugging."""
        return f"<Income id={self.id} user_id={self.user_id} amount={self.amount}>"
