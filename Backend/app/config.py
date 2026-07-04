"""
FinPilot AI – Application configuration.

Loads and validates environment variables from the `.env` file into a
typed `Settings` object using pydantic-settings. Import the shared
`settings` instance anywhere in the app instead of reading os.environ
directly — this keeps configuration centralized, typed, and testable.

Usage:
    from app.config import settings
    print(settings.APP_NAME)
    engine = create_engine(settings.DATABASE_URL)
"""

from functools import lru_cache

from pydantic import computed_field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Strongly-typed application settings loaded from the environment."""

    # --- PostgreSQL ---
    DATABASE_HOST: str
    DATABASE_PORT: int = 5432
    DATABASE_NAME: str
    DATABASE_USER: str
    DATABASE_PASSWORD: str

    # --- JWT / Security ---
    SECRET_KEY: str
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60

    # --- AI / Gemini ---
    GEMINI_API_KEY: str

    # --- Application ---
    APP_NAME: str = "FinPilot AI"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False

    @computed_field  # type: ignore[prop-decorator]
    @property
    def DATABASE_URL(self) -> str:
        """Assemble the SQLAlchemy PostgreSQL connection URL from parts."""
        return (
            f"postgresql://{self.DATABASE_USER}:{self.DATABASE_PASSWORD}"
            f"@{self.DATABASE_HOST}:{self.DATABASE_PORT}/{self.DATABASE_NAME}"
        )

    # Tell pydantic where to read the .env file and how to behave.
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",  # ignore unrelated env vars rather than erroring
    )


@lru_cache
def get_settings() -> Settings:
    """
    Return a cached Settings instance.

    Caching ensures the .env file is parsed only once per process and
    makes settings easy to override in tests via dependency injection.
    """
    return Settings()


# Shared, ready-to-import settings instance.
settings = get_settings()
