from fastapi import APIRouter, Response, Request, Depends, HTTPException, Header
from pydantic import BaseModel
from jose import jwt, JWTError
from sqlalchemy.orm import Session
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

from app.security.airkit_auth import create_partner_jwt
from app.database import get_db
from app.models.users import User
from app.security.jwks import get_jwks_dict
from app.security.jwttoken import create_access_token, verify_access_token

router = APIRouter(prefix="/auth", tags=["auth"])

class PartnerJWTOut(BaseModel):
    token: str

@router.get("/airkit/partner-jwt", response_model=PartnerJWTOut)
def get_airkit_partner_jwt():
    """
    Returns a short-lived Partner JWT for AIR Kit login.
    """
    token = create_partner_jwt()
    return PartnerJWTOut(token=token)


security = HTTPBearer()


# Utility: fetch the signing key from JWKS
def get_public_key(kid: str):
    jwks = get_jwks_dict()
    for key in jwks["keys"]:
        if key["kid"] == kid:
            # ✅ AirKit signs tokens with ES256 → use ECAlgorithm
            return jwt.algorithms.ECAlgorithm.from_jwk(key)
    raise HTTPException(status_code=401, detail="Invalid signing key")


@router.post("/login")
def login(
    creds: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db),
    response: Response = None,
):
    """
    Login with AirKit token → verify (ES256) → upsert user → issue our JWT.
    Stores it in an HttpOnly cookie AND also returns it in the response.
    """
    token = creds.credentials

    # Decode header → extract kid
    try:
        header = jwt.get_unverified_header(token)
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token header")

    kid = header.get("kid")
    if not kid:
        raise HTTPException(status_code=401, detail="Missing kid in token")

    # Validate token with JWKS (ES256)
    jwk_key = get_public_key(kid)
    try:
        payload = jwt.decode(token, jwk_key, algorithms=["ES256"])  # ✅ FIXED
    except JWTError:
        raise HTTPException(status_code=401, detail="Token validation failed")

    airkit_id = payload.get("sub") or payload.get("partnerId")
    email = payload.get("email")
    if not airkit_id or not email:
        raise HTTPException(status_code=400, detail="Missing user data in token")

    # Upsert user in DB
    user = db.query(User).filter(User.airkit_id == airkit_id).first()
    if not user:
        user = User(airkit_id=airkit_id, email=email)
        db.add(user)
        db.commit()
        db.refresh(user)

    # Create our JWT
    app_token, _ = create_access_token(sub=str(user.id))

    # Store in HttpOnly secure cookie
    response.set_cookie(
        key="access_token",
        value=app_token,
        httponly=True,
        secure=True,       # only send over HTTPS
        samesite="lax",    # helps prevent CSRF
        max_age=60 * 60 * 24 * 30,  # 30 days
    )

    return {
        "msg": "Welcome to our platform 🎉",
        "token": app_token   # 🔑 return as fallback for clients that can’t read cookies
    }


@router.get("/me")
def get_me(
    request: Request,
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
):
    """
    Return current logged-in user's info.
    Works with JWT from cookie (access_token) or Authorization header.
    """
    # 1. Try cookie first
    token = request.cookies.get("access_token")

    # 2. If no cookie, try Authorization header
    if not token and authorization:
        if authorization.startswith("Bearer "):
            token = authorization.split(" ", 1)[1]

    if not token:
        raise HTTPException(status_code=401, detail="Missing JWT")

    # Verify JWT (our own app token)
    payload = verify_access_token(token)
    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid token")

    # Fetch user from DB
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    return {
        "email": user.email,
        "username": user.username,
        "profile_photo_url": user.profile_photo_url,
    }