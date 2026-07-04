"""
FinPilot AI – User model.

SQLAlchemy 2.x ORM model representing an application user. Maps to the
`users` table and stores account, contact, and security information.

Only password *hashes* are stored here — never plaintext passwords.
This module defines schema only; authentication and business logic
live elsewhere (app/auth, app/services).
"""

from datetime import datetime

from sqlalchemy import Boolean, DateTime, Float, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class User(Base):
    """Represents a registered FinPilot AI user."""

    __tablename__ = "users"

    # Primary key — auto-incrementing, indexed unique identifier.
    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        autoincrement=True,
        index=True,
    )

    # User's full display name (required).
    full_name: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
    )

    # Login email — required, unique, and indexed for fast lookups.
    email: Mapped[str] = mapped_column(
        String(150),
        nullable=False,
        unique=True,
        index=True,
    )

    # Contact phone number — required and unique per account.
    phone: Mapped[str] = mapped_column(
        String(15),
        nullable=False,
        unique=True,
    )

    # Hashed password (e.g. bcrypt). Plaintext is never stored.
    password_hash: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
    )

    # Profile picture, stored as a base64 data URL (e.g. "data:image/png;base64,...").
    # Nullable — users without an uploaded picture fall back to an initial avatar.
    avatar_url: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    # Occupation collected at registration (e.g. "student", "salaried").
    # Nullable so pre-existing accounts (created before this column) remain valid.
    occupation: Mapped[str | None] = mapped_column(
        String(50),
        nullable=True,
    )

    # Self-reported monthly income collected at registration. Nullable for the
    # same backward-compatibility reason.
    monthly_income: Mapped[float | None] = mapped_column(
        Float,
        nullable=True,
    )

    # Soft-enable flag; inactive users are denied access without deletion.
    is_active: Mapped[bool] = mapped_column(
        Boolean,
        default=True,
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

    # Relationship — all income entries belonging to this user.
    # cascade="all, delete-orphan" deletes a user's income rows when the
    # user is deleted or an income is detached from the user.
    incomes = relationship(
        "Income",
        back_populates="user",
        cascade="all, delete-orphan",
    )

    # Relationship — all expense entries belonging to this user.
    # cascade="all, delete-orphan" deletes a user's expense rows when the
    # user is deleted or an expense is detached from the user.
    expenses = relationship(
        "Expense",
        back_populates="user",
        cascade="all, delete-orphan",
    )

    # Relationship — all budget entries belonging to this user.
    # cascade="all, delete-orphan" deletes a user's budget rows when the
    # user is deleted or a budget is detached from the user.
    budgets = relationship(
        "Budget",
        back_populates="user",
        cascade="all, delete-orphan",
    )
    goals = relationship(
    "Goal",
    back_populates="user",
    cascade="all, delete-orphan"
    )

    def __repr__(self) -> str:
        """Concise, safe representation (excludes sensitive fields)."""
        return f"<User id={self.id} email={self.email!r}>"
