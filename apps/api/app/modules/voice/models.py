from datetime import date
from uuid import UUID

from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class VoiceUsage(Base):
    __tablename__ = "voice_usage"

    owner_id: Mapped[UUID] = mapped_column(primary_key=True)
    month: Mapped[date] = mapped_column(primary_key=True)
    clips: Mapped[int]
