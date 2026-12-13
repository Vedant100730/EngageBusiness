"""Create and maintain owner-scoped in-app notifications."""
import logging
from datetime import datetime, timedelta, timezone

from app.core.database import get_supabase_admin

logger = logging.getLogger(__name__)


def create_notification(
    owner_id: str,
    business_id: str | None,
    notification_type: str,
    title: str,
    message: str,
    *,
    related_id: str | None = None,
    related_type: str | None = None,
    deduplicate: bool = False,
) -> dict | None:
    """Persist one notification; notification failures never break the source action."""
    db = get_supabase_admin()
    if not db:
        logger.warning("Skipping notification because the database is unavailable")
        return None
    try:
        if deduplicate and related_id:
            query = (
                db.table("notifications")
                .select("id")
                .eq("owner_id", owner_id)
                .eq("type", notification_type)
                .eq("related_id", related_id)
            )
            if related_type:
                query = query.eq("related_type", related_type)
            existing = query.limit(1).execute()
            if existing and existing.data:
                return None
        result = db.table("notifications").insert({
            "owner_id": owner_id,
            "business_id": business_id,
            "type": notification_type,
            "title": title[:160],
            "message": message[:1000],
            "related_id": related_id,
            "related_type": related_type,
        }).execute()
        return (result.data or [None])[0] if result else None
    except Exception as exc:
        logger.warning("Could not create %s notification (%s)", notification_type, type(exc).__name__)
        return None


def create_expiry_notifications(owner_id: str, business_id: str) -> None:
    """Create one notice per active account whose token expires within seven days."""
    db = get_supabase_admin()
    if not db:
        return
    now = datetime.now(timezone.utc)
    try:
        accounts = (
            db.table("social_accounts")
            .select("id,platform,account_name,token_expires_at")
            .eq("owner_id", owner_id)
            .eq("business_id", business_id)
            .eq("status", "active")
            .gte("token_expires_at", now.isoformat())
            .lte("token_expires_at", (now + timedelta(days=7)).isoformat())
            .execute()
        ).data or []
        for account in accounts:
            name = account.get("account_name") or account.get("platform", "Social")
            create_notification(
                owner_id,
                business_id,
                "account_expiry",
                "Social account token expiring",
                f"Reconnect {name} soon to avoid an interruption to comment syncing and replies.",
                related_id=account["id"],
                related_type=f"social_account_expiry:{(account.get('token_expires_at') or '')[:10]}",
                deduplicate=True,
            )
    except Exception as exc:
        logger.warning("Could not check expiring account tokens (%s)", type(exc).__name__)
