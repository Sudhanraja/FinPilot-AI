"""
FinPilot AI – OTP service (development mode).

Generates and verifies short-lived one-time passwords used to confirm
sensitive profile changes (email / phone). In this dev setup the OTP is
returned to the client in the API response instead of being emailed/SMSed —
swap `generate_otp` / the router to a real email/SMS provider for production.

NOTE: OTPs are held in an in-process dict, so this works for a single
uvicorn worker (the default dev setup). For multiple workers or production,
back this with Redis or a database table instead.
"""

import secrets
from dataclasses import dataclass

# OTPs live for this many seconds after being issued.
OTP_TTL_SECONDS = 5 * 60

# Wrong-attempt cap before an OTP is invalidated (basic brute-force guard).
MAX_ATTEMPTS = 5


@dataclass
class _PendingOtp:
    """An issued OTP plus the change it authorizes."""

    code: str
    expires_at: float  # monotonic-ish deadline (see _now)
    attempts: int
    # The profile change this OTP confirms, so verification applies exactly
    # what was requested — not whatever the client re-sends.
    payload: dict


# Keyed by user id → the single outstanding OTP for that user.
_pending: dict[int, _PendingOtp] = {}


def _now() -> float:
    """Current wall-clock seconds. Isolated so tests can monkeypatch it."""
    import time

    return time.time()


def generate_otp(user_id: int, payload: dict) -> str:
    """Create and store a 6-digit OTP for `user_id`, returning the code.

    Any previously issued OTP for the user is replaced. `payload` is the
    validated change (fullName/email/phone) to apply once verified.
    """
    code = f"{secrets.randbelow(1_000_000):06d}"
    _pending[user_id] = _PendingOtp(
        code=code,
        expires_at=_now() + OTP_TTL_SECONDS,
        attempts=0,
        payload=payload,
    )
    return code


def verify_otp(user_id: int, code: str) -> dict | None:
    """Validate `code` for `user_id`.

    Returns the stored change payload on success (and consumes the OTP), or
    None if there is no OTP, it has expired, too many attempts were made, or
    the code doesn't match.
    """
    entry = _pending.get(user_id)
    if entry is None:
        return None

    # Expired → drop it.
    if _now() > entry.expires_at:
        _pending.pop(user_id, None)
        return None

    # Too many wrong tries → invalidate.
    if entry.attempts >= MAX_ATTEMPTS:
        _pending.pop(user_id, None)
        return None

    # Constant-time compare to avoid leaking the code via timing.
    if not secrets.compare_digest(entry.code, code.strip()):
        entry.attempts += 1
        return None

    # Success — consume the OTP so it can't be reused.
    _pending.pop(user_id, None)
    return entry.payload
