from pydantic import BaseModel
from typing import Optional

from uuid import UUID

class CampaignOut(BaseModel):
    id: UUID
    campaign_number: int
    token_address: str
    vault_address: str
    amount: str
    title: str
    description: Optional[str]
    social_link: Optional[str]
    quest_mission: str

    class Config:
        orm_mode = True