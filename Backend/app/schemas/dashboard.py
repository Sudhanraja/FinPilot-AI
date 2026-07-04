"""
FinPilot AI – Dashboard schemas (Pydantic v2).

Response models for the dashboard's aggregated financial views: overall
summary, per-month breakdown, and expenses grouped by category.

This module defines response schemas only — no CRUD, routers, or models.
"""

from datetime import date

from pydantic import BaseModel


class SummaryResponse(BaseModel):
    """Overall totals across all of a user's records."""

    totalIncome: float      # Sum of all income amounts.
    totalExpense: float     # Sum of all expense amounts.
    balance: float          # totalIncome - totalExpense (net savings).


class MonthlySummaryResponse(BaseModel):
    """Income/expense breakdown for a single month."""

    month: str              # Month label, e.g. "2026-06".
    income: float           # Total income for that month.
    expense: float          # Total expense for that month.
    balance: float          # income - expense for that month.


class CategoryExpenseResponse(BaseModel):
    """Total expense amount for a single category."""

    category: str           # Expense category, e.g. "Food".
    amount: float           # Sum of expenses in that category.


class MonthlySummaryCurrentResponse(BaseModel):
    """Income/expense totals for the current month, with a friendly label."""

    month: str              # Friendly label, e.g. "June 2026".
    totalIncome: float      # Total income in the current month.
    totalExpense: float     # Total expense in the current month.
    balance: float          # totalIncome - totalExpense for the month.


class RecentTransactionResponse(BaseModel):
    """A single recent transaction (income or expense), unified shape."""

    type: str               # "income" or "expense".
    title: str              # Income source or expense category.
    amount: float           # Transaction amount.
    date: date              # Date the transaction occurred.


class IncomeVsExpenseResponse(BaseModel):
    """Per-month income vs expense totals for a comparison chart."""

    month: str              # Short month label, e.g. "Jan".
    income: float           # Total income that month.
    expense: float          # Total expense that month.
