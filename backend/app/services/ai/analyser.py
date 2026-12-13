"""Owner-scoped analysis and persistence for stored social comments."""
import asyncio
import logging
from datetime import datetime, timezone

from app.core.database import get_supabase_admin
from app.schemas.comment_analysis import CommentAnalysisResponse
from app.services.ai.provider import (
    AIConfigurationError,
    AIProviderError,
    analyse_with_fallback,
    get_comment_analysis_providers,
)
from app.services.business import BusinessService
from app.services.notification import create_notification

logger = logging.getLogger(__name__)
_PAGE_SIZE = 100


def _db():
    client = get_supabase_admin()
    if not client:
        raise RuntimeError("Database is not configured.")
    return client


def _business_for_owner(owner_id: str) -> dict:
    business = BusinessService.get_by_owner(owner_id)
    if not business:
        raise LookupError("No business profile found. Complete onboarding first.")
    return business


def _business_context(business: dict) -> dict:
    return {
        "name": business.get("name"),
        "category": business.get("category"),
        "description": business.get("description"),
        "products_services": business.get("products_services"),
        "target_audience": business.get("target_audience"),
        "communication_tone": business.get("communication_tone"),
    }


def _load_comment(comment_id: str, owner_id: str, business_id: str) -> dict:
    result = (
        _db().table("comments")
        .select("id,text,platform,owner_id,business_id,is_hidden")
        .eq("id", comment_id)
        .eq("owner_id", owner_id)
        .eq("business_id", business_id)
        .eq("is_hidden", False)
        .maybe_single()
        .execute()
    )
    if not result.data:
        raise LookupError("Comment not found.")
    return result.data


def _save_analysis(comment: dict, result, provider_model: str) -> dict:
    payload = {
        "comment_id": comment["id"],
        "business_id": comment["business_id"],
        "owner_id": comment["owner_id"],
        **result.model_dump(),
        "ai_model": provider_model,
        "analyzed_at": datetime.now(timezone.utc).isoformat(),
    }
    response = (
        _db().table("comment_analysis")
        .upsert(payload, on_conflict="comment_id")
        .execute()
    )
    if not response.data:
        raise RuntimeError("Analysis result was not returned after saving.")
    saved = response.data[0]
    if result.sentiment == "negative" and result.priority == "high":
        create_notification(
            comment["owner_id"],
            comment["business_id"],
            "negative_feedback",
            "High-priority negative feedback",
            "A comment needs attention. Review the comment and its analysis.",
            related_id=comment["id"],
            related_type="comment",
            deduplicate=True,
        )
    return saved


async def analyse_one(comment_id: str, owner_id: str) -> CommentAnalysisResponse:
    business = _business_for_owner(owner_id)
    comment = _load_comment(comment_id, owner_id, business["id"])
    result, provider_model = await analyse_with_fallback(
        comment["text"], _business_context(business)
    )
    return CommentAnalysisResponse.model_validate(
        _save_analysis(comment, result, provider_model)
    )


def _find_unanalysed(owner_id: str, business_id: str, limit: int) -> tuple[list[dict], bool]:
    db = _db()
    pending: list[dict] = []
    offset = 0
    while len(pending) <= limit:
        page = (
            db.table("comments")
            .select("id,text,platform,owner_id,business_id")
            .eq("owner_id", owner_id)
            .eq("business_id", business_id)
            .eq("is_hidden", False)
            .order("created_at", desc=True)
            .range(offset, offset + _PAGE_SIZE - 1)
            .execute()
        )
        comments = page.data or []
        if not comments:
            break
        comment_ids = [row["id"] for row in comments]
        analyses = (
            db.table("comment_analysis")
            .select("comment_id")
            .eq("owner_id", owner_id)
            .eq("business_id", business_id)
            .in_("comment_id", comment_ids)
            .execute()
        )
        analysed_ids = {row["comment_id"] for row in analyses.data or []}
        pending.extend(row for row in comments if row["id"] not in analysed_ids)
        offset += len(comments)
        if len(comments) < _PAGE_SIZE:
            break
    return pending[:limit], len(pending) > limit


async def analyse_batch(owner_id: str, limit: int = 10) -> dict:
    business = _business_for_owner(owner_id)
    # Fail before selecting/processing comments if credentials are missing.
    get_comment_analysis_providers()
    comments, has_more = _find_unanalysed(owner_id, business["id"], limit)
    semaphore = asyncio.Semaphore(3)

    async def process(comment: dict) -> dict:
        async with semaphore:
            try:
                result, provider_model = await analyse_with_fallback(
                    comment["text"], _business_context(business)
                )
                saved = _save_analysis(comment, result, provider_model)
                return {
                    "comment_id": comment["id"],
                    "status": "analysed",
                    "analysis": saved,
                    "error": None,
                }
            except AIProviderError as exc:
                logger.warning("Comment analysis provider failed for %s (%s)", comment["id"], type(exc).__name__)
                return {
                    "comment_id": comment["id"],
                    "status": "failed",
                    "analysis": None,
                    "error": "AI analysis failed. Try again shortly.",
                }
            except Exception:
                logger.error("Could not analyse or save comment %s", comment["id"])
                return {
                    "comment_id": comment["id"],
                    "status": "failed",
                    "analysis": None,
                    "error": "Could not save analysis. Check the backend log and retry.",
                }

    results = await asyncio.gather(*(process(comment) for comment in comments))
    return {
        "analysed": sum(item["status"] == "analysed" for item in results),
        "failed": sum(item["status"] == "failed" for item in results),
        "has_more": has_more or any(item["status"] == "failed" for item in results),
        "results": results,
    }


def get_analysis(comment_id: str, owner_id: str) -> dict:
    business = _business_for_owner(owner_id)
    result = (
        _db().table("comment_analysis")
        .select("*")
        .eq("comment_id", comment_id)
        .eq("owner_id", owner_id)
        .eq("business_id", business["id"])
        .maybe_single()
        .execute()
    )
    if not result.data:
        raise LookupError("Analysis not found.")
    return result.data
