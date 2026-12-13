"""
EngageBusiness — Business Pydantic Schemas
Request/response models for the businesses API.
"""
from typing import Optional
from datetime import datetime
from pydantic import BaseModel, HttpUrl, field_validator
import re


# ── Shared base ───────────────────────────────────────────────────────────────
class BusinessBase(BaseModel):
    name:               str
    category:           Optional[str]  = None
    description:        Optional[str]  = None
    website_url:        Optional[str]  = None
    business_email:     Optional[str]  = None
    business_phone:     Optional[str]  = None
    location:           Optional[str]  = None
    products_services:  Optional[str]  = None
    target_audience:    Optional[str]  = None
    communication_tone: str            = "Professional"

    @field_validator("name")
    @classmethod
    def name_not_empty(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError("Business name cannot be empty.")
        if len(v.strip()) < 2:
            raise ValueError("Business name must be at least 2 characters.")
        return v.strip()

    @field_validator("communication_tone")
    @classmethod
    def valid_tone(cls, v: str) -> str:
        allowed = {"Professional", "Friendly", "Casual", "Empathetic", "Formal"}
        if v not in allowed:
            return "Professional"
        return v


# ── Create request ────────────────────────────────────────────────────────────
class BusinessCreate(BusinessBase):
    pass


# ── Update request (all fields optional) ─────────────────────────────────────
class BusinessUpdate(BaseModel):
    name:               Optional[str]  = None
    category:           Optional[str]  = None
    description:        Optional[str]  = None
    website_url:        Optional[str]  = None
    business_email:     Optional[str]  = None
    business_phone:     Optional[str]  = None
    location:           Optional[str]  = None
    products_services:  Optional[str]  = None
    target_audience:    Optional[str]  = None
    communication_tone: Optional[str]  = None
    onboarding_complete: Optional[bool] = None

    @field_validator("name")
    @classmethod
    def name_not_empty(cls, v: Optional[str]) -> Optional[str]:
        if v is not None:
            if not v.strip():
                raise ValueError("Business name cannot be empty.")
            return v.strip()
        return v


# ── Response ──────────────────────────────────────────────────────────────────
class BusinessResponse(BusinessBase):
    id:                  str
    owner_id:            str
    is_active:           bool
    onboarding_complete: bool
    created_at:          Optional[datetime] = None
    updated_at:          Optional[datetime] = None

    model_config = {"from_attributes": True}
