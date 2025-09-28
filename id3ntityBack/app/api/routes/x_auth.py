# app/api/routes/x_auth.py

from fastapi import APIRouter, Query, HTTPException, Response, Request, Depends
from fastapi.responses import RedirectResponse
import httpx, os, hashlib, base64, secrets, uuid
from urllib.parse import quote
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.users import User
from app.security.jwttoken import create_access_token, verify_access_token

router = APIRouter(prefix="/auth/x", tags=["Auth – X"])

CLIENT_ID = os.getenv("X_API_KEY")             # Twitter Client ID
CLIENT_SECRET = os.getenv("X_API_KEY_SECRET")  # Twitter Client Secret
REDIRECT_URI = os.getenv("X_REDIRECT_URI")

TOKEN_URL = "https://api.twitter.com/2/oauth2/token"
USERINFO_URL = "https://api.twitter.com/2/users/me"

SCOPES = "tweet.read users.read offline.access"


def generate_pkce_pair():
    """Generate PKCE verifier & challenge"""
    code_verifier = secrets.token_urlsafe(64)
    code_challenge = base64.urlsafe_b64encode(
        hashlib.sha256(code_verifier.encode()).digest()
    ).decode().rstrip("=")
    return code_verifier, code_challenge


@router.get("/login")
def x_login(response: Response):
    code_verifier, code_challenge = generate_pkce_pair()

    print("🛠️ Debug - Generated PKCE:")
    print("   code_verifier:", code_verifier)
    print("   code_challenge:", code_challenge)

    # Redirect to Twitter
    response = RedirectResponse(
        url=(
            "https://twitter.com/i/oauth2/authorize"
            f"?response_type=code"
            f"&client_id={CLIENT_ID}"
            f"&redirect_uri={quote(REDIRECT_URI, safe='')}"
            f"&scope={SCOPES.replace(' ', '%20')}"
            f"&state=test_state"
            f"&code_challenge={code_challenge}"
            f"&code_challenge_method=S256"
        )
    )

    # Store verifier in cookie
    response.set_cookie(
        key="code_verifier",
        value=code_verifier,
        httponly=True,
        secure=not os.getenv("DEBUG", "").lower() in ("1", "true"),
        samesite="lax",
        max_age=300,
    )
    return response


@router.get("/callback")
def x_callback(
    request: Request,
    code: str = Query(...),
    state: str = Query(...),
    db: Session = Depends(get_db),
):
    # --- 1. Ensure user already logged in with AirKit ---
    token = request.cookies.get("access_token")
    if not token:
        raise HTTPException(status_code=403, detail="Not authenticated")

    try:
        payload = verify_access_token(token)
        user_id = payload.get("sub")
        user_uuid = uuid.UUID(user_id)
    except Exception:
        raise HTTPException(status_code=403, detail="Invalid or expired session")

    user = db.query(User).filter(User.id == user_uuid).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    # --- 2. Get PKCE verifier from cookie ---
    code_verifier = request.cookies.get("code_verifier")
    if not code_verifier:
        raise HTTPException(status_code=400, detail="Missing code_verifier (cookie not found)")

    # --- 3. Exchange code for Twitter access token ---
    data = {
        "grant_type": "authorization_code",
        "code": code,
        "redirect_uri": REDIRECT_URI,
        "code_verifier": code_verifier,
    }
    basic_auth = base64.b64encode(f"{CLIENT_ID}:{CLIENT_SECRET}".encode()).decode()
    headers = {
        "Authorization": f"Basic {basic_auth}",
        "Content-Type": "application/x-www-form-urlencoded",
    }

    with httpx.Client() as client:
        resp = client.post(TOKEN_URL, data=data, headers=headers)
        if resp.status_code != 200:
            print("❌ Token exchange failed:", resp.text)
            raise HTTPException(status_code=resp.status_code, detail=resp.json())
        access_token = resp.json().get("access_token")

        # --- 4. Fetch Twitter profile ---
        headers = {"Authorization": f"Bearer {access_token}"}
        resp_user = client.get(
            USERINFO_URL,
            headers=headers,
            params={"user.fields": "id,username,profile_image_url"},
        )
        if resp_user.status_code != 200:
            print("❌ User fetch failed:", resp_user.text)
            raise HTTPException(status_code=resp_user.status_code, detail=resp_user.json())
        user_data = resp_user.json().get("data", {})

    twitter_username = user_data.get("username")
    profile_url = user_data.get("profile_image_url")
    if not twitter_username:
        raise HTTPException(status_code=400, detail="Twitter user missing username")

    # --- 5. Update current AirKit user with Twitter info ---
    user.username = twitter_username
    user.profile_photo_url = profile_url
    db.commit()
    print("✅ Linked Twitter →", twitter_username)

    # --- 6. Re-issue JWT (same user) ---
    app_token = create_access_token({"sub": str(user.id)})

    response = RedirectResponse(url="https://www.id3ntity.fun/")
    response.set_cookie(
        key="access_token",
        value=app_token,
        httponly=True,
        secure=not os.getenv("DEBUG", "").lower() in ("1", "true"),
        samesite="lax",
        max_age=60 * 60 * 24 * 30,
    )
    return response