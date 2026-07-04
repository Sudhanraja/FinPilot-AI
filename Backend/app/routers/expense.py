"""
FinPilot AI – Expense routes.

Endpoints for managing a user's expense entries. This file currently holds
only a temporary health-check endpoint; CRUD endpoints will be added later.
"""

# Imports — FastAPI, SQLAlchemy, auth, models, and schemas.
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.auth.dependencies import get_current_user
from app.database import get_db
from app.models.expense import Expense
from app.models.user import User
from app.schemas.expense import ExpenseCreate, ExpenseResponse, ExpenseUpdate

# 1–3. Router grouped under /expense with the "Expense" tag in the docs.
router = APIRouter(prefix="/expense", tags=["Expense"])


# 4. Temporary health-check endpoint to confirm the router is mounted.
#    No auth, no DB — just verifies routing works. Safe to remove later.
@router.get("/test")
def expense_test():
    """Confirm the expense router is wired up and reachable."""
    return {"message": "Expense Router Working Successfully"}


# POST /expense — create a new expense entry for the current user.
@router.post(
    "",
    response_model=ExpenseResponse,          # 2. Public response shape.
    response_model_by_alias=True,             # emit camelCase (expenseDate, ...)
    status_code=status.HTTP_201_CREATED,      # 3. 201 Created on success.
)
def create_expense(
    payload: ExpenseCreate,                  # 1. Request body.
    # 4. Protected route — a valid Bearer token is required.
    current_user: User = Depends(get_current_user),
    # 5. Inject a database session.
    db: Session = Depends(get_db),
):
    """Create an expense entry owned by the authenticated user.

    The owner is taken from the JWT (`current_user.id`); the client can
    never set `user_id` directly.
    """
    # 6–7. Build the Expense, taking user_id from the token — never the client.
    new_expense = Expense(
        user_id=current_user.id,
        category=payload.category,
        description=payload.description,
        amount=payload.amount,
        expense_date=payload.expense_date,
    )

    # 8–10. Persist: add to the session, commit, then refresh so server-side
    #        defaults (id, created_at, updated_at) are populated on the object.
    db.add(new_expense)
    db.commit()
    db.refresh(new_expense)

    # 11. Return the created Expense (serialized via ExpenseResponse).
    return new_expense


# GET /expense — list the authenticated user's expense entries.
@router.get(
    "",
    response_model=list[ExpenseResponse],   # 1. List of expense records.
    response_model_by_alias=True,            # emit camelCase (expenseDate, ...)
)
def list_expenses(
    # 2. Protected route — a valid Bearer token is required.
    current_user: User = Depends(get_current_user),
    # 3. Inject a database session.
    db: Session = Depends(get_db),
):
    """Return all expense entries owned by the authenticated user.

    Results are scoped to the current user and ordered newest-first.
    """
    # 4–5. Query only this user's rows, newest first (by creation time).
    expenses = (
        db.query(Expense)
        .filter(Expense.user_id == current_user.id)
        .order_by(Expense.created_at.desc())
        .all()
    )

    # 6. Return the list (serialized via list[ExpenseResponse]).
    return expenses


# GET /expense/{expense_id} — fetch a single expense entry by id.
@router.get(
    "/{expense_id}",
    response_model=ExpenseResponse,          # 2. Single record response shape.
    response_model_by_alias=True,            # emit camelCase (expenseDate, ...)
)
def get_expense(
    expense_id: int,                         # 1. Path parameter.
    # 3. Protected route — a valid Bearer token is required.
    current_user: User = Depends(get_current_user),
    # 4. Inject a database session.
    db: Session = Depends(get_db),
):
    """Return one expense entry owned by the authenticated user.

    The record must match the given id AND belong to the current user, so
    users can never read another user's expense by guessing an id.
    """
    # 5. Look up the record scoped to both the id and the owning user.
    expense = (
        db.query(Expense)
        .filter(Expense.id == expense_id, Expense.user_id == current_user.id)
        .first()
    )

    # 6. Not found (or not owned by this user) → 404.
    if expense is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Expense not found",
        )

    # 7. Return the matching expense (serialized via ExpenseResponse).
    return expense


# PUT /expense/{expense_id} — update an existing expense entry.
@router.put(
    "/{expense_id}",
    response_model=ExpenseResponse,          # 3. Updated record response shape.
    response_model_by_alias=True,            # emit camelCase (expenseDate, ...)
)
def update_expense(
    expense_id: int,                         # 1. Path parameter.
    payload: ExpenseUpdate,                  # 2. Partial-update request body.
    # 4. Protected route — a valid Bearer token is required.
    current_user: User = Depends(get_current_user),
    # 5. Inject a database session.
    db: Session = Depends(get_db),
):
    """Update an expense entry owned by the authenticated user.

    Only the fields present in the request are changed; omitted fields keep
    their existing values.
    """
    # 6. Fetch the record scoped to both the id and the owning user.
    expense = (
        db.query(Expense)
        .filter(Expense.id == expense_id, Expense.user_id == current_user.id)
        .first()
    )

    # 7. Not found (or not owned by this user) → 404.
    if expense is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Expense not found",
        )

    # 8. Apply only the fields the client actually sent.
    #    exclude_unset=True (Pydantic v2) omits fields that weren't provided,
    #    so we never overwrite existing values with defaults/None.
    update_data = payload.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(expense, field, value)

    # 9. Stamp the update time explicitly in UTC.
    expense.updated_at = datetime.now(timezone.utc)

    # 10–11. Persist the change, then refresh to reflect the stored row.
    db.commit()
    db.refresh(expense)

    # 12. Return the updated expense (serialized via ExpenseResponse).
    return expense


# DELETE /expense/{expense_id} — remove an expense entry.
@router.delete(
    "/{expense_id}",
    status_code=status.HTTP_200_OK,          # 200 OK on success.
)
def delete_expense(
    expense_id: int,                         # 1. Path parameter.
    # 2. Protected route — a valid Bearer token is required.
    current_user: User = Depends(get_current_user),
    # 3. Inject a database session.
    db: Session = Depends(get_db),
):
    """Delete an expense entry owned by the authenticated user."""
    # 4. Fetch the record scoped to both the id and the owning user.
    expense = (
        db.query(Expense)
        .filter(Expense.id == expense_id, Expense.user_id == current_user.id)
        .first()
    )

    # 5. Not found (or not owned by this user) → 404.
    if expense is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Expense not found",
        )

    # 6–7. Delete the row and commit the transaction.
    db.delete(expense)
    db.commit()

    # 8. Confirm deletion.
    return {"message": "Expense deleted successfully"}
