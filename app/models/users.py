from sqlalchemy import Column, String, DateTime, func
from sqlalchemy.dialects.postgresql import UUID
import uuid
from app.database import Base
from sqlalchemy.orm import relationship


class User(Base):
    __tablename__ = "users"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    airkit_id = Column(String, unique=True, nullable=False)
    email = Column(String, unique=True, nullable=False)

    username = Column(String, unique=True, nullable=True)
    profile_photo_url = Column(String, nullable=True)
    wallet_address = Column(String, unique=True, nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # 👇 One-to-one relationship
    token = relationship("Token", back_populates="user", uselist=False, cascade="all, delete-orphan")

    campaigns = relationship("Campaign", back_populates="user", cascade="all, delete-orphan")