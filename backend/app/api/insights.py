"""Owner-scoped business insights API."""
from fastapi import APIRouter, HTTPException, Query

from app.core.database import get_supabase_admin
from app.core.security import AuthUser
from app.schemas.insight import BusinessInsightResponse, InsightGenerateResponse, InsightListResponse
from app.services.ai.insights_generator import generate_business_insights
from app.services.ai.provider import AIConfigurationError, AIProviderError
from app.services.business import BusinessService
from app.services.notification import create_notification

router = APIRouter(prefix="/api/v1/insights", tags=["Business Insights"])


def _context(owner_id: str):
    business = BusinessService.get_by_owner(owner_id)
    if not business:
        raise HTTPException(status_code=404, detail="No business profile found.")
    db = get_supabase_admin()
    if not db:
        raise HTTPException(status_code=503, detail="Database is not configured.")
    return business, db


@router.get("", response_model=InsightListResponse, summary="List business insights")
async def list_insights(
    current_user: AuthUser,
    include_dismissed: bool = False,
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
):
    business, db = _context(current_user.id)
    query = (
        db.table("business_insights")
        .select("*", count="exact")
        .eq("owner_id", current_user.id)
        .eq("business_id", business["id"])
    )
    if not include_dismissed:
        query = query.eq("is_dismissed", False)
    result = query.order("generated_at", desc=True).range(offset, offset + limit - 1).execute()
    return {"items": result.data or [], "total": result.count or 0}


@router.post("/generate", response_model=InsightGenerateResponse, summary="Generate business insights")
async def generate_insights(current_user: AuthUser):
    business, _ = _context(current_user.id)
    try:
        result = await generate_business_insights(current_user.id, business["id"])
    except AIConfigurationError as exc:
        raise HTTPException(status_code=503, detail="AI insights are not configured. Check the server settings.") from exc
    except AIProviderError as exc:
        raise HTTPException(status_code=502, detail="AI insights could not be generated. Try again shortly.") from exc
    for insight in result.get("insights", []):
        create_notification(
            current_user.id,
            business["id"],
            "new_insight",
            "New business insight",
            insight["title"],
            related_id=insight["id"],
            related_type="insight",
            deduplicate=True,
        )
    return result


@router.put("/{insight_id}/read", response_model=BusinessInsightResponse, summary="Mark an insight as read")
async def mark_insight_read(insight_id: str, current_user: AuthUser):
    business, db = _context(current_user.id)
    db.table("business_insights").update({"is_read": True}).eq(
        "id", insight_id
    ).eq("owner_id", current_user.id).eq("business_id", business["id"]).execute()
    result = db.table("business_insights").select("*").eq(
        "id", insight_id
    ).eq("owner_id", current_user.id).eq("business_id", business["id"]).limit(1).execute()
    row = (result.data or [None])[0] if result else None
    if not row:
        raise HTTPException(status_code=404, detail="Insight not found.")
    return row


@router.put("/{insight_id}/dismiss", response_model=BusinessInsightResponse, summary="Dismiss an insight")
async def dismiss_insight(insight_id: str, current_user: AuthUser):
    business, db = _context(current_user.id)
    db.table("business_insights").update({"is_dismissed": True}).eq(
        "id", insight_id
    ).eq("owner_id", current_user.id).eq("business_id", business["id"]).execute()
    result = db.table("business_insights").select("*").eq(
        "id", insight_id
    ).eq("owner_id", current_user.id).eq("business_id", business["id"]).limit(1).execute()
    row = (result.data or [None])[0] if result else None
    if not row:
        raise HTTPException(status_code=404, detail="Insight not found.")
    return row
