"""
FinPilot AI – Application entry point.

Creates the FastAPI app, ensures all database tables exist, and exposes
the root endpoint. Feature routers will be included here as the backend
grows.

Run locally:
    uvicorn app.main:app --reload
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# Database engine + declarative Base used to create the schema.
from app.database import Base, engine

# Importing the models package registers every model on Base.metadata
# so SQLAlchemy can discover them when creating tables. (Imported for the
# registration side effect, not for direct use here.)
import app.models  # noqa: F401

# --- Create database tables -------------------------------------------
# Creates any tables that don't yet exist based on the registered models.
# Safe to run on startup: existing tables are left untouched.
# (For schema changes/migrations, use Alembic in production.)
Base.metadata.create_all(bind=engine)

# --- Lightweight column migrations ------------------------------------
# create_all() adds missing *tables* but never alters existing ones, so a
# new column on an already-created table won't appear. Until Alembic is
# adopted, add such columns idempotently here on startup.
from sqlalchemy import inspect, text  # noqa: E402


def _ensure_user_columns() -> None:
    """Add any missing columns on the existing users table (idempotent).

    create_all() creates missing tables but never alters existing ones, so
    columns added after the table's first creation must be back-filled here
    until Alembic is adopted. Each entry maps column name → SQL type.
    """
    added_columns = {
        "avatar_url": "TEXT",
        "occupation": "VARCHAR(50)",
        "monthly_income": "DOUBLE PRECISION",
    }

    inspector = inspect(engine)
    if "users" not in inspector.get_table_names():
        return  # create_all() will have made the table with all columns.

    existing = {col["name"] for col in inspector.get_columns("users")}
    missing = {name: sql for name, sql in added_columns.items() if name not in existing}
    if missing:
        with engine.begin() as conn:
            for name, sql_type in missing.items():
                conn.execute(text(f"ALTER TABLE users ADD COLUMN {name} {sql_type}"))


_ensure_user_columns()

# --- FastAPI application ------------------------------------------------
app = FastAPI(
    title="FinPilot AI API",
    description="AI Powered Personal Finance Advisor",
    version="1.0.0",
)

# --- CORS ---------------------------------------------------------------
# Allow the React (Vite) dev server to call this API from the browser.
# Without this, browser requests from the frontend are blocked by CORS.
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Routers ------------------------------------------------------------
# Authentication endpoints (/auth/register, /auth/login).
from app.routers import auth  # noqa: E402

# ADDED: Income endpoints (/income, /income/test).
from app.routers import income  # noqa: E402

# ADDED: Expense endpoints (/expense, /expense/test).
from app.routers import expense  # noqa: E402

# ADDED: Dashboard endpoints (/dashboard, /dashboard/test).
from app.routers import dashboard  # noqa: E402
from app.routers import budget
from app.routers import ai
app.include_router(ai.router)

from app.routers import goal
app.include_router(goal.router)

app.include_router(budget.router)

app.include_router(auth.router)

# ADDED: register the Income router.
app.include_router(income.router)

# ADDED: register the Expense router.
app.include_router(expense.router)

# ADDED: register the Dashboard router.
# prefix/tags are already set on dashboard.router, so we don't repeat them here.
app.include_router(dashboard.router)


# --- Routes -------------------------------------------------------------
@app.get("/")
def home():
    """Root endpoint — confirms the API is up and running."""
    return {
        "message": "Welcome to FinPilot AI Backend 🚀"
    }
