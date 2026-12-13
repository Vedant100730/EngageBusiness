"""Validated comment-analysis inputs and outputs."""
from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, Field


Sentiment = Literal["positive", "neutral", "negative", "mixed", "unknown"]
Intent = Literal[
    "appreciation",
    "complaint",
    "product_inquiry",
    "service_inquiry",
    "suggestion",
    "purchase_interest",
    "general_feedback",
    "other",
    "unknown",
]
Priority = Literal["low", "medium", "high"]


class CommentAnalysisResult(BaseModel):
    sentiment: Sentiment
    sentiment_score: float = Field(ge=0, le=1)
    intent: Intent
    priority: Priority
    topics: list[str] = Field(default_factory=list, max_length=8)
    summary: str = Field(min_length=1, max_length=300)
    language: str = Field(min_length=2, max_length=16)


class CommentAnalysisResponse(CommentAnalysisResult):
    id: str
    comment_id: str
    business_id: str
    owner_id: str
    ai_model: Optional[str] = None
    analyzed_at: Optional[datetime] = None


class BatchAnalysisRequest(BaseModel):
    limit: int = Field(default=10, ge=1, le=10)


class BatchAnalysisItem(BaseModel):
    comment_id: str
    status: Literal["analysed", "failed"]
    analysis: Optional[CommentAnalysisResponse] = None
    error: Optional[str] = None


class BatchAnalysisResponse(BaseModel):
    analysed: int
    failed: int
    has_more: bool = False
    results: list[BatchAnalysisItem]
