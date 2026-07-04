"""
FinPilot AI – Expense schemas (Pydantic v2).

Request/response models for expense entries. The JSON uses camelCase
(`expenseDate`, `createdAt`, `updatedAt`) to match the frontend, while the
Python attributes stay snake_case to match the SQLAlchemy model.
`populate_by_name=True` lets each schema accept either form.

This module defines validation schemas only — no CRUD, routers, or models.
"""

from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field


class ExpenseCreate(BaseModel):
    """Payload for creating a new expense entry.

    `expense_date` is accepted from JSON as `expenseDate` via the alias.
    `description` is optional and defaults to None.
    """

    category: str
    description: str | None = None
    amount: float
    expense_date: date = Field(alias="expenseDate")

    # Accept camelCase JSON aliases AND snake_case attribute names.
    model_config = ConfigDict(populate_by_name=True)


class ExpenseUpdate(BaseModel):
    """Payload for partially updating an expense entry.

    Every field is optional, so clients can send only the fields they want
    to change (PATCH-style updates).
    """

    category: str | None = None
    description: str | None = None
    amount: float | None = None
    expense_date: date | None = Field(default=None, alias="expenseDate")

    # Accept camelCase JSON aliases AND snake_case attribute names.
    model_config = ConfigDict(populate_by_name=True)


class ExpenseResponse(BaseModel):
    """Public representation of an expense entry returned by the API.

    Built directly from the SQLAlchemy ORM object (`from_attributes=True`)
    and serialized with camelCase aliases for date/timestamp fields.
    """

    id: int
    category: str
    description: str | None = None
    amount: float
    expense_date: date = Field(alias="expenseDate")
    created_at: datetime = Field(alias="createdAt")
    updated_at: datetime = Field(alias="updatedAt")

    # from_attributes: build the schema from ORM model instances.
    # populate_by_name: allow constructing with either alias or field name.
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)
