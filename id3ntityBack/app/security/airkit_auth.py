# app/security/airkit_auth.py

import os
from datetime import datetime, timedelta
import jwt  # PyJWT

PARTNER_ID = os.getenv("AIRKIT_PARTNER_ID")
PRIVATE_KEY_PATH = os.getenv("AIRKIT_PRIVATE_KEY_PATH", "/etc/secrets/airkit_private.key")
KID = os.getenv("AIRKIT_KEY_ID")

if not PARTNER_ID or not PRIVATE_KEY_PATH or not KID:
    raise RuntimeError("AIRKIT_PARTNER_ID, AIRKIT_PRIVATE_KEY_PATH, and AIRKIT_KEY_ID must be set")

try:
    with open(PRIVATE_KEY_PATH, "rb") as f:
        PRIVATE_KEY = f.read()
except Exception as e:
    raise RuntimeError(f"Cannot read private key from {PRIVATE_KEY_PATH}: {e}")

def create_partner_jwt(ttl_seconds: int = 300) -> str:
    now = datetime.utcnow()
    exp_time = now + timedelta(seconds=ttl_seconds)

    payload = {
        "partnerId": PARTNER_ID,
        "iat": int(now.timestamp()),
        "exp": int(exp_time.timestamp()),
    }

    token = jwt.encode(
        payload,
        PRIVATE_KEY,
        algorithm="RS256",
        headers={"kid": KID}
    )
    if isinstance(token, bytes):
        token = token.decode("utf-8")
    return token
