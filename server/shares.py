"""Share links, Google Drive style, with optional passkey approval.

A share link is a capability: `/s/<token>` names one file. Each link has a mode:

  public     — anyone holding the link downloads straight away.
  protected  — opening the link only *asks*. The download stays locked until
               the owner approves that specific request with a passkey
               (fingerprint / face on their phone). The recipient never sees
               anything they could reuse: approval is bound to a per-request
               secret kept in an httpOnly cookie on the recipient's browser.

The passkey is there to stop someone who merely *has the link* (forwarded
email, leaked chat) from getting the file. It is not a second factor for the
owner session — an owner session can already download everything directly.
"""

from __future__ import annotations

import hashlib
import html
import json
import secrets
import sqlite3
import time
from contextlib import closing
from pathlib import Path
from typing import Literal
from urllib.parse import urlsplit

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response, status
from fastapi.responses import HTMLResponse, JSONResponse
from pydantic import BaseModel
from webauthn import (
    generate_authentication_options,
    generate_registration_options,
    options_to_json,
    verify_authentication_response,
    verify_registration_response,
)
from webauthn.helpers import bytes_to_base64url
from webauthn.helpers.structs import (
    AuthenticatorSelectionCriteria,
    AuthenticatorTransport,
    PublicKeyCredentialDescriptor,
    ResidentKeyRequirement,
    UserVerificationRequirement,
)

from .auth import Principal, _principal_from_request, require_owner
from .config import get_settings
from .paths import normalize

router = APIRouter()

Mode = Literal["public", "protected"]
REQUEST_COOKIE = "hisar_share_req"
MAX_PENDING_PER_LINK = 5
CHALLENGE_TTL = 300


# ── storage ──────────────────────────────────────────────────────────────

SCHEMA = """
CREATE TABLE IF NOT EXISTS shares (
    id        TEXT PRIMARY KEY,
    token     TEXT NOT NULL UNIQUE,
    path      TEXT NOT NULL,
    name      TEXT NOT NULL,
    mode      TEXT NOT NULL CHECK (mode IN ('public', 'protected')),
    created   REAL NOT NULL,
    downloads INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS shares_path ON shares(path);
CREATE TABLE IF NOT EXISTS share_requests (
    id          TEXT PRIMARY KEY,
    share_id    TEXT NOT NULL REFERENCES shares(id) ON DELETE CASCADE,
    secret_hash TEXT NOT NULL,
    status      TEXT NOT NULL CHECK (status IN ('pending', 'approved', 'denied')),
    created     REAL NOT NULL,
    decided     REAL,
    grant_until REAL,
    ip          TEXT,
    user_agent  TEXT
);
CREATE INDEX IF NOT EXISTS share_requests_share ON share_requests(share_id);
CREATE TABLE IF NOT EXISTS passkeys (
    id         TEXT PRIMARY KEY,
    public_key BLOB NOT NULL,
    sign_count INTEGER NOT NULL,
    transports TEXT NOT NULL DEFAULT '[]',
    name       TEXT NOT NULL,
    created    REAL NOT NULL,
    last_used  REAL
);
"""


def _db_path() -> Path:
    return get_settings().sandbox_root / ".hisar" / "shares.sqlite3"


def _connect() -> sqlite3.Connection:
    path = _db_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(path, timeout=30)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    conn.executescript(SCHEMA)
    return conn


def _hash(secret: str) -> str:
    return hashlib.sha256(secret.encode()).hexdigest()


def _share_by_token(conn, token: str) -> sqlite3.Row:
    row = conn.execute("SELECT * FROM shares WHERE token = ?", (token,)).fetchone()
    if row is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="This link does not exist or was revoked.")
    return row


def _request_status(row: sqlite3.Row, now: float | None = None) -> str:
    now = now or time.time()
    if row["status"] == "pending" and now - row["created"] > get_settings().share_request_ttl:
        return "expired"
    if row["status"] == "approved" and (row["grant_until"] or 0) < now:
        return "expired"
    return row["status"]


def _share_url(request: Request, token: str) -> str:
    domain = get_settings().public_domain
    base = f"https://{domain}/" if domain else str(request.base_url)
    return f"{base}s/{token}"


def _share_json(request: Request, row: sqlite3.Row) -> dict:
    return {
        "id": row["id"],
        "path": row["path"],
        "name": row["name"],
        "mode": row["mode"],
        "created": row["created"],
        "downloads": row["downloads"],
        "url": _share_url(request, row["token"]),
    }


def _client_ip(request: Request) -> str:
    # Display only — the owner sees where a request came from. Never used for
    # an access decision, so trusting the proxy header is fine.
    fwd = request.headers.get("x-forwarded-for", "")
    if fwd:
        return fwd.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


# ── WebAuthn plumbing ────────────────────────────────────────────────────

_challenges: dict[str, tuple[bytes, float]] = {}


def _put_challenge(key: str, challenge: bytes) -> None:
    now = time.monotonic()
    for k in [k for k, (_, exp) in _challenges.items() if exp < now]:
        _challenges.pop(k, None)
    _challenges[key] = (challenge, now + CHALLENGE_TTL)


def _take_challenge(key: str) -> bytes:
    item = _challenges.pop(key, None)
    if item is None or item[1] < time.monotonic():
        raise HTTPException(status.HTTP_400_BAD_REQUEST, detail="The passkey prompt expired. Try again.")
    return item[0]


def _relying_party(request: Request) -> tuple[str, str]:
    """(rp_id, origin). Configured in production; taken from the browser's
    Origin in development, where the browser has already enforced that the
    origin belongs to the page making the call."""
    s = get_settings()
    if s.webauthn_rp_id:
        return s.webauthn_rp_id, s.webauthn_origin
    origin = request.headers.get("origin") or str(request.base_url).rstrip("/")
    return urlsplit(origin).hostname or "localhost", origin


def _descriptors(conn) -> list[PublicKeyCredentialDescriptor]:
    out = []
    for row in conn.execute("SELECT id, transports FROM passkeys"):
        transports = []
        for t in json.loads(row["transports"] or "[]"):
            try:
                transports.append(AuthenticatorTransport(t))
            except ValueError:
                continue
        out.append(PublicKeyCredentialDescriptor(id=_b64d(row["id"]), transports=transports or None))
    return out


def _b64d(s: str) -> bytes:
    from webauthn.helpers import base64url_to_bytes
    return base64url_to_bytes(s)


# ── owner: share links ───────────────────────────────────────────────────

class CreateShare(BaseModel):
    path: str
    mode: Mode = "protected"


class UpdateShare(BaseModel):
    mode: Mode


@router.get("/shares")
async def list_shares(request: Request, path: str | None = Query(None),
                      principal: Principal = Depends(require_owner)):
    with closing(_connect()) as conn:
        if path:
            rows = conn.execute("SELECT * FROM shares WHERE path = ? ORDER BY created DESC",
                                (normalize(path),)).fetchall()
        else:
            rows = conn.execute("SELECT * FROM shares ORDER BY created DESC").fetchall()
    return {"shares": [_share_json(request, r) for r in rows]}


@router.post("/shares")
async def create_share(body: CreateShare, request: Request,
                       principal: Principal = Depends(require_owner)):
    from .files import describe_file
    p = normalize(body.path)
    info = await describe_file(p)
    share_id, token = secrets.token_hex(8), secrets.token_urlsafe(16)
    with closing(_connect()) as conn, conn:
        conn.execute(
            "INSERT INTO shares (id, token, path, name, mode, created) VALUES (?, ?, ?, ?, ?, ?)",
            (share_id, token, p, info["name"], body.mode, time.time()),
        )
        row = conn.execute("SELECT * FROM shares WHERE id = ?", (share_id,)).fetchone()
    return _share_json(request, row)


@router.patch("/shares/{share_id}")
async def update_share(share_id: str, body: UpdateShare, request: Request,
                       principal: Principal = Depends(require_owner)):
    with closing(_connect()) as conn, conn:
        cur = conn.execute("UPDATE shares SET mode = ? WHERE id = ?", (body.mode, share_id))
        if cur.rowcount == 0:
            raise HTTPException(status.HTTP_404_NOT_FOUND, detail="No such link")
        row = conn.execute("SELECT * FROM shares WHERE id = ?", (share_id,)).fetchone()
    return _share_json(request, row)


@router.delete("/shares/{share_id}")
async def revoke_share(share_id: str, principal: Principal = Depends(require_owner)):
    with closing(_connect()) as conn, conn:
        cur = conn.execute("DELETE FROM shares WHERE id = ?", (share_id,))
    if cur.rowcount == 0:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="No such link")
    return {"ok": True}


# ── owner: approving requests ────────────────────────────────────────────

class CredentialBody(BaseModel):
    credential: dict
    name: str | None = None


@router.get("/shares/requests")
async def list_requests(principal: Principal = Depends(require_owner)):
    now = time.time()
    since = now - 24 * 3600
    with closing(_connect()) as conn:
        rows = conn.execute(
            """SELECT r.*, s.name AS file_name, s.path AS file_path
               FROM share_requests r JOIN shares s ON s.id = r.share_id
               WHERE r.created > ? ORDER BY r.created DESC""", (since,)).fetchall()
    out = []
    for r in rows:
        out.append({
            "id": r["id"], "status": _request_status(r, now), "created": r["created"],
            "decided": r["decided"], "ip": r["ip"], "user_agent": r["user_agent"],
            "file_name": r["file_name"], "file_path": r["file_path"],
        })
    return {"requests": out, "pending": sum(1 for r in out if r["status"] == "pending")}


def _pending_request(conn, request_id: str) -> sqlite3.Row:
    row = conn.execute("SELECT * FROM share_requests WHERE id = ?", (request_id,)).fetchone()
    if row is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="No such request")
    if _request_status(row) != "pending":
        raise HTTPException(status.HTTP_409_CONFLICT, detail="This request is no longer pending.")
    return row


@router.post("/shares/requests/{request_id}/approve/options")
async def approve_options(request_id: str, request: Request,
                          principal: Principal = Depends(require_owner)):
    rp_id, _ = _relying_party(request)
    with closing(_connect()) as conn:
        _pending_request(conn, request_id)
        creds = _descriptors(conn)
    if not creds:
        raise HTTPException(status.HTTP_409_CONFLICT,
                            detail="Register a passkey first (Sharing → Passkeys).")
    opts = generate_authentication_options(
        rp_id=rp_id, allow_credentials=creds,
        user_verification=UserVerificationRequirement.REQUIRED,
    )
    _put_challenge(f"approve:{request_id}", opts.challenge)
    return json.loads(options_to_json(opts))


@router.post("/shares/requests/{request_id}/approve")
async def approve_request(request_id: str, body: CredentialBody, request: Request,
                          principal: Principal = Depends(require_owner)):
    challenge = _take_challenge(f"approve:{request_id}")
    rp_id, origin = _relying_party(request)
    cred_id = str(body.credential.get("id", ""))
    with closing(_connect()) as conn, conn:
        _pending_request(conn, request_id)
        key = conn.execute("SELECT * FROM passkeys WHERE id = ?", (cred_id,)).fetchone()
        if key is None:
            raise HTTPException(status.HTTP_403_FORBIDDEN, detail="Unknown passkey")
        try:
            verified = verify_authentication_response(
                credential=body.credential, expected_challenge=challenge,
                expected_rp_id=rp_id, expected_origin=origin,
                credential_public_key=key["public_key"],
                credential_current_sign_count=key["sign_count"],
                require_user_verification=True,
            )
        except Exception as exc:  # the library raises a family of verification errors
            raise HTTPException(status.HTTP_403_FORBIDDEN, detail=f"Passkey check failed: {exc}")
        now = time.time()
        conn.execute("UPDATE passkeys SET sign_count = ?, last_used = ? WHERE id = ?",
                     (verified.new_sign_count, now, cred_id))
        conn.execute(
            "UPDATE share_requests SET status = 'approved', decided = ?, grant_until = ? WHERE id = ?",
            (now, now + get_settings().share_grant_seconds, request_id),
        )
    return {"ok": True, "status": "approved"}


@router.post("/shares/requests/{request_id}/deny")
async def deny_request(request_id: str, principal: Principal = Depends(require_owner)):
    with closing(_connect()) as conn, conn:
        _pending_request(conn, request_id)
        conn.execute("UPDATE share_requests SET status = 'denied', decided = ? WHERE id = ?",
                     (time.time(), request_id))
    return {"ok": True, "status": "denied"}


# ── owner: passkeys ──────────────────────────────────────────────────────

@router.get("/passkeys")
async def list_passkeys(principal: Principal = Depends(require_owner)):
    with closing(_connect()) as conn:
        rows = conn.execute("SELECT id, name, created, last_used FROM passkeys ORDER BY created").fetchall()
    return {"passkeys": [dict(r) for r in rows]}


@router.post("/passkeys/register/options")
async def register_options(request: Request, principal: Principal = Depends(require_owner)):
    rp_id, _ = _relying_party(request)
    with closing(_connect()) as conn:
        existing = _descriptors(conn)
    opts = generate_registration_options(
        rp_id=rp_id, rp_name="H.İ.S.A.R.",
        user_id=hashlib.sha256(principal.name.encode()).digest()[:16],
        user_name=principal.name, user_display_name=principal.name,
        exclude_credentials=existing,
        authenticator_selection=AuthenticatorSelectionCriteria(
            resident_key=ResidentKeyRequirement.PREFERRED,
            user_verification=UserVerificationRequirement.REQUIRED,
        ),
    )
    _put_challenge(f"register:{principal.name}", opts.challenge)
    return json.loads(options_to_json(opts))


@router.post("/passkeys/register")
async def register_passkey(body: CredentialBody, request: Request,
                           principal: Principal = Depends(require_owner)):
    challenge = _take_challenge(f"register:{principal.name}")
    rp_id, origin = _relying_party(request)
    try:
        verified = verify_registration_response(
            credential=body.credential, expected_challenge=challenge,
            expected_rp_id=rp_id, expected_origin=origin, require_user_verification=True,
        )
    except Exception as exc:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, detail=f"Passkey registration failed: {exc}")
    transports = (body.credential.get("response") or {}).get("transports") or []
    cred_id = bytes_to_base64url(verified.credential_id)
    name = (body.name or "").strip()[:60] or "Passkey"
    with closing(_connect()) as conn, conn:
        conn.execute(
            "INSERT OR REPLACE INTO passkeys (id, public_key, sign_count, transports, name, created) "
            "VALUES (?, ?, ?, ?, ?, ?)",
            (cred_id, verified.credential_public_key, verified.sign_count,
             json.dumps([str(t) for t in transports]), name, time.time()),
        )
    return {"ok": True, "id": cred_id, "name": name}


@router.delete("/passkeys/{passkey_id}")
async def delete_passkey(passkey_id: str, principal: Principal = Depends(require_owner)):
    with closing(_connect()) as conn, conn:
        cur = conn.execute("DELETE FROM passkeys WHERE id = ?", (passkey_id,))
    if cur.rowcount == 0:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="No such passkey")
    return {"ok": True}


# ── recipient: the link itself ───────────────────────────────────────────

def _cookie_request(conn, request: Request, share_id: str) -> sqlite3.Row | None:
    raw = request.cookies.get(REQUEST_COOKIE, "")
    req_id, _, secret = raw.partition(".")
    if not req_id or not secret:
        return None
    row = conn.execute("SELECT * FROM share_requests WHERE id = ? AND share_id = ?",
                       (req_id, share_id)).fetchone()
    if row is None or not secrets.compare_digest(row["secret_hash"], _hash(secret)):
        return None
    return row


def _link_state(conn, request: Request, share: sqlite3.Row) -> str:
    if share["mode"] == "public":
        return "open"
    row = _cookie_request(conn, request, share["id"])
    if row is None:
        return "none"
    st = _request_status(row)
    return "none" if st == "expired" else st


@router.get("/s/{token}", response_class=HTMLResponse)
async def share_page(token: str, request: Request):
    from .files import describe_file
    with closing(_connect()) as conn:
        try:
            share = _share_by_token(conn, token)
        except HTTPException:
            return _page("Link unavailable", _message_html(
                "Link unavailable", "This link does not exist or was revoked by its owner."), 404)
        state = _link_state(conn, request, share)
    try:
        info = await describe_file(share["path"])
    except HTTPException:
        return _page("File unavailable", _message_html(
            "File unavailable", "The shared file was moved or deleted."), 410)
    return _page(info["name"], _recipient_html(token, info, share["mode"], state))


@router.post("/s/{token}/request")
async def request_download(token: str, request: Request):
    s = get_settings()
    with closing(_connect()) as conn, conn:
        share = _share_by_token(conn, token)
        if share["mode"] == "public":
            return {"status": "open"}
        existing = _cookie_request(conn, request, share["id"])
        if existing is not None and _request_status(existing) in ("pending", "approved"):
            return {"status": _request_status(existing)}
        cutoff = time.time() - s.share_request_ttl
        pending = conn.execute(
            "SELECT COUNT(*) FROM share_requests WHERE share_id = ? AND status = 'pending' AND created > ?",
            (share["id"], cutoff)).fetchone()[0]
        if pending >= MAX_PENDING_PER_LINK:
            raise HTTPException(status.HTTP_429_TOO_MANY_REQUESTS,
                                detail="Too many requests are waiting on this link. Try again later.")
        req_id, secret = secrets.token_hex(8), secrets.token_urlsafe(24)
        conn.execute(
            "INSERT INTO share_requests (id, share_id, secret_hash, status, created, ip, user_agent) "
            "VALUES (?, ?, ?, 'pending', ?, ?, ?)",
            (req_id, share["id"], _hash(secret), time.time(), _client_ip(request),
             request.headers.get("user-agent", "")[:200]),
        )
    resp = JSONResponse({"status": "pending"})
    resp.set_cookie(REQUEST_COOKIE, f"{req_id}.{secret}", httponly=True, secure=s.cookie_secure,
                    samesite="lax", path=f"/s/{token}", max_age=s.share_grant_seconds + s.share_request_ttl)
    return resp


@router.get("/s/{token}/status")
async def request_status(token: str, request: Request):
    with closing(_connect()) as conn:
        share = _share_by_token(conn, token)
        return {"status": _link_state(conn, request, share)}


@router.get("/s/{token}/download")
async def shared_download(token: str, request: Request):
    from .files import serve_file
    with closing(_connect()) as conn, conn:
        share = _share_by_token(conn, token)
        state = _link_state(conn, request, share)
        if state not in ("open", "approved"):
            raise HTTPException(status.HTTP_403_FORBIDDEN,
                                detail="This download has not been approved by the owner.")
        # A range request is a resume of the same download, not a new one.
        if not request.headers.get("range"):
            conn.execute("UPDATE shares SET downloads = downloads + 1 WHERE id = ?", (share["id"],))
        path = share["path"]
    return await serve_file(path, inline=False)


# ── owner page: approvals, links and passkeys ────────────────────────────

@router.get("/sharing", response_class=HTMLResponse)
async def sharing_page(request: Request):
    p = _principal_from_request(request)
    if p is None or not p.is_owner:
        return _page("Sharing", _message_html(
            "Sign in first", 'Open <a href="/">H.İ.S.A.R.</a>, sign in, then come back to this page.'), 401)
    return _page("Sharing & approvals", OWNER_HTML)


# ── HTML ─────────────────────────────────────────────────────────────────

def _fmt_size(n: int | None) -> str:
    if n is None:
        return ""
    for unit in ("B", "KB", "MB", "GB"):
        if n < 1024 or unit == "GB":
            return f"{n:.0f} {unit}" if unit == "B" else f"{n:.1f} {unit}"
        n /= 1024
    return ""


def _message_html(title: str, body: str) -> str:
    return f'<div class="card"><h1>{html.escape(title)}</h1><p>{body}</p></div>'


def _recipient_html(token: str, info: dict, mode: str, state: str) -> str:
    name = html.escape(info["name"])
    size = html.escape(_fmt_size(info.get("size")))
    tok = html.escape(token)
    return f"""
<div class="card" id="app" data-token="{tok}" data-state="{state}">
  <div class="kicker">H.İ.S.A.R. · shared file</div>
  <div class="file"><div class="glyph">▤</div><div><div class="fname">{name}</div><div class="meta">{size}</div></div></div>
  <div id="body"></div>
</div>
<script>
(() => {{
  const app = document.getElementById("app"), body = document.getElementById("body");
  const T = app.dataset.token, base = "/s/" + encodeURIComponent(T);
  let timer = null;
  const dl = (auto) => {{
    body.innerHTML = '<a class="btn" href="' + base + '/download">Download</a>';
    if (auto) location.href = base + "/download";
  }};
  const render = (state, msg) => {{
    clearTimeout(timer);
    if (state === "open") return dl(false);
    if (state === "approved") return dl(app.dataset.state === "pending");
    app.dataset.state = state;
    if (state === "pending") {{
      body.innerHTML = '<p class="wait"><span class="pulse"></span>Waiting for the owner to approve this download…</p>'
        + '<p class="hint">Keep this page open. The download starts by itself once approved.</p>';
      timer = setTimeout(poll, 3000);
      return;
    }}
    const note = state === "denied" ? '<p class="err">The owner declined this request.</p>' : (msg ? '<p class="err">' + msg + '</p>' : '<p class="hint">This file is protected. The owner has to approve each download.</p>');
    body.innerHTML = note + '<button class="btn" id="ask">' + (state === "denied" ? "Ask again" : "Request download") + '</button>';
    document.getElementById("ask").onclick = ask;
  }};
  async function ask() {{
    const r = await fetch(base + "/request", {{ method: "POST" }});
    const j = await r.json().catch(() => ({{}}));
    if (!r.ok) return render("none", j.detail || "Request failed.");
    render(j.status);
  }}
  async function poll() {{
    try {{
      const r = await fetch(base + "/status", {{ cache: "no-store" }});
      const j = await r.json();
      if (j.status === "approved") {{ app.dataset.state = "pending"; return render("approved"); }}
      render(j.status === "none" ? "none" : j.status, j.status === "none" ? "The request expired. Ask again." : "");
    }} catch {{ timer = setTimeout(poll, 5000); }}
  }}
  render(app.dataset.state === "approved" ? "open" : app.dataset.state);
}})();
</script>"""


def _page(title: str, inner: str, code: int = 200) -> HTMLResponse:
    doc = f"""<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<meta name="referrer" content="no-referrer">
<title>{html.escape(title)} — H.İ.S.A.R.</title>
<link rel="icon" href="/hisar-mark.svg">
<style>{PAGE_CSS}</style></head><body><main>{inner}</main></body></html>"""
    return HTMLResponse(doc, status_code=code, headers={"Cache-Control": "no-store"})


PAGE_CSS = """
:root{--bg:#0a1014;--panel:#0e161b;--line:#1e3038;--fg:#dbe6ea;--dim:#7f98a2;--accent:#36abca;--amber:#e3a74a;--bad:#e0564f}
*{box-sizing:border-box}
body{margin:0;min-height:100vh;background:radial-gradient(1200px 600px at 20% 0%,#10303a 0%,transparent 60%),var(--bg);
  color:var(--fg);font:15px/1.55 Rajdhani,system-ui,-apple-system,Segoe UI,sans-serif}
main{max-width:760px;margin:0 auto;padding:6vh 18px}
a{color:var(--accent)}
.card{background:rgba(14,22,27,.86);border:1px solid var(--line);border-radius:16px;padding:22px 24px;margin:0 0 18px;
  backdrop-filter:blur(12px)}
h1{font-size:.95rem;letter-spacing:.2em;text-transform:uppercase;color:var(--accent);margin:0 0 .8rem}
h2{font-size:.8rem;letter-spacing:.18em;text-transform:uppercase;color:var(--dim);margin:0 0 .8rem;display:flex;justify-content:space-between;align-items:center}
.kicker{font:12px "Share Tech Mono",ui-monospace,monospace;letter-spacing:.14em;color:var(--dim);text-transform:uppercase;margin-bottom:14px}
.file{display:flex;gap:14px;align-items:center;margin-bottom:18px}
.glyph{width:46px;height:46px;border-radius:12px;display:grid;place-items:center;background:#11303a;color:var(--accent);font-size:22px;flex:none}
.fname{font-size:1.15rem;font-weight:600;word-break:break-all}
.meta,.hint{color:var(--dim);font-size:.9rem}
.err{color:var(--bad)}
.btn{display:inline-block;border:0;border-radius:10px;padding:10px 18px;background:var(--accent);color:#04161c;font-weight:600;font-size:15px;
  font-family:inherit;text-decoration:none;cursor:pointer}
.btn.sec{background:transparent;color:var(--fg);border:1px solid var(--line)}
.btn.bad{background:transparent;color:var(--bad);border:1px solid #5a2826}
.btn.small{padding:6px 12px;font-size:13px}
.btn:disabled{opacity:.5;cursor:default}
.wait{display:flex;gap:10px;align-items:center;color:var(--amber)}
.pulse{width:10px;height:10px;border-radius:50%;background:var(--amber);animation:p 1.2s infinite}
@keyframes p{0%{box-shadow:0 0 0 0 rgba(227,167,74,.6)}100%{box-shadow:0 0 0 12px rgba(227,167,74,0)}}
.row{display:flex;gap:12px;align-items:center;justify-content:space-between;padding:12px 0;border-top:1px solid var(--line);flex-wrap:wrap}
.row:first-of-type{border-top:0}
.row .who{min-width:0;flex:1 1 220px}
.row .actions{display:flex;gap:8px;flex-wrap:wrap}
.tag{font:11px "Share Tech Mono",ui-monospace,monospace;letter-spacing:.08em;text-transform:uppercase;padding:2px 7px;border-radius:6px;border:1px solid var(--line);color:var(--dim)}
.tag.pending{color:var(--amber);border-color:#5b4420}.tag.approved,.tag.public{color:var(--accent);border-color:#1f4b57}.tag.denied{color:var(--bad);border-color:#5a2826}
select{background:var(--panel);color:var(--fg);border:1px solid var(--line);border-radius:8px;padding:5px 8px;font:inherit}
.empty{color:var(--dim)}
#toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#11303a;border:1px solid var(--line);padding:8px 14px;border-radius:10px;display:none}

/* ── authorization overlay: sits above the phone's own fingerprint sheet ── */
#auth{position:fixed;inset:0;z-index:50;display:none;flex-direction:column;align-items:center;justify-content:flex-start;
  padding-top:12vh;background:radial-gradient(600px 420px at 50% 30%,rgba(16,48,58,.55),transparent 70%),rgba(3,9,12,.9);
  backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);opacity:0;transition:opacity .35s ease;--c:#36abca;--g:rgba(54,171,202,.28)}
#auth.on{opacity:1}
@media (min-width:760px) and (min-height:640px){#auth{justify-content:center;padding-top:0}}
#auth .stage{position:relative;width:min(62vw,250px);transition:transform .5s cubic-bezier(.2,.8,.2,1)}
#auth svg{display:block;width:100%;height:auto;overflow:visible;filter:drop-shadow(0 0 14px var(--g))}
#auth .ring,#auth .wave{fill:none;stroke:var(--c);transform-box:view-box;transform-origin:110px 110px;
  transition:stroke .4s ease,stroke-dasharray .6s cubic-bezier(.2,.8,.2,1),stroke-opacity .4s ease}
#auth .r0{stroke-opacity:.12;stroke-width:1}
#auth .r1{stroke-width:1.6;stroke-opacity:.75;stroke-dasharray:22 5 9 5 34 25;animation:a-spin 12s linear infinite}
#auth .r2{stroke-width:2.6;stroke-opacity:.9;stroke-dasharray:58 42;stroke-linecap:round;animation:a-spin 2.6s cubic-bezier(.6,.1,.4,.9) infinite reverse}
#auth .r3{stroke-width:1;stroke-opacity:.5;stroke-dasharray:16 84;stroke-linecap:round;animation:a-spin 1.5s linear infinite}
#auth .core{fill:url(#a-core);transform-box:view-box;transform-origin:110px 110px;animation:a-breathe 2.4s ease-in-out infinite}
#auth .fp path{fill:none;stroke:var(--c);stroke-width:2.2;stroke-linecap:round;stroke-dasharray:1;stroke-dashoffset:1;opacity:.35;
  animation:a-draw 2s cubic-bezier(.5,0,.3,1) infinite;animation-delay:calc(var(--i) * .11s);transition:stroke .4s ease}
#auth.link .fp path{animation-duration:3.2s;opacity:.18}
#auth.link .r2{animation-duration:1.1s}
#auth.verify .r2,#auth.verify .r3{animation-duration:.7s}
#auth.verify .fp path{animation:none;stroke-dashoffset:0;opacity:.9}
#auth.ok{--c:#8ff0ff;--g:rgba(143,240,255,.5)}
#auth.ok .ring{animation:none;stroke-dasharray:100 0;stroke-opacity:.9}
#auth.ok .r0{stroke-opacity:.3}
#auth.ok .fp path{animation:none;stroke-dashoffset:0;opacity:1}
#auth.ok .core{animation:a-flash .9s ease-out forwards}
#auth .wave{stroke-width:1.5;opacity:0}
#auth.ok .wave{animation:a-wave 1s cubic-bezier(.2,.8,.2,1) forwards}
#auth.ok .wave.w2{animation-delay:.14s}
#auth.ok .stage{transform:scale(.96)}
#auth.bad{--c:#e0564f;--g:rgba(224,86,79,.35)}
#auth.bad .ring{animation-play-state:paused;stroke-opacity:.5}
#auth.bad .fp path{animation:none;stroke-dashoffset:0;opacity:.55}
#auth.bad .stage{animation:a-shake .42s cubic-bezier(.36,.07,.19,.97)}
#auth .txt{margin-top:28px;text-align:center;min-height:5.2em;padding:0 24px}
#auth .k{font:12px "Share Tech Mono",ui-monospace,monospace;letter-spacing:.34em;text-transform:uppercase;color:var(--c);
  transition:color .4s ease}
#auth .t{margin-top:10px;font-size:1.15rem;font-weight:600;color:var(--fg);word-break:break-all}
#auth .s{margin-top:4px;color:var(--dim);font-size:.92rem}
#auth .k,#auth .s{animation:a-in .35s ease}
@keyframes a-spin{to{transform:rotate(360deg)}}
@keyframes a-breathe{0%,100%{opacity:.55;transform:scale(.97)}50%{opacity:1;transform:scale(1.02)}}
@keyframes a-draw{0%{stroke-dashoffset:1;opacity:.25}45%,70%{stroke-dashoffset:0;opacity:1}100%{stroke-dashoffset:-1;opacity:.25}}
@keyframes a-flash{0%{opacity:1;transform:scale(1)}30%{opacity:1;transform:scale(1.18)}100%{opacity:.8;transform:scale(1)}}
@keyframes a-wave{0%{opacity:.85;transform:scale(1)}100%{opacity:0;transform:scale(1.75)}}
@keyframes a-shake{10%,90%{transform:translateX(-2px)}20%,80%{transform:translateX(4px)}30%,50%,70%{transform:translateX(-7px)}40%,60%{transform:translateX(7px)}}
@keyframes a-in{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){#auth *{animation:none!important}#auth .fp path{stroke-dashoffset:0;opacity:.8}}
"""


OWNER_HTML = r"""
<div class="card"><h1>Sharing &amp; approvals</h1>
  <p class="hint">Protected links only download after you approve the request here with your passkey (fingerprint / face).
  Open this page on your phone, or approve from a computer and pick “use a phone” when the browser asks.</p></div>
<div class="card"><h2>Download requests <span id="pc" class="tag"></span></h2><div id="reqs" class="empty">Loading…</div></div>
<div class="card"><h2>Passkeys <button class="btn small" id="addkey">Add passkey</button></h2><div id="keys" class="empty">Loading…</div></div>
<div class="card"><h2>Share links</h2><div id="links" class="empty">Loading…</div></div>
<div id="toast"></div>
<div id="auth" aria-live="polite">
  <div class="stage"><svg viewBox="0 0 220 220" aria-hidden="true">
    <defs><radialGradient id="a-core"><stop offset="0" stop-color="var(--c)" stop-opacity=".32"/>
      <stop offset=".7" stop-color="var(--c)" stop-opacity=".06"/><stop offset="1" stop-color="var(--c)" stop-opacity="0"/></radialGradient></defs>
    <circle class="core" cx="110" cy="110" r="58"/>
    <circle class="ring r0" cx="110" cy="110" r="104"/>
    <circle class="ring r1" cx="110" cy="110" r="96" pathLength="100"/>
    <circle class="ring r2" cx="110" cy="110" r="82" pathLength="100"/>
    <circle class="ring r3" cx="110" cy="110" r="70" pathLength="100"/>
    <circle class="wave" cx="110" cy="110" r="96"/><circle class="wave w2" cx="110" cy="110" r="96"/>
    <g class="fp">__FP__</g>
  </svg></div>
  <div class="txt"><div class="k" id="authK"></div><div class="t" id="authT"></div><div class="s" id="authS"></div></div>
</div>
<script>
(() => {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  // "Chrome · Android" is what you need to decide; the raw UA is in the tooltip.
  const device = (ua = "") => {
    const b = /SamsungBrowser/.test(ua) ? "Samsung Internet" : /Edg\//.test(ua) ? "Edge" : /OPR\//.test(ua) ? "Opera"
      : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "Browser";
    const o = /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Windows/.test(ua) ? "Windows"
      : /Mac OS X/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "unknown OS";
    return b + " · " + o;
  };
  const when = (t) => t ? new Date(t * 1000).toLocaleString() : "never";
  const toast = (m) => { const el = $("toast"); el.textContent = m; el.style.display = "block"; clearTimeout(toast.t); toast.t = setTimeout(() => el.style.display = "none", 3500); };

  // The authorization overlay. Phases: link (fetching the challenge) → wait
  // (the OS fingerprint sheet is up) → verify (server checks the signature)
  // → ok / bad. Text nodes are re-created so each line animates in.
  const auth = (() => {
    const el = $("auth"), k = $("authK"), t = $("authT"), s = $("authS");
    let hideT;
    const line = (node, text) => { const n = node.cloneNode(false); n.textContent = text; node.replaceWith(n); return n; };
    let kk = k, ss = s;
    const phase = (cls, kicker, sub) => { el.className = "on " + cls; kk = line(kk, kicker); ss = line(ss, sub); };
    const close = (ms) => new Promise((done) => {
      hideT = setTimeout(() => { el.classList.remove("on"); setTimeout(() => { el.style.display = "none"; done(); }, 360); }, ms);
    });
    return {
      start(title) {
        clearTimeout(hideT); t.textContent = title; el.className = "link"; el.style.display = "flex";
        void el.offsetWidth; phase("link", "Establishing link", "Stand by");
      },
      phase,
      ok(kicker, sub) { phase("ok", kicker, sub); navigator.vibrate?.([16, 70, 24]); return close(1700); },
      bad(kicker, sub) { phase("bad", kicker, sub); navigator.vibrate?.(140); return close(1900); },
    };
  })();
  const cancelled = (err) => err && (err.name === "NotAllowedError" || err.name === "AbortError");
  const api = async (path, opts = {}) => {
    const r = await fetch(path, { credentials: "include", headers: { "Content-Type": "application/json" }, ...opts,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined });
    const j = await r.json().catch(() => ({}));
    if (r.status === 401) { location.reload(); throw new Error("Signed out"); }
    if (!r.ok) throw new Error(j.detail || r.statusText);
    return j;
  };

  // base64url <-> ArrayBuffer, for the WebAuthn JSON wire format
  const dec = (s) => { s = s.replace(/-/g, "+").replace(/_/g, "/"); s += "=".repeat((4 - s.length % 4) % 4);
    return Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer; };
  const enc = (b) => { let s = ""; new Uint8Array(b).forEach((x) => s += String.fromCharCode(x));
    return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };

  async function createPasskey(o) {
    const pk = { ...o, challenge: dec(o.challenge), user: { ...o.user, id: dec(o.user.id) },
      excludeCredentials: (o.excludeCredentials || []).map((c) => ({ ...c, id: dec(c.id) })) };
    const c = await navigator.credentials.create({ publicKey: pk });
    return { id: c.id, rawId: enc(c.rawId), type: c.type, authenticatorAttachment: c.authenticatorAttachment,
      clientExtensionResults: c.getClientExtensionResults(),
      response: { clientDataJSON: enc(c.response.clientDataJSON), attestationObject: enc(c.response.attestationObject),
        transports: c.response.getTransports ? c.response.getTransports() : [] } };
  }
  async function usePasskey(o) {
    const pk = { ...o, challenge: dec(o.challenge), allowCredentials: (o.allowCredentials || []).map((c) => ({ ...c, id: dec(c.id) })) };
    const c = await navigator.credentials.get({ publicKey: pk });
    return { id: c.id, rawId: enc(c.rawId), type: c.type, authenticatorAttachment: c.authenticatorAttachment,
      clientExtensionResults: c.getClientExtensionResults(),
      response: { clientDataJSON: enc(c.response.clientDataJSON), authenticatorData: enc(c.response.authenticatorData),
        signature: enc(c.response.signature), userHandle: c.response.userHandle ? enc(c.response.userHandle) : null } };
  }

  let seen = new Set(), first = true;
  async function loadRequests() {
    const { requests, pending } = await api("/shares/requests");
    $("pc").textContent = pending ? pending + " waiting" : "none waiting";
    $("pc").className = "tag" + (pending ? " pending" : "");
    const fresh = requests.filter((r) => r.status === "pending" && !seen.has(r.id));
    if (!first && fresh.length) { toast("New download request: " + fresh[0].file_name); navigator.vibrate?.(200); }
    requests.forEach((r) => seen.add(r.id)); first = false;
    document.title = (pending ? "(" + pending + ") " : "") + "Sharing & approvals — H.İ.S.A.R.";
    const box = $("reqs");
    if (!requests.length) { box.className = "empty"; box.textContent = "No requests in the last 24 hours."; delete box.dataset.html; return; }
    box.className = "";
    // Only touch the DOM when something changed: re-rendering every poll
    // swaps the Approve button out from under a finger mid-tap.
    const html = requests.map((r) => `<div class="row"><div class="who"><b>${esc(r.file_name)}</b>
      <span class="tag ${r.status}">${r.status}</span><div class="meta">${esc(r.ip)} · ${when(r.created)}</div>
      <div class="meta" title="${esc(r.user_agent)}">${esc(device(r.user_agent))}</div></div>
      ${r.status === "pending" ? `<div class="actions"><button class="btn small" data-approve="${r.id}" data-file="${esc(r.file_name)}">Approve with passkey</button>
      <button class="btn small bad" data-deny="${r.id}">Decline</button></div>` : ""}</div>`).join("");
    if (html !== box.dataset.html) { box.dataset.html = html; box.innerHTML = html; }
  }
  async function loadKeys() {
    const { passkeys } = await api("/passkeys");
    const box = $("keys");
    if (!passkeys.length) { box.className = "empty"; box.innerHTML = "No passkey yet. Open this page on your phone and tap <b>Add passkey</b> — protected links can't be approved until you do."; return; }
    box.className = "";
    box.innerHTML = passkeys.map((k) => `<div class="row"><div class="who"><b>${esc(k.name)}</b>
      <div class="meta">added ${when(k.created)} · last used ${when(k.last_used)}</div></div>
      <div class="actions"><button class="btn small bad" data-delkey="${esc(k.id)}">Remove</button></div></div>`).join("");
  }
  async function loadLinks() {
    const { shares } = await api("/shares");
    const box = $("links");
    if (!shares.length) { box.className = "empty"; box.textContent = "No links yet. In the Finder, right-click a file → Share link…"; return; }
    box.className = "";
    box.innerHTML = shares.map((s) => `<div class="row"><div class="who"><b>${esc(s.name)}</b>
      <div class="meta">${esc(s.path)} · ${s.downloads} download${s.downloads === 1 ? "" : "s"}</div></div>
      <div class="actions"><select data-mode="${s.id}"><option value="protected" ${s.mode === "protected" ? "selected" : ""}>Protected</option>
      <option value="public" ${s.mode === "public" ? "selected" : ""}>Anyone with the link</option></select>
      <button class="btn small sec" data-copy="${esc(s.url)}">Copy</button>
      <button class="btn small bad" data-revoke="${s.id}">Revoke</button></div></div>`).join("");
  }
  const refresh = () => Promise.all([loadRequests(), loadKeys(), loadLinks()]).catch((e) => toast(e.message));

  document.addEventListener("click", async (e) => {
    const t = e.target.closest("button"); if (!t) return;
    try {
      if (t.dataset.approve) {
        t.disabled = true;
        const id = t.dataset.approve;
        auth.start(t.dataset.file || "Download request");
        try {
          const opts = await api(`/shares/requests/${id}/approve/options`, { method: "POST" });
          auth.phase("wait", "Awaiting biometric", "Confirm with your fingerprint");
          const credential = await usePasskey(opts);
          auth.phase("verify", "Verifying signature", "Hold on");
          await api(`/shares/requests/${id}/approve`, { method: "POST", body: { credential } });
          await auth.ok("Authorized", "Transfer released — downloading on their side");
        } catch (err) {
          await auth.bad(cancelled(err) ? "Cancelled" : "Not authorized",
                         cancelled(err) ? "Nothing was released" : err.message);
        }
      } else if (t.dataset.deny) {
        await api(`/shares/requests/${t.dataset.deny}/deny`, { method: "POST" }); toast("Declined.");
      } else if (t.dataset.delkey) {
        if (!confirm("Remove this passkey? It will no longer approve downloads.")) return;
        await api(`/passkeys/${encodeURIComponent(t.dataset.delkey)}`, { method: "DELETE" });
      } else if (t.dataset.revoke) {
        if (!confirm("Revoke this link? Anyone holding it loses access.")) return;
        await api(`/shares/${t.dataset.revoke}`, { method: "DELETE" });
      } else if (t.dataset.copy) {
        await navigator.clipboard.writeText(t.dataset.copy); toast("Link copied.");
      } else if (t.id === "addkey") {
        if (!window.PublicKeyCredential) throw new Error("This browser does not support passkeys.");
        const name = prompt("Name this passkey", /Android|iPhone|iPad/i.test(navigator.userAgent) ? "Phone" : "This computer");
        if (name === null) return;
        auth.start(name || "Passkey");
        try {
          const opts = await api("/passkeys/register/options", { method: "POST" });
          auth.phase("wait", "Enrolling biometric", "Confirm with your fingerprint");
          const credential = await createPasskey(opts);
          auth.phase("verify", "Binding passkey", "Hold on");
          await api("/passkeys/register", { method: "POST", body: { credential, name } });
          await auth.ok("Passkey bound", "This device can now approve downloads");
        } catch (err) {
          await auth.bad(cancelled(err) ? "Cancelled" : "Enrollment failed",
                         cancelled(err) ? "No passkey was added" : err.message);
        }
      }
    } catch (err) {
      toast(err.name === "NotAllowedError" ? "Passkey prompt was cancelled." : err.message);
    } finally { t.disabled = false; refresh(); }
  });
  document.addEventListener("change", async (e) => {
    const id = e.target.dataset.mode; if (!id) return;
    try { await api(`/shares/${id}`, { method: "PATCH", body: { mode: e.target.value } }); toast("Link updated."); }
    catch (err) { toast(err.message); } finally { refresh(); }
  });
  refresh();
  setInterval(() => loadRequests().catch(() => {}), 4000);
})();
</script>
"""


def _fingerprint_svg() -> str:
    """Concentric open arcs, slightly uneven like a real print. pathLength=1
    lets CSS draw each ridge in with a single dash."""
    import math
    cx, cy, out = 110, 128, []
    for i, r in enumerate((6, 12, 18, 24, 30, 36, 42)):
        a0, a1 = math.radians(152 + i * 3), math.radians(28 - i * 4)
        x0, y0 = cx + r * math.cos(a0), cy + r * math.sin(a0)
        x1, y1 = cx + r * math.cos(a1), cy + r * math.sin(a1)
        out.append(f'<path pathLength="1" style="--i:{i}" d="M{x0:.1f} {y0:.1f}A{r} {r} 0 1 1 {x1:.1f} {y1:.1f}"/>')
    out.append(f'<path pathLength="1" style="--i:7" d="M{cx} {cy - 1}v12"/>')
    return "".join(out)


OWNER_HTML = OWNER_HTML.replace("__FP__", _fingerprint_svg())
