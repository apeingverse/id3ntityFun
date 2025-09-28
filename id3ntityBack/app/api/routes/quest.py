# app/routes/quest.py
from __future__ import annotations
from typing import Optional

from pydantic import BaseModel, field_validator
from app.models.campaign import Campaign
from app.models.tokens import Token
from app.models.users import User
from app.schemas.campaign import CampaignOut
from app.security.jwttoken import verify_access_token
from app.services.quest import create_quest_budget
from app.services.unit import from_wei_str  # only used for fallback
from app.database import get_db
from sqlalchemy.orm import Session
from fastapi import APIRouter, Response, Request, Depends, HTTPException, Header
from uuid import UUID


router = APIRouter(prefix="/api", tags=["quests"])


class CreateQuestIn(BaseModel):
    amount: int | str
    title: str
    description: Optional[str] = None
    social_link: Optional[str] = None
    quest_mission: str

class CreateQuestOut(BaseModel):
    vault: str
    campaignId: int
    amount: str                   # human-readable
    budgetRemaining: str | None   # human-readable
    txHash: str

    
@router.post("/createquest", response_model=CreateQuestOut)
def create_quest(
    inb: CreateQuestIn,
    request: Request,
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
):
    # 🔒 Authenticate user (like /me)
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

    # ✅ Fetch user's token (each user has exactly one)
    user_token = db.query(Token).filter(Token.user_id == user.id).first()
    if not user_token:
        raise HTTPException(status_code=400, detail="User has not created a token")

    try:
        # 1. Call chain using vault from DB
        res = create_quest_budget(
            vault_address=user_token.vault_address,   # ✅ auto-filled
            amount_human=inb.amount,
        )

        # 2. Normalize values
        amount_human = res.get("amountHuman") or from_wei_str(int(res.get("amountWei") or 0))
        budget_remaining_human = (
            res.get("budgetRemainingHuman")
            or from_wei_str(int(res.get("budgetRemaining") or 0))
        )

        # 3. Find last campaign for this user and increment
        last_campaign = (
            db.query(Campaign)
            .filter(Campaign.user_id == user.id)
            .order_by(Campaign.campaign_number.desc())
            .first()
        )
        next_number = 1 if not last_campaign else last_campaign.campaign_number + 1

        # 4. Save to DB
        new_campaign = Campaign(
            user_id=user.id,
            token_address=user_token.token_address,
            vault_address=user_token.vault_address,
            campaign_number=next_number,   # ✅ always set here
            amount=amount_human,
            title=inb.title,
            description=inb.description,
            social_link=inb.social_link,
            quest_mission=inb.quest_mission,
        )
        db.add(new_campaign)
        db.commit()
        db.refresh(new_campaign)

        # 5. Return API response
        return {
            "vault": res.get("vault", user_token.vault_address),
            "amount": amount_human,
            "budgetRemaining": budget_remaining_human,
            "txHash": res.get("txHash") or res.get("tx_hash") or "",
        }

    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/allmine", response_model=list[CampaignOut])
def get_all_campaigns(
    request: Request,
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
):
    # 🔒 Authenticate user (same as /createquest)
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

    # ✅ Fetch all campaigns for this user
    campaigns = db.query(Campaign).filter(Campaign.user_id == user.id).all()
    return campaigns


@router.get("/all", response_model=list[CampaignOut])
def get_all_campaigns_public(db: Session = Depends(get_db)):
    # ✅ Fetch all campaigns (no auth required)
    campaigns = db.query(Campaign).all()
    return campaigns


@router.get("/{campaign_id}", response_model=CampaignOut)
def get_campaign_by_id(
    campaign_id: str,
    request: Request,
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
):
    # 🔒 Authenticate user (same as /createquest)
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

    # ✅ Validate campaign_id
    try:
        campaign_uuid = UUID(campaign_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid campaign ID format")

    # ✅ Fetch campaign (must belong to this user)
    campaign = (
        db.query(Campaign)
        .filter(Campaign.id == campaign_uuid, Campaign.user_id == user.id)
        .first()
    )
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")

    return campaign


