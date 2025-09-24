from sqlalchemy import Column, String, DateTime, func
from sqlalchemy.dialects.postgresql import UUID
import uuid
from app.database import Base

class User(Base):
    __tablename__ = "users"

    # Internal primary key (UUID)
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)

    # AirKit-provided ID (unique reference to the identity in AirKit)
    airkit_id = Column(String, unique=True, nullable=False)

    # Email (required since AirKit enforces it)
    email = Column(String, unique=True, nullable=False)

    # Optional fields (to be filled later)
    username = Column(String, unique=True, nullable=True)
    profile_photo_url = Column(String, nullable=True)
    wallet_address = Column(String, unique=True, nullable=True)

    # Metadata
    created_at = Column(DateTime(timezone=True), server_default=func.now())