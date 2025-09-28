# app/routes/eligibles.py
from __future__ import annotations

from typing import List, Dict, Any
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, field_validator

from app.services.eligibles import add_eligibles as svc_add_eligibles

router = APIRouter(prefix="/api", tags=["eligibles"])

class EligibleItem(BaseModel):
    account: str
    amount: int | str  # human units (e.g. "10")

    @field_validator("account")
    @classmethod
    def _addr(cls, v: str) -> str:
        if not (isinstance(v, str) and v.startswith("0x") and len(v) == 42):
            raise ValueError("invalid address")
        return v

class AddEligiblesIn(BaseModel):
    vault: str
    campaignId: int = 1
    entries: List[EligibleItem]

    @field_validator("vault")
    @classmethod
    def _vault(cls, v: str) -> str:
        if not (isinstance(v, str) and v.startswith("0x") and len(v) == 42):
            raise ValueError("invalid vault address")
        return v

    @field_validator("entries")
    @classmethod
    def _non_empty(cls, v: List[EligibleItem]) -> List[EligibleItem]:
        if not v:
            raise ValueError("entries must contain at least one item")
        return v

@router.post("/eligibles")
def add_eligibles(inb: AddEligiblesIn) -> Dict[str, Any]:
    """
    Add one or more eligible addresses for a campaign.
    Send a single-item 'entries' array to add just one user,
    or multiple items to batch them (saves gas).
    """
    try:
        return svc_add_eligibles(
            vault_address=inb.vault,
            campaign_id=inb.campaignId,
            entries=[(e.account, e.amount) for e in inb.entries],
        )
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))