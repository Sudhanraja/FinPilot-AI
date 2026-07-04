# FinPilot AI – Backend

FastAPI backend for **FinPilot AI**, an AI-powered Personal Finance Advisor.

> ⚠️ Scaffold only — folders and empty modules are in place. No business logic,
> models, or API endpoints have been implemented yet.

## Project structure

```
backend/
├── app/
│   ├── main.py            # FastAPI app entry point (app creation, router includes)
│   ├── config.py          # Settings loaded from environment (.env)
│   ├── database.py        # SQLAlchemy engine, session, Base
│   ├── auth/              # Authentication (JWT, password hashing, login flow)
│   ├── routers/           # API route definitions (REST endpoints)
│   ├── models/            # SQLAlchemy ORM models (DB tables)
│   ├── schemas/           # Pydantic schemas (request/response validation)
│   ├── services/          # Business logic / service layer
│   ├── ai/                # AI integration (financial insights, advisor)
│   ├── middleware/        # Custom middleware (CORS, logging, errors)
│   ├── utils/             # Helpers / shared utilities
│   └── dependencies/      # Reusable FastAPI dependencies (auth, DB session)
├── tests/                 # Pytest test suite
├── requirements.txt       # Python dependencies
├── .env                   # Local environment variables (git-ignored)
├── .gitignore
└── README.md
```

## Tech stack

- **FastAPI** + **Uvicorn** — REST API framework & ASGI server
- **PostgreSQL** + **SQLAlchemy** + **Alembic** — database & migrations
- **JWT** (python-jose) + **passlib/bcrypt** — authentication & password hashing
- **Pydantic** / **pydantic-settings** — validation & config
- **Anthropic (Claude)** — AI-powered financial insights

## Getting started

```bash
# 1. Create & activate a virtual environment
python -m venv .venv
.venv\Scripts\activate        # Windows (PowerShell)
# source .venv/bin/activate   # macOS / Linux

# 2. Install dependencies
pip install -r requirements.txt

# 3. Configure environment
#    Edit .env with your database URL, secret key, and API keys.

# 4. Run the development server (once main.py is implemented)
uvicorn app.main:app --reload
```

The API will be available at `http://localhost:8000`, with interactive docs
at `http://localhost:8000/docs`.

## Conventions

- **Routers** expose endpoints and delegate to **services**.
- **Services** hold business logic and talk to **models** via the DB session.
- **Schemas** (Pydantic) validate input/output; **models** (SQLAlchemy) map to tables.
- **dependencies/** provides shared injectables (DB session, current user).
- Keep secrets in `.env` — never commit them.
