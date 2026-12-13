"""Owner-scoped AI analysis endpoints for stored comments."""
import logging
from datetime import datetime, timezone
from typing import Literal

from fastapi import APIRouter, HTTPException, Query

from app.core.security import AuthUser
from app.core.database import get_supabase_admin
from app.schemas.comment_analysis import (
    BatchAnalysisRequest,
    BatchAnalysisResponse,
    CommentAnalysisResponse,
)
from app.schemas.reply import (
    ReplyEditRequest,
    ReplyGenerateRequest,
    ReplyPublishResponse,
    ReplyQueueResponse,
    ReplySuggestionResponse,
)
from app.services.ai.analyser import analyse_batch, analyse_one, get_analysis
from app.services.ai.reply_generator import generate_reply
from app.services.ai.provider import (
    AIConfigurationError,
    AIProviderError,
    get_comment_analysis_status,
)
from app.services.business import BusinessService
from app.services.social.publisher import ReplyPublishError, publish_reply
from app.services.notification import create_notification

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/v1/ai", tags=["AI Analysis"])


def _reply_db_and_business(owner_id: str):
    business = BusinessService.get_by_owner(owner_id)
    if not business:
        raise HTTPException(status_code=404, detail="No business profile found. Complete onboarding first.")
    db = get_supabase_admin()
    if not db:
        raise HTTPException(status_code=503, detail="Database is not configured.")
    return db, business


def _owned_comment(db, comment_id: str, owner_id: str, business_id: str) -> dict:
    result = (
        db.table("comments")
        .select("id,social_account_id,business_id,owner_id,platform,platform_comment_id,text,author_name,reply_status,is_hidden")
        .eq("id", comment_id)
        .eq("owner_id", owner_id)
        .eq("business_id", business_id)
        .eq("is_hidden", False)
        .maybe_single()
        .execute()
    )
    if not result.data:
        raise HTTPException(status_code=404, detail="Comment not found.")
    if result.data.get("reply_status") == "published":
        raise HTTPException(status_code=409, detail="This comment already has a published reply.")
    return result.data


def _owned_suggestion(db, suggestion_id: str, owner_id: str, business_id: str) -> dict:
    result = (
        db.table("ai_reply_suggestions")
        .select("*")
        .eq("id", suggestion_id)
        .eq("owner_id", owner_id)
        .eq("business_id", business_id)
        .maybe_single()
        .execute()
    )
    if not result.data:
        raise HTTPException(status_code=404, detail="Reply suggestion not found.")
    return result.data


async def _create_reply_suggestion(db, business: dict, comment: dict, style: str) -> dict:
    analysis_result = (
        db.table("comment_analysis")
        .select("sentiment,intent,priority,summary")
        .eq("comment_id", comment["id"])
        .eq("owner_id", comment["owner_id"])
        .eq("business_id", business["id"])
        .maybe_single()
        .execute()
    )
    analysis = analysis_result.data if analysis_result else None
    reply_text, provider_model = await generate_reply(comment, business, analysis, style)
    (
        db.table("ai_reply_suggestions")
        .update({"is_active": False, "is_approved": False})
        .eq("comment_id", comment["id"])
        .eq("owner_id", comment["owner_id"])
        .eq("business_id", business["id"])
        .execute()
    )
    inserted = db.table("ai_reply_suggestions").insert({
        "comment_id": comment["id"],
        "business_id": business["id"],
        "owner_id": comment["owner_id"],
        "reply_text": reply_text,
        "reply_style": style,
        "is_approved": False,
        "is_active": True,
        "ai_model": provider_model,
    }).execute()
    if not inserted.data:
        raise HTTPException(status_code=503, detail="Could not save the generated reply.")
    return inserted.data[0]


@router.get("/reply/queue", response_model=ReplyQueueResponse, summary="List comments for reply drafting")
async def reply_queue(
    current_user: AuthUser,
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    sentiment: Literal["positive", "neutral", "negative"] | None = Query(default=None),
):
    db, business = _reply_db_and_business(current_user.id)
    comment_fields = "id,social_account_id,social_post_id,business_id,owner_id,platform,platform_comment_id,author_name,text,reply_status,platform_created_at"
    def queue_query(fields: str):
        return (
            db.table("comments")
            .select(fields, count="exact")
            .eq("owner_id", current_user.id)
            .eq("business_id", business["id"])
            .eq("is_hidden", False)
            .neq("reply_status", "published")
            .neq("reply_status", "skipped")
        )

    if sentiment:
        # Filter and paginate in PostgREST so sentiment results span the whole queue,
        # rather than only comments already present on the current frontend page.
        result = (
            queue_query("id,analysis:comment_analysis!inner(sentiment,owner_id,business_id)")
            .eq("analysis.sentiment", sentiment)
            .eq("analysis.owner_id", current_user.id)
            .eq("analysis.business_id", business["id"])
            .order("platform_created_at", desc=True)
            .range(offset, offset + limit - 1)
            .execute()
        )
        ids = [row["id"] for row in result.data or []]
        comments_by_id = {}
        if ids:
            full_comments = (
                db.table("comments")
                .select(comment_fields)
                .eq("owner_id", current_user.id)
                .eq("business_id", business["id"])
                .in_("id", ids)
                .execute()
            ).data or []
            comments_by_id = {row["id"]: row for row in full_comments}
        comments = [comments_by_id[comment_id] for comment_id in ids if comment_id in comments_by_id]
        total = result.count or 0
    else:
        result = (
            queue_query(comment_fields)
            .order("platform_created_at", desc=True)
            .range(offset, offset + limit - 1)
            .execute()
        )
        comments = result.data or []
        total = result.count or 0
    if not comments:
        return {"items": [], "total": total}
    ids = [comment["id"] for comment in comments]
    analyses = (
        db.table("comment_analysis")
        .select("comment_id,sentiment,sentiment_score,intent,priority,topics,summary,language,ai_model,analyzed_at")
        .eq("owner_id", current_user.id)
        .eq("business_id", business["id"])
        .in_("comment_id", ids)
        .execute()
    ).data or []
    suggestions = (
        db.table("ai_reply_suggestions")
        .select("*")
        .eq("owner_id", current_user.id)
        .eq("business_id", business["id"])
        .eq("is_active", True)
        .in_("comment_id", ids)
        .execute()
    ).data or []
    analysis_by_id = {item["comment_id"]: item for item in analyses}
    suggestion_by_id = {item["comment_id"]: item for item in suggestions}
    items = [
        {"comment": comment, "analysis": analysis_by_id.get(comment["id"]), "suggestion": suggestion_by_id.get(comment["id"])}
        for comment in comments
    ]
    return {"items": items, "total": total or len(items)}


@router.post("/reply/{comment_id}", response_model=ReplySuggestionResponse, summary="Generate a reply suggestion")
async def generate_reply_suggestion(comment_id: str, data: ReplyGenerateRequest, current_user: AuthUser):
    db, business = _reply_db_and_business(current_user.id)
    comment = _owned_comment(db, comment_id, current_user.id, business["id"])
    try:
        return await _create_reply_suggestion(db, business, comment, data.style)
    except AIConfigurationError as exc:
        raise HTTPException(status_code=503, detail="AI reply generation is not configured. Check the server settings.") from exc
    except AIProviderError as exc:
        raise HTTPException(status_code=502, detail="AI could not generate a reply. Try again shortly.") from exc


@router.put("/reply/suggestions/{suggestion_id}", response_model=ReplySuggestionResponse, summary="Edit a draft reply")
async def edit_reply_suggestion(suggestion_id: str, data: ReplyEditRequest, current_user: AuthUser):
    db, business = _reply_db_and_business(current_user.id)
    suggestion = _owned_suggestion(db, suggestion_id, current_user.id, business["id"])
    if suggestion.get("is_approved"):
        raise HTTPException(status_code=409, detail="This reply is approved. Regenerate a draft to edit it and request approval again.")
    edited_text = data.edited_text.strip()
    if not edited_text:
        raise HTTPException(status_code=422, detail="Reply text cannot be blank.")
    db.table("ai_reply_suggestions").update({"edited_text": edited_text}).eq(
        "id", suggestion_id
    ).eq("owner_id", current_user.id).eq("business_id", business["id"]).eq(
        "is_approved", False
    ).execute()
    updated = _owned_suggestion(db, suggestion_id, current_user.id, business["id"])
    if updated.get("is_approved") or updated.get("edited_text") != edited_text:
        raise HTTPException(status_code=409, detail="The reply changed state. Reload and try again.")
    return updated


@router.post("/reply/suggestions/{suggestion_id}/regenerate", response_model=ReplySuggestionResponse, summary="Regenerate a reply draft")
async def regenerate_reply_suggestion(suggestion_id: str, current_user: AuthUser):
    db, business = _reply_db_and_business(current_user.id)
    previous = _owned_suggestion(db, suggestion_id, current_user.id, business["id"])
    comment = _owned_comment(db, previous["comment_id"], current_user.id, business["id"])
    try:
        return await _create_reply_suggestion(db, business, comment, previous.get("reply_style") or "Professional")
    except AIConfigurationError as exc:
        raise HTTPException(status_code=503, detail="AI reply generation is not configured. Check the server settings.") from exc
    except AIProviderError as exc:
        raise HTTPException(status_code=502, detail="AI could not generate a reply. Try again shortly.") from exc


@router.post("/reply/suggestions/{suggestion_id}/approve", response_model=ReplySuggestionResponse, summary="Approve a draft before publishing")
async def approve_reply_suggestion(suggestion_id: str, current_user: AuthUser):
    db, business = _reply_db_and_business(current_user.id)
    suggestion = _owned_suggestion(db, suggestion_id, current_user.id, business["id"])
    if not suggestion.get("is_active"):
        raise HTTPException(status_code=409, detail="Only the active reply draft can be approved.")
    comment = _owned_comment(db, suggestion["comment_id"], current_user.id, business["id"])
    # The Supabase update builder in the pinned client version does not
    # support chaining select()/maybe_single() after update(). Perform the
    # mutation, then read the row back through the normal select builder.
    db.table("ai_reply_suggestions").update({"is_approved": True}).eq(
        "id", suggestion_id
    ).eq("owner_id", current_user.id).eq("business_id", business["id"]).eq(
        "is_active", True
    ).execute()
    updated = _owned_suggestion(db, suggestion_id, current_user.id, business["id"])
    if not updated.get("is_approved"):
        raise HTTPException(status_code=409, detail="The reply changed state. Reload and try again.")
    try:
        db.table("comments").update({"reply_status": "approved"}).eq(
            "id", comment["id"]
        ).eq("owner_id", current_user.id).eq("business_id", business["id"]).execute()
    except Exception:
        # Approval is stored on the suggestion itself. A status-label update
        # must not turn a successful approval into a 500 that hides Publish.
        logger.error("Could not update comment reply status after approval")
    return updated


@router.post("/reply/suggestions/{suggestion_id}/publish", response_model=ReplyPublishResponse, summary="Publish an approved reply")
async def publish_approved_reply(suggestion_id: str, current_user: AuthUser):
    db, business = _reply_db_and_business(current_user.id)
    suggestion = _owned_suggestion(db, suggestion_id, current_user.id, business["id"])
    if not suggestion.get("is_approved"):
        raise HTTPException(status_code=403, detail="Reply must be approved before publishing.")
    if not suggestion.get("is_active"):
        raise HTTPException(status_code=409, detail="Only the active approved draft can be published.")
    existing_result = (
        db.table("published_replies")
        .select("id,platform,platform_reply_id,reply_text,published_at,publish_error")
        .eq("ai_suggestion_id", suggestion_id)
        .eq("owner_id", current_user.id)
        .order("created_at", desc=True)
        .limit(1)
        .execute()
    )
    # In the installed Supabase client, maybe_single().execute() returns None
    # for an empty result, so optional lookups must use a list response.
    existing = (existing_result.data or [None])[0] if existing_result else None
    if existing and existing.get("published_at"):
        return {
            "status": "published",
            "platform": existing["platform"],
            "platform_reply_id": existing["platform_reply_id"],
            "reply_text": existing["reply_text"],
            "published_at": existing["published_at"],
            "suggestion": suggestion,
        }
    if existing and not existing.get("publish_error"):
        raise HTTPException(status_code=409, detail="A publish attempt for this draft is still being resolved. Check the platform before retrying.")
    if existing and str(existing.get("publish_error", "")).startswith("Outcome uncertain:"):
        raise HTTPException(status_code=409, detail="The platform may already have received this reply. Check it there before taking further action.")
    comment = _owned_comment(db, suggestion["comment_id"], current_user.id, business["id"])
    reply_text = (suggestion.get("edited_text") or suggestion["reply_text"]).strip()
    approved_at = datetime.now(timezone.utc).isoformat()
    try:
        attempt = db.table("published_replies").insert({
            "comment_id": comment["id"],
            "ai_suggestion_id": suggestion_id,
            "business_id": business["id"],
            "owner_id": current_user.id,
            "platform": comment["platform"],
            "reply_text": reply_text,
            "was_edited": bool(suggestion.get("edited_text")),
            "approved_by": current_user.id,
            "approved_at": approved_at,
        }).execute()
    except Exception as exc:
        logger.warning("Could not reserve the reply publish attempt (%s)", type(exc).__name__)
        raise HTTPException(status_code=409, detail="A publish attempt already exists for this draft. Refresh and check its status.") from exc
    if not attempt.data:
        raise HTTPException(status_code=503, detail="Could not record the publish attempt; nothing was sent to the platform.")
    attempt_id = attempt.data[0]["id"]
    try:
        platform_reply_id = await publish_reply(comment, reply_text, current_user.id)
    except ReplyPublishError as exc:
        error_message = f"Outcome uncertain: {exc}" if exc.uncertain else str(exc)
        try:
            db.table("comments").update({"reply_status": "failed"}).eq("id", comment["id"]).eq("owner_id", current_user.id).eq("business_id", business["id"]).execute()
            db.table("published_replies").update({"publish_error": error_message[:500]}).eq("id", attempt_id).eq("owner_id", current_user.id).execute()
        except Exception as db_exc:
            logger.error("Could not record failed reply attempt (%s)", type(db_exc).__name__)
        create_notification(
            current_user.id,
            business["id"],
            "reply_failed",
            "Reply could not be published",
            str(exc),
            related_id=comment["id"],
            related_type="comment",
            deduplicate=True,
        )
        raise HTTPException(status_code=502, detail=error_message) from exc
    except Exception as exc:
        # An unexpected error could occur after the platform accepted the
        # request. Persist an uncertain outcome so the same draft is not sent
        # again automatically.
        logger.error("Unexpected reply publishing failure (%s)", type(exc).__name__)
        uncertain_message = "Outcome uncertain: publishing failed before EngageBusiness could confirm the platform response. Check the comment on the social platform before retrying."
        try:
            db.table("published_replies").update({"publish_error": uncertain_message}).eq("id", attempt_id).eq("owner_id", current_user.id).execute()
        except Exception as db_exc:
            logger.error("Could not record uncertain reply outcome (%s)", type(db_exc).__name__)
        create_notification(
            current_user.id,
            business["id"],
            "reply_failed",
            "Reply publishing needs attention",
            uncertain_message,
            related_id=comment["id"],
            related_type="comment",
            deduplicate=True,
        )
        raise HTTPException(status_code=502, detail=uncertain_message) from exc

    published_at = datetime.now(timezone.utc).isoformat()
    try:
        db.table("published_replies").update({
            "platform_reply_id": platform_reply_id,
            "published_at": published_at,
        }).eq("id", attempt_id).eq("owner_id", current_user.id).execute()
        saved_result = db.table("published_replies").select("id,published_at").eq(
            "id", attempt_id
        ).eq("owner_id", current_user.id).limit(1).execute()
        saved = (saved_result.data or [None])[0] if saved_result else None
        if not saved or not saved.get("published_at"):
            raise RuntimeError("Publish audit row was not updated")
    except Exception as exc:
        logger.error("Platform accepted reply but publish audit could not be finalized (%s)", type(exc).__name__)
        uncertain_message = "The platform accepted the reply, but EngageBusiness could not confirm the saved record. Check the platform before retrying."
        try:
            db.table("published_replies").update({"publish_error": f"Outcome uncertain: {uncertain_message}"}).eq("id", attempt_id).eq("owner_id", current_user.id).execute()
        except Exception as db_exc:
            logger.error("Could not mark the publish audit outcome uncertain (%s)", type(db_exc).__name__)
        raise HTTPException(status_code=503, detail=uncertain_message) from exc

    # The audit row is authoritative once the platform has returned a reply
    # ID. Keep the UI status fields in sync best-effort; a bookkeeping failure
    # must not report the successful public reply as a failed publish.
    for table, values, row_id in (
        ("comments", {"reply_status": "published"}, comment["id"]),
        ("ai_reply_suggestions", {"is_active": False}, suggestion_id),
    ):
        try:
            db.table(table).update(values).eq("id", row_id).eq("owner_id", current_user.id).execute()
        except Exception as exc:
            logger.error("Could not update %s after successful reply publishing (%s)", table, type(exc).__name__)
    return {
        "status": "published",
        "platform": comment["platform"],
        "platform_reply_id": platform_reply_id,
        "reply_text": reply_text,
        "published_at": published_at,
        "suggestion": suggestion,
    }


@router.get("/status", summary="Check AI analysis configuration")
async def ai_status(current_user: AuthUser):
    return get_comment_analysis_status()


@router.post("/analyse/batch", response_model=BatchAnalysisResponse, summary="Analyse unanalysed comments")
async def analyse_comments_batch(data: BatchAnalysisRequest, current_user: AuthUser):
    try:
        return await analyse_batch(current_user.id, data.limit)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail="Business profile or comments not found.") from exc
    except AIConfigurationError as exc:
        raise HTTPException(status_code=503, detail="AI comment analysis is not configured. Check the server settings.") from exc
    except RuntimeError as exc:
        logger.error("AI analysis batch unavailable (%s)", type(exc).__name__)
        raise HTTPException(status_code=503, detail="AI analysis or database service is unavailable.") from exc


@router.post("/analyse/{comment_id}", response_model=CommentAnalysisResponse, summary="Analyse one comment")
async def analyse_comment(comment_id: str, current_user: AuthUser):
    try:
        return await analyse_one(comment_id, current_user.id)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail="Comment or business profile not found.") from exc
    except AIConfigurationError as exc:
        raise HTTPException(status_code=503, detail="AI comment analysis is not configured. Check the server settings.") from exc
    except AIProviderError as exc:
        raise HTTPException(status_code=502, detail="AI could not analyse the comment. Try again shortly.") from exc
    except RuntimeError as exc:
        logger.error("AI analysis unavailable (%s)", type(exc).__name__)
        raise HTTPException(status_code=503, detail="AI analysis or database service is unavailable.") from exc


@router.get("/analysis/{comment_id}", response_model=CommentAnalysisResponse, summary="Get a comment analysis")
async def get_comment_analysis(comment_id: str, current_user: AuthUser):
    try:
        return get_analysis(comment_id, current_user.id)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail="Comment analysis not found.") from exc
