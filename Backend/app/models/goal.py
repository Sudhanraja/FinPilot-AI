"""
FinPilot AI – Goal model.

SQLAlchemy 2.x ORM model representing a user's financial/savings goal
(e.g. "Emergency Fund", target 100000, saved 35000). Maps to the `goals`
table and links back to the owning user.

This module defines schema only — no CRUD, schemas, or routers.
"""

from datetime import date, datetime

from sqlalchemy import Date, DateTime, Float, ForeignKey, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Goal(Base):
    """Represents one financial goal belonging to a user."""

    __tablename__ = "goals"

    # Primary key — auto-incrementing, indexed unique identifier.
    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        autoincrement=True,
        index=True,
    )

    # Owning user — foreign key to users.id; every goal must have an owner.
    user_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("users.id"),
        nullable=False,
        index=True,
    )

    # Goal name/label (e.g. "Emergency Fund", "New Car"). Required.
    goal_name: Mapped[str] = mapped_column(
        String(150),
        nullable=False,
    )

    # The amount the user is aiming to save. Required.
    target_amount: Mapped[float] = mapped_column(
        Float,
        nullable=False,
    )

    # The amount saved so far toward the goal.
    saved_amount: Mapped[float] = mapped_column(
        Float,
        nullable=False,
        default=0.0,
    )

    # The date by which the user wants to reach the goal. Required.
    target_date: Mapped[date] = mapped_column(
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

    # Relationship — the user who owns this goal.
    # Pairs with `User.goals` (back_populates) on the User model.
    user = relationship("User", back_populates="goals")

    def __repr__(self) -> str:
        """Concise representation for logs and debugging."""
        return (
            f"<Goal id={self.id} user_id={self.user_id} "
            f"goal_name={self.goal_name!r}>"
        )
