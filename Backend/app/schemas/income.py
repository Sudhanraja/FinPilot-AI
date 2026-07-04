"""
FinPilot AI – Income schemas (Pydantic v2).

Request/response models for income entries. The JSON uses camelCase
(`receivedDate`, `createdAt`, `updatedAt`) to match the frontend, while
the Python attributes stay snake_case to match the SQLAlchemy model.
`populate_by_name=True` lets each schema accept either form.

This module defines validation schemas only — no CRUD, routers, or models.
"""

from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field


class IncomeCreate(BaseModel):
    """Payload for creating a new income entry.

    `received_date` is accepted from JSON as `receivedDate` via the alias.
    `description` is optional and defaults to None.
    """

    source: str
    description: str | None = None
    amount: float
    received_date: date = Field(alias="receivedDate")

    # Accept camelCase JSON aliases AND snake_case attribute names.
    model_config = ConfigDict(populate_by_name=True)


class IncomeUpdate(BaseModel):
    """Payload for partially updating an income entry.

    Every field is optional, so clients can send only the fields they want
    to change (PATCH-style updates).
    """

    source: str | None = None
    description: str | None = None
    amount: float | None = None
    received_date: date | None = Field(default=None, alias="receivedDate")

    # Accept camelCase JSON aliases AND snake_case attribute names.
    model_config = ConfigDict(populate_by_name=True)


class IncomeResponse(BaseModel):
    """Public representation of an income entry returned by the API.

    Built directly from the SQLAlchemy ORM object (`from_attributes=True`)
    and serialized with camelCase aliases for date/timestamp fields.
    """

    id: int
    source: str
    description: str | None = None
    amount: float
    received_date: date = Field(alias="receivedDate")
    created_at: datetime = Field(alias="createdAt")
    updated_at: datetime = Field(alias="updatedAt")

    # from_attributes: build the schema from ORM model instances.
    # populate_by_name: allow constructing with either alias or field name.
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)
