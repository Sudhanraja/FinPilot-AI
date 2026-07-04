from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


def validate_phone(value: str | None) -> str | None:
    """Normalize and validate a phone number: exactly 10 digits.

    Strips spaces/dashes, then rejects anything that isn't 10 digits. None
    passes through (used for optional fields on update).
    """
    if value is None:
        return None
    digits = "".join(ch for ch in value if ch.isdigit())
    if len(digits) != 10:
        raise ValueError("Phone number must be exactly 10 digits.")
    return digits


class UserRegister(BaseModel):
    """Registration payload.

    The JSON uses camelCase `fullName` (matching the frontend), while the
    Python attribute stays snake_case `full_name`. `alias="fullName"` +
    `populate_by_name=True` lets the model accept either form.
    """

    # `full_name` in Python, but accepted/serialized as `fullName` in JSON.
    full_name: str = Field(alias="fullName")
    email: EmailStr
    phone: str
    password: str
    # Optional profile info collected on the register form. Accepts either
    # camelCase (monthlyIncome) or snake_case (monthly_income) from the client.
    occupation: str | None = None
    monthly_income: float | None = Field(default=None, alias="monthlyIncome")

    model_config = ConfigDict(populate_by_name=True)

    _check_phone = field_validator("phone")(validate_phone)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserUpdate(BaseModel):
    """Payload for editing profile details (name / email / phone).

    All fields are optional so the client can send only what changed. JSON
    uses camelCase `fullName`; the Python attribute stays snake_case.
    """

    full_name: str | None = Field(default=None, alias="fullName", min_length=1)
    email: EmailStr | None = None
    phone: str | None = Field(default=None, min_length=1)

    model_config = ConfigDict(populate_by_name=True)

    _check_phone = field_validator("phone")(validate_phone)


class OtpRequestResponse(BaseModel):
    """Response to a profile-change request.

    If the change touches a sensitive field (email/phone), an OTP is issued
    and `otpRequired` is True; otherwise the change was applied immediately.
    `devOtp` carries the code only in development (dev-mode delivery).
    """

    otp_required: bool = Field(alias="otpRequired")
    message: str
    # Present only in dev mode when an OTP was issued. None otherwise.
    dev_otp: str | None = Field(default=None, alias="devOtp")
    # The updated user, present only when the change applied immediately.
    user: "UserResponse | None" = None

    model_config = ConfigDict(populate_by_name=True)


class OtpVerify(BaseModel):
    """Payload to confirm a pending profile change with an OTP code."""

    otp: str = Field(min_length=4, max_length=8)

    model_config = ConfigDict(populate_by_name=True)


class AvatarUpdate(BaseModel):
    """Payload for updating the user's profile picture.

    `avatarUrl` is a base64 data URL (e.g. "data:image/png;base64,iVBOR...").
    """

    avatar_url: str = Field(alias="avatarUrl")

    model_config = ConfigDict(populate_by_name=True)


class UserResponse(BaseModel):
    """Public user representation returned by the API.

    Reads from the SQLAlchemy model (`from_attributes`) and emits camelCase
    `fullName` in the JSON response via the alias + `by_alias` serialization.
    """

    id: int
    full_name: str = Field(alias="fullName")
    email: EmailStr
    phone: str
    # Base64 data URL of the profile picture, or None if not set.
    avatar_url: str | None = Field(default=None, alias="avatarUrl")
    occupation: str | None = None
    monthly_income: float | None = Field(default=None, alias="monthlyIncome")

    # from_attributes: build from ORM objects.
    # populate_by_name: allow constructing with either `full_name` or `fullName`.
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)


# OtpRequestResponse references UserResponse before it's defined (forward
# ref), so resolve it now that UserResponse exists.
OtpRequestResponse.model_rebuild()
