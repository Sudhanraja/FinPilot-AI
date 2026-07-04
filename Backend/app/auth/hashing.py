"""
FinPilot AI – Password hashing utilities.

Centralizes secure password hashing and verification using bcrypt via
Passlib. Import these helpers wherever credentials are stored or checked
(e.g. registration and login services) so hashing logic lives in one place.

Plain-text passwords are never stored — only their bcrypt hashes.
This module contains no FastAPI routes and no JWT logic.
"""

from passlib.context import CryptContext

# --- Password hashing context -------------------------------------------
# Configure Passlib to use bcrypt. `deprecated="auto"` lets Passlib flag
# and transparently upgrade hashes if the scheme ever changes, keeping the
# app future-proof without manual migration of stored hashes.
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hash_password(password: str) -> str:
    """Hash a plain-text password using bcrypt.

    Args:
        password: The user's plain-text password.

    Returns:
        A securely salted bcrypt hash, safe to store in the database.
    """
    return pwd_context.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a plain-text password against a stored bcrypt hash.

    Used during login to compare the password entered by the user with the
    hash persisted in the database.

    Args:
        plain_password: The password supplied at login.
        hashed_password: The bcrypt hash stored in the database.

    Returns:
        True if the password matches the hash, False otherwise.
    """
    return pwd_context.verify(plain_password, hashed_password)
