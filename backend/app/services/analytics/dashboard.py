"""Owner-scoped analytics aggregations over comments and their analysis."""
from collections import Counter, defaultdict
from datetime import date, datetime, time, timedelta, timezone

from app.core.database import get_supabase_admin

_PAGE_SIZE = 500


def _load_comments(db, owner_id: str, business_id: str, start: date, end: date) -> list[dict]:
    start_at = datetime.combine(start, time.min, tzinfo=timezone.utc).isoformat()
    end_at = datetime.combine(end + timedelta(days=1), time.min, tzinfo=timezone.utc).isoformat()
    comments = []
    offset = 0
    while True:
        result = (
            db.table("comments")
            .select("id,platform,reply_status,platform_created_at")
            .eq("owner_id", owner_id)
            .eq("business_id", business_id)
            .eq("is_hidden", False)
            .gte("platform_created_at", start_at)
            .lt("platform_created_at", end_at)
            .order("platform_created_at", desc=False)
            .range(offset, offset + _PAGE_SIZE - 1)
            .execute()
        )
        rows = result.data or []
        comments.extend(rows)
        if len(rows) < _PAGE_SIZE:
            break
        offset += len(rows)
    return comments


def _load_analyses(db, owner_id: str, business_id: str, comment_ids: list[str]) -> dict[str, dict]:
    by_comment = {}
    for offset in range(0, len(comment_ids), 100):
        batch_ids = comment_ids[offset:offset + 100]
        if not batch_ids:
            continue
        rows = (
            db.table("comment_analysis")
            .select("comment_id,sentiment,intent,priority,topics")
            .eq("owner_id", owner_id)
            .eq("business_id", business_id)
            .in_("comment_id", batch_ids)
            .execute()
        ).data or []
        by_comment.update({row["comment_id"]: row for row in rows})
    return by_comment


def _zero_summary(start: date, end: date) -> dict:
    return {
        "from": start.isoformat(),
        "to": end.isoformat(),
        "summary": {
            "total_comments": 0,
            "analysed_comments": 0,
            "positive": 0,
            "neutral": 0,
            "negative": 0,
            "mixed": 0,
            "published_replies": 0,
            "reply_rate": 0.0,
        },
        "sentiment_trend": [],
        "platform_breakdown": [],
        "top_topics": [],
    }


def get_dashboard_analytics(owner_id: str, business_id: str, start: date, end: date) -> dict:
    db = get_supabase_admin()
    if not db:
        raise RuntimeError("Database is not configured.")
    comments = _load_comments(db, owner_id, business_id, start, end)
    if not comments:
        return _zero_summary(start, end)
    analyses = _load_analyses(db, owner_id, business_id, [row["id"] for row in comments])

    sentiment_counts = Counter()
    topic_counts = Counter()
    platform_counts = defaultdict(Counter)
    daily = defaultdict(Counter)
    published = 0
    for comment in comments:
        platform = comment.get("platform") or "unknown"
        status = comment.get("reply_status") or "pending"
        if status == "published":
            published += 1
        platform_counts[platform]["total_comments"] += 1
        if status == "published":
            platform_counts[platform]["published_replies"] += 1
        created = comment.get("platform_created_at") or ""
        day = created[:10]
        if day:
            daily[day]["comments"] += 1
        analysis = analyses.get(comment["id"])
        if analysis:
            sentiment = (analysis.get("sentiment") or "unknown").lower()
            if sentiment in {"positive", "neutral", "negative", "mixed"}:
                sentiment_counts[sentiment] += 1
                platform_counts[platform][sentiment] += 1
                if day:
                    daily[day][sentiment] += 1
            for topic in analysis.get("topics") or []:
                if isinstance(topic, str) and topic.strip():
                    topic_counts[topic.strip()] += 1

    total = len(comments)
    sentiment_trend = [
        {"date": day, "comments": counts["comments"], "positive": counts["positive"],
         "neutral": counts["neutral"], "negative": counts["negative"], "mixed": counts["mixed"]}
        for day, counts in sorted(daily.items())
    ]
    platform_breakdown = [
        {"platform": platform, **dict(counts)}
        for platform, counts in sorted(platform_counts.items())
    ]
    top_topics = [
        {"topic": topic, "mentions": count}
        for topic, count in topic_counts.most_common(10)
    ]
    return {
        "from": start.isoformat(),
        "to": end.isoformat(),
        "summary": {
            "total_comments": total,
            "analysed_comments": len(analyses),
            "positive": sentiment_counts["positive"],
            "neutral": sentiment_counts["neutral"],
            "negative": sentiment_counts["negative"],
            "mixed": sentiment_counts["mixed"],
            "published_replies": published,
            "reply_rate": round(published * 100 / total, 1) if total else 0.0,
        },
        "sentiment_trend": sentiment_trend,
        "platform_breakdown": platform_breakdown,
        "top_topics": top_topics,
    }
