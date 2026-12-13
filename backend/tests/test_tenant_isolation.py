from types import SimpleNamespace

import pytest

from app.schemas.social_account import SocialAccountResponse
from app.services.business import BusinessService
from app.services.social_account import SocialAccountService


class RecordingQuery:
    def __init__(self):
        self.filters = []
        self.selected = ""
        self.updated = None
        self.result = SimpleNamespace(data=[])

    def select(self, fields, **_kwargs):
        self.selected = fields
        return self

    def eq(self, field, value):
        self.filters.append((field, value))
        return self

    def neq(self, *_args):
        return self

    def order(self, *_args, **_kwargs):
        return self

    def limit(self, *_args):
        return self

    def maybe_single(self):
        self.result.data = None
        return self

    def update(self, values):
        self.updated = values
        return self

    def execute(self):
        return self.result


class RecordingDB:
    def __init__(self):
        self.queries = {}

    def table(self, name):
        self.queries[name] = RecordingQuery()
        return self.queries[name]


def test_business_id_lookup_is_scoped_to_owner(monkeypatch):
    db = RecordingDB()
    monkeypatch.setattr(BusinessService, "_admin", staticmethod(lambda: db))

    assert BusinessService.get_by_id("business-b", "user-a") is None
    assert ("id", "business-b") in db.queries["businesses"].filters
    assert ("owner_id", "user-a") in db.queries["businesses"].filters


def test_business_update_cannot_mutate_another_owner_business(monkeypatch):
    db = RecordingDB()
    monkeypatch.setattr(BusinessService, "_admin", staticmethod(lambda: db))
    from app.schemas.business import BusinessUpdate

    with pytest.raises(ValueError, match="not owned"):
        BusinessService.update("business-b", "user-a", BusinessUpdate(name="changed"))
    assert ("owner_id", "user-a") in db.queries["businesses"].filters


def test_social_account_listing_scopes_owner_and_business_and_omits_tokens(monkeypatch):
    db = RecordingDB()
    monkeypatch.setattr(SocialAccountService, "_admin", staticmethod(lambda: db))

    assert SocialAccountService.list_by_owner("user-a", "business-a") == []
    query = db.queries["social_accounts"]
    assert ("owner_id", "user-a") in query.filters
    assert ("business_id", "business-a") in query.filters
    assert "access_token" not in query.selected
    assert "refresh_token" not in query.selected


def test_disconnect_clears_encrypted_tokens_and_scopes_owner(monkeypatch):
    db = RecordingDB()
    monkeypatch.setattr(SocialAccountService, "_admin", staticmethod(lambda: db))

    assert SocialAccountService.disconnect("account-b", "user-a") is True
    query = db.queries["social_accounts"]
    assert ("id", "account-b") in query.filters
    assert ("owner_id", "user-a") in query.filters
    assert query.updated == {
        "status": "disconnected",
        "access_token_enc": "",
        "refresh_token_enc": "",
    }


def test_social_account_response_never_serializes_token_fields():
    response = SocialAccountResponse.model_validate({
        "id": "account-a",
        "business_id": "business-a",
        "owner_id": "user-a",
        "platform": "facebook",
        "platform_account_id": "page-a",
        "status": "active",
        "access_token_enc": "encrypted-access-token",
        "refresh_token_enc": "encrypted-refresh-token",
    })

    serialized = response.model_dump()
    assert "access_token_enc" not in serialized
    assert "refresh_token_enc" not in serialized
