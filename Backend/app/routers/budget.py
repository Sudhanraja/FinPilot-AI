"""
FinPilot AI – Budget routes.

CRUD endpoints for a user's budgets (per-category spending limits). All data
routes are protected and scoped to the authenticated user, so users can only
read or modify their own budgets. CRUD is implemented directly in the router,
following the Income and Expense router style.
"""

# Imports — FastAPI, SQLAlchemy, auth, models, and schemas.
import re
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import extract, func
from sqlalchemy.orm import Session

from app.auth.dependencies import get_current_user
from app.database import get_db
from app.models.budget import Budget
from app.models.expense import Expense
from app.models.user import User
from app.schemas.budget import BudgetCreate, BudgetResponse, BudgetUpdate

_MONTH_RE = re.compile(r"^(\d{4})-(0[1-9]|1[0-2])$")


def _budget_with_spend(budget: Budget, db: Session) -> BudgetResponse:
    """Build a BudgetResponse enriched with spend vs. the limit.

    `spent_amount` is the user's expenses in this budget's category, filtered
    to the budget's month (parsed from "YYYY-MM"). Legacy budgets whose month
    isn't valid YYYY-MM fall back to all-time category spend so they still
    show a sensible figure. Percentage is capped at 100.
    """
    query = db.query(func.coalesce(func.sum(Expense.amount), 0.0)).filter(
        Expense.user_id == budget.user_id,
        Expense.category == budget.category,
    )

    # Scope to the budget's month when it's a parseable "YYYY-MM" value.
    match = _MONTH_RE.match((budget.month or "").strip())
    if match:
        year, month = int(match.group(1)), int(match.group(2))
        query = query.filter(
            extract("year", Expense.expense_date) == year,
            extract("month", Expense.expense_date) == month,
        )

    spent = query.scalar() or 0.0

    limit = budget.limit_amount or 0.0
    remaining = max(limit - spent, 0.0)
    percentage = min((spent / limit) * 100, 100.0) if limit > 0 else 0.0

    return BudgetResponse(
        id=budget.id,
        category=budget.category,
        limitAmount=budget.limit_amount,
        month=budget.month,
        createdAt=budget.created_at,
        updatedAt=budget.updated_at,
        spentAmount=round(spent, 2),
        remainingAmount=round(remaining, 2),
        percentageUsed=round(percentage, 2),
    )

# Router grouped under /budget with the "Budget" tag in the docs.
from fastapi import APIRouter
router = APIRouter(prefix="/budget", tags=["Budget"])


# --- Endpoint 1: health check (no auth) --------------------------------
@router.get("/test", status_code=status.HTTP_200_OK)
def budget_test() -> dict[str, str]:
    """Confirm the budget router is wired up and reachable."""
    return {"message": "Budget router is working!"}


# --- Endpoint 2: create -------------------------------------------------
@router.post(
    "",
    response_model=BudgetResponse,
    response_model_by_alias=True,            # emit camelCase (limitAmount, ...)
    status_code=status.HTTP_201_CREATED,
)
def create_budget(
    payload: BudgetCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BudgetResponse:
    """Create a budget owned by the authenticated user.

    The owner is taken from the JWT (`current_user.id`); the client can
    never set `user_id` directly.
    """
    new_budget = Budget(
        user_id=current_user.id,             # owner from token, never the client
        category=payload.category,
        limit_amount=payload.limit_amount,
        month=payload.month,
    )

    try:
        # Persist: add, commit, then refresh to load server-side defaults
        # (id, created_at, updated_at) onto the object.
        db.add(new_budget)
        db.commit()
        db.refresh(new_budget)
    except Exception:
        # Roll back on any unexpected database error and surface a 500.
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to create budget.",
        )

    return _budget_with_spend(new_budget, db)


# --- Endpoint 3: list ---------------------------------------------------
@router.get(
    "",
    response_model=list[BudgetResponse],
    response_model_by_alias=True,
)
def list_budgets(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[BudgetResponse]:
    """Return all budgets owned by the authenticated user, newest first.

    Each budget is enriched with spend-vs-limit fields.
    """
    budgets = (
        db.query(Budget)
        .filter(Budget.user_id == current_user.id)   # scope to this user
        .order_by(Budget.created_at.desc())          # newest first
        .all()
    )
    return [_budget_with_spend(b, db) for b in budgets]


# --- Endpoint 4: read one ----------------------------------------------
@router.get(
    "/{budget_id}",
    response_model=BudgetResponse,
    response_model_by_alias=True,
)
def get_budget(
    budget_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BudgetResponse:
    """Return one budget owned by the authenticated user.

    Must match the given id AND belong to the current user, so users can
    never read another user's budget by guessing an id.
    """
    budget = (
        db.query(Budget)
        .filter(Budget.id == budget_id, Budget.user_id == current_user.id)
        .first()
    )

    if budget is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Budget not found",
        )

    return _budget_with_spend(budget, db)


# --- Endpoint 5: update -------------------------------------------------
@router.put(
    "/{budget_id}",
    response_model=BudgetResponse,
    response_model_by_alias=True,
)
def update_budget(
    budget_id: int,
    payload: BudgetUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BudgetResponse:
    """Update a budget owned by the authenticated user.

    Only the fields present in the request are changed; omitted fields keep
    their existing values.
    """
    budget = (
        db.query(Budget)
        .filter(Budget.id == budget_id, Budget.user_id == current_user.id)
        .first()
    )

    if budget is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Budget not found",
        )

    # Apply only the fields the client actually sent (Pydantic v2).
    # exclude_unset=True omits unprovided fields, so we never overwrite
    # existing values with defaults/None.
    update_data = payload.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(budget, field, value)

    # Stamp the update time explicitly in UTC.
    budget.updated_at = datetime.now(timezone.utc)

    try:
        db.commit()
        db.refresh(budget)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to update budget.",
        )

    return _budget_with_spend(budget, db)


# --- Endpoint 6: delete -------------------------------------------------
@router.delete("/{budget_id}", status_code=status.HTTP_200_OK)
def delete_budget(
    budget_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    """Delete a budget owned by the authenticated user."""
    budget = (
        db.query(Budget)
        .filter(Budget.id == budget_id, Budget.user_id == current_user.id)
        .first()
    )

    if budget is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Budget not found",
        )

    try:
        db.delete(budget)
        db.commit()
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to delete budget.",
        )

    return {"message": "Budget deleted successfully."}
