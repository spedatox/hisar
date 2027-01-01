"""What a recipient sees when they open a share link.

The page is the fortress from Hisar's own wallpaper, and its lights are the
status: dark while the file is locked, one lit gate while the owner decides,
every window lit once the file is theirs to take. Two drawings of the same
scene are stacked (see scripts/wallpaper.py) and the lit one is revealed by a
circle that opens from the gate, so no script draws anything.
"""

from __future__ import annotations

import html
import json

from fastapi import Request
from fastapi.responses import HTMLResponse

COPY = {
    "en": {
        "open": "Shared with you from Hisar.",
        "none": "This file is protected. Its owner approves each download.",
        "pending": "Waiting for the owner to approve. Keep this page open and the download will start by itself.",
        "approved": "Approved. Your download is starting.",
        "ready": "The owner approved this download.",
        "denied": "The owner declined this request.",
        "expired": "The request expired before it was answered.",
        "failed": "The request could not be sent. Check your connection and try again.",
        "busy": "Too many requests are waiting on this link. Try again later.",
        "offline": "Connection lost. Still trying.",
        "download": "Download", "ask": "Ask to download", "again": "Ask again", "waiting": "Request sent",
        "gone_title": "This link has closed", "gone": "It was revoked by its owner, or it never existed.",
        "moved_title": "This file has moved", "moved": "It was deleted or renamed after the link was made. Ask the sender for a new one.",
        "signin_title": "Sign in first", "signin": "Open Hisar and sign in, then come back to this page.", "signin_act": "Open Hisar",
    },
    "tr": {
        "open": "Hisar üzerinden sizinle paylaşıldı.",
        "none": "Bu dosya korumalı. Sahibi her indirmeyi tek tek onaylar.",
        "pending": "Dosya sahibinin onayı bekleniyor. Sayfayı açık tutun, indirme kendiliğinden başlayacak.",
        "approved": "Onaylandı. İndirme başlıyor.",
        "ready": "Dosya sahibi bu indirmeyi onayladı.",
        "denied": "Dosya sahibi bu isteği reddetti.",
        "expired": "İstek yanıtlanmadan süresi doldu.",
        "failed": "İstek gönderilemedi. Bağlantınızı kontrol edip yeniden deneyin.",
        "busy": "Bu bağlantıda bekleyen çok fazla istek var. Daha sonra yeniden deneyin.",
        "offline": "Bağlantı koptu. Yeniden deneniyor.",
        "download": "İndir", "ask": "İndirme izni iste", "again": "Yeniden iste", "waiting": "İstek gönderildi",
        "gone_title": "Bu bağlantı kapandı", "gone": "Sahibi tarafından iptal edildi ya da hiç var olmadı.",
        "moved_title": "Bu dosya taşındı", "moved": "Bağlantı oluşturulduktan sonra silindi ya da adı değişti. Gönderenden yenisini isteyin.",
        "signin_title": "Önce oturum açın", "signin": "Hisar'ı açıp oturum açın, sonra bu sayfaya dönün.", "signin_act": "Hisar'ı aç",
    },
}

MARK = (
    "M141,107 L220,83 L220,153 L293,130 L293,60 L371,36 L371,422 L141,494 Z M180,214 L332,166 L332,187 L205,226 "
    "L205,366 L180,375 Z M528,36 L607,60 L607,130 L680,153 L680,83 L759,107 L759,454 L371,575 L371,864 L141,792 "
    "L141,545 L528,423 Z M567,166 L719,214 L719,375 L695,366 L695,226 L567,187 Z M528,576 L759,504 L759,792 L528,864 Z"
)
BRAND = f'<svg viewBox="130 30 640 840" aria-hidden="true"><path d="{MARK}" fill="currentColor" fill-rule="evenodd"/></svg>Hisar'

CSS = """
*{box-sizing:border-box;margin:0}
html{background:#071024;color-scheme:dark}
body{--W:max(100vw,160vh);--gate:53.9% 78.5%;position:relative;min-height:100vh;min-height:100svh;overflow-x:hidden;color:#f2f6ff;
  font:18px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI Variable Display","Segoe UI",Inter,system-ui,sans-serif;-webkit-font-smoothing:antialiased;
  display:flex;flex-direction:column;padding:clamp(20px,3.4vw,52px)}
.scene{position:fixed;inset:0;overflow:hidden;z-index:-1}
.scene img{position:absolute;bottom:0;left:calc((100vw - var(--W))*.7);width:var(--W);height:calc(var(--W)*.625);max-width:none}
.lit{clip-path:circle(0% at var(--gate));transition:clip-path 2.4s cubic-bezier(.45,0,.2,1)}
[data-state=pending] .lit{clip-path:circle(4.2% at var(--gate));animation:breathe 2.8s ease-in-out infinite;transition-duration:.6s}
[data-state=approved] .lit{clip-path:circle(125% at var(--gate))}
[data-state=open] .lit,[data-state=ready] .lit{clip-path:circle(125% at var(--gate));animation:arrive 2.6s .25s cubic-bezier(.45,0,.2,1) backwards}
@keyframes breathe{50%{opacity:.25}}
@keyframes arrive{from{clip-path:circle(0% at var(--gate))}}
.brand{display:flex;align-items:center;gap:9px;font-size:17px;font-weight:700}
.brand svg{width:18px;height:22px}
main{width:min(57vw,1180px);margin-top:clamp(28px,8vh,92px);display:flex;flex-direction:column;align-items:flex-start}
h1{font-size:clamp(44px,7.6vw,132px);font-weight:700;line-height:.98;letter-spacing:-.035em;overflow-wrap:anywhere;text-wrap:balance;
  display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:5;overflow:hidden;padding-bottom:.1em}
h1.m{font-size:clamp(36px,5vw,84px);line-height:1.02}
h1.l{font-size:clamp(27px,3.3vw,54px);line-height:1.1;letter-spacing:-.025em}
h1 i{font-style:normal;color:#8fb2ee}
.note{margin:18px 0 28px;max-width:30em;color:#d3dff6;font-size:clamp(17px,1.35vw,21px)}
[data-state=denied] .note{color:#ffb9ae}[data-state=pending] .note{color:#ffdc9c}
.act{display:inline-flex;align-items:center;justify-content:center;gap:14px;min-height:60px;padding:0 30px;border:0;border-radius:18px;background:#fff;color:#10203f;
  font-family:inherit;font-size:19px;font-weight:600;line-height:1;text-decoration:none;cursor:pointer;box-shadow:0 14px 40px rgba(3,7,18,.4);transition:transform .16s,background .16s}
.act small{font-size:16px;font-weight:500;color:#4a5f8a}
.act:hover{background:#e6eeff}.act:active{transform:scale(.98)}
.act:focus-visible{outline:2px solid #fff;outline-offset:4px}
.act:disabled{background:rgba(219,232,255,.16);color:#dbe8ff;box-shadow:none;cursor:default}.act:disabled small{color:inherit}
[hidden]{display:none!important}
@media (max-width:760px){
  /* Name in the sky, fortress between, the button over the water under a thumb. */
  body{--W:max(100vw,112vh);padding:22px 22px calc(22px + env(safe-area-inset-bottom))}
  .scene img{bottom:9vh;left:calc((100vw - var(--W))*.72);-webkit-mask:linear-gradient(transparent,#000 24%);mask:linear-gradient(transparent,#000 24%)}
  .scene::after{content:"";position:absolute;inset:auto 0 0;height:9.1vh;background:#071024}
  main{width:100%;flex:1;margin-top:5vh;align-items:stretch}
  h1{font-size:clamp(38px,12.5vw,64px)}h1.m{font-size:clamp(30px,8.6vw,46px)}h1.l{font-size:clamp(23px,6.2vw,32px)}
  .note{margin:12px 0 24px;font-size:17px}
  .act{margin-top:auto;min-height:62px;width:100%}
}
@media (max-height:520px){main{margin-top:16px}h1,h1.m,h1.l{font-size:30px}.note{margin:8px 0 14px;font-size:16px}.act{min-height:48px}}
@media (prefers-reduced-motion:reduce){.lit{animation:none!important;transition:none!important}.act{transition:none}}
"""

SCRIPT = """
(() => {
  const body = document.body, T = JSON.parse(document.getElementById("copy").textContent);
  const note = document.getElementById("note"), ask = document.getElementById("ask"), label = document.getElementById("label"), dl = document.getElementById("dl");
  const base = location.pathname.replace(/\\/+$/, "");
  let timer;
  const show = (state, text) => {
    clearTimeout(timer);
    body.dataset.state = state;
    note.textContent = text || T[state];
    dl.hidden = state !== "approved";
    ask.hidden = state === "approved";
    ask.disabled = state === "pending";
    label.textContent = state === "pending" ? T.waiting : state === "denied" || text === T.expired ? T.again : T.ask;
    if (state === "pending") timer = setTimeout(poll, 3000);
    // Let the light leave the gate before the browser's own download UI arrives.
    if (state === "approved") setTimeout(() => { location.href = dl.href; }, 1100);
  };
  const open = () => location.reload();
  const take = (status, missing) => status === "open" ? open() : show(status === "none" ? "none" : status, status === "none" ? missing : "");
  async function send() {
    ask.disabled = true;
    try {
      const r = await fetch(base + "/request", { method: "POST" });
      if (r.status === 404) return open();
      if (!r.ok) return show("none", r.status === 429 ? T.busy : T.failed);
      take((await r.json()).status, "");
    } catch { show("none", T.failed); }
  }
  async function poll() {
    try {
      const r = await fetch(base + "/status", { cache: "no-store" });
      if (r.status === 404) return open();
      if (!r.ok) throw new Error(r.status);
      take((await r.json()).status, T.expired);
    } catch { note.textContent = T.offline; timer = setTimeout(poll, 5000); }
  }
  if (ask) {
    ask.addEventListener("click", send);
    if (body.dataset.state === "pending") timer = setTimeout(poll, 1500);
    // Phones freeze timers in the background; ask at once when the page is back.
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && body.dataset.state === "pending") { clearTimeout(timer); poll(); }
    });
  }
})();
"""


def language(request: Request) -> str:
    return "tr" if request.headers.get("accept-language", "").strip().lower().startswith("tr") else "en"


def _document(lang: str, title: str, state: str, main: str, code: int = 200) -> HTMLResponse:
    return HTMLResponse(f"""<!doctype html><html lang="{lang}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer"><meta name="theme-color" content="#071024">
<title>{html.escape(title)} — Hisar</title><link rel="icon" href="/icon-192.png">
<style>{CSS}</style></head><body data-state="{state}">
<div class="scene" aria-hidden="true"><img src="/hisar-locked.svg" alt=""><img class="lit" src="/hisar-night.svg" alt=""></div>
<div class="brand">{BRAND}</div><main>{main}</main></body></html>""", status_code=code, headers={"Cache-Control": "no-store"})


def message(request: Request, key: str, code: int, href: str | None = None) -> HTMLResponse:
    lang = language(request)
    t = COPY[lang]
    act = f'<a class="act" href="{html.escape(href)}">{html.escape(t[key + "_act"])}</a>' if href else ""
    main = f'<h1 class="m">{html.escape(t[key + "_title"])}</h1><p class="note">{html.escape(t[key])}</p>{act}'
    return _document(lang, t[key + "_title"], "closed", main, code)


def recipient(request: Request, token: str, name: str, size: str, state: str) -> HTMLResponse:
    lang = language(request)
    t = COPY[lang]
    # An approval found on load is "ready": only a live approval downloads by itself.
    state = "ready" if state == "approved" else state
    unlocked = state in ("open", "ready")
    stem, dot, ext = name.rpartition(".")
    if not stem or len(ext) > 8:
        stem, dot, ext = name, "", ""
    step = "" if len(name) <= 16 else "m" if len(name) <= 34 else "l"
    small = f"<small>{html.escape(size)}</small>" if size else ""
    download = (f'<a class="act" id="dl" href="/s/{html.escape(token)}/download"{"" if unlocked else " hidden"}>'
                f'{html.escape(t["download"])}{small}</a>')
    extra = ""
    if not unlocked:
        label = t["waiting"] if state == "pending" else t["again"] if state == "denied" else t["ask"]
        extra = (f'<button class="act" id="ask"{" disabled" if state == "pending" else ""}><span id="label">{html.escape(label)}</span>{small}</button>'
                 f'<script type="application/json" id="copy">{json.dumps(t, ensure_ascii=False).replace("<", chr(92) + "u003c")}</script><script>{SCRIPT}</script>')
    main = (f'<h1 class="{step}" title="{html.escape(name)}">{html.escape(stem)}<i>{html.escape(dot + ext)}</i></h1>'
            f'<p class="note" id="note" aria-live="polite">{html.escape(t[state])}</p>{download}{extra}')
    return _document(lang, name, state, main)
