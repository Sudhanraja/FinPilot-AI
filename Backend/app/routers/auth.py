"""
FinPilot AI – Authentication routes.

Exposes user registration and login endpoints. Passwords are hashed with
bcrypt; login returns a JWT access token.
"""

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from app.auth.dependencies import get_current_user
from app.auth.hashing import hash_password, verify_password
from app.auth.jwt_handler import create_access_token
from app.database import get_db
from app.models.user import User
from app.schemas.token import Token
from app.schemas.user import (
    AvatarUpdate,
    OtpRequestResponse,
    OtpVerify,
    UserRegister,
    UserResponse,
    UserUpdate,
)
from app.services import otp_service

# All routes here are grouped under /auth in the docs.
router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post(
    "/register",
    response_model=UserResponse,
    response_model_by_alias=True,  # emit camelCase `fullName` in the response
    status_code=status.HTTP_201_CREATED,
)
def register(payload: UserRegister, db: Session = Depends(get_db)):
    """Register a new user.

    Accepts JSON with `fullName`, `email`, `phone`, `password`. Rejects
    duplicate emails/phones, hashes the password, stores the user, and
    returns the public fields (never the password).
    """
    # DEBUG ONLY - REMOVE BEFORE PRODUCTION
    print("========== REGISTER DEBUG ==========")
    print("Request received")
    print("Payload:", payload)

    # DEBUG ONLY - REMOVE BEFORE PRODUCTION
    print("Checking duplicate email...")
    # Reject if the email is already registered.
    if db.query(User).filter(User.email == payload.email).first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email already exists.",
        )

    # DEBUG ONLY - REMOVE BEFORE PRODUCTION
    print("Checking duplicate phone...")
    # Reject if the phone is already registered (the column is unique).
    if db.query(User).filter(User.phone == payload.phone).first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this phone number already exists.",
        )

    # DEBUG ONLY - REMOVE BEFORE PRODUCTION
    print("Creating User object...")
    # Create the user with the real phone and a securely hashed password.
    # `payload.full_name` is populated from the JSON `fullName` via the alias.
    new_user = User(
        full_name=payload.full_name,
        email=payload.email,
        phone=payload.phone,
        password_hash=hash_password(payload.password),
        occupation=payload.occupation,
        monthly_income=payload.monthly_income,
    )
    # DEBUG ONLY - REMOVE BEFORE PRODUCTION
    print("User object created.")

    # DEBUG ONLY - REMOVE BEFORE PRODUCTION
    print("Adding user to session...")
    db.add(new_user)
    # DEBUG ONLY - REMOVE BEFORE PRODUCTION
    print("User added.")

    try:
        # DEBUG ONLY - REMOVE BEFORE PRODUCTION
        print("Committing transaction...")
        db.commit()
        # DEBUG ONLY - REMOVE BEFORE PRODUCTION
        print("Commit successful.")

        # DEBUG ONLY - REMOVE BEFORE PRODUCTION
        print("Refreshing user...")
        db.refresh(new_user)
        # DEBUG ONLY - REMOVE BEFORE PRODUCTION
        print("Refresh successful.")
    except Exception as exc:
        # DEBUG ONLY - REMOVE BEFORE PRODUCTION
        print("EXCEPTION during commit/refresh:", repr(exc))
        # Roll back so the session is usable, then re-raise the original error.
        db.rollback()
        raise

    # DEBUG ONLY - REMOVE BEFORE PRODUCTION
    print("Inserted User:")
    print("ID =", new_user.id)
    print("Email =", new_user.email)
    print("Full Name =", new_user.full_name)
    print("Returning response...")
    print("====================================")

    return new_user


@router.post("/login", response_model=Token)
def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
    """Authenticate a user and return a JWT access token.

    Uses OAuth2PasswordRequestForm so the request is sent as form data
    (`username` + `password`). This makes the endpoint compatible with
    Swagger UI's "Authorize" button (OAuth2 Password Flow). We treat the
    standard `username` field as the user's email.
    """
    # The OAuth2 form uses `username` for the identifier — here it's the email.
    user = db.query(User).filter(User.email == form_data.username).first()

    # Use the same error for "no user" and "bad password" to avoid leaking
    # which emails are registered.
    if not user or not verify_password(form_data.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Issue a token identifying the user by email (the "sub" claim).
    access_token = create_access_token(data={"sub": user.email})
    return Token(access_token=access_token, token_type="bearer")


@router.get("/me", response_model=UserResponse, response_model_by_alias=True)
def read_current_user(current_user: User = Depends(get_current_user)):
    """Return the profile of the currently authenticated user.

    Protected route: requires a valid Bearer token. The `get_current_user`
    dependency verifies the JWT and loads the matching user from the
    database, raising 401 if authentication fails.
    """
    return current_user


def _validate_profile_change(
    payload: UserUpdate, current_user: User, db: Session
) -> tuple[dict, bool]:
    """Validate a requested profile change without applying it.

    Returns `(changes, sensitive)` where `changes` maps user attributes to
    their new values (only fields that actually differ) and `sensitive` is
    True if the email or phone is changing (→ OTP required). Raises 400 on a
    uniqueness clash with another account.
    """
    changes: dict = {}
    sensitive = False

    # Email change — enforce uniqueness against other accounts.
    if payload.email is not None and payload.email != current_user.email:
        clash = (
            db.query(User)
            .filter(User.email == payload.email, User.id != current_user.id)
            .first()
        )
        if clash:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="An account with this email already exists.",
            )
        changes["email"] = payload.email
        sensitive = True

    # Phone change — enforce uniqueness against other accounts.
    if payload.phone is not None and payload.phone != current_user.phone:
        clash = (
            db.query(User)
            .filter(User.phone == payload.phone, User.id != current_user.id)
            .first()
        )
        if clash:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="An account with this phone number already exists.",
            )
        changes["phone"] = payload.phone
        sensitive = True

    # Name change — no uniqueness constraint, not sensitive.
    if payload.full_name is not None and payload.full_name != current_user.full_name:
        changes["full_name"] = payload.full_name

    return changes, sensitive


def _apply_changes(current_user: User, changes: dict, db: Session) -> User:
    """Apply a validated `changes` dict to the user and persist it."""
    for attr, value in changes.items():
        setattr(current_user, attr, value)
    db.commit()
    db.refresh(current_user)
    return current_user


@router.patch(
    "/me",
    response_model=OtpRequestResponse,
    response_model_by_alias=True,
)
def update_current_user(
    payload: UserUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Request a profile update (name / email / phone).

    - Non-sensitive changes (name only) are applied immediately.
    - Changing email or phone issues a one-time password that must be
      confirmed via POST /auth/me/verify-otp before the change takes effect.
      In this dev setup the OTP is returned in `devOtp` instead of being
      emailed/SMSed.
    """
    changes, sensitive = _validate_profile_change(payload, current_user, db)

    # Nothing actually changed.
    if not changes:
        return OtpRequestResponse(
            otp_required=False,
            message="No changes to save.",
            user=UserResponse.model_validate(current_user),
        )

    # Sensitive change → issue an OTP and defer the update until verified.
    if sensitive:
        code = otp_service.generate_otp(current_user.id, changes)
        # DEV ONLY: also log the code so it's visible in the server console.
        print(f"[OTP] user={current_user.id} code={code}")
        return OtpRequestResponse(
            otp_required=True,
            message="Enter the OTP sent to verify this change.",
            dev_otp=code,
        )

    # Name-only change → apply right away.
    _apply_changes(current_user, changes, db)
    return OtpRequestResponse(
        otp_required=False,
        message="Profile updated successfully.",
        user=UserResponse.model_validate(current_user),
    )


@router.post(
    "/me/verify-otp",
    response_model=UserResponse,
    response_model_by_alias=True,
)
def verify_profile_otp(
    payload: OtpVerify,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Confirm a pending email/phone change with its OTP code.

    On success the stored change is applied and the updated user returned.
    A wrong/expired code returns 400.
    """
    changes = otp_service.verify_otp(current_user.id, payload.otp)
    if changes is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired OTP. Please try again.",
        )

    # Re-check uniqueness at verify time in case another account claimed the
    # email/phone during the OTP window.
    if "email" in changes:
        clash = (
            db.query(User)
            .filter(User.email == changes["email"], User.id != current_user.id)
            .first()
        )
        if clash:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="An account with this email already exists.",
            )
    if "phone" in changes:
        clash = (
            db.query(User)
            .filter(User.phone == changes["phone"], User.id != current_user.id)
            .first()
        )
        if clash:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="An account with this phone number already exists.",
            )

    return _apply_changes(current_user, changes, db)


# Max accepted avatar payload (~2 MB image → ~2.7 MB as base64). Guards
# against oversized uploads bloating the database / request body.
MAX_AVATAR_CHARS = 3_000_000


@router.patch(
    "/me/avatar",
    response_model=UserResponse,
    response_model_by_alias=True,
)
def update_avatar(
    payload: AvatarUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Update the authenticated user's profile picture.

    Accepts a base64 data URL in `avatarUrl`, stores it on the user, and
    returns the updated profile. Protected: requires a valid Bearer token.
    """
    data_url = payload.avatar_url.strip()

    # Basic validation: must be an image data URL and within the size cap.
    if not data_url.startswith("data:image/"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Avatar must be an image data URL.",
        )
    if len(data_url) > MAX_AVATAR_CHARS:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Image is too large. Please choose one under ~2 MB.",
        )

    current_user.avatar_url = data_url
    db.commit()
    db.refresh(current_user)
    return current_user
