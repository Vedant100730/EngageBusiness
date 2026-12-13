"""
EngageBusiness — Social Account Service Layer

Handles all database operations for connected social media accounts.
Tokens are encrypted before storage and decrypted on retrieval.
All operations are scoped to owner_id — no cross-tenant access possible.
"""
import logging
from typing import Optional
from datetime import datetime, timezone

from app.core.database import get_supabase_admin
from app.services.encryption import encrypt_token, decrypt_token
from app.schemas.social_account import SocialAccountCreate

logger = logging.getLogger(__name__)


class SocialAccountService:

    @staticmethod
    def _admin():
        db = get_supabase_admin()
        if not db:
            raise RuntimeError("Supabase admin client not configured.")
        return db

    # ── List accounts ─────────────────────────────────────────────────────────
    @staticmethod
    def list_by_owner(owner_id: str, business_id: str) -> list[dict]:
        """Return all social accounts for a business (no tokens in result)."""
        try:
            result = (
                SocialAccountService._admin()
                .table("social_accounts")
                .select(
                    "id, business_id, owner_id, platform, platform_account_id, "
                    "account_name, account_username, account_avatar_url, "
                    "page_id, page_name, scope, status, "
                    "token_expires_at, last_synced_at, created_at, updated_at"
                )
                .eq("owner_id", owner_id)
                .eq("business_id", business_id)
                .neq("status", "disconnected")
                .order("created_at", desc=False)
                .execute()
            )
            return result.data or []
        except Exception as e:
            logger.error("Social account listing failed (%s)", type(e).__name__)
            raise

    # ── Get single account ────────────────────────────────────────────────────
    @staticmethod
    def get_by_id(account_id: str, owner_id: str) -> Optional[dict]:
        """Return one account by id, verifying ownership. No tokens."""
        try:
            result = (
                SocialAccountService._admin()
                .table("social_accounts")
                .select(
                    "id, business_id, owner_id, platform, platform_account_id, "
                    "account_name, account_username, account_avatar_url, "
                    "page_id, page_name, scope, status, "
                    "token_expires_at, last_synced_at, created_at, updated_at"
                )
                .eq("id", account_id)
                .eq("owner_id", owner_id)
                .maybe_single()
                .execute()
            )
            return result.data
        except Exception as e:
            logger.error("Social account lookup failed (%s)", type(e).__name__)
            raise

    # ── Get tokens (backend internal use only) ────────────────────────────────
    @staticmethod
    def get_tokens(account_id: str, owner_id: str) -> dict:
        """
        Retrieve and decrypt tokens for an account.
        Returns { access_token, refresh_token } as plaintext.
        Never expose the returned dict in an API response.
        """
        try:
            result = (
                SocialAccountService._admin()
                .table("social_accounts")
                .select("access_token_enc, refresh_token_enc")
                .eq("id", account_id)
                .eq("owner_id", owner_id)
                .maybe_single()
                .execute()
            )
            if not result.data:
                raise ValueError("Account not found.")

            row = result.data
            return {
                "access_token":  decrypt_token(row.get("access_token_enc", "")),
                "refresh_token": decrypt_token(row.get("refresh_token_enc", "")),
            }
        except ValueError:
            raise
        except Exception as e:
            logger.error("Social token retrieval failed (%s)", type(e).__name__)
            raise

    # ── Upsert account (create or reconnect) ─────────────────────────────────
    @staticmethod
    def upsert(owner_id: str, business_id: str, data: SocialAccountCreate) -> dict:
        """
        Insert a new social account or update tokens/status if the same
        platform_account_id already exists for this business.
        Tokens are encrypted before storage.
        """
        try:
            payload = {
                "owner_id":            owner_id,
                "business_id":         business_id,
                "platform":            data.platform,
                "platform_account_id": data.platform_account_id,
                "account_name":        data.account_name,
                "account_username":    data.account_username,
                "account_avatar_url":  data.account_avatar_url,
                "access_token_enc":    encrypt_token(data.access_token),
                "token_expires_at":    data.token_expires_at.isoformat() if data.token_expires_at else None,
                "page_id":             data.page_id,
                "page_name":           data.page_name,
                "scope":               data.scope,
                "status":              "active",
            }
            # Google may omit a refresh token on subsequent OAuth grants.
            # Leaving this column out preserves the existing encrypted token.
            if data.refresh_token:
                payload["refresh_token_enc"] = encrypt_token(data.refresh_token)

            # Upsert on the unique constraint (business_id, platform, platform_account_id)
            result = (
                SocialAccountService._admin()
                .table("social_accounts")
                .upsert(payload, on_conflict="business_id,platform,platform_account_id")
                .execute()
            )
            # Return without token fields
            row = result.data[0]
            row.pop("access_token_enc",  None)
            row.pop("refresh_token_enc", None)
            return row
        except Exception as e:
            logger.error("Social account save failed (%s)", type(e).__name__)
            raise

    # ── Update token (after refresh) ─────────────────────────────────────────
    @staticmethod
    def update_token(account_id: str, owner_id: str,
                     access_token: str,
                     refresh_token: Optional[str] = None,
                     expires_at: Optional[datetime] = None) -> None:
        """Update encrypted tokens after a token refresh."""
        try:
            payload: dict = {
                "access_token_enc": encrypt_token(access_token),
                "status": "active",
            }
            if refresh_token:
                payload["refresh_token_enc"] = encrypt_token(refresh_token)
            if expires_at:
                payload["token_expires_at"] = expires_at.isoformat()

            SocialAccountService._admin()\
                .table("social_accounts")\
                .update(payload)\
                .eq("id", account_id)\
                .eq("owner_id", owner_id)\
                .execute()
        except Exception as e:
            logger.error("Social token update failed (%s)", type(e).__name__)
            raise

    # ── Mark expired ─────────────────────────────────────────────────────────
    @staticmethod
    def mark_expired(account_id: str, owner_id: str) -> None:
        try:
            SocialAccountService._admin()\
                .table("social_accounts")\
                .update({"status": "expired"})\
                .eq("id", account_id)\
                .eq("owner_id", owner_id)\
                .execute()
        except Exception as e:
            logger.error("Social account expiration update failed (%s)", type(e).__name__)

    # ── Disconnect ────────────────────────────────────────────────────────────
    @staticmethod
    def disconnect(account_id: str, owner_id: str) -> bool:
        """
        Soft-disconnect: clears tokens and marks status=disconnected.
        Does NOT hard-delete so we keep the audit trail.
        """
        try:
            SocialAccountService._admin()\
                .table("social_accounts")\
                .update({
                    "status":           "disconnected",
                    "access_token_enc": "",
                    "refresh_token_enc":"",
                })\
                .eq("id", account_id)\
                .eq("owner_id", owner_id)\
                .execute()
            return True
        except Exception as e:
            logger.error("Social account disconnect failed (%s)", type(e).__name__)
            raise

    @staticmethod
    def mark_synced(account_id: str, owner_id: str, synced_at: datetime) -> None:
        """Record a successful sync without allowing cross-tenant updates."""
        SocialAccountService._admin()\
            .table("social_accounts")\
            .update({"last_synced_at": synced_at.isoformat()})\
            .eq("id", account_id)\
            .eq("owner_id", owner_id)\
            .execute()
