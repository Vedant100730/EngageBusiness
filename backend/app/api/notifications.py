"""Owner-scoped in-app notification API."""
from fastapi import APIRouter, HTTPException, Query

from app.core.database import get_supabase_admin
from app.core.security import AuthUser
from app.schemas.notification import NotificationListResponse, NotificationResponse
from app.services.business import BusinessService
from app.services.notification import create_expiry_notifications

router = APIRouter(prefix="/api/v1/notifications", tags=["Notifications"])


def _context(owner_id: str):
    business = BusinessService.get_by_owner(owner_id)
    if not business:
        raise HTTPException(status_code=404, detail="No business profile found.")
    db = get_supabase_admin()
    if not db:
        raise HTTPException(status_code=503, detail="Database is not configured.")
    create_expiry_notifications(owner_id, business["id"])
    return business, db


def _unread_count(db, owner_id: str, business_id: str) -> int:
    result = (
        db.table("notifications")
        .select("id", count="exact")
        .eq("owner_id", owner_id)
        .eq("business_id", business_id)
        .eq("is_read", False)
        .execute()
    )
    return result.count or 0


@router.get("", response_model=NotificationListResponse, summary="List notifications")
async def list_notifications(
    current_user: AuthUser,
    limit: int = Query(default=30, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
):
    business, db = _context(current_user.id)
    result = (
        db.table("notifications")
        .select("*", count="exact")
        .eq("owner_id", current_user.id)
        .eq("business_id", business["id"])
        .order("created_at", desc=True)
        .range(offset, offset + limit - 1)
        .execute()
    )
    return {
        "items": result.data or [],
        "total": result.count or 0,
        "unread_count": _unread_count(db, current_user.id, business["id"]),
    }


@router.get("/unread-count", summary="Get unread notification count")
async def unread_count(current_user: AuthUser):
    business, db = _context(current_user.id)
    return {"unread_count": _unread_count(db, current_user.id, business["id"])}


@router.put("/read-all", summary="Mark all notifications as read")
async def mark_all_read(current_user: AuthUser):
    business, db = _context(current_user.id)
    previous_count = _unread_count(db, current_user.id, business["id"])
    db.table("notifications").update({"is_read": True}).eq(
        "owner_id", current_user.id
    ).eq("business_id", business["id"]).eq("is_read", False).execute()
    return {"updated": previous_count, "unread_count": 0}


@router.put("/{notification_id}/read", response_model=NotificationResponse, summary="Mark a notification as read")
async def mark_read(notification_id: str, current_user: AuthUser):
    business, db = _context(current_user.id)
    db.table("notifications").update({"is_read": True}).eq(
        "id", notification_id
    ).eq("owner_id", current_user.id).eq("business_id", business["id"]).execute()
    result = db.table("notifications").select("*").eq(
        "id", notification_id
    ).eq("owner_id", current_user.id).eq("business_id", business["id"]).limit(1).execute()
    row = (result.data or [None])[0] if result else None
    if not row:
        raise HTTPException(status_code=404, detail="Notification not found.")
    return row
