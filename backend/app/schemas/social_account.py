"""
EngageBusiness — Social Account Pydantic Schemas
"""
from typing import Optional
from datetime import datetime
from pydantic import BaseModel


class SocialAccountResponse(BaseModel):
    """Public response — never includes encrypted tokens."""
    id:                  str
    business_id:         str
    owner_id:            str
    platform:            str
    platform_account_id: str
    account_name:        Optional[str] = None
    account_username:    Optional[str] = None
    account_avatar_url:  Optional[str] = None
    page_id:             Optional[str] = None
    page_name:           Optional[str] = None
    scope:               Optional[str] = None
    status:              str
    token_expires_at:    Optional[datetime] = None
    last_synced_at:      Optional[datetime] = None
    created_at:          Optional[datetime] = None
    updated_at:          Optional[datetime] = None

    model_config = {"from_attributes": True}


class SocialAccountCreate(BaseModel):
    """Internal use only — called after OAuth callback."""
    platform:            str
    platform_account_id: str
    account_name:        Optional[str] = None
    account_username:    Optional[str] = None
    account_avatar_url:  Optional[str] = None
    access_token:        str            # plaintext — will be encrypted before storage
    refresh_token:       Optional[str] = None
    token_expires_at:    Optional[datetime] = None
    page_id:             Optional[str] = None
    page_name:           Optional[str] = None
    scope:               Optional[str] = None


class OAuthInitResponse(BaseModel):
    """Returned when frontend requests an OAuth authorization URL."""
    authorization_url: str
    state:             str    # CSRF state token — frontend stores in sessionStorage


class OAuthCallbackResult(BaseModel):
    """Returned after a successful OAuth callback."""
    account: SocialAccountResponse
    message: str = "Account connected successfully."
