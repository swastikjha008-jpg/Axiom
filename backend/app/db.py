import uuid
from datetime import UTC, datetime

from sqlalchemy import JSON, DateTime, ForeignKey, UniqueConstraint
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


def now() -> datetime:
    return datetime.now(UTC)


class Base(DeclarativeBase):
    pass


class Research(Base):
    __tablename__ = "research_sessions"
    id: Mapped[str] = mapped_column(primary_key=True, default=lambda: str(uuid.uuid4()))
    owner_id: Mapped[str] = mapped_column(index=True)
    query: Mapped[str]
    mode: Mapped[str]
    status: Mapped[str] = mapped_column(default="queued")
    error: Mapped[str | None]
    result: Mapped[dict | None] = mapped_column(JSON)  # sources, claims, report, graph, usage
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class Event(Base):
    __tablename__ = "research_events"
    __table_args__ = (UniqueConstraint("session_id", "sequence"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    session_id: Mapped[str] = mapped_column(ForeignKey("research_sessions.id"), index=True)
    sequence: Mapped[int]
    type: Mapped[str]
    payload: Mapped[dict] = mapped_column(JSON)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class ResearchMetadata(Base):
    __tablename__ = "research_metadata"
    session_id: Mapped[str] = mapped_column(ForeignKey("research_sessions.id"), primary_key=True)
    title: Mapped[str | None]
    bookmarked: Mapped[bool] = mapped_column(default=False)
    parent_id: Mapped[str | None]
    provider: Mapped[str]
