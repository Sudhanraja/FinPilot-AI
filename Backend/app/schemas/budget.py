"""
FinPilot AI – Budget schemas (Pydantic v2).

Request/response models for budget entries. The JSON uses camelCase
(`limitAmount`, `createdAt`, `updatedAt`) to match the frontend, while the
Python attributes stay snake_case to match the SQLAlchemy model.
`populate_by_name=True` lets each schema accept either form.

This module defines validation schemas only — no CRUD, routers, or models.
"""

import re
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator

# Budget month must be a calendar month in "YYYY-MM" form (e.g. "2026-07").
_MONTH_RE = re.compile(r"^\d{4}-(0[1-9]|1[0-2])$")


def validate_month(value: str | None) -> str | None:
    """Ensure a budget month is "YYYY-MM" (e.g. "2026-07"). None passes through."""
    if value is None:
        return None
    value = value.strip()
    if not _MONTH_RE.match(value):
        raise ValueError("Month must be in YYYY-MM format (e.g. 2026-07).")
    return value


# Schema for creating a new budget. `limit_amount` is accepted from JSON as
# `limitAmount` via the alias; `category` and `month` map directly.
class BudgetCreate(BaseModel):
    category: str
    limit_amount: float = Field(alias="limitAmount")
    month: str

    # Accept camelCase JSON aliases AND snake_case attribute names.
    model_config = ConfigDict(populate_by_name=True)

    _check_month = field_validator("month")(validate_month)


# Schema for partially updating a budget. Every field is optional, so clients
# can send only the fields they want to change (PATCH-style updates).
class BudgetUpdate(BaseModel):
    category: str | None = None
    limit_amount: float | None = Field(default=None, alias="limitAmount")
    month: str | None = None

    # Accept camelCase JSON aliases AND snake_case attribute names.
    model_config = ConfigDict(populate_by_name=True)

    _check_month = field_validator("month")(validate_month)


# Public budget representation returned to the client. Built directly from the
# SQLAlchemy ORM object and serialized with camelCase aliases. `user_id` is
# intentionally excluded.
class BudgetResponse(BaseModel):
    id: int
    category: str
    limit_amount: float = Field(alias="limitAmount")
    month: str
    created_at: datetime = Field(alias="createdAt")
    updated_at: datetime = Field(alias="updatedAt")

    # Computed spend-tracking fields (populated by the router, not the ORM).
    # `spent_amount` is the user's total expenses in this budget's category.
    spent_amount: float = Field(default=0.0, alias="spentAmount")
    remaining_amount: float = Field(default=0.0, alias="remainingAmount")
    percentage_used: float = Field(default=0.0, alias="percentageUsed")

    # from_attributes: build the schema from ORM model instances.
    # populate_by_name: allow constructing with either alias or field name.
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)
