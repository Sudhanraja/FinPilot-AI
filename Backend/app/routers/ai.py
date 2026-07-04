"""
FinPilot AI – AI Recommendations routes.

Endpoints for AI-powered financial recommendations. The recommendation
engine is not implemented yet; the protected endpoint currently returns a
placeholder payload so the frontend and route wiring can be built against a
stable contract.

This file contains routes only — no models, schemas, services, or AI logic.
"""

# Imports — FastAPI, SQLAlchemy session/aggregates, auth, and the models.
import math

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.auth.dependencies import get_current_user
from app.database import get_db
from app.models.budget import Budget
from app.models.expense import Expense
from app.models.goal import Goal
from app.models.income import Income
from app.models.user import User
from app.services.ai_service import generate_ai_response
from app.services.ai_service import _MODEL


# Router grouped under /ai with the "AI Recommendations" tag in the docs.
router = APIRouter(prefix="/ai", tags=["AI Recommendations"])


# --- Endpoint 1: health check (no auth) --------------------------------
@router.get("/test", status_code=status.HTTP_200_OK)
def ai_test() -> dict[str, str]:
    """Confirm the AI recommendation router is wired up and reachable."""
    return {"message": "AI Recommendation router is working!"}


# --- Endpoint 2: recommendations (protected, placeholder) --------------
@router.get("/recommendations", status_code=status.HTTP_200_OK)
def get_recommendations(
    # Protected route — a valid Bearer token is required.
    current_user: User = Depends(get_current_user),
    # Session injected for future use (real AI logic will read user data).
    db: Session = Depends(get_db),
) -> dict[str, object]:
    """Return placeholder AI recommendations for the authenticated user.

    Real analysis (income, expense, budget, and goal insights) will replace
    these placeholders once the recommendation engine is implemented. The
    response shape is intentionally stable so the frontend can integrate now.
    """
    return {
        "user": current_user.email,
        "recommendations": [
            "AI recommendation engine is under development.",
            "Income analysis will appear here.",
            "Expense analysis will appear here.",
            "Budget insights will appear here.",
            "Goal progress insights will appear here.",
        ],
    }


def _status_for_score(score: int) -> str:
    """Map a 0–100 health score to a human-readable status band."""
    if score >= 90:
        return "Excellent"
    if score >= 75:
        return "Good"
    if score >= 60:
        return "Average"
    if score >= 40:
        return "Needs Improvement"
    return "Poor"


# --- Endpoint 3: financial health (protected) --------------------------
@router.get("/financial-health", status_code=status.HTTP_200_OK)
def financial_health(
    # Protected route — a valid Bearer token is required.
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, object]:
    """Compute a rule-based financial health score for the current user.

    Aggregates the user's income, expense, budget, and goal data (scoped to
    `current_user.id`), derives a 0–100 score, a status band, and a list of
    human-readable insights.
    """
    try:
        # --- Aggregate totals (all scoped to the current user) ---
        # coalesce(..., 0) returns 0 instead of NULL for users with no rows.
        total_income: float = (
            db.query(func.coalesce(func.sum(Income.amount), 0.0))
            .filter(Income.user_id == current_user.id)
            .scalar()
        )
        total_expense: float = (
            db.query(func.coalesce(func.sum(Expense.amount), 0.0))
            .filter(Expense.user_id == current_user.id)
            .scalar()
        )
        total_budget: float = (
            db.query(func.coalesce(func.sum(Budget.limit_amount), 0.0))
            .filter(Budget.user_id == current_user.id)
            .scalar()
        )
        total_goal_target: float = (
            db.query(func.coalesce(func.sum(Goal.target_amount), 0.0))
            .filter(Goal.user_id == current_user.id)
            .scalar()
        )
        total_goal_saved: float = (
            db.query(func.coalesce(func.sum(Goal.saved_amount), 0.0))
            .filter(Goal.user_id == current_user.id)
            .scalar()
        )
        goal_count: int = (
            db.query(func.count(Goal.id))
            .filter(Goal.user_id == current_user.id)
            .scalar()
        )
    except Exception:
        # Roll back on any unexpected database error and surface a 500.
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to compute financial health.",
        )

    # Derived figure: savings = income - expense.
    savings: float = total_income - total_expense

    # --- Rule-based scoring (0–100) ---
    score: int = 0

    # 1) Income vs expense.
    if total_income > total_expense:
        score += 40
    else:
        score += 15

    # 2) Savings rate (0 when income is zero, to avoid divide-by-zero).
    savings_rate: float = (savings / total_income) if total_income > 0 else 0.0
    if savings_rate >= 0.20:
        score += 25
    elif savings_rate >= 0.10:
        score += 15
    else:
        score += 5

    # 3) Budget usage.
    if total_expense <= total_budget:
        score += 20
    else:
        score += 10

    # 4) Goal progress (average saved/target across goals).
    if goal_count == 0:
        goal_progress = 0.0  # no goals → contributes 0 points
    else:
        goal_progress = (
            (total_goal_saved / total_goal_target) if total_goal_target > 0 else 0.0
        )
        score += 15 if goal_progress >= 0.50 else 5

    # Clamp to the 0–100 range for safety.
    score = max(0, min(score, 100))
    health_status = _status_for_score(score)

    # --- Human-readable insights ---
    insights: list[str] = []

    if total_income == 0:
        insights.append("Add income records for better analysis.")
    if total_expense > total_income:
        insights.append("Your expenses exceed your income.")
    elif total_income > total_expense:
        insights.append("Your income exceeds your expenses.")

    if total_expense > total_budget:
        insights.append("You exceeded your planned monthly budget.")
    elif total_budget > 0:
        insights.append("You are staying within your monthly budget.")

    if savings_rate >= 0.20:
        insights.append("Excellent savings rate.")

    if goal_count > 0:
        pct = round(goal_progress * 100)
        insights.append(f"You have saved {pct}% toward your financial goals.")
        if goal_progress < 0.50:
            insights.append(
                "Increase monthly savings to achieve your goals faster."
            )

    return {
        "score": score,
        "status": health_status,
        "summary": {
            "totalIncome": total_income,
            "totalExpense": total_expense,
            "totalBudget": total_budget,
            "totalSavings": savings,
            "goalTarget": total_goal_target,
            "goalSaved": total_goal_saved,
        },
        "insights": insights,
    }


def _expense_to_dict(expense: Expense) -> dict[str, object]:
    """Serialize an Expense ORM row into the camelCase response shape."""
    return {
        "category": expense.category,
        "description": expense.description,
        "amount": expense.amount,
        "expenseDate": expense.expense_date,
    }


# --- Endpoint 4: spending analysis (protected) -------------------------
@router.get("/spending-analysis", status_code=status.HTTP_200_OK)
def spending_analysis(
    # Protected route — a valid Bearer token is required.
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, object]:
    """Analyze the authenticated user's expenses and return insights.

    Every query is scoped to `current_user.id`. Aggregations (totals,
    averages, per-category sums/counts) are computed in the database with
    SQLAlchemy aggregate functions. Returns a 200 with an empty-state
    payload when the user has no expenses.
    """
    try:
        # Overall totals via SQL aggregates.
        total_expense: float = (
            db.query(func.coalesce(func.sum(Expense.amount), 0.0))
            .filter(Expense.user_id == current_user.id)
            .scalar()
        )
        transaction_count: int = (
            db.query(func.count(Expense.id))
            .filter(Expense.user_id == current_user.id)
            .scalar()
        )

        # Empty state — return early with a 200 and a friendly message.
        if transaction_count == 0:
            return {
                "totalExpense": 0,
                "transactionCount": 0,
                "averageExpense": 0,
                "highestExpense": None,
                "lowestExpense": None,
                "highestCategory": None,
                "lowestCategory": None,
                "mostFrequentCategory": None,
                "topExpenses": [],
                "insights": [
                    "No expense records found. Add expenses to receive AI insights."
                ],
            }

        # Average expense (rounded to 2 decimals).
        average_expense: float = round(total_expense / transaction_count, 2)

        # Single highest / lowest expense rows.
        highest_expense = (
            db.query(Expense)
            .filter(Expense.user_id == current_user.id)
            .order_by(Expense.amount.desc())
            .first()
        )
        lowest_expense = (
            db.query(Expense)
            .filter(Expense.user_id == current_user.id)
            .order_by(Expense.amount.asc())
            .first()
        )

        # Per-category total spending (sum), ordered high → low.
        category_totals = (
            db.query(
                Expense.category.label("category"),
                func.coalesce(func.sum(Expense.amount), 0.0).label("total"),
            )
            .filter(Expense.user_id == current_user.id)
            .group_by(Expense.category)
            .order_by(func.sum(Expense.amount).desc())
            .all()
        )

        # Per-category transaction count, ordered most → least frequent.
        category_counts = (
            db.query(
                Expense.category.label("category"),
                func.count(Expense.id).label("count"),
            )
            .filter(Expense.user_id == current_user.id)
            .group_by(Expense.category)
            .order_by(func.count(Expense.id).desc())
            .all()
        )

        # Top 5 largest expenses.
        top_expenses = (
            db.query(Expense)
            .filter(Expense.user_id == current_user.id)
            .order_by(Expense.amount.desc())
            .limit(5)
            .all()
        )
    except Exception:
        # Roll back on any unexpected database error and surface a 500.
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to analyze spending.",
        )

    # Highest / lowest spending categories (first/last of the ordered list).
    highest_category = category_totals[0]
    lowest_category = category_totals[-1]
    most_frequent_category = category_counts[0]

    # --- Build human-readable insights ---
    insights: list[str] = []
    insights.append(f"{highest_category.category} is your highest spending category.")
    insights.append(
        f"{most_frequent_category.category} is your most frequent spending category."
    )
    if average_expense > 5000:
        insights.append(
            f"Your average expense per transaction is relatively high "
            f"(₹{average_expense:,.0f})."
        )
    else:
        insights.append(f"Your average expense per transaction is ₹{average_expense:,.0f}.")

    return {
        "totalExpense": total_expense,
        "transactionCount": transaction_count,
        "averageExpense": average_expense,
        "highestExpense": _expense_to_dict(highest_expense),
        "lowestExpense": _expense_to_dict(lowest_expense),
        "highestCategory": {
            "category": highest_category.category,
            "amount": highest_category.total,
        },
        "lowestCategory": {
            "category": lowest_category.category,
            "amount": lowest_category.total,
        },
        "mostFrequentCategory": {
            "category": most_frequent_category.category,
            "transactions": most_frequent_category.count,
        },
        "topExpenses": [_expense_to_dict(e) for e in top_expenses],
        "insights": insights,
    }


# --- Endpoint 5: savings forecast (protected) --------------------------
@router.get("/savings-forecast", status_code=status.HTTP_200_OK)
def savings_forecast(
    # Protected route — a valid Bearer token is required.
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, object]:
    """Forecast the authenticated user's savings from income vs expense.

    Computes monthly savings and savings rate from the user's aggregated
    income and expense totals, projects them over 1/3/6/12 months, and
    returns human-readable insights. Empty data is handled safely (zeros).
    """
    # Step 1 — total income (0 if the user has no income rows).
    total_income: float = (
        db.query(func.coalesce(func.sum(Income.amount), 0.0))
        .filter(Income.user_id == current_user.id)
        .scalar()
    )

    # Step 2 — total expense (0 if the user has no expense rows).
    total_expense: float = (
        db.query(func.coalesce(func.sum(Expense.amount), 0.0))
        .filter(Expense.user_id == current_user.id)
        .scalar()
    )

    # Step 3 — monthly savings.
    monthly_savings: float = total_income - total_expense

    # Step 4 — savings rate (0 when income is zero, to avoid divide-by-zero).
    if total_income > 0:
        savings_rate: float = round((monthly_savings / total_income) * 100, 2)
    else:
        savings_rate = 0

    # Step 5 — project savings over multiple horizons.
    forecast = {
        "oneMonth": monthly_savings,
        "threeMonths": monthly_savings * 3,
        "sixMonths": monthly_savings * 6,
        "twelveMonths": monthly_savings * 12,
    }

    # Step 6 — generate insights based on rate and savings sign.
    insights: list[str] = []
    if monthly_savings < 0:
        insights.append("You are spending more than your income.")
    elif savings_rate >= 30:
        insights.append("Excellent saving habit.")
    elif savings_rate >= 20:
        insights.append("Good savings.")
    elif savings_rate >= 10:
        insights.append("Average savings.")
    else:
        insights.append("You should improve your monthly savings.")

    # Add a year-projection note when savings are positive.
    if monthly_savings > 0:
        insights.append(
            f"If you continue this trend, you can save "
            f"₹{forecast['twelveMonths']:,.0f} in one year."
        )

    # Step 7 — camelCase response.
    return {
        "monthlyIncome": total_income,
        "monthlyExpense": total_expense,
        "monthlySavings": monthly_savings,
        "savingsRate": savings_rate,
        "forecast": forecast,
        "insights": insights,
    }


# --- Endpoint 6: budget recommendation (protected) ---------------------
@router.get("/budget-recommendation", status_code=status.HTTP_200_OK)
def budget_recommendation(
    # Protected route — a valid Bearer token is required.
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, object]:
    """Recommend per-category budgets from the user's spending patterns.

    Aggregates expenses by category, compares each against any existing
    budget limit, derives a status (Healthy / Near Limit / Exceeded) and a
    recommended limit, and returns human-readable insights. Empty data is
    handled safely (returns a 200 with an empty list).
    """
    # Step 1 & 2 — per-category aggregates (total, average, count) in the DB.
    category_rows = (
        db.query(
            Expense.category.label("category"),
            func.coalesce(func.sum(Expense.amount), 0.0).label("total_spent"),
            func.coalesce(func.avg(Expense.amount), 0.0).label("average_spent"),
            func.count(Expense.id).label("transaction_count"),
        )
        .filter(Expense.user_id == current_user.id)
        .group_by(Expense.category)
        .order_by(func.sum(Expense.amount).desc())   # highest spend first
        .all()
    )

    # Step 7 — no expenses → return a safe empty payload (no exception).
    if not category_rows:
        return {
            "recommendedBudgets": [],
            "insights": ["No expense data available."],
        }

    # Step 3 — build a {category: limit_amount} lookup from the user's budgets.
    budget_rows = (
        db.query(Budget.category, Budget.limit_amount)
        .filter(Budget.user_id == current_user.id)
        .all()
    )
    budget_lookup: dict[str, float] = {b.category: b.limit_amount for b in budget_rows}

    recommended_budgets: list[dict[str, object]] = []
    insights: list[str] = []

    # The first row is the highest spender (rows are ordered desc).
    highest_category = category_rows[0].category
    insights.append(f"{highest_category} is your highest spending category.")

    # Step 4 & 5 — build a recommendation per category.
    for row in category_rows:
        total_spent = round(row.total_spent, 2)
        average_spent = round(row.average_spent, 2)
        transaction_count = row.transaction_count

        budget_limit = budget_lookup.get(row.category)

        if budget_limit is not None:
            # Budget exists → compute remaining + status, keep the set limit.
            remaining_budget = round(budget_limit - total_spent, 2)
            recommended_limit = round(budget_limit, 2)

            if total_spent >= budget_limit:
                budget_status = "Exceeded"
                insights.append(f"You have exceeded your {row.category} budget.")
            elif total_spent >= 0.8 * budget_limit:
                budget_status = "Near Limit"
                insights.append(
                    f"{row.category} spending is close to the monthly limit."
                )
            else:
                budget_status = "Healthy"
                insights.append(f"{row.category} spending is healthy.")
        else:
            # No budget set → recommend ~10% above the average spend.
            budget_limit = None
            remaining_budget = None
            recommended_limit = round(average_spent * 1.10, 2)
            budget_status = "No Budget Set"

        recommended_budgets.append(
            {
                "category": row.category,
                "totalSpent": total_spent,
                "averageSpent": average_spent,
                "transactionCount": transaction_count,
                "budgetLimit": budget_limit,
                "remainingBudget": remaining_budget,
                "recommendedLimit": recommended_limit,
                "budgetStatus": budget_status,
            }
        )

    # Step 8 — camelCase response.
    return {
        "recommendedBudgets": recommended_budgets,
        "insights": insights,
    }


# --- Endpoint 7: goal recommendation (protected) -----------------------
@router.get("/goal-recommendation", status_code=status.HTTP_200_OK)
def goal_recommendation(
    # Protected route — a valid Bearer token is required.
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, object]:
    """Analyze the user's goals against their savings capacity.

    For each goal, computes remaining amount, progress, an estimated number
    of months to completion (from monthly savings), and a status. Empty data
    is handled safely (returns a 200 with an empty list).

    Note: the Goal model stores the current saved amount in `saved_amount`,
    which is surfaced here as `currentAmount`.
    """
    # Step 1 — load all goals for this user.
    goals = (
        db.query(Goal)
        .filter(Goal.user_id == current_user.id)
        .all()
    )

    # Step 7 — no goals → return a safe empty payload (no exception).
    if not goals:
        return {
            "goals": [],
            "insights": ["No financial goals found."],
        }

    # Step 2 — total income (0 if the user has no income rows).
    total_income: float = (
        db.query(func.coalesce(func.sum(Income.amount), 0.0))
        .filter(Income.user_id == current_user.id)
        .scalar()
    )

    # Step 3 — total expense (0 if the user has no expense rows).
    total_expense: float = (
        db.query(func.coalesce(func.sum(Expense.amount), 0.0))
        .filter(Expense.user_id == current_user.id)
        .scalar()
    )

    # Step 4 — monthly savings (may be negative).
    monthly_savings: float = total_income - total_expense

    goal_items: list[dict[str, object]] = []
    insights: list[str] = []

    # Step 5 — build a recommendation per goal.
    for goal in goals:
        current_amount = goal.saved_amount
        target_amount = goal.target_amount

        # Remaining amount (never negative).
        remaining_amount = max(target_amount - current_amount, 0.0)

        # Progress percentage (guard against a zero target).
        if target_amount > 0:
            progress_percentage = round((current_amount / target_amount) * 100, 2)
        else:
            progress_percentage = 0

        # Estimated months to completion (only meaningful with positive savings).
        if current_amount >= target_amount:
            estimated_months: int | None = 0   # already achieved
        elif monthly_savings > 0:
            estimated_months = math.ceil(remaining_amount / monthly_savings)
        else:
            estimated_months = None

        # Status band.
        if current_amount >= target_amount:
            goal_status = "Completed"
        elif progress_percentage >= 75:
            goal_status = "Almost Complete"
        elif progress_percentage >= 40:
            goal_status = "On Track"
        else:
            goal_status = "Needs Attention"

        # Step 6 — per-goal insight.
        if goal_status == "Completed":
            insights.append(f"{goal.goal_name} goal has been completed.")
        elif goal_status in ("Almost Complete", "On Track"):
            insights.append(f"{goal.goal_name} is progressing well.")
        else:
            insights.append(
                f"Increase monthly savings to reach {goal.goal_name} faster."
            )

        goal_items.append(
            {
                "goalName": goal.goal_name,
                "targetAmount": target_amount,
                "currentAmount": current_amount,
                "remainingAmount": remaining_amount,
                "progressPercentage": progress_percentage,
                "estimatedMonths": estimated_months,
                "status": goal_status,
            }
        )

    # Closing insight when the user isn't saving enough to make progress.
    if monthly_savings <= 0:
        insights.append("This goal requires additional monthly savings.")
    else:
        insights.append(
            "Increasing monthly savings will help you complete remaining goals faster."
        )

    # Step 8 — camelCase response.
    return {
        "monthlySavings": monthly_savings,
        "goals": goal_items,
        "insights": insights,
    }


# --- Endpoint 8: financial tips (protected) ----------------------------
@router.get("/tips", status_code=status.HTTP_200_OK)
def financial_tips(
    # Protected route — a valid Bearer token is required.
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, object]:
    """Return personalized financial tips and an overall health rating.

    Derived from the user's aggregated income, expense, budget count, and
    goal count (all scoped to `current_user.id`). Empty data is handled
    safely — totals default to 0 and tips adapt accordingly.
    """
    # Aggregate income/expense totals (0 when the user has no rows).
    total_income: float = (
        db.query(func.coalesce(func.sum(Income.amount), 0.0))
        .filter(Income.user_id == current_user.id)
        .scalar()
    )
    total_expense: float = (
        db.query(func.coalesce(func.sum(Expense.amount), 0.0))
        .filter(Expense.user_id == current_user.id)
        .scalar()
    )

    # Monthly savings (may be negative).
    monthly_savings: float = total_income - total_expense

    # Count the user's budgets and goals.
    budget_count: int = (
        db.query(func.count(Budget.id))
        .filter(Budget.user_id == current_user.id)
        .scalar()
    )
    goal_count: int = (
        db.query(func.count(Goal.id))
        .filter(Goal.user_id == current_user.id)
        .scalar()
    )

    # Savings rate as a fraction (0 when income is zero, to avoid div-by-zero).
    savings_rate: float = (monthly_savings / total_income) if total_income > 0 else 0.0

    # --- Build the financial tips ---
    financial_tips: list[str] = []

    if total_income == 0:
        financial_tips.append("Add your income to receive personalized insights.")
    else:
        if savings_rate > 0.30:
            financial_tips.append(
                "Excellent! You are saving more than 30% of your income."
            )
        elif savings_rate < 0.10:
            financial_tips.append("Try saving at least 10% of your monthly income.")

        if total_expense > total_income:
            financial_tips.append("You are spending more than your income.")
        elif total_expense < total_income:
            financial_tips.append("Maintain your current spending habits.")

    if budget_count == 0:
        financial_tips.append("Create budgets to control your spending.")
    if goal_count == 0:
        financial_tips.append("Create financial goals to stay motivated.")

    # --- Determine financial health from the savings rate ---
    if savings_rate > 0.30:
        financial_health = "Excellent"
    elif savings_rate >= 0.20:
        financial_health = "Good"
    elif savings_rate >= 0.10:
        financial_health = "Average"
    else:
        financial_health = "Needs Improvement"

    # camelCase response.
    return {
        "financialHealth": financial_health,
        "monthlyIncome": total_income,
        "monthlyExpense": total_expense,
        "monthlySavings": monthly_savings,
        "financialTips": financial_tips,
    }


# --- Endpoint 9: AI chat (protected) -----------------------------------
@router.post("/chat", status_code=status.HTTP_200_OK)
def ai_chat(
    payload: dict,
    # Protected route — a valid Bearer token is required.
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, object]:
    """Answer a user's finance question with LLM-generated advice.

    Builds a prompt from the user's aggregated financial summary plus their
    question, then delegates to the OpenAI-backed AI service. Read-only: no
    database writes.
    """
    # Read and validate the incoming message.
    message = payload.get("message")
    if not message or not str(message).strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Message cannot be empty.",
        )

    # Collect the user's financial summary (scoped to current_user.id).
    total_income: float = (
        db.query(func.coalesce(func.sum(Income.amount), 0.0))
        .filter(Income.user_id == current_user.id)
        .scalar()
    )
    total_expense: float = (
        db.query(func.coalesce(func.sum(Expense.amount), 0.0))
        .filter(Expense.user_id == current_user.id)
        .scalar()
    )
    total_savings: float = total_income - total_expense
    budget_count: int = (
        db.query(func.count(Budget.id))
        .filter(Budget.user_id == current_user.id)
        .scalar()
    )
    goal_count: int = (
        db.query(func.count(Goal.id))
        .filter(Goal.user_id == current_user.id)
        .scalar()
    )

    # Build the prompt with the financial context and the user's question.
    prompt = (
        "You are FinPilot AI.\n\n"
        "User Financial Summary\n\n"
        f"Income:\n₹{total_income}\n\n"
        f"Expense:\n₹{total_expense}\n\n"
        f"Savings:\n₹{total_savings}\n\n"
        f"Budgets:\n{budget_count}\n\n"
        f"Goals:\n{goal_count}\n\n"
        "User Question:\n\n"
        f"{message}\n\n"
        "Provide short, practical financial advice."
    )

    # Delegate to the AI service; surface failures as a 500.
    try:
        answer = generate_ai_response(prompt)
    except RuntimeError as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e),
        )

    return {
        "question": message,
        "answer": answer,
        "user": current_user.email,
        "model": "gemini-2.5-flash",
    }
