"""Focused tests for provider normalization and idempotent comment persistence."""
import pytest

from app.services import comment_sync
from app.services.comment_sync import _save_comments
from app.services.social import facebook, instagram, youtube


def test_facebook_normalizes_page_comments(monkeypatch):
    monkeypatch.setattr(facebook, "get_page_posts", lambda *_: [
        {"id": "post-1", "message": "Post text", "created_time": "2026-12-01T00:00:00+0000"},
    ])
    monkeypatch.setattr(facebook, "get_post_comments", lambda *_: [
        {"id": "comment-1", "message": "Hello", "from": {"id": "author-1", "name": "Asha"}},
    ])
    posts, comments = facebook.fetch_comments("page-1", "token")
    assert posts[0]["platform_post_id"] == "post-1"
    assert comments[0]["platform_comment_id"] == "comment-1"
    assert comments[0]["author_name"] == "Asha"


def test_instagram_normalizes_media_comments(monkeypatch):
    monkeypatch.setattr(instagram, "get_media_list", lambda *_: [
        {"id": "media-1", "caption": "Caption", "media_type": "IMAGE"},
    ])
    monkeypatch.setattr(instagram, "get_media_comments", lambda *_: [
        {"id": "comment-2", "text": "Nice", "username": "user"},
    ])
    posts, comments = instagram.fetch_comments("ig-1", "token")
    assert posts[0]["post_type"] == "image"
    assert comments[0]["platform_post_id"] == "media-1"
    assert comments[0]["author_name"] == "user"


def test_youtube_normalizes_top_level_comment_and_reply():
    rows = youtube._normalize_thread({
        "snippet": {"topLevelComment": {
            "id": "top-1",
            "snippet": {"textOriginal": "Top-level", "authorDisplayName": "Viewer"},
        }},
        "replies": {"comments": [{
            "id": "reply-1",
            "snippet": {"textOriginal": "Reply", "authorDisplayName": "Creator"},
        }]},
    }, "video-1")
    assert [row["platform_comment_id"] for row in rows] == ["top-1", "reply-1"]
    assert rows[1]["is_reply"] is True
    assert rows[1]["parent_comment_id"] == "top-1"


class FakeQuery:
    def __init__(self, existing, writes):
        self.existing = existing
        self.writes = writes
        self.kind = ""

    def select(self, *_args, **_kwargs):
        self.kind = "select"
        return self

    def eq(self, *_args, **_kwargs):
        return self

    def in_(self, *_args, **_kwargs):
        return self

    def upsert(self, rows, **_kwargs):
        self.kind = "upsert"
        self.rows = rows
        return self

    def execute(self):
        if self.kind == "select":
            return type("Result", (), {"data": self.existing})()
        self.writes.extend(self.rows)
        return type("Result", (), {"data": []})()


class FakeDB:
    def __init__(self, existing):
        self.existing = existing
        self.writes = []

    def table(self, _name):
        return FakeQuery(self.existing, self.writes)


def test_upsert_preserves_user_state_and_counts_duplicates():
    db = FakeDB([{
        "platform_comment_id": "known",
        "is_read": True,
        "reply_status": "approved",
        "is_hidden": False,
    }])
    account = {
        "id": "account-1", "business_id": "business-1", "owner_id": "owner-1",
        "platform": "facebook",
    }
    comments = [
        {"platform_comment_id": "known", "platform_post_id": "post-1", "text": "Updated"},
        {"platform_comment_id": "new", "platform_post_id": "post-1", "text": "New"},
        {"platform_comment_id": "new", "platform_post_id": "post-1", "text": "New duplicate page item"},
    ]
    added, duplicates = _save_comments(db, account, {"post-1": "db-post-1"}, comments)
    assert (added, duplicates) == (1, 2)
    assert db.writes[0]["owner_id"] == "owner-1"
    assert db.writes[0]["is_read"] is True
    assert db.writes[0]["reply_status"] == "approved"


def test_comment_routes_are_mounted_in_openapi():
    from app.main import app

    # main wraps FastAPI in CORSMiddleware so errors keep CORS headers. The
    # underlying FastAPI instance owns the OpenAPI schema.
    paths = app.app.openapi()["paths"]
    assert "/api/v1/comments" in paths
    assert "/api/v1/comments/sync" in paths
    assert "/api/v1/comments/{comment_id}" in paths


def test_sync_rejects_account_from_another_business(monkeypatch):
    monkeypatch.setattr(comment_sync.SocialAccountService, "get_by_id", lambda *_: {
        "id": "account-1", "owner_id": "owner-1", "business_id": "other-business",
        "platform": "facebook", "status": "active",
    })
    monkeypatch.setattr(comment_sync, "_db", lambda: pytest.fail("DB must not be touched"))
    with pytest.raises(ValueError, match="not found"):
        comment_sync.sync_account("account-1", "owner-1", "business-1")
