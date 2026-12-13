"""Fetch and persist comments for one of the owner's connected accounts."""
import logging
from datetime import datetime, timezone
from typing import Callable

from app.core.database import get_supabase_admin
from app.services.social_account import SocialAccountService
from app.services.social import facebook, instagram, youtube

logger = logging.getLogger(__name__)

_FETCHERS: dict[str, Callable] = {
    "facebook": facebook.fetch_comments,
    "instagram": instagram.fetch_comments,
    "youtube": youtube.fetch_comments,
}
_CHUNK_SIZE = 100


def _db():
    client = get_supabase_admin()
    if not client:
        raise RuntimeError("Supabase admin client not configured.")
    return client


def _save_posts(db, account: dict, posts: list[dict]) -> dict[str, str]:
    unique_posts = {}
    for post in posts:
        post_id = post.get("platform_post_id")
        if not post_id:
            continue
        unique_posts[post_id] = {
            "social_account_id": account["id"],
            "business_id": account["business_id"],
            "owner_id": account["owner_id"],
            "platform": account["platform"],
            **post,
        }
    rows = list(unique_posts.values())
    post_map: dict[str, str] = {}
    for offset in range(0, len(rows), _CHUNK_SIZE):
        result = (db.table("social_posts")
                  .upsert(rows[offset:offset + _CHUNK_SIZE],
                          on_conflict="social_account_id,platform_post_id")
                  .execute())
        for row in result.data or []:
            post_map[row["platform_post_id"]] = row["id"]
    # Existing posts are returned by PostgREST upsert; query any omitted IDs.
    missing = [row["platform_post_id"] for row in rows if row["platform_post_id"] not in post_map]
    for offset in range(0, len(missing), _CHUNK_SIZE):
        result = (db.table("social_posts").select("id,platform_post_id")
                  .eq("social_account_id", account["id"])
                  .eq("owner_id", account["owner_id"])
                  .in_("platform_post_id", missing[offset:offset + _CHUNK_SIZE])
                  .execute())
        for row in result.data or []:
            post_map[row["platform_post_id"]] = row["id"]
    return post_map


def _save_comments(db, account: dict, posts_by_platform_id: dict[str, str], comments: list[dict]) -> tuple[int, int]:
    unique = {}
    input_count = 0
    for item in comments:
        if item.get("platform_comment_id") and item.get("text") is not None:
            input_count += 1
            unique.setdefault(item["platform_comment_id"], item)
    valid = list(unique.values())
    new_count = 0
    duplicate_count = input_count - len(valid)
    for offset in range(0, len(valid), _CHUNK_SIZE):
        batch = valid[offset:offset + _CHUNK_SIZE]
        ids = [item["platform_comment_id"] for item in batch]
        existing_result = (db.table("comments")
                           .select("platform_comment_id,is_read,reply_status,is_hidden")
                           .eq("social_account_id", account["id"])
                           .eq("owner_id", account["owner_id"])
                           .in_("platform_comment_id", ids)
                           .execute())
        existing = {row["platform_comment_id"]: row for row in existing_result.data or []}
        duplicate_count += sum(item["platform_comment_id"] in existing for item in batch)
        rows = []
        for item in batch:
            previous = existing.get(item["platform_comment_id"], {})
            rows.append({
                "social_account_id": account["id"],
                "social_post_id": posts_by_platform_id.get(item.get("platform_post_id")),
                "business_id": account["business_id"],
                "owner_id": account["owner_id"],
                "platform": account["platform"],
                "platform_comment_id": item["platform_comment_id"],
                "parent_comment_id": item.get("parent_comment_id"),
                "author_name": item.get("author_name"),
                "author_id": item.get("author_id"),
                "author_avatar_url": item.get("author_avatar_url"),
                "text": item.get("text", ""),
                "is_reply": bool(item.get("is_reply", False)),
                "platform_created_at": item.get("platform_created_at"),
                # Preserve user-managed state when a comment is seen again.
                "is_read": previous.get("is_read", False),
                "reply_status": previous.get("reply_status", "pending"),
                "is_hidden": previous.get("is_hidden", False),
            })
        if rows:
            (db.table("comments")
             .upsert(rows, on_conflict="social_account_id,platform_comment_id")
             .execute())
        new_count += len(batch) - sum(item["platform_comment_id"] in existing for item in batch)
    return new_count, duplicate_count


def sync_account(account_id: str, owner_id: str, business_id: str) -> dict:
    """Sync one account after verifying ownership and business association."""
    account = SocialAccountService.get_by_id(account_id, owner_id)
    if not account or account.get("business_id") != business_id:
        raise ValueError("Social account not found.")
    if account.get("status") != "active":
        raise ValueError("Social account is not active.")
    fetcher = _FETCHERS.get(account.get("platform"))
    if not fetcher:
        raise ValueError("Unsupported social platform.")

    db = _db()
    log_result = (db.table("sync_logs").insert({
        "social_account_id": account_id,
        "business_id": business_id,
        "owner_id": owner_id,
        "platform": account["platform"],
        "status": "running",
    }).execute())
    log_id = (log_result.data or [{}])[0].get("id")
    fetched = 0
    new_count = 0
    duplicate_count = 0
    try:
        tokens = SocialAccountService.get_tokens(account_id, owner_id)
        if account["platform"] == "youtube":
            tokens = youtube.refresh_if_needed(account, tokens)
            if tokens.get("expires_in") is not None:
                if not tokens.get("access_token"):
                    raise ValueError("Google token refresh response did not include an access token.")
                expires_in = tokens.get("expires_in")
                from datetime import timedelta
                expiry = datetime.now(timezone.utc) + timedelta(seconds=int(expires_in))
                SocialAccountService.update_token(
                    account_id, owner_id, tokens["access_token"], expires_at=expiry
                )
        posts, comments = fetcher(account["platform_account_id"], tokens["access_token"])
        fetched = len(comments)
        posts_by_platform_id = _save_posts(db, account, posts)
        new_count, duplicate_count = _save_comments(db, account, posts_by_platform_id, comments)
        completed_at = datetime.now(timezone.utc)
        if log_id:
            (db.table("sync_logs").update({
                "status": "completed",
                "comments_fetched": fetched,
                "comments_new": new_count,
                "comments_duplicate": duplicate_count,
                "completed_at": completed_at.isoformat(),
            }).eq("id", log_id).eq("owner_id", owner_id).execute())
        SocialAccountService.mark_synced(account_id, owner_id, completed_at)
        return {
            "social_account_id": account_id,
            "platform": account["platform"],
            "status": "completed",
            "comments_fetched": fetched,
            "comments_new": new_count,
            "comments_duplicate": duplicate_count,
        }
    except Exception as exc:
        logger.warning("Comment sync failed for account %s (%s)", account_id, type(exc).__name__)
        if log_id:
            try:
                (db.table("sync_logs").update({
                    "status": "failed" if fetched == 0 else "partial",
                    "comments_fetched": fetched,
                    "comments_new": new_count,
                    "comments_duplicate": duplicate_count,
                    "error_message": "Comment sync failed. Check the connected account and try again.",
                    "completed_at": datetime.now(timezone.utc).isoformat(),
                }).eq("id", log_id).eq("owner_id", owner_id).execute())
            except Exception:
                logger.error("Failed to update sync log for account %s", account_id)
        raise
