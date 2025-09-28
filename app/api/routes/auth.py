from fastapi import APIRouter, Response, Request, Depends, HTTPException, Header
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, EmailStr
from sqlalchemy.orm import Session
from jose import jwt, JWTError
from uuid import UUID
import base64, json, requests
from jwcrypto import jwk

from app.security.airkit_auth import create_partner_jwt
from app.database import get_db
from app.models.users import User
from app.security.jwttoken import create_access_token, verify_access_token

router = APIRouter(prefix="/auth", tags=["auth"])
security = HTTPBearer()

JWKS_URL = "https://api.id3ntity.fun/.well-known/jwks.json"


class PartnerJWTOut(BaseModel):
    token: str


@router.get("/airkit/partner-jwt", response_model=PartnerJWTOut)
def get_airkit_partner_jwt():
    """Return a short-lived Partner JWT for AIR Kit login."""
    token = create_partner_jwt()
    return PartnerJWTOut(token=token)


# ✅ Fetch signing key dynamically from JWKS
def get_public_pem(kid: str) -> str:
    print(f"🔍 [JWKS] Fetching from {JWKS_URL} for kid={kid}")
    try:
        resp = requests.get(JWKS_URL, timeout=5)
        resp.raise_for_status()
        jwks = resp.json()
    except Exception as e:
        print("❌ [JWKS] Failed to fetch JWKS:", str(e))
        raise HTTPException(status_code=500, detail="Failed to fetch JWKS")

    print(f"📜 [JWKS] Keys available: {[k.get('kid') for k in jwks.get('keys', [])]}")

    for key in jwks.get("keys", []):
        print(f"➡️ [JWKS] Checking key kid={key.get('kid')} kty={key.get('kty')} alg={key.get('alg')}")
        if key.get("kid") == kid:
            kty = key.get("kty")
            if kty == "RSA":
                minimal = {k: key[k] for k in ("kty", "n", "e")}
            elif kty == "EC":
                minimal = {k: key[k] for k in ("kty", "x", "y", "crv")}
            else:
                raise HTTPException(status_code=401, detail=f"Unsupported key type: {kty}")

            print(f"✅ [JWKS] Minimal JWK for kid={kid}: {minimal}")
            jwk_obj = jwk.JWK(**minimal)
            pem = jwk_obj.export_to_pem(private_key=False).decode("utf-8")
            print(f"🔑 [JWKS] Exported PEM (first 60 chars): {pem[:60]}...")
            return pem

    print(f"❌ [JWKS] No matching key found for kid={kid}")
    raise HTTPException(status_code=401, detail="Invalid signing key")


# Request body for login
class LoginRequest(BaseModel):
    id: str
    email: EmailStr


@router.post("/login")
def login(
    data: LoginRequest,
    response: Response,
    creds: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db),
):
    """
    Login flow:
    - Decode token payload (basic check).
    - Ensure body.id == token.sub.
    - Upsert user by email.
    - Issue our own JWT.
    """
    token = creds.credentials
    print("📥 [Login] Received token:", token[:80], "...")

    # Decode JWT payload (without verifying signature here)
    try:
        parts = token.split(".")
        if len(parts) != 3:
            raise HTTPException(status_code=400, detail="Invalid token format")
        payload_b64 = parts[1] + "=="
        decoded = base64.urlsafe_b64decode(payload_b64)
        payload = json.loads(decoded)
        print("👀 [Login] Decoded payload:", payload)
    except Exception as e:
        print("❌ [Login] Failed to decode token payload:", str(e))
        raise HTTPException(status_code=400, detail="Invalid token format")

    token_sub = payload.get("sub")
    if not token_sub:
        raise HTTPException(status_code=400, detail="Token missing sub field")

    if data.id != token_sub:
        print(f"❌ [Login] ID mismatch: body.id={data.id}, token.sub={token_sub}")
        raise HTTPException(status_code=401, detail="ID does not match token")

    # Upsert user by email
    user = db.query(User).filter(User.email == data.email).first()
    if not user:
        print("🆕 [Login] Creating new user:", data.email)
        user = User(airkit_id=data.id, email=data.email)
        db.add(user)
        db.commit()
        db.refresh(user)
    else:
        print("ℹ️ [Login] Found existing user:", user.id)
        if not user.airkit_id:
            user.airkit_id = data.id
            db.commit()

    # Issue our own JWT with UUID sub
    app_token = create_access_token({"sub": str(user.id)})
    print("🔐 [Login] Issued app JWT:", app_token[:60], "...")

    response.set_cookie(
        key="access_token",
        value=app_token,
        httponly=True,
        secure=True,
        samesite="lax",
        max_age=60 * 60 * 24 * 30,
    )

    return {"msg": "Welcome 🎉", "token": app_token}


@router.get("/me")
def get_me(
    request: Request,
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
):
    """
    Return current logged-in user's info.
    Works with JWT from cookie or Authorization header.
    """
    token = request.cookies.get("access_token")
    if not token and authorization and authorization.startswith("Bearer "):
        token = authorization.split(" ", 1)[1]

    if not token:
        raise HTTPException(status_code=401, detail="Missing JWT")

    payload = verify_access_token(token)
    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid token payload")

    # ✅ Cast string → UUID
    try:
        user_uuid = UUID(user_id)
    except ValueError:
        raise HTTPException(status_code=401, detail="Invalid user ID format")

    user = db.query(User).filter(User.id == user_uuid).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    return {
        "email": user.email,
        "username": user.username,
        "profile_photo_url": user.profile_photo_url,
    }
