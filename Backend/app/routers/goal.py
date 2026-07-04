"""
FinPilot AI – Financial Goals routes.

CRUD + analytics endpoints for a user's financial goals. All data routes are
protected and scoped to the authenticated user, so users can only read or
modify their own goals. CRUD is implemented directly in the router, following
the Income, Expense, and Budget router style.
"""

# Imports — FastAPI, SQLAlchemy, auth, models, and schemas.
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.auth.dependencies import get_current_user
from app.database import get_db
from app.models.goal import Goal
from app.models.user import User
from app.schemas.goal import (
    GoalCreate,
    GoalProgressResponse,
    GoalResponse,
    GoalSummaryResponse,
    GoalUpdate,
)

# Router grouped under /goals with the "Financial Goals" tag in the docs.
router = APIRouter(prefix="/goals", tags=["Financial Goals"])


# --- Endpoint 1: health check (no auth) --------------------------------
@router.get("/test", status_code=status.HTTP_200_OK)
def goals_test() -> dict[str, str]:
    """Confirm the financial goals router is wired up and reachable."""
    return {"message": "Financial Goals router is working!"}


# --- Endpoint 8: summary (defined BEFORE /{goal_id} so the literal -----
#     "summary" path isn't captured as a goal_id) --------------------- #
@router.get("/summary", response_model=GoalSummaryResponse)
def goals_summary(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> GoalSummaryResponse:
    """Return aggregate stats across all of the user's goals.

    A goal is "completed" when saved_amount >= target_amount. Totals are
    computed in the database with aggregate functions.
    """
    # Totals via SQL aggregates (coalesce → 0 when the user has no goals).
    total_goals = (
        db.query(func.count(Goal.id))
        .filter(Goal.user_id == current_user.id)
        .scalar()
    )
    completed_goals = (
        db.query(func.count(Goal.id))
        .filter(
            Goal.user_id == current_user.id,
            Goal.saved_amount >= Goal.target_amount,
        )
        .scalar()
    )
    total_target = (
        db.query(func.coalesce(func.sum(Goal.target_amount), 0.0))
        .filter(Goal.user_id == current_user.id)
        .scalar()
    )
    total_saved = (
        db.query(func.coalesce(func.sum(Goal.saved_amount), 0.0))
        .filter(Goal.user_id == current_user.id)
        .scalar()
    )

    return GoalSummaryResponse(
        totalGoals=total_goals,
        completedGoals=completed_goals,
        activeGoals=total_goals - completed_goals,
        totalTargetAmount=total_target,
        totalSavedAmount=total_saved,
    )


# --- Endpoint 2: create -------------------------------------------------
@router.post(
    "",
    response_model=GoalResponse,
    response_model_by_alias=True,            # emit camelCase (goalName, ...)
    status_code=status.HTTP_201_CREATED,
)
def create_goal(
    payload: GoalCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Goal:
    """Create a goal owned by the authenticated user.

    The owner is taken from the JWT (`current_user.id`); the client can
    never set `user_id` directly.
    """
    new_goal = Goal(
        user_id=current_user.id,             # owner from token, never the client
        goal_name=payload.goal_name,
        target_amount=payload.target_amount,
        saved_amount=payload.saved_amount,
        target_date=payload.target_date,
    )

    try:
        db.add(new_goal)
        db.commit()
        db.refresh(new_goal)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to create goal.",
        )

    return new_goal


# --- Endpoint 3: list ---------------------------------------------------
@router.get(
    "",
    response_model=list[GoalResponse],
    response_model_by_alias=True,
)
def list_goals(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[Goal]:
    """Return all goals owned by the authenticated user, newest first."""
    goals = (
        db.query(Goal)
        .filter(Goal.user_id == current_user.id)     # scope to this user
        .order_by(Goal.created_at.desc())            # newest first
        .all()
    )
    return goals


# --- Endpoint 4: read one ----------------------------------------------
@router.get(
    "/{goal_id}",
    response_model=GoalResponse,
    response_model_by_alias=True,
)
def get_goal(
    goal_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Goal:
    """Return one goal owned by the authenticated user (404 otherwise)."""
    goal = (
        db.query(Goal)
        .filter(Goal.id == goal_id, Goal.user_id == current_user.id)
        .first()
    )

    if goal is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Goal not found",
        )

    return goal


# --- Endpoint 7: per-goal progress -------------------------------------
@router.get("/{goal_id}/progress", response_model=GoalProgressResponse)
def goal_progress(
    goal_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> GoalProgressResponse:
    """Return computed progress for a single goal owned by the user."""
    goal = (
        db.query(Goal)
        .filter(Goal.id == goal_id, Goal.user_id == current_user.id)
        .first()
    )

    if goal is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Goal not found",
        )

    # Compute progress values (guard against a zero/negative target).
    remaining = max(goal.target_amount - goal.saved_amount, 0.0)
    if goal.target_amount > 0:
        percentage = min((goal.saved_amount / goal.target_amount) * 100, 100.0)
    else:
        percentage = 0.0
    completed = goal.saved_amount >= goal.target_amount

    return GoalProgressResponse(
        goalName=goal.goal_name,
        targetAmount=goal.target_amount,
        savedAmount=goal.saved_amount,
        remainingAmount=remaining,
        progressPercentage=round(percentage, 2),
        completed=completed,
    )


# --- Endpoint 5: update -------------------------------------------------
@router.put(
    "/{goal_id}",
    response_model=GoalResponse,
    response_model_by_alias=True,
)
def update_goal(
    goal_id: int,
    payload: GoalUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Goal:
    """Update a goal owned by the user; only supplied fields are changed."""
    goal = (
        db.query(Goal)
        .filter(Goal.id == goal_id, Goal.user_id == current_user.id)
        .first()
    )

    if goal is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Goal not found",
        )

    # Apply only the fields the client actually sent (Pydantic v2).
    update_data = payload.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(goal, field, value)

    # Stamp the update time explicitly in UTC.
    goal.updated_at = datetime.now(timezone.utc)

    try:
        db.commit()
        db.refresh(goal)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to update goal.",
        )

    return goal


# --- Endpoint 6: delete -------------------------------------------------
@router.delete("/{goal_id}", status_code=status.HTTP_200_OK)
def delete_goal(
    goal_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    """Delete a goal owned by the authenticated user (404 otherwise)."""
    goal = (
        db.query(Goal)
        .filter(Goal.id == goal_id, Goal.user_id == current_user.id)
        .first()
    )

    if goal is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Goal not found",
        )

    try:
        db.delete(goal)
        db.commit()
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to delete goal.",
        )

    return {"message": "Goal deleted successfully."}
