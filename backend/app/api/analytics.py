"""Owner-scoped analytics endpoints."""
from datetime import date, timedelta

from fastapi import APIRouter, HTTPException, Query

from app.core.security import AuthUser
from app.services.analytics.dashboard import get_dashboard_analytics
from app.services.business import BusinessService

router = APIRouter(prefix="/api/v1/analytics", tags=["Analytics"])


def _get_data(owner_id: str, start: date | None, end: date | None) -> dict:
    end = end or date.today()
    start = start or (end - timedelta(days=29))
    if start > end:
        raise HTTPException(status_code=422, detail="The start date must be on or before the end date.")
    if (end - start).days > 365:
        raise HTTPException(status_code=422, detail="Analytics date ranges cannot exceed 366 days.")
    business = BusinessService.get_by_owner(owner_id)
    if not business:
        raise HTTPException(status_code=404, detail="No business profile found.")
    try:
        return get_dashboard_analytics(owner_id, business["id"], start, end)
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail="Analytics are temporarily unavailable.") from exc


@router.get("/dashboard", summary="Get all dashboard analytics in one request")
async def analytics_dashboard(
    current_user: AuthUser,
    from_date: date | None = Query(default=None, alias="from"),
    to_date: date | None = Query(default=None, alias="to"),
):
    return _get_data(current_user.id, from_date, to_date)


@router.get("/summary", summary="Get comment and reply totals")
async def analytics_summary(
    current_user: AuthUser,
    from_date: date | None = Query(default=None, alias="from"),
    to_date: date | None = Query(default=None, alias="to"),
):
    data = _get_data(current_user.id, from_date, to_date)
    return {"from": data["from"], "to": data["to"], **data["summary"]}


@router.get("/sentiment-trend", summary="Get daily comment and sentiment trends")
async def sentiment_trend(
    current_user: AuthUser,
    from_date: date | None = Query(default=None, alias="from"),
    to_date: date | None = Query(default=None, alias="to"),
):
    data = _get_data(current_user.id, from_date, to_date)
    return {"from": data["from"], "to": data["to"], "items": data["sentiment_trend"]}


@router.get("/platform-breakdown", summary="Get comment totals by social platform")
async def platform_breakdown(
    current_user: AuthUser,
    from_date: date | None = Query(default=None, alias="from"),
    to_date: date | None = Query(default=None, alias="to"),
):
    data = _get_data(current_user.id, from_date, to_date)
    return {"from": data["from"], "to": data["to"], "items": data["platform_breakdown"]}


@router.get("/reply-rate", summary="Get published reply rate")
async def reply_rate(
    current_user: AuthUser,
    from_date: date | None = Query(default=None, alias="from"),
    to_date: date | None = Query(default=None, alias="to"),
):
    data = _get_data(current_user.id, from_date, to_date)
    return {
        "from": data["from"],
        "to": data["to"],
        "total_comments": data["summary"]["total_comments"],
        "published_replies": data["summary"]["published_replies"],
        "reply_rate": data["summary"]["reply_rate"],
    }


@router.get("/top-topics", summary="Get the most frequently mentioned topics")
async def top_topics(
    current_user: AuthUser,
    from_date: date | None = Query(default=None, alias="from"),
    to_date: date | None = Query(default=None, alias="to"),
):
    data = _get_data(current_user.id, from_date, to_date)
    return {"from": data["from"], "to": data["to"], "items": data["top_topics"]}
