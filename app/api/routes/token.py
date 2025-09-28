from typing import Dict
from fastapi import APIRouter, Response, Request, Depends, HTTPException, Header
from pydantic import BaseModel, field_validator
from app.services.launcher import launch_token_and_vault
from app.security.jwttoken import verify_access_token
from app.database import get_db
from sqlalchemy.orm import Session
from uuid import UUID
from app.models.users import User
from app.models.tokens import Token


router = APIRouter(prefix="/api/tokens", tags=["tokens"])

def _addr(v: str) -> str:
    if not isinstance(v, str) or not v.startswith("0x") or len(v) != 42:
        raise ValueError("invalid address")
    return v

class TokenCreateIn(BaseModel):
    name: str
    symbol: str
    creator_address: str
    total_supply_human: int

    @field_validator("creator_address")
    @classmethod
    def _creator_ok(cls, v): return _addr(v)


class TokenCreateOut(BaseModel):
    id: str
    name: str
    symbol: str
    creator_address: str
    total_supply_human: str
    token_address: str
    vault_address: str
    tx_hashes: Dict[str, str]

@router.post("", response_model=TokenCreateOut)
def create_token(
    inb: TokenCreateIn,
    request: Request,
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
):
    # 🔒 Require JWT like in /me
    token = request.cookies.get("access_token")
    if not token and authorization and authorization.startswith("Bearer "):
        token = authorization.split(" ", 1)[1]

    if not token:
        raise HTTPException(status_code=401, detail="Missing JWT")

    payload = verify_access_token(token)
    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid token payload")

    try:
        user_uuid = UUID(user_id)
    except ValueError:
        raise HTTPException(status_code=401, detail="Invalid user ID format")

    user = db.query(User).filter(User.id == user_uuid).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    # 🚫 Prevent multiple tokens per user
    existing = db.query(Token).filter(Token.user_id == user.id).first()
    if existing:
        raise HTTPException(status_code=400, detail="User already has a token")

    # ✅ Launch token + vault on chain
    try:
        result = launch_token_and_vault(
            name=inb.name,
            symbol=inb.symbol,
            creator_address=inb.creator_address,
            total_supply_human=inb.total_supply_human,
        )
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Launch failed: {str(e)}")

    # ✅ Save to DB
    new_token = Token(
        user_id=user.id,
        name=inb.name,
        symbol=inb.symbol,
        creator_address=inb.creator_address,
        total_supply_human=str(inb.total_supply_human),
        token_address=result["token"],   # save token addr
        vault_address=result["vault"],   # save vault addr
    )
    db.add(new_token)
    db.commit()
    db.refresh(new_token)

    # ✅ Return combined info
    return {
        "id": str(new_token.id),
        "name": new_token.name,
        "symbol": new_token.symbol,
        "creator_address": new_token.creator_address,
        "total_supply_human": new_token.total_supply_human,
        "token_address": new_token.token_address,
        "vault_address": new_token.vault_address,
        "tx_hashes": result["txHashes"],   # still return tx receipts
    }


@router.get("/me", response_model=TokenCreateOut)
def get_my_token(
    request: Request,
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
):
    # 🔒 Require JWT (same as /me)
    token = request.cookies.get("access_token")
    if not token and authorization and authorization.startswith("Bearer "):
        token = authorization.split(" ", 1)[1]

    if not token:
        raise HTTPException(status_code=401, detail="Missing JWT")

    payload = verify_access_token(token)
    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid token payload")

    try:
        user_uuid = UUID(user_id)
    except ValueError:
        raise HTTPException(status_code=401, detail="Invalid user ID format")

    user = db.query(User).filter(User.id == user_uuid).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    # ✅ Fetch token
    token_obj = db.query(Token).filter(Token.user_id == user.id).first()
    if not token_obj:
        raise HTTPException(status_code=404, detail="User has not created a token")

    return {
        "id": str(token_obj.id),
        "name": token_obj.name,
        "symbol": token_obj.symbol,
        "creator_address": token_obj.creator_address,
        "total_supply_human": token_obj.total_supply_human,
        "token_address": token_obj.token_address,
        "vault_address": token_obj.vault_address,
        "tx_hashes": {},  # optional, you can leave empty or fetch from chain if needed
    }