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
    """
    Create a short-lived partner JWT signed with ES256 (EC private key).
    """
    now = datetime.utcnow()
    exp_time = now + timedelta(seconds=ttl_seconds)

    payload = {
        "partnerId": PARTNER_ID,
        "iat": int(now.timestamp()),
        "exp": int(exp_time.timestamp()),
    }

    print("🔐 [PartnerJWT] Creating Partner JWT...")
    print(f"   • partnerId = {PARTNER_ID}")
    print(f"   • kid       = {KID}")
    print(f"   • issued_at = {payload['iat']} ({now.isoformat()} UTC)")
    print(f"   • expires   = {payload['exp']} ({exp_time.isoformat()} UTC)")
    print("   • alg       = ES256")

    token = jwt.encode(
        payload,
        PRIVATE_KEY,
        algorithm="ES256",  # ✅ EC signing
        headers={"kid": KID},
    )

    token_str = token if isinstance(token, str) else token.decode("utf-8")

    print("✅ [PartnerJWT] Token generated (first 80 chars):", token_str[:80], "...")

    return token_str