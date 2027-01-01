import { useEffect, useState } from "react";
import * as api from "./api.js";

// Where each part of Hisar lives in the wallpaper, as a share of the scene's
// width and height. The numbers match scripts/wallpaper.py.
const PLACES = [
  { id: "gate", x: 53.9, y: 76.5 },
  { id: "keep", x: 66.6, y: 40 },
  { id: "west", x: 35.3, y: 65 },
  { id: "east", x: 88.6, y: 49 },
  { id: "strait", x: 62, y: 86 },
  { id: "moon", x: 77.5, y: 33 },
];
const FOUNDED = Date.UTC(2026, 5, 16);

const COPY = {
  en: {
    head: (n) => <>Most people rent a folder.<br />{n} built a fortress.</>,
    name: [["H", "ızlı"], ["İ", "letişim"], ["S", "aklama ve"], ["A", "ktarım"], ["R", "ezervi"]],
    gloss: "Rapid communication, storage and transfer reserve",
    hint: "Pick a part of the fortress.",
    parts: {
      gate: ["The gate", "One owner, one password. There is no sign-up page, because nobody else was invited."],
      keep: ["The keep", "Your files, on your own server. Every path is checked at the door, and nothing gets to wander outside the vault."],
      west: ["The west tower", "Iacon, the Hall of Records. Documents keep every edition, so an old version is never lost to a new one."],
      east: ["The east tower", "Google Drive, mounted as one more folder. Even Google gets a room here, not the keys."],
      strait: ["The strait", "Share links cross here. Some sail straight through. Protected ones wait offshore until your fingerprint says so."],
      moon: ["The moon", "Hisar for Android. Same vault, in your pocket, up at the same ridiculous hours you are."],
    },
    days: "days standing", owner: "owner, no waiting list", free: "free inside the walls",
    ode: (n) => `A word about ${n}`,
    lead: "Asked for a download link. Then wanted it locked behind a fingerprint. Then looked at a perfectly normal web page and ordered a castle.",
    body: "The first commit on 16 June 2026 was a desktop with nothing behind it. By July there was a real server under it. A sensible person would have signed up for a storage plan somewhere in between. Sensible people do not get a moat.",
    rolesTitle: "Staff",
    roles: [["Architect", 0], ["Head of security", 0], ["Night watch", 0], ["Taste department", 0], ["Complaints", "Closed"]],
    foot: "Mark I · A SPEDA system",
  },
  tr: {
    head: (n) => <>Çoğu insan klasör kiralar.<br />{n} hisar dikti.</>,
    name: [["H", "ızlı"], ["İ", "letişim"], ["S", "aklama ve"], ["A", "ktarım"], ["R", "ezervi"]],
    gloss: "",
    hint: "Hisarın bir bölümünü seç.",
    parts: {
      gate: ["Kapı", "Tek sahip, tek parola. Kayıt sayfası yok, çünkü başka kimse davetli değil."],
      keep: ["Ana kule", "Dosyaların kendi sunucunda. Her yol kapıda denetlenir, hiçbir şey kasanın dışına çıkamaz."],
      west: ["Batı kulesi", "Iacon, Kayıtlar Salonu. Belgelerin her sürümü saklanır, yenisi geldi diye eskisi kaybolmaz."],
      east: ["Doğu kulesi", "Google Drive, burada sıradan bir klasör. Google'a bile oda verdik ama anahtarı vermedik."],
      strait: ["Boğaz", "Paylaşım bağlantıları buradan geçer. Kimi doğrudan geçer, korumalı olanlar parmak izini bekler."],
      moon: ["Ay", "Android için Hisar. Aynı kasa, cebinde. Senin gibi o da gece yarısı ayakta."],
    },
    days: "gündür ayakta", owner: "sahip, bekleme listesi yok", free: "surların içinde boş yer",
    ode: (n) => `${n} hakkında iki çift laf`,
    lead: "Bir indirme bağlantısı istedi. Sonra onu parmak iziyle kilitletti. Sonra gayet normal bir web sayfasına baktı ve kale sipariş etti.",
    body: "16 Haziran 2026'daki ilk sürüm, arkasında hiçbir şey olmayan bir masaüstüydü. Temmuzda altında gerçek bir sunucu vardı. Aklı başında biri arada bir yerde depolama paketi satın alırdı. Ama aklı başında insanların hisarı olmuyor.",
    rolesTitle: "Kadro",
    roles: [["Mimar", 0], ["Güvenlik şefi", 0], ["Gece nöbeti", 0], ["Zevk departmanı", 0], ["Şikâyetler", "Kapalı"]],
    foot: "Mark I · Bir SPEDA sistemi",
  },
};

export default function AboutHisar({ lang, user }) {
  const c = COPY[lang] || COPY.en;
  const locale = lang === "tr" ? "tr-TR" : "en-GB";
  const name = user ? user.charAt(0).toLocaleUpperCase(locale) + user.slice(1) : "";
  const [lit, setLit] = useState(false);
  const [place, setPlace] = useState(null);
  const [free, setFree] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => setLit(true), 650);
    let live = true;
    api.usage().then((u) => { if (live) setFree(u.free); }).catch(() => { /* the figure is left out */ });
    return () => { live = false; clearTimeout(timer); };
  }, []);

  const spot = PLACES.find((p) => p.id === place);
  const view = { "--fx": (spot?.x ?? 66) / 100, "--ox": `${spot?.x ?? 66}%`, "--oy": `${spot?.y ?? 60}%` };
  const days = Math.floor((Date.now() - FOUNDED) / 86400000);
  const gigabytes = free == null ? null : (free / 1e9).toLocaleString(locale, { maximumFractionDigits: 0 });

  return (
    <div className="about">
      <style>{css}</style>
      <section className={`about-stage${lit ? " lit" : ""}${spot ? " near" : ""}`}>
        <div className="about-scene" style={view}>
          <img src="/hisar-locked.svg" alt="" draggable="false" />
          <img className="about-night" src="/hisar-night.svg" alt="" draggable="false" />
        </div>
        <div className="about-shade" />
        {/* The markers sit on their own copy of the scene's box, above the shade. */}
        <div className="about-scene pins" style={view}>
          {PLACES.map((p) => (
            <button key={p.id} type="button" className="about-pin" style={{ left: `${p.x}%`, top: `${p.y}%` }}
              aria-label={c.parts[p.id][0]} aria-pressed={place === p.id}
              onClick={() => setPlace(place === p.id ? null : p.id)}><i /></button>
          ))}
        </div>
        <header className="about-head">
          <h1>{c.head(name)}</h1>
          <p className="about-name" lang="tr">{c.name.map(([a, b]) => <span key={a}><b>{a}</b>{b} </span>)}</p>
          {c.gloss && <p className="about-gloss">{c.gloss}</p>}
        </header>
        <div className="about-guide">
          <p aria-live="polite" key={place || "none"}>
            {spot ? <><b>{c.parts[place][0]}</b>{c.parts[place][1]}</> : c.hint}
          </p>
          <div className="about-parts">
            {PLACES.map((p) => (
              <button key={p.id} type="button" aria-pressed={place === p.id}
                onClick={() => setPlace(place === p.id ? null : p.id)}>{c.parts[p.id][0]}</button>
            ))}
          </div>
        </div>
      </section>

      <section className="about-facts">
        <div><b>{days.toLocaleString(locale)}</b>{c.days}</div>
        <div><b>1</b>{c.owner}</div>
        {gigabytes != null && <div><b>{gigabytes} GB</b>{c.free}</div>}
      </section>

      <section className="about-ode">
        <div>
          <h2>{c.ode(name)}</h2>
          <p className="about-lead">{c.lead}</p>
          <p>{c.body}</p>
        </div>
        <div>
          <h2>{c.rolesTitle}</h2>
          <dl>{c.roles.map(([role, who]) => <div key={role}><dt>{role}</dt><dd>{who || name}</dd></div>)}</dl>
        </div>
      </section>
      <footer className="about-foot">{c.foot}</footer>
    </div>
  );
}

const css = `
.about{flex:1;min-width:0;height:100%;overflow-y:auto;container:about / size;scrollbar-width:thin;scrollbar-color:var(--sep2) transparent;color:var(--txt);font-size:15px;line-height:1.6;}
.about h1,.about h2,.about p,.about dl,.about dd{margin:0;}
.about button{font-family:inherit;cursor:pointer;}

/* The stage is always night, in both appearances, so its text has fixed colours. */
.about-stage{position:relative;height:max(460px,calc(100cqh - 34px));overflow:hidden;background:#071024;color:#f2f6ff;container-type:size;}
.about-scene{--w:max(100cqw,160cqh);position:absolute;bottom:0;width:var(--w);aspect-ratio:8/5;
  left:clamp(calc(100cqw - var(--w)),calc(50cqw - var(--w) * var(--fx)),0px);
  transform-origin:var(--ox) var(--oy);transition:left 1s var(--ease),transform 1s var(--ease);}
.near .about-scene{transform:scale(1.16);}
.about-scene img{position:absolute;inset:0;width:100%;height:100%;user-select:none;}
.about-night{opacity:0;transition:opacity 1.8s ease;}
.lit .about-night{opacity:1;}
.about-shade{position:absolute;inset:0;pointer-events:none;background:
  radial-gradient(75cqw 62cqh at 0 0,rgba(7,16,36,.82),transparent),
  linear-gradient(transparent 58%,rgba(7,16,36,.74) 80%,#071024 100%);}
.about-scene.pins{pointer-events:none;}
.pins .about-pin{pointer-events:auto;}

.about-pin{position:absolute;width:44px;height:44px;margin:-22px;padding:0;border:0;background:none;display:grid;place-items:center;
  opacity:0;transition:opacity .6s 1.3s;}
.lit .about-pin{opacity:1;}
.about-pin i{width:13px;height:13px;border-radius:50%;background:#fff;border:3px solid #1f5ad2;box-sizing:content-box;transition:transform .25s var(--ease),background .2s;}
.about-pin:hover i{transform:scale(1.25);}
.about-pin[aria-pressed=true] i{background:#ffdc9c;border-color:#10203f;transform:scale(1.35);}
.about button:focus-visible{outline:2px solid #a9c6ff;outline-offset:2px;border-radius:10px;}

.about-head{position:absolute;z-index:2;inset:0 0 auto;padding:34px 40px 0;pointer-events:none;}
.about-head h1{font-family:var(--display);font-size:clamp(29px,5.2cqw,56px);font-weight:700;line-height:1.06;letter-spacing:-.03em;text-wrap:balance;}
.about-name{margin-top:14px!important;color:#b8c8e4;font-size:16px;}
.about-name b{color:#fff;font-weight:700;}
.about-gloss{color:#97abd0;font-size:13.5px;}

.about-guide{position:absolute;z-index:2;inset:auto 0 0;padding:0 40px 24px;}
.about-guide p{max-width:56ch;min-height:72px;display:flex;flex-direction:column;justify-content:flex-end;color:#dbe6fb;animation:aboutIn .45s var(--ease);}
.about-guide p b{color:#fff;font-size:19px;line-height:1.3;}
.about-parts{display:flex;gap:8px;margin-top:14px;overflow-x:auto;scrollbar-width:none;}
.about-parts button{flex:none;min-height:36px;padding:0 14px;border:0;border-radius:10px;background:rgba(219,232,255,.14);color:#f2f6ff;font-size:13.5px;font-weight:550;}
.about-parts button:hover{background:rgba(219,232,255,.24);}
.about-parts button[aria-pressed=true]{background:#fff;color:#10203f;}
@keyframes aboutIn{from{opacity:0;transform:translateY(6px);}to{opacity:1;transform:none;}}

.about-facts{display:flex;flex-wrap:wrap;gap:20px 56px;padding:34px 40px 30px;border-bottom:1px solid var(--sep);color:var(--txt2);}
.about-facts b{display:block;color:var(--txt);font-family:var(--display);font-size:38px;line-height:1.15;letter-spacing:-.03em;font-variant-numeric:tabular-nums;}
.about-ode{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:48px;padding:36px 40px;color:var(--txt2);}
.about-ode h2{font-size:14px;font-weight:600;color:var(--txt3);margin-bottom:12px;}
.about-lead{color:var(--txt);font-family:var(--display);font-size:22px;line-height:1.38;letter-spacing:-.012em;font-weight:600;margin-bottom:16px!important;text-wrap:pretty;}
.about-ode dl>div{display:flex;justify-content:space-between;gap:16px;padding:9px 0;border-bottom:1px solid var(--sep);}
.about-ode dl>div:last-child{border:0;}
.about-ode dd{color:var(--txt);font-weight:600;}
.about-foot{padding:0 40px 32px;color:var(--txt3);font-size:13px;}

@container about (max-width:640px){
  .about-head{padding:22px 20px 0;}
  .about-shade{background:linear-gradient(#071024 8%,rgba(7,16,36,.6) 24%,transparent 44%,transparent 54%,rgba(7,16,36,.8) 74%,#071024 100%);}
  .about-guide{padding:0 20px 18px;}
  .about-facts{padding:26px 20px;gap:18px 36px;}
  .about-facts b{font-size:30px;}
  .about-ode{grid-template-columns:1fr;gap:32px;padding:28px 20px;}
  .about-foot{padding-inline:20px;}
}
/* Windows fill the screen here, with the dock floating over their foot. */
@media (max-width:1024px){
  .about-stage{height:max(460px,calc(100cqh - 104px));}
  .about-foot{padding-bottom:110px;}
}
@media (max-width:640px){
  .about-gloss{display:none;}
  .about-parts{flex-wrap:wrap;}
  .about-guide p{min-height:96px;}
  .about-scene{--w:max(100cqw,126cqh);bottom:21cqh;} /* clear of the caption; the water fades into the stage */
  .about-stage .about-shade{background:linear-gradient(#071024 8%,transparent 38%,transparent 60%,#071024 80%);}
}
`;
