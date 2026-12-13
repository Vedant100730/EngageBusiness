"""Schemas for AI generated business insights."""
from datetime import datetime
from typing import Any, Literal, Optional

from pydantic import BaseModel


class BusinessInsightResponse(BaseModel):
    id: str
    business_id: str
    owner_id: str
    title: str
    description: str
    recommendation: str
    impact_level: Literal["low", "medium", "high"]
    supporting_data: Optional[dict[str, Any]] = None
    related_comment_ids: Optional[list[str]] = None
    is_read: bool = False
    is_dismissed: bool = False
    generated_at: Optional[datetime] = None
    created_at: Optional[datetime] = None


class InsightListResponse(BaseModel):
    items: list[BusinessInsightResponse]
    total: int


class InsightGenerateResponse(BaseModel):
    generated: int
    analysed_comments: int
    required_comments: int
    insights: list[BusinessInsightResponse]


