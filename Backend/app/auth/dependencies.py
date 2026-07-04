"""
FinPilot AI – Authentication dependencies.

Provides the reusable `get_current_user` dependency that protects routes:
it reads the Bearer token from the Authorization header, verifies the JWT,
loads the corresponding user from PostgreSQL, and returns the User object.

Use it in any route that requires authentication:

    @router.get("/me", response_model=UserResponse)
    def me(current_user: User = Depends(get_current_user)):
        return current_user
"""

# 1. Imports — FastAPI, SQLAlchemy, and our auth/model/db modules
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from app.auth.jwt_handler import verify_token
from app.database import get_db
from app.models.user import User

# 2. OAuth2 scheme — tells FastAPI/Swagger where clients obtain a token.
#    Extracts the raw token from the "Authorization: Bearer <token>" header.
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")


# 3. Reusable dependency: resolve the authenticated user from the token.
def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> User:
    """Return the User identified by the request's Bearer token.

    Args:
        token: The Bearer token, injected by the OAuth2 scheme.
        db: A database session, injected by `get_db`.

    Returns:
        The authenticated `User` ORM object.

    Raises:
        HTTPException(401): If the token is missing/invalid/expired, has no
        subject, or no matching active user exists.
    """
    # Reused for every failure path so we never reveal *why* auth failed.
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials.",
        headers={"WWW-Authenticate": "Bearer"},
    )

    # DEBUG ONLY - REMOVE BEFORE PRODUCTION
    print("-------------------------")
    print("Bearer Token:")
    print(token)

    # 4–5. Verify the JWT. verify_token() returns the decoded claims dict,
    #      or None if the token is invalid or expired.
    payload = verify_token(token)

    # DEBUG ONLY - REMOVE BEFORE PRODUCTION
    print("\nDecoded Payload:")
    print(payload)

    if payload is None:
        # DEBUG ONLY - REMOVE BEFORE PRODUCTION
        print("Token verification failed")
        print("-------------------------")
        raise credentials_exception

    # 6. Extract the subject (we encode the user's email as "sub" at login).
    email: str | None = payload.get("sub")

    # DEBUG ONLY - REMOVE BEFORE PRODUCTION
    print("\nEmail:")
    print(email)

    if not email:
        # DEBUG ONLY - REMOVE BEFORE PRODUCTION
        print("Email missing from payload")
        print("-------------------------")
        raise credentials_exception

    # 7. Look the user up in PostgreSQL via SQLAlchemy 2.x.
    user = db.query(User).filter(User.email == email).first()

    # DEBUG ONLY - REMOVE BEFORE PRODUCTION
    print("\nUser Found:")
    print(user)

    # 8–9. No such user → reject; inactive user → also reject.
    if user is None:
        # DEBUG ONLY - REMOVE BEFORE PRODUCTION
        print("User not found")
        print("-------------------------")
        raise credentials_exception

    # DEBUG ONLY - REMOVE BEFORE PRODUCTION
    print("\nActive:")
    print(user.is_active)

    if not user.is_active:
        # DEBUG ONLY - REMOVE BEFORE PRODUCTION
        print("User inactive")
        print("-------------------------")
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Inactive user account.",
        )

    # DEBUG ONLY - REMOVE BEFORE PRODUCTION
    print("\nAuthentication Successful")
    print("-------------------------")

    # Authentication succeeded — hand the User object to the route.
    return user
