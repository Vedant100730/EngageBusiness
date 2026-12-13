"""Read Instagram Business media and comments through the official Graph API."""
from typing import Any

import httpx

_GRAPH_BASE = "https://graph.facebook.com/v27.0"


def _get(path: str, token: str, params: dict[str, Any]) -> dict[str, Any]:
    response = httpx.get(
        f"{_GRAPH_BASE}/{path.lstrip('/')}",
        params=params,
        headers={"Authorization": f"Bearer {token}"},
        timeout=20,
    )
    response.raise_for_status()
    return response.json()


def get_media_list(account_id: str, page_token: str, max_pages: int = 5) -> list[dict]:
    media: list[dict] = []
    after = None
    for _ in range(max_pages):
        params = {"fields": "id,caption,media_type,permalink,timestamp", "limit": 25}
        if after:
            params["after"] = after
        data = _get(f"{account_id}/media", page_token, params)
        media.extend(data.get("data", []))
        after = (data.get("paging", {}).get("cursors") or {}).get("after")
        if not after or not data.get("paging", {}).get("next"):
            break
    return media


def get_media_comments(media_id: str, page_token: str, max_pages: int = 10) -> list[dict]:
    comments: list[dict] = []
    after = None
    for _ in range(max_pages):
        params = {"fields": "id,text,username,timestamp", "limit": 100}
        if after:
            params["after"] = after
        data = _get(f"{media_id}/comments", page_token, params)
        comments.extend(data.get("data", []))
        after = (data.get("paging", {}).get("cursors") or {}).get("after")
        if not after or not data.get("paging", {}).get("next"):
            break
    return comments


def fetch_comments(account_id: str, page_token: str) -> tuple[list[dict], list[dict]]:
    """Return normalized ``(posts, comments)`` for an Instagram account."""
    media_items = get_media_list(account_id, page_token)
    posts = []
    comments = []
    for media in media_items:
        media_id = media.get("id")
        if not media_id:
            continue
        posts.append({
            "platform_post_id": media_id,
            "title": None,
            "caption": media.get("caption"),
            "post_url": media.get("permalink"),
            "post_type": (media.get("media_type") or "media").lower(),
            "published_at": media.get("timestamp"),
        })
        for item in get_media_comments(media_id, page_token):
            comments.append({
                "platform_comment_id": item.get("id"),
                "platform_post_id": media_id,
                "author_name": item.get("username"),
                "author_id": None,
                "text": item.get("text") or "",
                "platform_created_at": item.get("timestamp"),
                "is_reply": False,
                "parent_comment_id": None,
            })
    return posts, comments
