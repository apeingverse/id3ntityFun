from datetime import datetime, timedelta
from jose import jwt, JWTError
from app.core.config import settings

ALGORITHM = settings.JWT_ALG  # "HS256"
SECRET = settings.JWT_SECRET
TTL_MIN = settings.ACCESS_TOKEN_EXPIRES_MINUTES


def create_access_token(sub: str, extra: dict | None = None) -> tuple[str, int]:
    """
    Returns (token, expires_in_seconds)
    sub: subject (use your internal user UUID string)
    extra: optional claims (e.g., {"airkit_id": "...", "email": "..."} )
    """
    now = datetime.utcnow()
    exp = now + timedelta(minutes=TTL_MIN)
    payload = {
        "sub": sub,
        "iat": int(now.timestamp()),
        "exp": int(exp.timestamp()),
        "iss": "id3ntity-backend",
        "aud": "id3ntity-api",
    }
    if extra:
        payload.update(extra)

    token = jwt.encode(payload, SECRET, algorithm=ALGORITHM)
    return token, int((exp - now).total_seconds())


def verify_access_token(token: str) -> dict | None:
    """
    Verify and decode a JWT access token.
    Returns the payload dict if valid, otherwise None.
    """
    try:
        payload = jwt.decode(
            token,
            SECRET,
            algorithms=[ALGORITHM],
            audience="id3ntity-api",
            issuer="id3ntity-backend",
        )
        return payload
    except JWTError:
        return None