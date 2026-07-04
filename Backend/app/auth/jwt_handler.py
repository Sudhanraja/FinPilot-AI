"""
FinPilot AI – JWT token utilities.

Creates and verifies JSON Web Tokens for authentication using python-jose.
Configuration (secret key, algorithm, expiry) is read from application
settings. This module contains no FastAPI routes.
"""

# 1. Import libraries
from datetime import datetime, timedelta, timezone

from jose import JWTError, jwt

# 2. Load configuration (secret key, algorithm, token expiry)
from app.config import settings


# 3. create_access_token()
def create_access_token(data: dict, expires_minutes: int | None = None) -> str:
    """Create a signed JWT access token.

    Args:
        data: Claims to encode (e.g. {"sub": user_email}).
        expires_minutes: Optional override for token lifetime.

    Returns:
        The encoded JWT as a string.
    """
    to_encode = data.copy()
    minutes = expires_minutes or settings.ACCESS_TOKEN_EXPIRE_MINUTES
    expire = datetime.now(timezone.utc) + timedelta(minutes=minutes)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


# 4. verify_token()
def verify_token(token: str) -> dict | None:
    """Verify and decode a JWT access token.

    Args:
        token: The encoded JWT string.

    Returns:
        The decoded claims dict if the token is valid and unexpired,
        otherwise None.
    """
    # DEBUG ONLY - REMOVE BEFORE PRODUCTION
    print("-------------------------")
    print("Received Token:")
    print(token)
    print("\nSECRET_KEY:")
    print(settings.SECRET_KEY[:10] + "...")
    print("\nALGORITHM:")
    print(settings.ALGORITHM)

    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])

        # DEBUG ONLY - REMOVE BEFORE PRODUCTION
        print("\nDecoded Payload:")
        print(payload)
        print("-------------------------")

        return payload
    except JWTError as e:
        # DEBUG ONLY - REMOVE BEFORE PRODUCTION
        print("\nJWT Decode Error:")
        print(str(e))
        print("-------------------------")

        return None
