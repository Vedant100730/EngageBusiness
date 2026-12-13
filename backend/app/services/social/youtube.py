"""Read YouTube videos and comment threads through YouTube Data API v3."""
import httpx

from app.core.config import get_settings
from app.services.oauth import google as google_oauth

_YOUTUBE_BASE = "https://www.googleapis.com/youtube/v3"


def _get(path: str, token: str, params: dict) -> dict:
    response = httpx.get(
        f"{_YOUTUBE_BASE}/{path.lstrip('/')}",
        params=params,
        headers={"Authorization": f"Bearer {token}"},
        timeout=20,
    )
    response.raise_for_status()
    return response.json()


def get_channel_videos(channel_id: str, access_token: str, max_pages: int = 1) -> list[dict]:
    videos: list[dict] = []
    page_token = None
    for _ in range(max_pages):
        params = {"part": "snippet", "channelId": channel_id, "type": "video",
                  "order": "date", "maxResults": 50}
        if page_token:
            params["pageToken"] = page_token
        data = _get("search", access_token, params)
        videos.extend(data.get("items", []))
        page_token = data.get("nextPageToken")
        if not page_token:
            break
    return videos


def get_video_comments(video_id: str, access_token: str, max_pages: int = 10) -> list[dict]:
    comments: list[dict] = []
    page_token = None
    for _ in range(max_pages):
        params = {"part": "snippet,replies", "videoId": video_id,
                  "textFormat": "plainText", "maxResults": 100, "order": "time"}
        if page_token:
            params["pageToken"] = page_token
        data = _get("commentThreads", access_token, params)
        comments.extend(data.get("items", []))
        page_token = data.get("nextPageToken")
        if not page_token:
            break
    return comments


def _normalize_thread(thread: dict, video_id: str) -> list[dict]:
    snippet = (thread.get("snippet") or {}).get("topLevelComment", {})
    comment = snippet.get("snippet") or {}
    comment_id = snippet.get("id")
    normalized = []
    if comment_id:
        normalized.append({
            "platform_comment_id": comment_id,
            "platform_post_id": video_id,
            "author_name": comment.get("authorDisplayName"),
            "author_id": comment.get("authorChannelId", {}).get("value"),
            "text": comment.get("textOriginal") or comment.get("textDisplay") or "",
            "platform_created_at": comment.get("publishedAt"),
            "is_reply": False,
            "parent_comment_id": None,
        })
    for reply in (thread.get("replies") or {}).get("comments", []):
        reply_snippet = reply.get("snippet") or {}
        if reply.get("id"):
            normalized.append({
                "platform_comment_id": reply["id"],
                "platform_post_id": video_id,
                "author_name": reply_snippet.get("authorDisplayName"),
                "author_id": reply_snippet.get("authorChannelId", {}).get("value"),
                "text": reply_snippet.get("textOriginal") or reply_snippet.get("textDisplay") or "",
                "platform_created_at": reply_snippet.get("publishedAt"),
                "is_reply": True,
                "parent_comment_id": comment_id,
            })
    return normalized


def fetch_comments(channel_id: str, access_token: str) -> tuple[list[dict], list[dict]]:
    """Return normalized ``(videos, comments)`` for a YouTube channel."""
    videos = get_channel_videos(channel_id, access_token)
    posts = []
    comments = []
    for item in videos:
        video_id = (item.get("id") or {}).get("videoId")
        if not video_id:
            continue
        snippet = item.get("snippet") or {}
        posts.append({
            "platform_post_id": video_id,
            "title": snippet.get("title"),
            "caption": snippet.get("description"),
            "post_url": f"https://www.youtube.com/watch?v={video_id}",
            "post_type": "video",
            "published_at": snippet.get("publishedAt"),
        })
        for thread in get_video_comments(video_id, access_token):
            comments.extend(_normalize_thread(thread, video_id))
    return posts, comments


def refresh_if_needed(account: dict, tokens: dict) -> dict:
    """Refresh a YouTube access token shortly before expiry when possible."""
    expiry = account.get("token_expires_at")
    if not expiry or not tokens.get("refresh_token"):
        return tokens
    from datetime import datetime, timedelta, timezone

    try:
        expires_at = datetime.fromisoformat(expiry.replace("Z", "+00:00"))
    except (TypeError, ValueError):
        return tokens
    if expires_at > datetime.now(timezone.utc) + timedelta(minutes=5):
        return tokens
    if not get_settings().google_client_id or not get_settings().google_client_secret:
        return tokens
    refreshed = google_oauth.refresh_access_token(tokens["refresh_token"])
    access_token = refreshed.get("access_token")
    if not access_token:
        raise ValueError("Google token refresh response did not include an access token.")
    tokens["access_token"] = access_token
    tokens["expires_in"] = refreshed.get("expires_in")
    return tokens
