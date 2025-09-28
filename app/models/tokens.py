from sqlalchemy import Column, String, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
import uuid
from app.database import Base

class Token(Base):
    __tablename__ = "tokens"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)

    # 👇 One token per user
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), unique=True, nullable=False)

    name = Column(String, nullable=False)
    symbol = Column(String, nullable=False)
    creator_address = Column(String, nullable=False)
    total_supply_human = Column(String, nullable=False)
    vault_address = Column(String, nullable=False)
    token_address = Column(String, nullable=False)

    # Relationship back to user
    user = relationship("User", back_populates="token")