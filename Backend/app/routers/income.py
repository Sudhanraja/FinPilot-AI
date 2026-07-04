"""
FinPilot AI – Income routes.

Endpoints for managing a user's income entries. All routes are protected:
the authenticated user is resolved from the JWT, and every income is
scoped to that user. This file contains only the POST (create) endpoint.
"""

# 3. Imports — FastAPI, SQLAlchemy, auth, models, and schemas.
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.auth.dependencies import get_current_user
from app.database import get_db
from app.models.income import Income
from app.models.user import User
from app.schemas.income import IncomeCreate, IncomeResponse, IncomeUpdate

# 1–2. Router grouped under /income with the "Income" tag in the docs.
router = APIRouter(prefix="/income", tags=["Income"])


# Simple health-check endpoint to confirm the income router is mounted.
# (No auth, no DB — just verifies routing works. Safe to remove later.)
@router.get("/test")
def income_test():
    """Confirm the income router is wired up and reachable."""
    return {"message": "Income Router Working Successfully"}


# 4. POST /income — create a new income entry for the current user.
@router.post(
    "",
    response_model=IncomeResponse,           # 11. Public response shape.
    response_model_by_alias=True,             # emit camelCase (receivedDate, ...)
    status_code=status.HTTP_201_CREATED,      # 12. 201 Created on success.
)
def create_income(
    payload: IncomeCreate,
    # 5. Protected route — a valid Bearer token is required.
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Create an income entry owned by the authenticated user.

    The owner is taken from the JWT (`current_user.id`); the client can
    never set `user_id` directly.
    """
    # 6. Build the Income, taking user_id from the token — never the client.
    new_income = Income(
        user_id=current_user.id,
        source=payload.source,
        description=payload.description,
        amount=payload.amount,
        received_date=payload.received_date,
    )

    # 7–9. Persist: add to the session, commit, then refresh so server-side
    #       defaults (id, created_at, updated_at) are populated on the object.
    db.add(new_income)
    db.commit()
    db.refresh(new_income)

    # 10. Return the created Income (serialized via IncomeResponse).
    return new_income


# GET /income — list the authenticated user's income entries.
@router.get(
    "",
    response_model=list[IncomeResponse],   # 1. List of income records.
    response_model_by_alias=True,           # emit camelCase (receivedDate, ...)
)
def list_income(
    # 2. Protected route — a valid Bearer token is required.
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return all income entries owned by the authenticated user.

    Results are scoped to the current user and ordered newest-first.
    """
    # 3–4. Query only this user's rows, newest first (by creation time).
    incomes = (
        db.query(Income)
        .filter(Income.user_id == current_user.id)
        .order_by(Income.created_at.desc())
        .all()
    )

    # 5. Return the list (serialized via list[IncomeResponse]).
    return incomes


# GET /income/{income_id} — fetch a single income entry by id.
@router.get(
    "/{income_id}",
    response_model=IncomeResponse,          # 2. Single record response shape.
    response_model_by_alias=True,            # emit camelCase (receivedDate, ...)
)
def get_income(
    income_id: int,                          # 1. Path parameter.
    # 3. Protected route — a valid Bearer token is required.
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return one income entry owned by the authenticated user.

    The record must match the given id AND belong to the current user, so
    users can never read another user's income by guessing an id.
    """
    # 4. Look up the record scoped to both the id and the owning user.
    income = (
        db.query(Income)
        .filter(Income.id == income_id, Income.user_id == current_user.id)
        .first()
    )

    # 5. Not found (or not owned by this user) → 404.
    if income is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Income not found",
        )

    # 6. Return the matching income (serialized via IncomeResponse).
    return income


# PUT /income/{income_id} — update an existing income entry.
@router.put(
    "/{income_id}",
    response_model=IncomeResponse,          # 3. Updated record response shape.
    response_model_by_alias=True,            # emit camelCase (receivedDate, ...)
)
def update_income(
    income_id: int,                          # 1. Path parameter.
    payload: IncomeUpdate,                   # 2. Partial-update request body.
    # 4. Protected route — a valid Bearer token is required.
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Update an income entry owned by the authenticated user.

    Only the fields present in the request are changed; omitted fields keep
    their existing values.
    """
    # 5. Fetch the record scoped to both the id and the owning user.
    income = (
        db.query(Income)
        .filter(Income.id == income_id, Income.user_id == current_user.id)
        .first()
    )

    # 6. Not found (or not owned by this user) → 404.
    if income is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Income not found",
        )

    # 7. Apply only the fields the client actually sent.
    #    exclude_unset=True (Pydantic v2) omits fields that weren't provided,
    #    so we never overwrite existing values with defaults/None.
    update_data = payload.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(income, field, value)

    # 8. Stamp the update time explicitly in UTC.
    income.updated_at = datetime.now(timezone.utc)

    # 9–10. Persist the change, then refresh to reflect the stored row.
    db.commit()
    db.refresh(income)

    # 11. Return the updated income (serialized via IncomeResponse).
    return income


# DELETE /income/{income_id} — remove an income entry.
@router.delete(
    "/{income_id}",
    status_code=status.HTTP_200_OK,          # 8. 200 OK on success.
)
def delete_income(
    income_id: int,                          # 1. Path parameter.
    # 2. Protected route — a valid Bearer token is required.
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Delete an income entry owned by the authenticated user."""
    # 3. Fetch the record scoped to both the id and the owning user.
    income = (
        db.query(Income)
        .filter(Income.id == income_id, Income.user_id == current_user.id)
        .first()
    )

    # 4. Not found (or not owned by this user) → 404.
    if income is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Income not found",
        )

    # 5–6. Delete the row and commit the transaction.
    db.delete(income)
    db.commit()

    # 7. Confirm deletion.
    return {"message": "Income deleted successfully"}
