"""Request and response schemas for comment retrieval and management."""
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


class CommentResponse(BaseModel):
    id: str
    social_account_id: str
    social_post_id: Optional[str] = None
    business_id: str
    owner_id: str
    platform: str
    platform_comment_id: str
    parent_comment_id: Optional[str] = None
    author_name: Optional[str] = None
    author_id: Optional[str] = None
    author_avatar_url: Optional[str] = None
    text: str
    is_reply: bool
    reply_status: str
    is_read: bool
    is_hidden: bool
    platform_created_at: Optional[datetime] = None
    social_post: Optional[dict] = None
    analysis: Optional[dict] = None
    created_at: datetime
    updated_at: datetime


class CommentUpdate(BaseModel):
    is_read: Optional[bool] = None
    # Published/failed are outcomes of platform publishing, not user-editable state.
    reply_status: Optional[str] = Field(default=None, pattern="^(pending|approved|skipped)$")


class CommentPage(BaseModel):
    items: list[CommentResponse]
    page: int
    limit: int
    total: int


class SyncAccountResult(BaseModel):
    social_account_id: str
    platform: str
    status: str
    comments_fetched: int = 0
    comments_new: int = 0
    comments_duplicate: int = 0
    error: Optional[str] = None


class SyncResponse(BaseModel):
    status: str
    accounts: list[SyncAccountResult]
    comments_fetched: int
    comments_new: int
    comments_duplicate: int
