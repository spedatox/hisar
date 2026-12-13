"""Share links: public links download, protected links wait for a passkey."""

import io
from types import SimpleNamespace

import pytest

from tests.test_api import PASSWORD, client, owner  # noqa: F401  (fixtures)


@pytest.fixture()
def shared_file(owner):
    r = owner.post("/files/upload", params={"path": "/Documents"},
                   files={"file": ("report.txt", io.BytesIO(b"top secret"), "text/plain")})
    assert r.status_code == 200
    return "/Documents/report.txt"


def _token(share):
    return share["url"].rsplit("/s/", 1)[1]


def _anon(owner):
    """A recipient: same app, no owner session."""
    owner.cookies.clear()
    return owner


def test_share_routes_need_owner(client):
    assert client.post("/shares", json={"path": "/x"}).status_code == 401
    assert client.get("/shares/requests").status_code == 401
    assert client.get("/passkeys").status_code == 401


def test_cannot_share_directory(owner):
    r = owner.post("/shares", json={"path": "/Documents", "mode": "public"})
    assert r.status_code == 400


def test_public_link_downloads_without_login(owner, shared_file):
    share = owner.post("/shares", json={"path": shared_file, "mode": "public"}).json()
    assert share["mode"] == "public" and "/s/" in share["url"]
    tok = _token(share)
    c = _anon(owner)
    page = c.get(f"/s/{tok}")
    assert page.status_code == 200 and "report.txt" in page.text
    r = c.get(f"/s/{tok}/download")
    assert r.status_code == 200 and r.content == b"top secret"


def test_unknown_or_revoked_link(owner, shared_file):
    share = owner.post("/shares", json={"path": shared_file, "mode": "public"}).json()
    assert owner.delete(f"/shares/{share['id']}").status_code == 200
    c = _anon(owner)
    assert c.get(f"/s/{_token(share)}").status_code == 404
    assert c.get(f"/s/{_token(share)}/download").status_code == 404


def test_protected_link_blocks_until_approved(owner, shared_file, monkeypatch):
    share = owner.post("/shares", json={"path": shared_file, "mode": "protected"}).json()
    tok = _token(share)
    owner_cookie = owner.cookies.get("hisar_session")

    c = _anon(owner)
    assert c.get(f"/s/{tok}/download").status_code == 403
    assert c.post(f"/s/{tok}/request").json()["status"] == "pending"
    assert c.get(f"/s/{tok}/status").json()["status"] == "pending"
    assert c.get(f"/s/{tok}/download").status_code == 403
    recipient_cookie = c.cookies.get("hisar_share_req")

    # Owner side: no passkey registered yet → approval refused.
    c.cookies.set("hisar_session", owner_cookie)
    reqs = c.get("/shares/requests").json()
    assert reqs["pending"] == 1
    req_id = reqs["requests"][0]["id"]
    assert c.post(f"/shares/requests/{req_id}/approve/options").status_code == 409

    # Register a passkey and approve, with the cryptography stubbed out.
    import server.shares as shares
    monkeypatch.setattr(shares, "verify_registration_response", lambda **kw: SimpleNamespace(
        credential_id=b"cred-1", credential_public_key=b"pk", sign_count=0))
    monkeypatch.setattr(shares, "verify_authentication_response", lambda **kw: SimpleNamespace(new_sign_count=1))
    assert c.post("/passkeys/register/options").status_code == 200
    assert c.post("/passkeys/register", json={"credential": {}, "name": "Phone"}).status_code == 200
    opts = c.post(f"/shares/requests/{req_id}/approve/options").json()
    assert opts["userVerification"] == "required" and opts["allowCredentials"]
    cred_id = opts["allowCredentials"][0]["id"]

    r = c.post(f"/shares/requests/{req_id}/approve", json={"credential": {"id": cred_id}})
    assert r.status_code == 200

    # Recipient: approved, download works; a different browser still can't.
    c.cookies.clear()
    assert c.get(f"/s/{tok}/download").status_code == 403
    c.cookies.set("hisar_share_req", recipient_cookie, path=f"/s/{tok}")
    assert c.get(f"/s/{tok}/status").json()["status"] == "approved"
    r = c.get(f"/s/{tok}/download")
    assert r.status_code == 200 and r.content == b"top secret"


def test_approve_requires_fresh_challenge(owner, shared_file):
    share = owner.post("/shares", json={"path": shared_file, "mode": "protected"}).json()
    owner_cookie = owner.cookies.get("hisar_session")
    c = _anon(owner)
    c.post(f"/s/{_token(share)}/request")
    c.cookies.set("hisar_session", owner_cookie)
    req_id = c.get("/shares/requests").json()["requests"][0]["id"]
    r = c.post(f"/shares/requests/{req_id}/approve", json={"credential": {"id": "x"}})
    assert r.status_code == 400


def test_denied_request_stays_locked(owner, shared_file):
    share = owner.post("/shares", json={"path": shared_file, "mode": "protected"}).json()
    tok = _token(share)
    owner_cookie = owner.cookies.get("hisar_session")
    c = _anon(owner)
    c.post(f"/s/{tok}/request")
    c.cookies.set("hisar_session", owner_cookie)
    req_id = c.get("/shares/requests").json()["requests"][0]["id"]
    assert c.post(f"/shares/requests/{req_id}/deny").status_code == 200
    assert c.get(f"/s/{tok}/status").json()["status"] == "denied"
    assert c.get(f"/s/{tok}/download").status_code == 403


def test_switching_mode(owner, shared_file):
    share = owner.post("/shares", json={"path": shared_file, "mode": "protected"}).json()
    r = owner.patch(f"/shares/{share['id']}", json={"mode": "public"})
    assert r.json()["mode"] == "public"
    listed = owner.get("/shares", params={"path": shared_file}).json()["shares"]
    assert [s["id"] for s in listed] == [share["id"]]
    assert _anon(owner).get(f"/s/{_token(share)}/download").status_code == 200


def test_pending_requests_are_capped(owner, shared_file):
    share = owner.post("/shares", json={"path": shared_file, "mode": "protected"}).json()
    tok = _token(share)
    c = _anon(owner)
    codes = []
    for _ in range(7):
        c.cookies.clear()
        codes.append(c.post(f"/s/{tok}/request").status_code)
    assert codes[:5] == [200] * 5 and codes[5:] == [429, 429]


def test_owner_page_requires_login(client):
    assert client.get("/sharing").status_code == 401
