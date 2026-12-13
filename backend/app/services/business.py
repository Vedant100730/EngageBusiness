"""
EngageBusiness — Business Service Layer

All database operations for businesses.
Uses the admin client (service role) for writes so it bypasses RLS,
but always scopes queries to the authenticated user's owner_id.
"""
import logging
from typing import Optional

from app.core.database import get_supabase_admin, get_supabase_client
from app.schemas.business import BusinessCreate, BusinessUpdate

logger = logging.getLogger(__name__)


class BusinessService:

    @staticmethod
    def _admin():
        db = get_supabase_admin()
        if not db:
            raise RuntimeError("Supabase admin client not configured.")
        return db

    # ── Get business for a user ───────────────────────────────────────────────
    @staticmethod
    def get_by_owner(owner_id: str) -> Optional[dict]:
        """Return the user's business, or None if not created yet."""
        try:
            result = (
                BusinessService._admin()
                .table("businesses")
                .select("*")
                .eq("owner_id", owner_id)
                .eq("is_active", True)
                .order("created_at", desc=False)
                .limit(1)
                .execute()
            )
            if result.data:
                return result.data[0]
            return None
        except Exception as e:
            logger.error("Business owner lookup failed (%s)", type(e).__name__)
            raise

    @staticmethod
    def get_by_id(business_id: str, owner_id: str) -> Optional[dict]:
        """Return a business by ID, verifying ownership."""
        try:
            result = (
                BusinessService._admin()
                .table("businesses")
                .select("*")
                .eq("id", business_id)
                .eq("owner_id", owner_id)
                .eq("is_active", True)
                .maybe_single()
                .execute()
            )
            return result.data
        except Exception as e:
            logger.error("Business lookup failed (%s)", type(e).__name__)
            raise

    # ── Create ────────────────────────────────────────────────────────────────
    @staticmethod
    def create(owner_id: str, data: BusinessCreate) -> dict:
        """Create a new business for the given owner."""
        try:
            payload = {
                "owner_id":            owner_id,
                "name":                data.name,
                "category":            data.category,
                "description":         data.description,
                "website_url":         data.website_url,
                "business_email":      data.business_email,
                "business_phone":      data.business_phone,
                "location":            data.location,
                "products_services":   data.products_services,
                "target_audience":     data.target_audience,
                "communication_tone":  data.communication_tone,
                "is_active":           True,
                "onboarding_complete": False,
            }
            result = (
                BusinessService._admin()
                .table("businesses")
                .insert(payload)
                .execute()
            )
            return result.data[0]
        except Exception as e:
            logger.error("Business creation failed (%s)", type(e).__name__)
            raise

    # ── Update ────────────────────────────────────────────────────────────────
    @staticmethod
    def update(business_id: str, owner_id: str, data: BusinessUpdate) -> dict:
        """Update a business — only fields that are explicitly set."""
        try:
            payload = {
                k: v for k, v in data.model_dump(exclude_unset=True).items()
                if v is not None
            }
            if not payload:
                # Nothing to update — return existing record
                return BusinessService.get_by_id(business_id, owner_id)

            result = (
                BusinessService._admin()
                .table("businesses")
                .update(payload)
                .eq("id", business_id)
                .eq("owner_id", owner_id)   # ownership check
                .execute()
            )
            if not result.data:
                raise ValueError("Business not found or not owned by this user.")
            return result.data[0]
        except Exception as e:
            logger.error("Business update failed (%s)", type(e).__name__)
            raise

    # ── Complete onboarding ───────────────────────────────────────────────────
    @staticmethod
    def complete_onboarding(business_id: str, owner_id: str) -> dict:
        """Mark onboarding as complete."""
        try:
            result = (
                BusinessService._admin()
                .table("businesses")
                .update({"onboarding_complete": True})
                .eq("id", business_id)
                .eq("owner_id", owner_id)
                .execute()
            )
            if not result.data:
                raise ValueError("Business not found.")
            return result.data[0]
        except Exception as e:
            logger.error("Business onboarding completion failed (%s)", type(e).__name__)
            raise

    # ── Soft delete ───────────────────────────────────────────────────────────
    @staticmethod
    def deactivate(business_id: str, owner_id: str) -> bool:
        """Soft-delete a business by marking is_active = False."""
        try:
            BusinessService._admin()\
                .table("businesses")\
                .update({"is_active": False})\
                .eq("id", business_id)\
                .eq("owner_id", owner_id)\
                .execute()
            return True
        except Exception as e:
            logger.error("Business deactivation failed (%s)", type(e).__name__)
            raise
