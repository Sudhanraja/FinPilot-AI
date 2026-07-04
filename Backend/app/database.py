"""
FinPilot AI – Database setup (SQLAlchemy + PostgreSQL).

Defines the SQLAlchemy engine, session factory, declarative `Base`, and a
`get_db` dependency that yields a request-scoped session and guarantees it
is closed afterwards.

- `Base`   : models inherit from this (e.g. `class User(Base): ...`).
- `get_db` : FastAPI dependency — inject with `db: Session = Depends(get_db)`.

No models are defined here yet; they live under `app/models/`.
"""

from collections.abc import Generator

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.config import settings


# --- Engine -------------------------------------------------------------
# `pool_pre_ping` transparently checks connections before use so stale
# PostgreSQL connections are recycled instead of raising errors. `echo`
# mirrors SQL to the logs only while DEBUG is on.
engine = create_engine(
    settings.DATABASE_URL,
    pool_pre_ping=True,
    echo=settings.DEBUG,
)

# --- Session factory ----------------------------------------------------
# autoflush/autocommit off is the standard, predictable transaction model:
# changes are flushed/committed explicitly by the caller.
SessionLocal = sessionmaker(
    bind=engine,
    autoflush=False,
    autocommit=False,
)


# --- Declarative base ---------------------------------------------------
class Base(DeclarativeBase):
    """Base class for all ORM models (SQLAlchemy 2.0 style)."""
    pass


# --- Dependency ---------------------------------------------------------
def get_db() -> Generator[Session, None, None]:
    """
    Provide a transactional database session for the request lifecycle.

    Yields a session and always closes it once the request is done, even
    if an exception is raised.

    Usage in a route:
        @router.get("/items")
        def list_items(db: Session = Depends(get_db)):
            ...
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
