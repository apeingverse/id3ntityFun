# app/routes/eligibles.py
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, field_validator
from typing import List
from app.services.quest import add_eligibles

router = APIRouter(prefix="/api", tags=["eligibles"])

class EligibleItem(BaseModel):
    account: str
    amount: int | str
    @field_validator("account")
    @classmethod
    def _addr(cls, v): 
        if not (isinstance(v, str) and v.startswith("0x") and len(v) == 42):
            raise ValueError("invalid address")
        return v

class AddEligiblesIn(BaseModel):
    vault: str
    campaignId: int = 1
    entries: List[EligibleItem]
    @field_validator("vault")
    @classmethod
    def _vault(cls, v):
        if not (isinstance(v, str) and v.startswith("0x") and len(v) == 42):
            raise ValueError("invalid vault address")
        return v

@router.post("/eligibles")
def add_eligibles_api(inb: AddEligiblesIn):
    try:
        return add_eligibles(
            vault_address=inb.vault,
            campaign_id=inb.campaignId,
            entries=[(e.account, e.amount) for e in inb.entries],
        )
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))