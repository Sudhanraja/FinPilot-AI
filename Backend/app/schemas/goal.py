"""
FinPilot AI – Goal schemas (Pydantic v2).

Request/response models for financial goals. The JSON uses camelCase
(`goalName`, `targetAmount`, ...) to match the frontend, while the Python
attributes stay snake_case to match the SQLAlchemy model.
`populate_by_name=True` lets each schema accept either form.

This module defines validation schemas only — no CRUD, routers, or models.
"""

from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field


# Schema for creating a new goal. snake_case attributes are accepted from
# JSON via their camelCase aliases.
class GoalCreate(BaseModel):
    goal_name: str = Field(alias="goalName")
    target_amount: float = Field(alias="targetAmount")
    saved_amount: float = Field(default=0.0, alias="savedAmount")
    target_date: date = Field(alias="targetDate")

    model_config = ConfigDict(populate_by_name=True)


# Schema for partially updating a goal. Every field is optional, so clients
# can send only the fields they want to change (PATCH-style updates).
class GoalUpdate(BaseModel):
    goal_name: str | None = Field(default=None, alias="goalName")
    target_amount: float | None = Field(default=None, alias="targetAmount")
    saved_amount: float | None = Field(default=None, alias="savedAmount")
    target_date: date | None = Field(default=None, alias="targetDate")

    model_config = ConfigDict(populate_by_name=True)


# Public goal representation returned to the client. Built directly from the
# SQLAlchemy ORM object and serialized with camelCase aliases. `user_id` is
# intentionally excluded.
class GoalResponse(BaseModel):
    id: int
    goal_name: str = Field(alias="goalName")
    target_amount: float = Field(alias="targetAmount")
    saved_amount: float = Field(alias="savedAmount")
    target_date: date = Field(alias="targetDate")
    created_at: datetime = Field(alias="createdAt")
    updated_at: datetime = Field(alias="updatedAt")

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)


# Response for the per-goal progress endpoint. All values are computed in the
# router (not stored), so this is a plain response model.
class GoalProgressResponse(BaseModel):
    goalName: str
    targetAmount: float
    savedAmount: float
    remainingAmount: float       # max(target - saved, 0)
    progressPercentage: float    # saved / target * 100, capped at 100
    completed: bool              # saved >= target


# Response for the goals summary endpoint (aggregated across all of a
# user's goals).
class GoalSummaryResponse(BaseModel):
    totalGoals: int
    completedGoals: int
    activeGoals: int
    totalTargetAmount: float
    totalSavedAmount: float
