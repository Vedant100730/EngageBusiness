"""Read Facebook Page posts and comments through the official Graph API."""
from typing import Any

import httpx

_GRAPH_BASE = "https://graph.facebook.com/v27.0"


def _get_page(path: str, token: str, params: dict[str, Any]) -> dict[str, Any]:
    response = httpx.get(
        f"{_GRAPH_BASE}/{path.lstrip('/')}",
        params=params,
        headers={"Authorization": f"Bearer {token}"},
        timeout=20,
    )
    response.raise_for_status()
    return response.json()


def get_page_posts(page_id: str, page_token: str, max_pages: int = 5) -> list[dict]:
    """Fetch a bounded set of recent Page posts, following Graph cursors."""
    posts: list[dict] = []
    after = None
    for _ in range(max_pages):
        params = {"fields": "id,message,created_time,permalink_url", "limit": 25}
        if after:
            params["after"] = after
        data = _get_page(f"{page_id}/feed", page_token, params)
        posts.extend(data.get("data", []))
        after = (data.get("paging", {}).get("cursors") or {}).get("after")
        if not after or not data.get("paging", {}).get("next"):
            break
    return posts


def get_post_comments(post_id: str, page_token: str, max_pages: int = 10) -> list[dict]:
    """Fetch comments for one Page post, following Graph cursors."""
    comments: list[dict] = []
    after = None
    for _ in range(max_pages):
        params = {"fields": "id,message,from,created_time", "limit": 100}
        if after:
            params["after"] = after
        data = _get_page(f"{post_id}/comments", page_token, params)
        comments.extend(data.get("data", []))
        after = (data.get("paging", {}).get("cursors") or {}).get("after")
        if not after or not data.get("paging", {}).get("next"):
            break
    return comments


def fetch_comments(page_id: str, page_token: str) -> tuple[list[dict], list[dict]]:
    """Return normalized ``(posts, comments)`` for a Facebook Page."""
    posts = get_page_posts(page_id, page_token)
    normalized_posts = []
    normalized_comments = []
    for post in posts:
        post_id = post.get("id")
        if not post_id:
            continue
        normalized_posts.append({
            "platform_post_id": post_id,
            "title": None,
            "caption": post.get("message"),
            "post_url": post.get("permalink_url"),
            "post_type": "post",
            "published_at": post.get("created_time"),
        })
        for item in get_post_comments(post_id, page_token):
            author = item.get("from") or {}
            normalized_comments.append({
                "platform_comment_id": item.get("id"),
                "platform_post_id": post_id,
                "author_name": author.get("name"),
                "author_id": author.get("id"),
                "text": item.get("message") or "",
                "platform_created_at": item.get("created_time"),
                "is_reply": False,
                "parent_comment_id": None,
            })
    return normalized_posts, normalized_comments
