from sqlalchemy import Column, String, Integer, ForeignKey, Numeric, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
import uuid
from app.database import Base

class Campaign(Base):
    __tablename__ = "campaigns"

    # Internal unique ID (primary key)
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)

    # 🔑 User who owns the token that this campaign belongs to
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)

    # Smart contract references
    token_address = Column(String, nullable=False)
    vault_address = Column(String, nullable=False)

    # Incremental campaign number (1,2,3…) for each user
    campaign_number = Column(Integer, nullable=False)

    # Allocation amount (human-readable)
    amount = Column(String, nullable=False)

    # Metadata
    title = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    social_link = Column(String, nullable=True)
    quest_mission = Column(String, nullable=False)  # e.g. "like", "retweet", "follow"

    # Relationships
    user = relationship("User", back_populates="campaigns")