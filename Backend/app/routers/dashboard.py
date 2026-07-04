"""
FinPilot AI – Dashboard routes.

Endpoints that aggregate a user's financial data (income, expenses,
savings, insights) for the dashboard view. This file currently holds only
a temporary health-check endpoint; aggregation endpoints will be added later.
"""

# Imports — FastAPI, SQLAlchemy, auth, models, and schemas.
from datetime import datetime, timezone

from fastapi import APIRouter, Depends
from sqlalchemy import extract, func
from sqlalchemy.orm import Session

from app.auth.dependencies import get_current_user
from app.database import get_db
from app.models.expense import Expense
from app.models.income import Income
from app.models.user import User
from app.schemas.dashboard import (
    CategoryExpenseResponse,
    IncomeVsExpenseResponse,
    MonthlySummaryCurrentResponse,
    RecentTransactionResponse,
    SummaryResponse,
)

# Router grouped under /dashboard with the "Dashboard" tag in the docs.
router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


# Temporary health-check endpoint to confirm the router is mounted.
# No auth, no DB — just verifies routing works. Safe to remove later.
@router.get("/test")
def dashboard_test():
    """Confirm the dashboard router is wired up and reachable."""
    return {"message": "Dashboard Router Working Successfully"}


# GET /dashboard/summary — overall income/expense/balance for the current user.
@router.get("/summary", response_model=SummaryResponse)
def get_summary(
    # Protected route — a valid Bearer token is required.
    current_user: User = Depends(get_current_user),
    # Inject a database session.
    db: Session = Depends(get_db),
):
    """Return the authenticated user's total income, total expense, and balance.

    Both totals are computed in the database with SUM aggregates, scoped to
    the current user. `func.coalesce(..., 0)` returns 0 (not NULL) when the
    user has no records yet.
    """
    # Total income for this user (0 if no income rows).
    total_income = (
        db.query(func.coalesce(func.sum(Income.amount), 0.0))
        .filter(Income.user_id == current_user.id)
        .scalar()
    )

    # Total expense for this user (0 if no expense rows).
    total_expense = (
        db.query(func.coalesce(func.sum(Expense.amount), 0.0))
        .filter(Expense.user_id == current_user.id)
        .scalar()
    )

    # Net balance = income - expense.
    balance = total_income - total_expense

    # Serialize via SummaryResponse.
    return SummaryResponse(
        totalIncome=total_income,
        totalExpense=total_expense,
        balance=balance,
    )


# Short month names for chart labels (index 1–12).
_MONTH_ABBR = [
    "", "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
]
_MONTH_FULL = [
    "", "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
]


# 1) GET /dashboard/monthly-summary — totals for the CURRENT month only.
@router.get("/monthly-summary", response_model=MonthlySummaryCurrentResponse)
def get_monthly_summary(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MonthlySummaryCurrentResponse:
    """Return income/expense/balance for the current calendar month.

    Filtered to the authenticated user and to rows whose date falls in the
    current month and year (using the income/expense date columns).
    """
    now = datetime.now(timezone.utc)
    year, month = now.year, now.month

    # Total income in the current month (0 if none).
    total_income = (
        db.query(func.coalesce(func.sum(Income.amount), 0.0))
        .filter(
            Income.user_id == current_user.id,
            extract("year", Income.received_date) == year,
            extract("month", Income.received_date) == month,
        )
        .scalar()
    )

    # Total expense in the current month (0 if none).
    total_expense = (
        db.query(func.coalesce(func.sum(Expense.amount), 0.0))
        .filter(
            Expense.user_id == current_user.id,
            extract("year", Expense.expense_date) == year,
            extract("month", Expense.expense_date) == month,
        )
        .scalar()
    )

    return MonthlySummaryCurrentResponse(
        month=f"{_MONTH_FULL[month]} {year}",   # e.g. "June 2026"
        totalIncome=total_income,
        totalExpense=total_expense,
        balance=total_income - total_expense,
    )


# 2) GET /dashboard/recent-transactions — latest 10 income + expense rows.
@router.get(
    "/recent-transactions",
    response_model=list[RecentTransactionResponse],
)
def get_recent_transactions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[RecentTransactionResponse]:
    """Return the user's 10 most recent transactions (income and expense).

    Income and expense rows are fetched separately, merged into a unified
    shape, sorted newest-first by date, and capped at 10.
    """
    # Income rows (newest first, limited so we never load the whole table).
    incomes = (
        db.query(Income)
        .filter(Income.user_id == current_user.id)
        .order_by(Income.received_date.desc())
        .limit(10)
        .all()
    )

    # Expense rows (newest first).
    expenses = (
        db.query(Expense)
        .filter(Expense.user_id == current_user.id)
        .order_by(Expense.expense_date.desc())
        .limit(10)
        .all()
    )

    # Normalize both into the unified transaction shape.
    transactions: list[RecentTransactionResponse] = []
    for inc in incomes:
        transactions.append(
            RecentTransactionResponse(
                type="income",
                title=inc.source,            # income "title" = its source
                amount=inc.amount,
                date=inc.received_date,
            )
        )
    for exp in expenses:
        transactions.append(
            RecentTransactionResponse(
                type="expense",
                title=exp.category,          # expense "title" = its category
                amount=exp.amount,
                date=exp.expense_date,
            )
        )

    # Sort the merged list newest-first and keep only the latest 10.
    transactions.sort(key=lambda t: t.date, reverse=True)
    return transactions[:10]


# 3) GET /dashboard/category-breakdown — total expenses grouped by category.
@router.get(
    "/category-breakdown",
    response_model=list[CategoryExpenseResponse],
)
def get_category_breakdown(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[CategoryExpenseResponse]:
    """Return total expense amount per category for the current user.

    Aggregated in the database with SUM + GROUP BY, ordered by largest spend.
    """
    rows = (
        db.query(
            Expense.category.label("category"),
            func.coalesce(func.sum(Expense.amount), 0.0).label("amount"),
        )
        .filter(Expense.user_id == current_user.id)
        .group_by(Expense.category)
        .order_by(func.sum(Expense.amount).desc())
        .all()
    )

    # Each row is a (category, amount) tuple-like result.
    return [
        CategoryExpenseResponse(category=row.category, amount=row.amount)
        for row in rows
    ]


# 4) GET /dashboard/income-vs-expense — monthly income vs expense totals.
@router.get(
    "/income-vs-expense",
    response_model=list[IncomeVsExpenseResponse],
)
def get_income_vs_expense(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[IncomeVsExpenseResponse]:
    """Return per-month income vs expense totals, suitable for a chart.

    Income and expenses are aggregated by (year, month) in the database,
    then merged so each month carries both totals. Ordered chronologically.
    """
    # Aggregate income by year+month.
    income_rows = (
        db.query(
            extract("year", Income.received_date).label("year"),
            extract("month", Income.received_date).label("month"),
            func.coalesce(func.sum(Income.amount), 0.0).label("total"),
        )
        .filter(Income.user_id == current_user.id)
        .group_by("year", "month")
        .all()
    )

    # Aggregate expenses by year+month.
    expense_rows = (
        db.query(
            extract("year", Expense.expense_date).label("year"),
            extract("month", Expense.expense_date).label("month"),
            func.coalesce(func.sum(Expense.amount), 0.0).label("total"),
        )
        .filter(Expense.user_id == current_user.id)
        .group_by("year", "month")
        .all()
    )

    # Merge both into a {(year, month): {income, expense}} map.
    buckets: dict[tuple[int, int], dict[str, float]] = {}
    for row in income_rows:
        key = (int(row.year), int(row.month))
        buckets.setdefault(key, {"income": 0.0, "expense": 0.0})["income"] = float(row.total)
    for row in expense_rows:
        key = (int(row.year), int(row.month))
        buckets.setdefault(key, {"income": 0.0, "expense": 0.0})["expense"] = float(row.total)

    # Emit chronologically with short month + year labels (e.g. "Jan 2026"),
    # so the same month in different years never collides into one bar.
    return [
        IncomeVsExpenseResponse(
            month=f"{_MONTH_ABBR[month]} {year}",
            income=buckets[(year, month)]["income"],
            expense=buckets[(year, month)]["expense"],
        )
        for (year, month) in sorted(buckets.keys())
    ]
