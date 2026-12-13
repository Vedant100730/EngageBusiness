"""Schemas for AI reply drafting, approval, and publishing."""
from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, Field


ReplyStyle = Literal[
    "Professional",
    "Friendly",
    "Casual",
    "Empathetic",
    "Appreciative",
    "Short and Direct",
]


class ReplyGenerateRequest(BaseModel):
    style: ReplyStyle = "Professional"


class ReplyEditRequest(BaseModel):
    edited_text: str = Field(min_length=1, max_length=5000)


class ReplySuggestionResponse(BaseModel):
    id: str
    comment_id: str
    business_id: str
    owner_id: str
    reply_text: str
    reply_style: str
    is_approved: bool
    is_active: bool
    edited_text: Optional[str] = None
    ai_model: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class ReplyQueueItem(BaseModel):
    comment: dict
    analysis: Optional[dict] = None
    suggestion: Optional[ReplySuggestionResponse] = None


class ReplyQueueResponse(BaseModel):
    items: list[ReplyQueueItem]
    total: int


class ReplyPublishResponse(BaseModel):
    status: Literal["published"]
    platform: str
    platform_reply_id: str
    reply_text: str
    published_at: datetime
    suggestion: ReplySuggestionResponse
