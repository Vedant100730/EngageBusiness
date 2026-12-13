"""Owner-scoped comment listing, updates, and manual social sync."""
import logging
from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from app.core.database import get_supabase_admin
from app.core.security import AuthUser
from app.schemas.comment import CommentPage, CommentResponse, CommentUpdate, SyncResponse
from app.services.business import BusinessService
from app.services.comment_sync import sync_account
from app.services.social_account import SocialAccountService
from app.services.notification import create_notification

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/v1/comments", tags=["Comments"])


def _context(owner_id: str) -> tuple[dict, object]:
    business = BusinessService.get_by_owner(owner_id)
    if not business:
        raise HTTPException(status_code=404, detail="No business profile found. Complete onboarding first.")
    db = get_supabase_admin()
    if not db:
        raise HTTPException(status_code=503, detail="Database is not configured.")
    return business, db


@router.get("", response_model=CommentPage, summary="List the current user's comments")
async def list_comments(
    current_user: AuthUser,
    platform: Optional[str] = Query(default=None, pattern="^(instagram|facebook|youtube)$"),
    status: Optional[str] = Query(default=None, pattern="^(pending|approved|published|skipped|failed)$"),
    is_read: Optional[bool] = None,
    search: Optional[str] = Query(default=None, max_length=200),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=25, ge=1, le=100),
):
    business, db = _context(current_user.id)
    query = (db.table("comments").select(
                 "*,social_post:social_posts(platform_post_id,title,post_url),"
                 "analysis:comment_analysis(*)",
                 count="exact"
             )
             .eq("owner_id", current_user.id)
             .eq("business_id", business["id"])
             .eq("is_hidden", False))
    if platform:
        query = query.eq("platform", platform)
    if status:
        query = query.eq("reply_status", status)
    if is_read is not None:
        query = query.eq("is_read", is_read)
    if search:
        query = query.ilike("text", f"%{search}%")
    start = (page - 1) * limit
    result = query.order("platform_created_at", desc=True).range(start, start + limit - 1).execute()
    return CommentPage(items=result.data or [], page=page, limit=limit, total=result.count or 0)


@router.post("/sync", response_model=SyncResponse, summary="Sync comments from connected accounts")
def sync_comments(current_user: AuthUser):
    business, _ = _context(current_user.id)
    accounts = SocialAccountService.list_by_owner(current_user.id, business["id"])
    results = []
    for account in accounts:
        if account.get("status") != "active":
            continue
        try:
            result = sync_account(account["id"], current_user.id, business["id"])
            results.append(result)
            if result.get("comments_new", 0) > 0:
                create_notification(
                    current_user.id,
                    business["id"],
                    "new_comments",
                    "New comments synced",
                    f"{result['comments_new']} new {result['platform'].title()} comment(s) were added.",
                    related_id=account["id"],
                    related_type="social_account",
                )
        except Exception as exc:
            logger.warning("Sync failed for account %s (%s)", account["id"], type(exc).__name__)
            results.append({
                "social_account_id": account["id"],
                "platform": account["platform"],
                "status": "failed",
                "error": "Comment sync failed. Check the connected account and try again.",
            })
    successful = [item for item in results if item["status"] == "completed"]
    overall = "completed" if not results or len(successful) == len(results) else "partial" if successful else "failed"
    return SyncResponse(
        status=overall,
        accounts=results,
        comments_fetched=sum(item.get("comments_fetched", 0) for item in results),
        comments_new=sum(item.get("comments_new", 0) for item in results),
        comments_duplicate=sum(item.get("comments_duplicate", 0) for item in results),
    )


@router.get("/{comment_id}", response_model=CommentResponse, summary="Get one comment")
async def get_comment(comment_id: str, current_user: AuthUser):
    business, db = _context(current_user.id)
    result = (db.table("comments").select("*")
              .eq("id", comment_id)
              .eq("owner_id", current_user.id)
              .eq("business_id", business["id"])
              .maybe_single().execute())
    if not result.data:
        raise HTTPException(status_code=404, detail="Comment not found.")
    return result.data


@router.put("/{comment_id}", response_model=CommentResponse, summary="Update comment read or reply status")
async def update_comment(comment_id: str, data: CommentUpdate, current_user: AuthUser):
    values = data.model_dump(exclude_unset=True)
    if not values:
        raise HTTPException(status_code=422, detail="At least one comment field must be provided.")
    business, db = _context(current_user.id)
    result = (db.table("comments").update(values).select("*")
              .eq("id", comment_id)
              .eq("owner_id", current_user.id)
              .eq("business_id", business["id"])
              .execute())
    if not result.data:
        raise HTTPException(status_code=404, detail="Comment not found.")
    return result.data[0]
