import { useState, useEffect, useRef, useCallback, useMemo, createContext, useContext } from "react";
import * as api from "./api.js";
import HallOfRecords from "./HallOfRecords.jsx";
import AboutHisar from "./AboutHisar.jsx";
import { DRIVE_MOUNT, isDrivePath } from "./api.js";
import { InstallAppButton, InstallAppProvider } from "./pwa/InstallApp.jsx";

const LanguageContext = createContext();
export const useLanguage = () => useContext(LanguageContext);

// ── Responsive breakpoint hook ──────────────────────────────────────────
// Fires on resize; components use it to switch layout modes. Stable identity
// keeps re-renders down — only components that care about the breakpoint
// name itself will react.
const useResponsive = () => {
  const [bp, setBp] = useState(() => {
    if (typeof window === "undefined") return "desktop";
    const w = window.innerWidth;
    if (w <= 640) return "phone";
    if (w <= 1024) return "tablet";
    return "desktop";
  });
  useEffect(() => {
    let raf;
    const onResize = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const w = window.innerWidth;
        setBp(w <= 640 ? "phone" : w <= 1024 ? "tablet" : "desktop");
      });
    };
    window.addEventListener("resize", onResize);
    return () => { window.removeEventListener("resize", onResize); cancelAnimationFrame(raf); };
  }, []);
  return bp;
};

const TRANSLATIONS = {
  en: {
    iacon: "Iacon Hall of Records",

    // Menubar
    about_reserve: "About Hisar",
    install_hisar: "Install Hisar",
    install_ios: "Open the Share menu and tap Add to Home Screen. If you see Open as Web App, leave it on, then tap Add.",
    install_mac: "In Safari, choose File, then Add to Dock. Select Add to install Hisar.",
    install_done: "Done",
    system_settings: "System Settings…",
    lock_screen: "Lock Screen",
    log_out: "Log Out",
    about_finder: "About Finder",
    preferences: "Preferences…",
    empty_trash: "Empty Trash…",
    new_folder: "New Folder",
    untitled_folder: "untitled folder",
    find: "Find…",
    light_appearance: "Switch to Light Appearance",
    dark_appearance: "Switch to Dark Appearance",
    show_spotlight: "Show Spotlight",
    file: "File",
    edit: "Edit",
    view: "View",
    go: "Go",
    
    // Sidebar
    favorites: "Favorites",
    sidebar: "Sidebar",
    get_info: "Get Info",
    upload: "Upload",
    search: "Search",
    tags: "Tags",
    red: "Red",
    orange: "Orange",
    green: "Green",
    blue: "Blue",

    // Folders
    home: "Home",
    documents: "Documents",
    media: "Media",
    projects: "Projects",
    transfers: "Transfers",
    reserve: "Reserve",

    // Finder Area
    no_matching_items: "No matching items.",
    empty_folder: "This folder is empty. Drop files here to upload.",
    name: "Name",
    size: "Size",
    modified: "Modified",
    item: "item",
    items: "items",
    selected: "selected",
    drop_to_upload: "Drop to upload",

    // Info Panel
    kind: "Kind",
    folder: "Folder",
    document: "document",
    where: "Where",

    // Context Menu
    open: "Open",
    quick_look: "Quick Look",
    rename: "Rename…",
    upload_here: "Upload Here…",
    move_to_trash: "Move to Trash",
    upload_files: "Upload Files…",
    view_as_list: "View as List",
    view_as_icons: "View as Icons",
    open_new_window: "Open in New Window",

    // Dialogs
    dialog_new_folder_title: "New Folder",
    dialog_new_folder_desc: "Name of new folder inside ",
    dialog_rename_title: "Rename",
    dialog_rename_desc: "Enter a new name for “{name}”",
    create: "Create",
    cancel: "Cancel",

    // Quick Look
    no_preview: "No preview available",
    loading: "Loading…",
    download: "Download",
    cloud: "Cloud",
    google_drive: "Google Drive",
    connect_drive: "Connect Google Drive…",
    disconnect_drive: "Disconnect Google Drive",
    drive_connected: "Google Drive connected",
    drive_disconnected: "Google Drive disconnected",
    drive_cancelled: "Google Drive connection cancelled",
    open_in_drive: "Open in Google Drive",
    share_link: "Share Link…",
    sharing_approvals: "Sharing & Approvals…",
    share_title: "Share “{name}”",
    share_desc: "Anyone you send the link to can open this page.",
    share_mode_protected: "Protected — I approve each download with my passkey",
    share_mode_public: "Anyone with the link can download",
    share_create: "Create Link",
    share_copy: "Copy",
    share_copied: "Link copied",
    share_revoke: "Revoke",
    share_revoked: "Link revoked",
    share_done: "Done",
    share_downloads: "downloads",
    share_manage: "Approvals & passkeys…",
    share_pending: "Download request waiting for your approval",
    uploaded: "uploaded",
    files_uploaded: "files uploaded",
    moved_to_trash: "Moved to Trash",
    items_trashed: "items moved to Trash",
    too_many_attempts: "Too many attempts — wait a few minutes",

    // TextEdit
    empty_file: "(empty file)",

    // Spotlight
    spotlight_search: "Spotlight Search",
    no_results: "No results for “{query}”",

    // Dock
    dock_finder: "Finder",
    dock_share: "Sharing",
    close: "Close",
    minimize: "Minimize",
    maximize: "Maximize",
    restore: "Restore",
    unlock: "Unlock",
    dock_textedit: "TextEdit",
    dock_appearance: "Appearance",
    dock_trash: "Trash",

    // Login
    enter_password: "Enter Password",
    password_required: "Password required",
    touch_id_or_password: "Touch ID or Enter Password",
    appName_subtitle: "Fast Communication Storage and Transfer Reserve",
  },
  tr: {
    iacon: "Iacon Kayıtlar Salonu",

    // Menubar
    about_reserve: "Hisar Hakkında",
    install_hisar: "Hisar’ı Yükle",
    install_ios: "Paylaş menüsünü açıp Ana Ekrana Ekle’ye dokunun. Web Uygulaması Olarak Aç seçeneği varsa açık bırakıp Ekle’ye dokunun.",
    install_mac: "Safari’de Dosya menüsünden Dock’a Ekle’yi seçin. Hisar’ı yüklemek için Ekle’ye tıklayın.",
    install_done: "Bitti",
    system_settings: "Sistem Ayarları…",
    lock_screen: "Ekranı Kilitle",
    log_out: "Çıkış Yap",
    about_finder: "Finder Hakkında",
    preferences: "Tercihler…",
    empty_trash: "Çöpü Boşalt…",
    new_finder_window: "Yeni Finder Penceresi",
    new_folder: "Yeni Klasör",
    untitled_folder: "adsız klasör",
    find: "Bul…",
    light_appearance: "Açık Görünüme Geç",
    dark_appearance: "Koyu Görünüme Geç",
    show_spotlight: "Spotlight'ı Göster",
    file: "Dosya",
    edit: "Düzen",
    view: "Görüntü",
    go: "Git",
    
    // Sidebar
    favorites: "Favoriler",
    sidebar: "Kenar Çubuğu",
    get_info: "Bilgi Al",
    upload: "Yükle",
    search: "Ara",
    tags: "Etiketler",
    red: "Kırmızı",
    orange: "Turuncu",
    green: "Yeşil",
    blue: "Mavi",

    // Folders
    home: "Ev",
    documents: "Belgeler",
    media: "Medya",
    projects: "Projeler",
    transfers: "Aktarımlar",
    reserve: "Rezerv",

    // Finder Area
    no_matching_items: "Eşleşen öge bulunamadı.",
    empty_folder: "Bu klasör boş. Yüklemek için dosyaları buraya sürükleyin.",
    name: "Ad",
    size: "Boyut",
    modified: "Değiştirilme",
    item: "öge",
    items: "öge",
    selected: "seçildi",
    drop_to_upload: "Yüklemek için sürükleyin",

    // Info Panel
    kind: "Tür",
    folder: "Klasör",
    document: "belgesi",
    where: "Konum",

    // Context Menu
    open: "Aç",
    quick_look: "Hızlı Bakış",
    rename: "Yeniden Adlandır…",
    upload_here: "Buraya Yükle…",
    move_to_trash: "Çöp Kutusuna Taşı",
    upload_files: "Dosya Yükle…",
    view_as_list: "Liste Olarak Görüntüle",
    view_as_icons: "Simge Olarak Görüntüle",
    open_new_window: "Yeni Pencerede Aç",

    // Dialogs
    dialog_new_folder_title: "Yeni Klasör",
    dialog_new_folder_desc: "Şunun içindeki yeni klasörün adı: ",
    dialog_rename_title: "Yeniden Adlandır",
    dialog_rename_desc: "“{name}” için yeni bir ad girin",
    create: "Oluştur",
    cancel: "İptal",

    // Quick Look
    no_preview: "Önizleme mevcut değil",
    loading: "Yükleniyor…",
    download: "İndir",
    cloud: "Bulut",
    google_drive: "Google Drive",
    connect_drive: "Google Drive'a bağlan…",
    disconnect_drive: "Google Drive bağlantısını kes",
    drive_connected: "Google Drive bağlandı",
    drive_disconnected: "Google Drive bağlantısı kesildi",
    drive_cancelled: "Google Drive bağlantısı iptal edildi",
    open_in_drive: "Google Drive'da aç",
    share_link: "Paylaşım Bağlantısı…",
    sharing_approvals: "Paylaşım ve Onaylar…",
    share_title: "“{name}” paylaş",
    share_desc: "Bağlantıyı gönderdiğiniz herkes bu sayfayı açabilir.",
    share_mode_protected: "Korumalı — her indirmeyi geçiş anahtarımla onaylarım",
    share_mode_public: "Bağlantıya sahip herkes indirebilir",
    share_create: "Bağlantı Oluştur",
    share_copy: "Kopyala",
    share_copied: "Bağlantı kopyalandı",
    share_revoke: "İptal Et",
    share_revoked: "Bağlantı iptal edildi",
    share_done: "Bitti",
    share_downloads: "indirme",
    share_manage: "Onaylar ve geçiş anahtarları…",
    share_pending: "Onayınızı bekleyen bir indirme isteği var",
    uploaded: "yüklendi",
    files_uploaded: "dosya yüklendi",
    moved_to_trash: "Çöp Kutusu'na taşındı",
    items_trashed: "öğe Çöp Kutusu'na taşındı",
    too_many_attempts: "Çok fazla deneme — birkaç dakika bekleyin",

    // TextEdit
    empty_file: "(boş dosya)",

    // Spotlight
    spotlight_search: "Spotlight Arama",
    no_results: "“{query}” için sonuç bulunamadı",

    // Dock
    dock_finder: "Finder",
    dock_share: "Paylaşım",
    close: "Kapat",
    minimize: "Küçült",
    maximize: "Büyüt",
    restore: "Geri Yükle",
    unlock: "Kilidi Aç",
    dock_textedit: "TextEdit",
    dock_appearance: "Görünüm",
    dock_trash: "Çöp Kutusu",

    // Login
    enter_password: "Şifre Girin",
    password_required: "Şifre gerekli",
    touch_id_or_password: "Touch ID veya Şifre Girin",
    appName_subtitle: "Hızlı İletişim Saklama ve Aktarım Rezervi",
  }
};

/* ════════════════════════════════════════════════════════════════════════
   H.İ.S.A.R. — Hızlı İletişim Saklama ve Aktarım Rezervi
   macOS-grade desktop client (Sonoma/Sequoia aesthetic).
   Single-file React component. Pure in-memory demo filesystem; swap the
   `ops` layer for the FastAPI backend (/auth, /files/*) when wiring live.
   ════════════════════════════════════════════════════════════════════════ */

const MENUBAR_H = 32;
const TEXT_EXTS = ["txt", "md", "py", "json", "js", "csv", "log", "yml", "yaml", "sh", "ts", "jsx"];

// Desktop icon grid (Windows-style snap-to-grid), anchored top-left
const DGRID = { ox: 18, oy: MENUBAR_H + 14, cw: 98, ch: 102 };
const gridPos = (col, row) => ({ x: DGRID.ox + col * DGRID.cw, y: DGRID.oy + row * DGRID.ch });
const gridCell = (x, y) => ({ col: Math.max(0, Math.round((x - DGRID.ox) / DGRID.cw)), row: Math.max(0, Math.round((y - DGRID.oy) / DGRID.ch)) });

// ── Filesystem state ────────────────────────────────────────────────────────
// The `fs` map is a client-side cache of the server's vault, keyed by path.
// Directories start unloaded and hydrate from GET /files/list on first visit;
// `loaded: false` is what tells the Finder to show a spinner rather than an
// empty folder.
const initFS = () => ({ "/": { type: "dir", children: [], loaded: false } });

// ── File-type metadata (label + accent for the doc icon) ────────────────────
const EXT_META = {
  txt: { label: "TXT", color: "#5F79AD" },
  md: { label: "MD", color: "#5E5CE6" },
  py: { label: "PY", color: "#4B8BBE" },
  js: { label: "JS", color: "#9A7400" },
  jsx: { label: "JSX", color: "#0B7EA3" },
  ts: { label: "TS", color: "#3178C6" },
  json: { label: "JSON", color: "#B06A00" },
  csv: { label: "CSV", color: "#34C759" },
  png: { label: "PNG", color: "#BF5AF2", kind: "image" },
  jpg: { label: "JPG", color: "#BF5AF2", kind: "image" },
  jpeg: { label: "JPG", color: "#BF5AF2", kind: "image" },
  gif: { label: "GIF", color: "#BF5AF2", kind: "image" },
  svg: { label: "SVG", color: "#FF9500", kind: "image" },
  mp4: { label: "MP4", color: "#FF375F", kind: "video" },
  mov: { label: "MOV", color: "#FF375F", kind: "video" },
  pdf: { label: "PDF", color: "#D93025" },
  xlsx: { label: "XLSX", color: "#1E8E4E" },
  docx: { label: "DOCX", color: "#1F5AD2" },
  pptx: { label: "PPTX", color: "#D2561F" },
  zip: { label: "ZIP", color: "#A2845E" },
  default: { label: "DOC", color: "#5F79AD" },
};
const extMeta = (ext) => {
  const key = (ext || "").toLowerCase();
  return EXT_META[key] || { ...EXT_META.default, label: key ? key.slice(0, 4).toUpperCase() : EXT_META.default.label };
};

// ── Path helpers ────────────────────────────────────────────────────────────
const joinPath = (base, name) => (base === "/" ? `/${name}` : `${base}/${name}`);
const baseName = (p) => p.split("/").pop();

/* ════════════════════════════════════════════════════════════════════════
   ICONS — hand-built SVGs (no emoji) for a native feel
   ════════════════════════════════════════════════════════════════════════ */

// The Hisar mark (public/hisar-mark.svg): two towers and the wall between them.
const MARK = "M141,107 L220,83 L220,153 L293,130 L293,60 L371,36 L371,422 L141,494 Z M180,214 L332,166 L332,187 L205,226 L205,366 L180,375 Z M528,36 L607,60 L607,130 L680,153 L680,83 L759,107 L759,454 L371,575 L371,864 L141,792 L141,545 L528,423 Z M567,166 L719,214 L719,375 L695,366 L695,226 L567,187 Z M528,576 L759,504 L759,792 L528,864 Z";
const HisarMark = () => (
  <svg viewBox="130 30 640 840" aria-hidden="true"><path d={MARK} fill="currentColor" fillRule="evenodd" /></svg>
);

// Every gradient the icons use, declared once so the ids stay unique.
const grad = (id, a, b) => (
  <linearGradient key={id} id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient>
);
const IconDefs = () => (
  <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true"><defs>
    {grad("fo-back", "#4f8cf0", "#2c62c4")}{grad("fo-front", "#9cc4ff", "#4c87ee")}
    {grad("sheet", "#ffffff", "#e6edfa")}
    {grad("app-files", "#7fb2ff", "#1f5ad2")}{grad("app-iacon", "#34497c", "#0a1530")}
    {grad("app-share", "#7fe3bd", "#16916b")}{grad("app-look", "#ffffff", "#c3d2ef")}
    {grad("app-text", "#ffffff", "#dde6f7")}{grad("app-drive", "#eef3fd", "#a9bbdc")}
  </defs></svg>
);

const FolderIcon = ({ s = 30 }) => (
  <svg width={s} height={Math.round(s * 52 / 64)} viewBox="0 0 64 52" aria-hidden="true" style={{ display: "block" }}>
    <path d="M3 10.5A5.5 5.5 0 0 1 8.5 5h13.2c1.7 0 3.2.7 4.3 2l2 2.4c.7.8 1.7 1.3 2.8 1.3h24.7a5.5 5.5 0 0 1 5.5 5.5V40H3z" fill="url(#fo-back)" />
    <path d="M3 20a5 5 0 0 1 5-5h48a5 5 0 0 1 5 5v22.5a5.5 5.5 0 0 1-5.5 5.5h-47A5.5 5.5 0 0 1 3 42.5z" fill="url(#fo-front)" />
    <path d="M4 20a4 4 0 0 1 4-4h48a4 4 0 0 1 4 4" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="1" />
  </svg>
);

const IaconIcon = ({ s = 56 }) => <span style={{ display: "block", width: s, height: s }}><IcIacon /></span>;

const DriveIcon = ({ s = 56 }) => (
  <svg width={s} height={s} viewBox="0 0 64 64" aria-hidden="true" style={{ display: "block" }}>
    <path d="M13 12h38a6 6 0 0 1 5.8 4.5L62 38H2l5.2-21.5A6 6 0 0 1 13 12z" fill="url(#app-drive)" />
    <rect x="2" y="36" width="60" height="17" rx="5.5" fill="#dfe8f8" />
    <path d="M2 41.5A5.5 5.5 0 0 1 7.5 36h49a5.5 5.5 0 0 1 5.5 5.5" fill="none" stroke="#fff" strokeWidth="1.2" />
    <rect x="9" y="43" width="22" height="3" rx="1.5" fill="#8ea3cb" /><circle cx="53" cy="44.5" r="2.2" fill="#28b463" />
    <svg x="22" y="14.5" width="20" height="18" viewBox="130 30 640 840"><path d={MARK} fill="#5f79ad" fillRule="evenodd" /></svg>
  </svg>
);

// A white sheet with a folded corner and its type written on it.
const DocIcon = ({ ext, s = 30 }) => {
  const m = extMeta(ext);
  return (
    <svg width={s} height={s} viewBox="0 0 52 64" aria-hidden="true" style={{ display: "block" }}>
      <path d="M9 2h24l14 14v41a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5z" fill="url(#sheet)" stroke="rgba(16,32,63,.16)" strokeWidth=".8" />
      <path d="M33 2l14 14H37a4 4 0 0 1-4-4z" fill="#c6d3ec" />
      {s < 28 ? (
        <path d="M11 24h29v8H11zM11 38h29v14H11z" fill={m.color} />
      ) : m.kind === "image" ? (
        <g fill={m.color}><circle cx="17" cy="25" r="3.4" /><path d="M10 42l9.5-11 6.5 7 5-5.5L42 42z" opacity=".8" /></g>
      ) : m.kind === "video" ? (
        <path d="M20 23.5v17a1.5 1.5 0 0 0 2.3 1.3l13-8.5a1.5 1.5 0 0 0 0-2.6l-13-8.5a1.5 1.5 0 0 0-2.3 1.3z" fill={m.color} />
      ) : (
        <g stroke="#b9c7e2" strokeWidth="2.2" strokeLinecap="round"><path d="M12 24h28M12 31h28M12 38h17" /></g>
      )}
      {s >= 28 && <text x="25.5" y="55.5" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={m.color} fontFamily="system-ui, sans-serif">{m.label}</text>}
    </svg>
  );
};

const ItemIcon = ({ node, s }) =>
  node?.type === "dir" ? <FolderIcon s={s} /> : <DocIcon ext={node?.ext} s={s} />;

// Dock apps: one solid tile, one white shape.
const GLY = "#fff";
const Tile = ({ g }) => <rect x="3" y="3" width="58" height="58" rx="14" fill={`url(#app-${g})`} />;
const IcFinder = () => (
  <svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true">
    <Tile g="files" />
    <svg x="14" y="12" width="36" height="40" viewBox="130 30 640 840"><path d={MARK} fill="#fff" fillRule="evenodd" /></svg>
  </svg>
);
const IcIacon = () => (
  <svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true">
    <Tile g="iacon" />
    <g transform="translate(11 11) scale(.42)" fill={GLY}><path d="M34.10 12.27L66.36 12.27C65.25 13.23 50.16 23.79 50.00 23.79C49.96 23.79 34.49 12.86 34.09 12.28L34.10 12.27ZM19.25 7.57C19.68 9.41 20.22 11.48 20.79 13.30C21.79 16.54 21.21 15.72 23.88 17.49C26.84 19.44 29.60 21.40 32.55 23.36C34.28 24.52 49.64 35.15 50.00 35.15C50.33 35.15 75.86 17.82 78.48 16.06C78.48 13.91 80.00 10.10 80.00 7.72C80.00 6.69 69.74 3.70 68.00 3.36C65.58 2.90 63.62 2.48 61.12 2.06C59.90 1.85 58.66 1.71 57.54 1.55C57.20 1.49 53.66 1.21 53.64 1.21L49.85 1.21C44.23 1.21 38.21 2.34 33.48 3.33C29.57 4.14 22.21 6.01 19.25 7.57L19.25 7.57ZM88.03 27.89L88.03 30.30L65.33 45.19L65.31 42.88L88.03 27.88L88.03 27.89ZM90.68 16.86L90.76 19.24L68.05 34.11L68.02 31.81L90.68 16.86ZM82.12 7.41L80.47 17.29L61.84 29.25L58.50 51.42L79.95 46.91L93.82 36.19L100.00 5.91L99.39 5.86L82.12 7.41ZM11.97 28.18L34.68 43.06L34.88 44.39L34.85 45.46C34.25 45.30 24.67 38.77 23.34 37.88C22.10 37.05 11.97 30.80 11.97 30.15L11.97 28.18ZM9.40 17.12L32.07 32.06L32.12 34.39L9.40 19.39L9.40 17.12ZM41.67 51.67L38.34 29.54C36.40 28.53 33.81 26.68 31.88 25.39C29.83 24.03 27.52 22.47 25.41 21.26C24.34 20.65 23.22 19.87 22.18 19.18C21.10 18.46 19.76 18.11 19.49 16.58C19.18 14.96 19.01 13.72 18.76 12.00C18.55 10.65 17.99 8.93 17.88 7.59L0.00 6.06C0.20 8.44 1.51 12.53 1.94 15.03C2.39 17.73 3.01 21.62 3.73 24.15C4.43 26.57 5.21 30.68 5.61 33.19C5.91 35.08 5.85 36.12 7.15 37.10C8.22 37.89 9.16 38.64 10.25 39.46C12.33 41.03 14.36 42.60 16.39 44.22C19.46 46.65 19.08 46.96 23.65 47.87C26.64 48.46 29.59 49.17 32.64 49.79C35.26 50.32 39.28 51.47 41.67 51.67ZM29.41 58.50L29.36 67.28L29.58 92.84L36.37 98.49C36.88 96.28 41.52 86.12 41.52 85.32L41.52 84.55L58.48 84.55C58.48 85.59 62.97 96.94 63.64 98.34L63.74 98.46L70.42 92.73L70.61 62.43L70.61 58.50L58.48 53.35L58.48 76.83L41.52 76.83L41.49 53.27L29.41 58.51L29.41 58.50ZM43.59 51.04L43.49 74.55L56.66 74.55L56.62 50.00L59.24 31.37C58.00 31.65 50.31 37.27 50.00 37.27C48.85 37.27 42.56 31.76 40.99 31.38L43.59 51.05L43.59 51.04ZM91.44 40.92L91.30 40.82L79.78 49.00L79.85 52.89L72.60 57.62L72.39 91.37L72.43 91.82L88.62 78.49L91.44 40.92ZM18.07 83.75C19.61 85.15 21.37 86.37 22.84 87.77C23.96 88.82 26.35 90.86 27.58 91.67L27.39 67.28L27.42 57.27L20.22 52.64L20.15 48.94C20.15 48.40 9.83 41.24 8.64 40.61C8.64 42.28 8.78 43.31 8.93 44.71C9.06 45.90 8.95 47.79 9.15 48.88C9.60 51.31 9.41 54.54 9.71 57.12C10.00 59.59 9.95 62.80 10.34 65.28C10.62 67.07 11.05 71.32 11.07 73.18C11.08 74.17 11.10 76.45 11.24 77.40C11.42 78.61 12.45 79.02 13.30 79.74C14.86 81.06 16.59 82.40 18.06 83.75L18.07 83.75ZM37.98 98.77L62.27 98.79L62.15 98.39L62.03 97.99L61.91 97.60L61.79 97.20L61.66 96.80L61.53 96.41L61.39 96.02L61.26 95.62L61.12 95.23L60.97 94.84L60.83 94.45L60.68 94.06L60.52 93.68L60.37 93.29L60.21 92.91L60.04 92.52C59.65 91.69 58.18 86.52 57.58 86.52L42.92 86.54L37.98 98.77Z" /></g>
  </svg>
);
const IcShare = () => (
  <svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true">
    <Tile g="share" />
    <g fill="none" stroke="#fff" strokeWidth="4.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M28.5 35.5a8 8 0 0 0 11.8.9l6-6A8.2 8.2 0 0 0 34.7 18.8l-3.2 3.2" />
      <path d="M35.5 28.5a8 8 0 0 0-11.8-.9l-6 6a8.2 8.2 0 0 0 11.6 11.6l3.2-3.2" />
    </g>
  </svg>
);
const IcTextEdit = () => (
  <svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true">
    <Tile g="text" />
    <path d="M17 21h30M17 30h30M17 39h19" stroke="#5f79ad" strokeWidth="3.6" strokeLinecap="round" />
  </svg>
);
const IcAppearance = () => (
  <svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true">
    <Tile g="look" />
    <circle cx="32" cy="32" r="14" fill="none" stroke="#10203f" strokeWidth="3.6" /><path d="M32 18a14 14 0 0 1 0 28z" fill="#10203f" />
  </svg>
);
const IcTrash = () => (
  <svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true">
    <path d="M14 17h36l-4 38a5 5 0 0 1-5 4.5H23a5 5 0 0 1-5-4.5z" fill="#dbe8ff" fillOpacity=".34" stroke="#eef4ff" strokeOpacity=".8" strokeWidth="1.6" />
    <path d="M25 25l1.8 26M32 25v26M39 25l-1.8 26" stroke="#eef4ff" strokeOpacity=".75" strokeWidth="2.2" strokeLinecap="round" />
    <rect x="10.5" y="11" width="43" height="7" rx="3.5" fill="#eef4ff" fillOpacity=".92" />
  </svg>
);

// Tiny sidebar glyphs (monochrome, tinted via currentColor)
const SideGlyph = ({ name }) => {
  const p = { fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round" };
  switch (name) {
    case "home": return <svg width="15" height="15" viewBox="0 0 16 16"><path {...p} d="M2.5 7L8 2.5 13.5 7M4 6.2V13h8V6.2M6.5 13V9.5h3V13" /></svg>;
    case "docs": return <svg width="15" height="15" viewBox="0 0 16 16"><path {...p} d="M3 2.5h6l4 4V13.5H3z M9 2.5V6.5h4" /></svg>;
    case "media": return <svg width="15" height="15" viewBox="0 0 16 16"><rect {...p} x="2.5" y="3.5" width="11" height="9" rx="1.5" /><circle cx="6" cy="6.5" r="1.2" {...p} /><path {...p} d="M3 11l3-3 2.5 2.5L11 7.5l2 2.5" /></svg>;
    case "projects": return <svg width="15" height="15" viewBox="0 0 16 16"><path {...p} d="M2.5 5.5l3-3 2 2-3 3z M5.5 6.5l5 5 2-2-5-5 M3 13h3" /></svg>;
    case "transfers": return <svg width="15" height="15" viewBox="0 0 16 16"><path {...p} d="M8 2.5v7M5.5 7L8 9.5 10.5 7M3 11.5v1A1 1 0 0 0 4 13.5h8a1 1 0 0 0 1-1v-1" /></svg>;
    default: return null;
  }
};

// Menubar control-center glyphs
const TopGlyph = ({ name }) => {
  const p = { fill: "none", stroke: "currentColor", strokeWidth: 1.4, strokeLinecap: "round", strokeLinejoin: "round" };
  switch (name) {
    case "wifi": return <svg width="16" height="13" viewBox="0 0 18 14"><path {...p} d="M2 5a10 10 0 0 1 14 0" /><path {...p} d="M4.5 7.6a6.4 6.4 0 0 1 9 0" /><path {...p} d="M7 10.2a2.8 2.8 0 0 1 4 0" /><circle cx="9" cy="12" r="0.7" fill="currentColor" stroke="none" /></svg>;
    case "battery": return <svg width="26" height="13" viewBox="0 0 28 14"><rect {...p} x="1" y="2.5" width="22" height="9" rx="2.5" opacity=".5" /><rect x="3" y="4.5" width="15" height="5" rx="1.2" fill="currentColor" /><path d="M25 5v4a2.2 2.2 0 0 0 0-4z" fill="currentColor" opacity=".5" /></svg>;
    case "search": return <svg width="15" height="15" viewBox="0 0 16 16"><circle {...p} cx="7" cy="7" r="4.2" /><line {...p} x1="10.2" y1="10.2" x2="13.5" y2="13.5" /></svg>;
    case "control": return <svg width="16" height="15" viewBox="0 0 18 16"><rect {...p} x="2" y="2.5" width="14" height="4.6" rx="2.3" /><circle cx="6" cy="4.8" r="1.2" fill="currentColor" stroke="none" /><rect {...p} x="2" y="9" width="14" height="4.6" rx="2.3" /><circle cx="12" cy="11.3" r="1.2" fill="currentColor" stroke="none" /></svg>;
    default: return null;
  }
};

// Toolbar glyphs
const TbGlyph = ({ name }) => {
  const p = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" };
  switch (name) {
    case "back": return <svg width="16" height="16" viewBox="0 0 16 16"><path {...p} d="M10 3.5L5.5 8 10 12.5" /></svg>;
    case "fwd": return <svg width="16" height="16" viewBox="0 0 16 16"><path {...p} d="M6 3.5L10.5 8 6 12.5" /></svg>;
    case "grid": return <svg width="15" height="15" viewBox="0 0 16 16"><rect {...p} x="2.5" y="2.5" width="4.5" height="4.5" rx="1" /><rect {...p} x="9" y="2.5" width="4.5" height="4.5" rx="1" /><rect {...p} x="2.5" y="9" width="4.5" height="4.5" rx="1" /><rect {...p} x="9" y="9" width="4.5" height="4.5" rx="1" /></svg>;
    case "list": return <svg width="15" height="15" viewBox="0 0 16 16"><g {...p}><line x1="6" y1="4" x2="13.5" y2="4" /><line x1="6" y1="8" x2="13.5" y2="8" /><line x1="6" y1="12" x2="13.5" y2="12" /><circle cx="3" cy="4" r="0.8" fill="currentColor" /><circle cx="3" cy="8" r="0.8" fill="currentColor" /><circle cx="3" cy="12" r="0.8" fill="currentColor" /></g></svg>;
    case "upload": return <svg width="16" height="16" viewBox="0 0 16 16"><path {...p} d="M8 10.5V3M5 5.5L8 2.5 11 5.5M3 11v1.5A1 1 0 0 0 4 13.5h8a1 1 0 0 0 1-1V11" /></svg>;
    case "newfolder": return <svg width="16" height="16" viewBox="0 0 16 16"><path {...p} d="M2 4.5a1 1 0 0 1 1-1h3l1.3 1.3H13a1 1 0 0 1 1 1V12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1z" /><line {...p} x1="8" y1="7" x2="8" y2="11" /><line {...p} x1="6" y1="9" x2="10" y2="9" /></svg>;
    case "search": return <svg width="14" height="14" viewBox="0 0 16 16"><circle {...p} cx="7" cy="7" r="4.2" /><line {...p} x1="10.2" y1="10.2" x2="13.5" y2="13.5" /></svg>;
    case "sidebar": return <svg width="16" height="16" viewBox="0 0 16 16"><rect {...p} x="2" y="3" width="12" height="10" rx="1.5" /><line {...p} x1="6" y1="3" x2="6" y2="13" /></svg>;
    case "info": return <svg width="16" height="16" viewBox="0 0 16 16"><circle {...p} cx="8" cy="8" r="5.5" /><circle cx="8" cy="5.4" r="0.8" fill="currentColor" /><line {...p} x1="8" y1="7.5" x2="8" y2="11" /></svg>;
    case "download": return <svg width="16" height="16" viewBox="0 0 16 16"><path {...p} d="M8 2.5V10M5 7l3 3 3-3M3 11v1.5a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V11" /></svg>;
    default: return null;
  }
};

// Google Drive's triangle mark, drawn rather than fetched — the CSP on the
// deployed app blocks remote images, and this is three paths.
const DriveGlyph = ({ s = 16 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden>
    <path d="M8.4 2.6h7.2l7.2 12.5h-7.2z" fill="#ffc107" opacity=".92" />
    <path d="M1.2 15.1L4.8 8.9 12 21.4H4.8z" fill="#1e88e5" opacity=".92" />
    <path d="M4.8 8.9h14.4l-3.6-6.3H8.4z" fill="#4caf50" opacity=".0" />
    <path d="M1.2 15.1h14.4l3.6 6.3H4.8z" fill="#4caf50" opacity=".92" />
  </svg>
);

/* ════════════════════════════════════════════════════════════════════════
   STYLESHEET
   ════════════════════════════════════════════════════════════════════════ */
const css = `
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}

/* Mark VI "Modern": a deep navy field, white on top, soft corners, plain
   sentence-case type, no glow. One solid control per view (--solid); blue marks
   what is selected; gold only ever means "waiting" or "in progress". */
.os{
  --font:-apple-system,BlinkMacSystemFont,'Segoe UI Variable Text','Segoe UI',Inter,system-ui,sans-serif;
  --display:-apple-system,BlinkMacSystemFont,'Segoe UI Variable Display','Segoe UI',Inter,system-ui,sans-serif;
  --mono:ui-monospace,'SF Mono','Cascadia Code',Menlo,Consolas,monospace;
  --r-win:14px;--r-card:20px;--r-ctl:10px;--r-xs:7px;--side-w:204px;
  --ease:cubic-bezier(.22,.9,.3,1);
  font-family:var(--font);color:var(--txt);
  -webkit-font-smoothing:antialiased;
  position:fixed;
  inset:env(safe-area-inset-top, 0px) env(safe-area-inset-right, 0px)
    env(safe-area-inset-bottom, 0px) env(safe-area-inset-left, 0px);
  overflow:hidden;
}
.os[data-theme="dark"]{
  color-scheme:dark;
  --accent:#1f5ad2;--accent-bright:#a9c6ff;--on-accent:#fff;
  --solid:#fff;--on-solid:#10203f;
  --txt:#f2f6ff;--txt2:#b8c8e4;--txt3:#97abd0;
  --sep:rgba(219,232,255,.1);--sep2:rgba(219,232,255,.17);
  --win:rgba(13,26,54,.87);--side:rgba(5,11,24,.3);--bar:rgba(7,16,36,.42);--dock:rgba(30,54,102,.46);
  --menu:rgba(22,41,80,.94);--drawer:#13254a;--ctl:rgba(219,232,255,.08);--ctl-h:rgba(219,232,255,.15);--field:rgba(5,11,24,.4);
  --gold:#ffdc9c;--red:#ffb9ae;--red-fill:#c8372a;
  --shadow:0 0 0 .5px rgba(3,7,18,.7),0 28px 80px rgba(3,7,18,.55);
  --shadow-s:0 0 0 .5px rgba(3,7,18,.6),0 14px 40px rgba(3,7,18,.45);
  --desk-txt:#fff;--desk-shadow:0 1px 3px rgba(3,7,18,.7);
}
.os[data-theme="light"]{
  color-scheme:light;
  --accent:#1f5ad2;--accent-bright:#1f5ad2;--on-accent:#fff;
  --solid:#10203f;--on-solid:#fff;
  --txt:#0f1e3a;--txt2:#40527a;--txt3:#566a92;
  --sep:rgba(16,32,63,.1);--sep2:rgba(16,32,63,.16);
  --win:rgba(248,250,255,.92);--side:rgba(203,218,243,.42);--bar:rgba(240,246,255,.55);--dock:rgba(240,246,255,.5);
  --menu:rgba(250,252,255,.96);--drawer:#f6f9ff;--ctl:rgba(16,32,63,.06);--ctl-h:rgba(16,32,63,.11);--field:#fff;
  --gold:#8a5600;--red:#b3261e;--red-fill:#c8372a;
  --shadow:0 0 0 .5px rgba(16,32,63,.2),0 28px 80px rgba(32,58,112,.34);
  --shadow-s:0 0 0 .5px rgba(16,32,63,.16),0 14px 40px rgba(32,58,112,.26);
  --desk-txt:#0f1e3a;--desk-shadow:0 0 6px rgba(255,255,255,.75);
}
.os button,.os input,.os select{font-family:inherit;}
.os :is(button,a,input,select):focus-visible{outline:2px solid var(--accent-bright);outline-offset:2px;}

/* ── Wallpaper: the same fortress by night and at dawn (scripts/wallpaper.py) ── */
.wallpaper{position:absolute;inset:0;z-index:0;overflow:hidden;background:#071024;}
.wallpaper::before,.wallpaper::after{content:'';position:absolute;inset:0;background-size:cover;background-position:70% 100%;transition:opacity .9s ease;}
.wallpaper::before{background-image:url(/hisar-night.svg);}
.wallpaper::after{background-image:url(/hisar-dawn.svg);opacity:0;}
.os[data-theme="light"] .wallpaper::after{opacity:1;}

/* ── Menu bar ── */
.menubar{position:absolute;top:0;left:0;right:0;height:${MENUBAR_H}px;z-index:9000;
  display:flex;align-items:center;gap:1px;padding:0 10px;font-size:13.5px;
  background:var(--bar);backdrop-filter:blur(30px) saturate(170%);-webkit-backdrop-filter:blur(30px) saturate(170%);}
.mb-wrap{position:relative;display:flex;align-items:center;height:100%;}
.mb-brand{display:flex;align-items:center;gap:8px;height:24px;padding:0 10px 0 7px;border:0;border-radius:var(--r-xs);
  background:none;color:var(--txt);font-size:13.5px;font-weight:700;cursor:pointer;}
.mb-brand svg{width:15px;height:17px;}
.mb-item{display:flex;align-items:center;height:24px;padding:0 10px;border-radius:var(--r-xs);cursor:default;white-space:nowrap;}
.mb-brand:hover,.mb-brand.open,.mb-item:hover,.mb-item.open,.mb-tray:hover{background:var(--ctl-h);}
.mb-right{margin-left:auto;display:flex;align-items:center;gap:1px;height:100%;}
.mb-tray{display:flex;align-items:center;height:24px;padding:0 8px;border-radius:var(--r-xs);cursor:default;}
.mb-clock{padding:0 6px 0 8px;white-space:nowrap;font-variant-numeric:tabular-nums;}

/* ── Menus: dropdown, context ── */
.menu,.ctx{min-width:216px;padding:6px;border-radius:12px;background:var(--menu);color:var(--txt);font-size:13.5px;
  backdrop-filter:blur(40px) saturate(170%);-webkit-backdrop-filter:blur(40px) saturate(170%);
  box-shadow:var(--shadow-s),inset 0 0 0 .5px var(--sep2);animation:menuIn .14s var(--ease);}
.menu{position:absolute;top:${MENUBAR_H}px;left:0;z-index:9500;}
.ctx{position:fixed;z-index:9700;}
@keyframes menuIn{from{opacity:0;transform:translateY(-4px) scale(.985);}to{opacity:1;transform:none;}}
.menu-row,.ctx-row{display:flex;align-items:center;justify-content:space-between;gap:28px;min-height:28px;padding:4px 10px;border-radius:var(--r-xs);cursor:default;white-space:nowrap;}
.menu-install{width:100%;border:0;background:none;color:inherit;font-size:inherit;text-align:left;}
.menu-row:hover,.ctx-row:hover{background:var(--accent);color:var(--on-accent);}
.menu-row.disabled,.ctx-row.disabled{opacity:.42;}
.menu-row.disabled:hover,.ctx-row.disabled:hover{background:transparent;color:inherit;}
.ctx-row.danger{color:var(--red);}
.ctx-row.danger:hover{background:var(--red-fill);color:#fff;}
.menu-key{font-size:12.5px;opacity:.62;}
.menu-sep,.ctx-sep{height:1px;background:var(--sep);margin:6px 10px;}

/* ── Windows ── */
.win{position:absolute;display:flex;flex-direction:column;border-radius:var(--r-win);overflow:hidden;
  background:var(--win);color:var(--txt);backdrop-filter:blur(44px) saturate(160%);-webkit-backdrop-filter:blur(44px) saturate(160%);
  box-shadow:var(--shadow-s);transition:box-shadow .25s,transform .34s var(--ease),opacity .24s;animation:winOpen .3s var(--ease);}
.win::after{content:'';position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 1px var(--sep2);pointer-events:none;z-index:20;}
.win.active{box-shadow:var(--shadow);}
@keyframes winOpen{from{opacity:0;transform:scale(.96);}to{opacity:1;transform:none;}}
.win.min{transform:scale(.14) translateY(70vh);opacity:0;pointer-events:none;}
.win-bar{position:relative;z-index:6;height:52px;display:flex;align-items:center;flex-shrink:0;padding-right:12px;cursor:default;user-select:none;}
.win-bar.compact{height:40px;}
/* The sidebar runs the full height of the window, under the traffic lights. */
.win.has-side .win-bar::before{content:'';position:absolute;inset:0 auto 0 0;width:var(--side-w);background:var(--side);border-right:1px solid var(--sep);}
.win.has-side .win-ctrls{width:calc(var(--side-w) + 8px);}
.win-title{position:absolute;left:96px;right:96px;text-align:center;font-size:13.5px;font-weight:600;color:var(--txt2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.win:not(.active) .win-title{color:var(--txt3);}

/* Traffic lights: 12px to look at, 22px to hit. */
.win-ctrls{position:relative;display:flex;align-items:center;flex-shrink:0;padding-left:13px;margin-right:8px;}
.win-btn{width:21px;height:26px;display:grid;place-items:center;background:none;border:0;cursor:default;}
.win-btn i{display:grid;place-items:center;width:12.5px;height:12.5px;border-radius:50%;background:var(--c);box-shadow:inset 0 0 0 .5px rgba(0,0,0,.18);transition:background .15s;}
.win-btn svg{width:7px;height:7px;opacity:0;color:rgba(0,0,0,.62);}
.win-ctrls:hover .win-btn svg,.win-btn:focus-visible svg{opacity:1;}
.win-btn.close{--c:#ff5f57;}.win-btn.mini{--c:#febc2e;}.win-btn.zoom{--c:#28c840;}
.win:not(.active) .win-ctrls:not(:hover) .win-btn i{background:var(--ctl-h);}
.win-body{flex:1;display:flex;overflow:hidden;min-height:0;}

.rsz{position:absolute;z-index:25;}
.rsz-n{top:0;left:10px;right:10px;height:5px;cursor:ns-resize;}
.rsz-s{bottom:0;left:10px;right:10px;height:5px;cursor:ns-resize;}
.rsz-e{right:0;top:10px;bottom:10px;width:5px;cursor:ew-resize;}
.rsz-w{left:0;top:10px;bottom:10px;width:5px;cursor:ew-resize;}
.rsz-ne{top:0;right:0;width:11px;height:11px;cursor:nesw-resize;}
.rsz-nw{top:0;left:0;width:11px;height:11px;cursor:nwse-resize;}
.rsz-se{bottom:0;right:0;width:11px;height:11px;cursor:nwse-resize;}
.rsz-sw{bottom:0;left:0;width:11px;height:11px;cursor:nesw-resize;}

/* ── Finder toolbar: a quiet button is only its glyph until touched ── */
.tb{flex:1;display:flex;align-items:center;gap:3px;min-width:0;}
.tb-btn{height:32px;min-width:32px;padding:0 7px;display:grid;place-items:center;background:none;border:0;border-radius:var(--r-ctl);color:var(--txt2);cursor:pointer;transition:background .12s,color .12s;}
.tb-btn:hover{background:var(--ctl-h);color:var(--txt);}
.tb-btn:disabled{opacity:.32;cursor:default;background:none;color:var(--txt2);}
.segmented{display:flex;background:var(--ctl);border-radius:var(--r-ctl);padding:2px;margin:0 6px;}
.seg{width:34px;height:28px;display:grid;place-items:center;border:0;background:none;border-radius:8px;color:var(--txt2);cursor:pointer;}
.seg.on{background:var(--ctl-h);color:var(--txt);}
.crumbs{flex:1;display:flex;align-items:center;gap:1px;min-width:0;overflow:hidden;padding-left:4px;}
.crumb{font-size:14px;color:var(--txt3);padding:4px 7px;border-radius:var(--r-xs);border:0;background:none;cursor:pointer;white-space:nowrap;max-width:190px;overflow:hidden;text-overflow:ellipsis;}
.crumb:hover{background:var(--ctl);color:var(--txt);}
.crumb.cur{color:var(--txt);font-weight:700;font-size:15px;}
.crumb-sep{color:var(--txt3);font-size:13px;flex-shrink:0;}
.search-wrap{display:flex;align-items:center;gap:7px;height:32px;padding:0 10px;margin-left:6px;border-radius:var(--r-ctl);background:var(--ctl);width:132px;transition:width .28s var(--ease),background .15s;color:var(--txt2);overflow:hidden;}
.search-wrap svg{flex-shrink:0;}
.search-wrap.open,.search-wrap:focus-within{width:196px;background:var(--ctl-h);}
.search-wrap input{flex:1;background:none;border:0;outline:none!important;color:var(--txt);font-size:13.5px;min-width:0;}
.os input::placeholder{color:var(--txt3);opacity:1;}

/* ── Sidebar ── */
.sidebar{width:var(--side-w);flex-shrink:0;background:var(--side);border-right:1px solid var(--sep);padding:2px 10px 14px;overflow-y:auto;}
.side-head{font-size:12px;font-weight:600;color:var(--txt3);padding:10px 10px 5px;}
.side-item{display:flex;align-items:center;gap:10px;min-height:32px;padding:4px 10px;font-size:14px;cursor:pointer;border-radius:var(--r-ctl);}
.side-item:hover{background:var(--ctl);}
.side-item.on{background:var(--ctl-h);font-weight:600;}
.side-item .gl{color:var(--accent-bright);display:flex;flex-shrink:0;}
.side-item .gl svg{width:17px;height:17px;}

/* ── File area ── */
.area{flex:1;overflow-y:auto;padding:8px 18px 18px;position:relative;scrollbar-width:thin;scrollbar-color:var(--ctl-h) transparent;}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:8px 6px;align-content:start;}
.fitem{display:flex;flex-direction:column;align-items:center;gap:6px;padding:8px 4px;cursor:default;text-align:center;min-width:0;}
.fitem .ic{display:grid;place-items:center;width:84px;height:76px;border-radius:12px;transition:background .12s;}
.fitem:hover .ic{background:var(--ctl);}
.fitem.sel .ic{background:var(--ctl-h);}
.fname{font-size:13px;line-height:1.3;max-width:120px;overflow-wrap:anywhere;padding:2px 5px;border-radius:6px;
  display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;}
.fitem.sel .fname{background:var(--accent);color:var(--on-accent);-webkit-line-clamp:5;}

.list{display:flex;flex-direction:column;}
.lhead{display:flex;align-items:center;gap:12px;padding:6px 12px 8px;font-size:12px;font-weight:600;color:var(--txt3);border-bottom:1px solid var(--sep);margin-bottom:4px;}
.lrow{display:flex;align-items:center;gap:12px;min-height:34px;padding:4px 12px;border-radius:var(--r-xs);cursor:default;font-size:13.5px;}
.lrow:hover{background:var(--ctl);}
.lrow.sel{background:var(--accent);color:var(--on-accent);}
.lrow .lname{flex:1;display:flex;align-items:center;gap:10px;min-width:0;}
.lrow .lname svg{flex-shrink:0;}
.lrow .lname span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.lrow .lmeta{font-size:12.5px;font-variant-numeric:tabular-nums;color:var(--txt3);flex-shrink:0;width:74px;text-align:right;}
.lrow.sel .lmeta{color:inherit;}
.empty{text-align:center;margin-top:88px;color:var(--txt3);font-size:14px;}

/* ── Info pane ── */
.info{width:236px;flex-shrink:0;border-left:1px solid var(--sep);padding:14px 18px;overflow-y:auto;display:flex;flex-direction:column;gap:11px;}
.info-ic{display:flex;justify-content:center;margin:8px 0 4px;}
.info-name{text-align:center;font-size:15px;font-weight:600;overflow-wrap:anywhere;line-height:1.35;}
.info-row{display:flex;justify-content:space-between;gap:14px;font-size:13px;}
.info-k{color:var(--txt3);}
.info-v{text-align:right;overflow-wrap:anywhere;}
.info-sep{height:1px;background:var(--sep);}
.info-pre{font-family:var(--mono);font-size:12px;line-height:1.55;color:var(--txt2);background:var(--field);border-radius:var(--r-ctl);padding:11px;white-space:pre-wrap;overflow-wrap:anywhere;max-height:200px;overflow-y:auto;}

.statusbar{height:28px;flex-shrink:0;border-top:1px solid var(--sep);display:flex;align-items:center;justify-content:center;gap:16px;font-size:12px;color:var(--txt3);}

.drop{position:absolute;inset:10px;border:2px solid var(--accent-bright);border-radius:12px;background:color-mix(in srgb,var(--accent) 34%,transparent);
  display:grid;place-items:center;z-index:60;pointer-events:none;color:var(--txt);font-size:18px;font-weight:600;animation:menuIn .15s ease;}
.band{position:fixed;z-index:8000;border:1px solid var(--accent-bright);background:color-mix(in srgb,var(--accent) 24%,transparent);pointer-events:none;border-radius:3px;}

/* ── Dialogs and buttons ── */
.dialog-bg{position:fixed;inset:0;z-index:9800;display:grid;place-items:center;background:rgba(3,7,18,.44);animation:fadeIn .16s ease;}
.dialog{width:360px;max-width:92vw;max-height:88vh;overflow:auto;padding:24px;border-radius:var(--r-card);background:var(--menu);color:var(--txt);
  backdrop-filter:blur(44px) saturate(160%);-webkit-backdrop-filter:blur(44px) saturate(160%);box-shadow:var(--shadow),inset 0 0 0 .5px var(--sep2);animation:winOpen .24s var(--ease);}
.dialog h3{font-size:17px;font-weight:700;margin-bottom:5px;overflow-wrap:anywhere;}
.dialog p{font-size:13.5px;line-height:1.45;color:var(--txt2);margin-bottom:16px;}
.dialog input:not([type=radio]){width:100%;height:38px;padding:0 12px;border-radius:var(--r-ctl);border:1px solid var(--sep2);background:var(--field);color:var(--txt);font-size:14px;outline:none;}
.dialog input:not([type=radio]):focus{border-color:var(--accent-bright);}
.dialog input[type=radio]{accent-color:var(--accent);}
.dialog-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:20px;}
.btn{min-height:34px;padding:6px 16px;border-radius:var(--r-ctl);font-size:13.5px;font-weight:600;cursor:pointer;border:0;transition:background .12s,opacity .12s;}
.btn.sec{background:var(--ctl);color:var(--txt);}
.btn.sec:hover{background:var(--ctl-h);}
.btn.pri{background:var(--solid);color:var(--on-solid);}
.btn.pri:hover{opacity:.88;}
.btn:disabled{opacity:.45;cursor:default;}

/* ── Quick Look ── */
.ql-bg{position:fixed;inset:0;z-index:9600;display:grid;place-items:center;background:rgba(3,7,18,.5);animation:fadeIn .16s ease;}
.ql{width:min(780px,84vw);max-height:82vh;border-radius:var(--r-win);overflow:hidden;background:var(--win);color:var(--txt);backdrop-filter:blur(44px) saturate(160%);-webkit-backdrop-filter:blur(44px) saturate(160%);box-shadow:var(--shadow),inset 0 0 0 1px var(--sep2);display:flex;flex-direction:column;animation:winOpen .26s var(--ease);}
.ql-bar{position:relative;height:42px;display:flex;align-items:center;flex-shrink:0;}
.ql-bar .t{position:absolute;left:60px;right:60px;text-align:center;font-size:13.5px;font-weight:600;color:var(--txt2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;pointer-events:none;}
.ql-body{padding:4px 20px 20px;overflow:auto;}
.ql-pre{font-family:var(--mono);font-size:13px;line-height:1.65;white-space:pre-wrap;overflow-wrap:anywhere;}
.ql-blank{display:flex;flex-direction:column;align-items:center;gap:14px;padding:38px;color:var(--txt2);}
.ql-img{display:block;margin:auto;max-width:100%;max-height:100%;object-fit:contain;border-radius:8px;}
.ql-frame{width:100%;height:100%;border:0;border-radius:8px;background:#fff;}

/* ── Dock ── */
.dock-wrap{position:absolute;bottom:10px;left:0;right:0;z-index:8500;display:flex;justify-content:center;pointer-events:none;}
.dock{display:flex;align-items:flex-end;gap:6px;padding:8px 10px 4px;pointer-events:auto;border-radius:24px;background:var(--dock);
  backdrop-filter:blur(34px) saturate(170%);-webkit-backdrop-filter:blur(34px) saturate(170%);box-shadow:0 12px 40px rgba(3,7,18,.34),inset 0 0 0 1px var(--sep2);}
.dock-item{position:relative;display:flex;flex-direction:column;align-items:center;cursor:pointer;transition:transform .14s var(--ease);transform-origin:bottom center;will-change:transform;}
.dock-ic{width:54px;height:54px;}
.dock-ic svg{display:block;filter:drop-shadow(0 3px 6px rgba(3,7,18,.32));}
.dock-item.mini .dock-ic{width:44px;height:44px;}
.dock-dot{width:4px;height:4px;border-radius:50%;background:var(--txt);margin-top:3px;opacity:0;}
.dock-item.run .dock-dot{opacity:.85;}
.dock-tip{position:absolute;bottom:100%;margin-bottom:12px;padding:5px 11px;border-radius:9px;font-size:13px;white-space:nowrap;background:var(--menu);color:var(--txt);box-shadow:var(--shadow-s);opacity:0;transform:translateY(4px);transition:opacity .12s,transform .12s;pointer-events:none;}
.dock-item:hover .dock-tip{opacity:1;transform:none;}
.dock-sep{width:1px;height:42px;background:var(--sep2);margin:0 5px 11px;align-self:flex-end;}
@keyframes bounce{0%,100%{transform:translateY(0);}40%{transform:translateY(-22px);}70%{transform:translateY(-6px);}}
.dock-item.bounce{animation:bounce .7s ease;}

/* ── Desktop icons ── */
.desk-ic{position:absolute;width:96px;display:flex;flex-direction:column;align-items:center;gap:5px;padding:5px 0;cursor:default;user-select:none;transition:left .2s var(--ease),top .2s var(--ease);}
.desk-ic.drag{transition:none;z-index:10;opacity:.85;}
.desk-ic .pic{display:grid;place-items:center;width:68px;height:62px;border-radius:12px;}
.desk-ic.sel .pic{background:rgba(3,7,18,.28);box-shadow:inset 0 0 0 1.5px rgba(219,232,255,.4);}
.desk-ic .lbl{font-size:13px;font-weight:600;line-height:1.25;color:var(--desk-txt);text-shadow:var(--desk-shadow);text-align:center;max-width:96px;overflow-wrap:break-word;padding:1px 6px;border-radius:6px;}
.desk-ic.sel .lbl{background:var(--accent);color:#fff;text-shadow:none;}

/* ── Spotlight ── */
.spot-bg{position:absolute;inset:0;z-index:9900;display:flex;flex-direction:column;align-items:center;padding-top:20vh;}
.spot{width:min(640px,90vw);border-radius:var(--r-card);overflow:hidden;background:var(--menu);color:var(--txt);backdrop-filter:blur(50px) saturate(170%);-webkit-backdrop-filter:blur(50px) saturate(170%);box-shadow:var(--shadow),inset 0 0 0 .5px var(--sep2);animation:winOpen .2s var(--ease);}
.spot-input{display:flex;align-items:center;gap:14px;padding:16px 20px;}
.spot-input .gl{color:var(--txt3);display:flex;}
.spot-input .gl svg{width:21px;height:21px;}
.spot-input input{flex:1;min-width:0;background:none;border:0;outline:none!important;color:var(--txt);font-size:23px;}
.spot-res{border-top:1px solid var(--sep);max-height:46vh;overflow-y:auto;padding:8px;}
.spot-row{display:flex;align-items:center;gap:13px;padding:8px 12px;border-radius:12px;cursor:pointer;}
.spot-row.on{background:var(--accent);color:var(--on-accent);}
.spot-row .sp-meta{margin-left:auto;font-size:12.5px;opacity:.75;}
.spot-empty{padding:20px;text-align:center;color:var(--txt3);font-size:14px;}

/* ── Lock screen: the clock in the sky, the door at the water ── */
.login{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:24px;padding:9vh 20px 4vh;z-index:10;color:var(--desk-txt);overflow-y:auto;animation:fadeIn .5s ease;}
@keyframes fadeIn{from{opacity:0;}to{opacity:1;}}
.login-clock{text-align:center;}
.login-clock .d{font-size:21px;font-weight:600;}
.login-clock .t{font-family:var(--display);font-size:clamp(76px,10.5vw,138px);font-weight:700;line-height:1;letter-spacing:-.035em;font-variant-numeric:tabular-nums;}
.login-card{display:flex;flex-direction:column;align-items:center;gap:11px;}
.login-av{width:62px;height:62px;border-radius:50%;display:grid;place-items:center;background:linear-gradient(160deg,#8fbcff,#1f5ad2);color:#fff;font-size:27px;font-weight:600;box-shadow:0 8px 26px rgba(3,7,18,.34);}
.login-user{font-size:17px;font-weight:600;text-transform:capitalize;}
.login-pwd{display:flex;align-items:center;gap:6px;width:264px;height:46px;padding:0 6px 0 18px;border-radius:23px;background:rgba(219,232,255,.2);backdrop-filter:blur(26px) saturate(150%);-webkit-backdrop-filter:blur(26px) saturate(150%);box-shadow:inset 0 0 0 1px rgba(219,232,255,.22);}
.os[data-theme="light"] .login-pwd{background:rgba(255,255,255,.62);}
.login-pwd:focus-within{box-shadow:inset 0 0 0 1.5px rgba(219,232,255,.75);}
.os[data-theme="light"] .login-pwd:focus-within{box-shadow:inset 0 0 0 1.5px #1f5ad2;}
.login-pwd input{flex:1;min-width:0;background:none;border:0;outline:none!important;color:inherit;font-size:16px;}
.login-pwd input::placeholder{color:inherit;opacity:.78;}
.login-go{width:34px;height:34px;border-radius:50%;border:0;background:var(--solid);color:var(--on-solid);cursor:pointer;display:grid;place-items:center;flex-shrink:0;transition:opacity .15s;}
.login-go:hover{opacity:.88;}
.login-hint,.login-err{font-size:13.5px;min-height:20px;text-align:center;}
.login-err{color:var(--red);font-weight:600;}
.login-install{min-height:36px;padding:0 15px;border:0;border-radius:18px;color:inherit;background:rgba(219,232,255,.16);font-size:13px;font-weight:600;cursor:pointer;}
.shake{animation:shake .38s;}
@keyframes shake{0%,100%{transform:translateX(0);}20%,60%{transform:translateX(-8px);}40%,80%{transform:translateX(8px);}}

/* ── Transfers and notifications ── */
.spinner{display:inline-block;width:14px;height:14px;margin-right:9px;vertical-align:-2px;border:2px solid var(--ctl-h);border-top-color:var(--txt);border-radius:50%;animation:spin .7s linear infinite;}
@keyframes spin{to{transform:rotate(360deg);}}
.xfer{display:flex;flex-direction:column;gap:7px;padding:10px 18px 12px;border-top:1px solid var(--sep);}
.xfer-top{display:flex;align-items:center;gap:12px;font-size:13px;color:var(--txt2);}
.xfer-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--txt);font-weight:600;}
.xfer-pct{font-variant-numeric:tabular-nums;white-space:nowrap;}
.xfer-cancel{background:none;border:0;border-radius:var(--r-xs);color:var(--txt3);cursor:pointer;font-size:19px;line-height:1;width:32px;height:28px;}
.xfer-cancel:hover{background:var(--ctl-h);color:var(--txt);}
.xfer-track{height:5px;border-radius:3px;background:var(--ctl-h);overflow:hidden;}
.xfer-fill{height:100%;border-radius:3px;background:var(--gold);transition:width .18s ease-out;}

/* Notifications arrive where a Mac puts them: top right. */
.toast{position:fixed;right:14px;top:${MENUBAR_H + 12}px;z-index:9850;max-width:min(360px,calc(100vw - 28px));padding:13px 18px;border-radius:16px;font-size:14px;line-height:1.4;overflow-wrap:anywhere;
  background:var(--menu);color:var(--txt);backdrop-filter:blur(34px) saturate(170%);-webkit-backdrop-filter:blur(34px) saturate(170%);box-shadow:var(--shadow-s),inset 0 0 0 .5px var(--sep2);animation:toastIn .34s var(--ease);}
.toast.error{color:var(--red);}
@keyframes toastIn{from{opacity:0;transform:translateX(40px);}to{opacity:1;transform:none;}}

/* ── Tablet and phone (≤1024px): windows fill the screen, drawers slide over ── */
@media (max-width:1024px){
  .win{left:0!important;top:${MENUBAR_H}px!important;width:100%!important;height:calc(100% - ${MENUBAR_H}px)!important;border-radius:0;box-shadow:none!important;}
  .win::after,.win.has-side .win-bar::before,.rsz{display:none;}
  .win.has-side .win-ctrls{width:auto;}
  .win-ctrls{padding-left:6px;margin-right:4px;}
  .win-btn{width:36px;height:40px;}
  .win-btn i{width:16px;height:16px;}
  .win-btn svg{opacity:1;width:8px;height:8px;}
  .win-bar{height:54px;}
  .sidebar{position:absolute;inset:0 auto 0 0;z-index:50;width:252px;padding:12px;background:var(--drawer);box-shadow:var(--shadow);animation:drawer .26s var(--ease);}
  @keyframes drawer{from{transform:translateX(-100%);}to{transform:none;}}
  .side-item{min-height:44px;font-size:16px;}
  .info{position:absolute;inset:auto 0 0 0;z-index:50;width:100%;max-height:56%;padding:20px 20px 104px;border-left:0;border-radius:var(--r-card) var(--r-card) 0 0;background:var(--drawer);box-shadow:var(--shadow);}
  .info-ic{display:none;}
  .info-name{text-align:left;font-size:17px;padding-right:40px;}
  .info-row{font-size:14.5px;}
  .area{padding-bottom:104px;}
  .statusbar{display:none;}
  .tb-btn{height:40px;min-width:38px;}
  .menu-row,.ctx-row{min-height:42px;font-size:15px;}
  .dock-item{transform:none!important;}
  .iacon{padding-bottom:84px;}
  .desk-ic{transition:none;}
  .toast{right:10px;}
}

@media (max-width:640px){
  .mb-wrap.opt{display:none;}
  /* Two rows: where you are, then what you can do. */
  .win-bar:not(.compact){height:auto;align-items:flex-start;padding:6px 8px 4px 0;}
  .win-bar:not(.compact) .win-ctrls{height:40px;}
  .tb{flex-wrap:wrap;row-gap:2px;}
  .tb>.crumbs{flex:1 1 0;}
  .tb>.segmented{order:5;margin:0 auto 0 8px;}
  .tb>.tb-btn:nth-of-type(n+4){order:6;}
  .tb>.search-wrap{order:7;position:relative;width:40px;height:40px;justify-content:center;background:none;margin:0;}
  /* Collapsed, the whole button is the (invisible) field, so one tap opens it. */
  .tb>.search-wrap:not(.open):not(:focus-within) input{position:absolute;inset:0;opacity:0;}
  .tb>.search-wrap.open,.tb>.search-wrap:focus-within{width:100%;margin:4px 0 4px 8px;justify-content:flex-start;background:var(--ctl);}
  .tb::after{content:'';flex-basis:100%;order:4;}
  .crumbs>span:not(:last-child){display:none!important;}
  .crumbs .crumb-sep{display:none;}
  .crumb.cur{font-size:17px;max-width:150px;padding-left:2px;}
  .area{padding-inline:10px;}
  .grid{grid-template-columns:repeat(auto-fill,minmax(98px,1fr));gap:6px 2px;}
  .lrow{min-height:46px;font-size:15px;padding:4px 8px;}
  .lrow .lmeta:nth-child(2),.lhead span:nth-child(2){display:none;}
  .dialog{padding:20px;}
  .dialog-actions{flex-wrap:wrap;}
  .btn{min-height:42px;font-size:15px;}
  .ql{width:96vw;max-height:86vh;}
  .dock{gap:4px;padding:7px 9px 3px;border-radius:22px;}
  .dock-ic{width:48px;height:48px;}
  .dock-item.mini .dock-ic{width:40px;height:40px;}
  .dock-tip{display:none;}
  .dock-sep{height:36px;margin:0 2px 11px;}
  .spot{width:94vw;}
  .spot-bg{padding-top:12vh;}
  .spot-input input{font-size:19px;}
  .login{padding-top:11vh;}
  .login-clock .t{font-size:clamp(76px,25vw,104px);}
  .login-pwd{width:280px;height:50px;border-radius:25px;}
  .login-go{width:38px;height:38px;}
}

@media (max-height:560px){
  .login{padding:20px;justify-content:center;}
  .login-clock .t{font-size:44px;}
  .login-clock .d{font-size:15px;}
  .login-av{display:none;}
}
@media (prefers-reduced-motion:reduce){
  .os *,.os *::before,.os *::after{animation-duration:.01ms!important;transition-duration:.01ms!important;}
}
`;

/* ════════════════════════════════════════════════════════════════════════
   Clock
   ════════════════════════════════════════════════════════════════════════ */
function useNow() {
  const [t, setT] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setT(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return t;
}

/* ════════════════════════════════════════════════════════════════════════
   Menubar
   ════════════════════════════════════════════════════════════════════════ */
function MenuBar({ user, theme, onToggleTheme, onLogout, onNewFinder, onAbout, onSpotlight,
                  drive, onConnectDrive, onDisconnectDrive }) {
  const { lang, setLang, t } = useLanguage();
  const now = useNow();
  const [open, setOpen] = useState(null);
  const ref = useRef();

  useEffect(() => {
    if (!open) return;
    const close = (e) => { if (!ref.current?.contains(e.target)) setOpen(null); };
    window.addEventListener("mousedown", close);
    window.addEventListener("touchstart", close);
    return () => { window.removeEventListener("mousedown", close); window.removeEventListener("touchstart", close); };
  }, [open]);

  const Row = ({ label, k, on, disabled }) => (
    <div className={`menu-row${disabled ? " disabled" : ""}`} onClick={() => { if (disabled) return; on?.(); setOpen(null); }}>
      <span>{label}</span>{k && <span className="menu-key">{k}</span>}
    </div>
  );
  const Sep = () => <div className="menu-sep" />;

  const menus = {
    apple: (
      <div className="menu">
        <Row label={t("about_reserve")} on={onAbout} />
        <InstallAppButton className="menu-row menu-install" />
        <Sep />
        <Row label={t("system_settings")} disabled />
        <Row label={t("sharing_approvals")} on={() => api.openSharing()} />
        <Sep />
        {drive?.enabled && (drive.connected
          ? <Row label={`${t("disconnect_drive")}${drive.email ? ` (${drive.email})` : ""}`} on={onDisconnectDrive} />
          : <Row label={t("connect_drive")} on={onConnectDrive} />)}
        {drive?.enabled && <Sep />}
        <Row label={t("lock_screen")} k="⌃⌘Q" on={onLogout} />
        <Row label={`${t("log_out")} ${user}…`} k="⇧⌘Q" on={onLogout} />
      </div>
    ),
    file: (
      <div className="menu">
        <Row label={t("new_finder_window")} k="⌘N" on={onNewFinder} />
        <Row label={t("new_folder")} k="⇧⌘N" disabled />
        <Sep />
        <Row label={t("find")} k="⌘F" on={onSpotlight} />
      </div>
    ),
    view: (
      <div className="menu">
        <Row label={theme === "dark" ? t("light_appearance") : t("dark_appearance")} on={onToggleTheme} />
        <Sep />
        <Row label={t("show_spotlight")} k="⌘Space" on={onSpotlight} />
      </div>
    ),
    lang: (
      <div className="menu" style={{ left: "auto", right: 0, minWidth: 150 }}>
        <Row label="Türkçe (TR)" on={() => setLang("tr")} />
        <Row label="English (EN)" on={() => setLang("en")} />
      </div>
    ),
  };

  const item = (id, label, cls = "") => (
    <span className={`mb-wrap ${cls}`}>
      <span
        className={`mb-item${open === id ? " open" : ""}`}
        onMouseDown={(e) => { e.stopPropagation(); setOpen(open === id ? null : id); }}
        onMouseEnter={() => open && setOpen(id)}
      >{label}</span>
      {open === id && menus[id]}
    </span>
  );

  return (
    <div className="menubar" ref={ref}>
      <span className="mb-wrap">
        <button type="button" className={`mb-brand${open === "apple" ? " open" : ""}`}
          aria-expanded={open === "apple"}
          onClick={() => setOpen(open === "apple" ? null : "apple")}
          onMouseEnter={() => open && setOpen("apple")}><HisarMark />Hisar</button>
        {open === "apple" && menus.apple}
      </span>
      {item("file", t("file"), "opt")}
      {item("view", t("view"), "opt")}

      <div className="mb-right">
        <span className="mb-tray" title={t("find")} onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); onSpotlight(); }}><TopGlyph name="search" /></span>
        {item("lang", lang.toUpperCase())}
        <span className="mb-clock">
          {now.toLocaleDateString(lang === "tr" ? "tr-TR" : "en-US", { weekday: "short", month: "short", day: "numeric" })}
          {"  "}
          {now.toLocaleTimeString(lang === "tr" ? "tr-TR" : "en-GB", { hour: "2-digit", minute: "2-digit" })}
        </span>
      </div>
    </div>
  );
}

const LIGHT_GLYPH = { close: "M1.5 1.5l5 5M6.5 1.5l-5 5", mini: "M1 4h6", zoom: "M4 1v6M1 4h6" };
const LightButton = ({ kind, label, onClick }) => (
  <button type="button" className={`win-btn ${kind}`} title={label} aria-label={label} onClick={onClick}>
    <i><svg viewBox="0 0 8 8" aria-hidden="true"><path d={LIGHT_GLYPH[kind]} fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /></svg></i>
  </button>
);

/* ════════════════════════════════════════════════════════════════════════
   Window shell (drag, resize, focus, traffic lights)
   ════════════════════════════════════════════════════════════════════════ */
function WindowShell({ win, active, compact, side, title, toolbar, onFocus, onClose, onMinimize, onZoom, onChange, children }) {
  const MINW = 460, MINH = 320;
  const { t } = useLanguage();
  const bp = useResponsive();
  const isMobile = bp === "phone" || bp === "tablet";

  const startDrag = useCallback((e) => {
    if (isMobile) return; // no drag on mobile — windows are full-screen
    if (e.button !== 0) return;
    if (e.target.closest("button, input, .no-drag")) return;
    onFocus();
    const sx = e.clientX, sy = e.clientY, ox = win.x, oy = win.y;
    const move = (ev) => onChange({ maximized: false, x: ox + (ev.clientX - sx), y: Math.max(MENUBAR_H, oy + (ev.clientY - sy)) });
    const up = () => { document.removeEventListener("mousemove", move); document.removeEventListener("mouseup", up); };
    document.addEventListener("mousemove", move); document.addEventListener("mouseup", up);
  }, [win.x, win.y, onChange, onFocus, isMobile]);

  const startResize = (dir) => (e) => {
    if (isMobile) return; // no resize on mobile
    e.preventDefault(); e.stopPropagation(); onFocus();
    const s = { mx: e.clientX, my: e.clientY, x: win.x, y: win.y, w: win.w, h: win.h };
    const move = (ev) => {
      let { x, y, w, h } = s;
      const dx = ev.clientX - s.mx, dy = ev.clientY - s.my;
      if (dir.includes("e")) w = Math.max(MINW, s.w + dx);
      if (dir.includes("s")) h = Math.max(MINH, s.h + dy);
      if (dir.includes("w")) { w = Math.max(MINW, s.w - dx); x = s.x + (s.w - w); }
      if (dir.includes("n")) { h = Math.max(MINH, s.h - dy); y = Math.max(MENUBAR_H, s.y + (s.h - h)); }
      onChange({ x, y, w, h, maximized: false });
    };
    const up = () => { document.removeEventListener("mousemove", move); document.removeEventListener("mouseup", up); };
    document.addEventListener("mousemove", move); document.addEventListener("mouseup", up);
  };

  return (
    <div
      className={`win${active ? " active" : ""}${side ? " has-side" : ""}${win.minimized ? " min" : ""}`}
      style={{ left: win.x, top: win.y, width: win.w, height: win.h, zIndex: win.z }}
      onMouseDown={onFocus}
      onTouchStart={onFocus}
    >
      <div className={`win-bar${compact ? " compact" : ""}`} onMouseDown={startDrag} onTouchStart={startDrag} onDoubleClick={onZoom}>
        <div className="win-ctrls no-drag" onMouseDown={(e) => e.stopPropagation()}>
          <LightButton kind="close" label={t("close")} onClick={onClose} />
          <LightButton kind="mini" label={t("minimize")} onClick={onMinimize} />
          {!isMobile && <LightButton kind="zoom" label={win.maximized ? t("restore") : t("maximize")} onClick={onZoom} />}
        </div>
        {compact ? <div className="win-title">{title}</div> : toolbar}
      </div>
      <div className="win-body">{children}</div>
      {!isMobile && ["n", "s", "e", "w", "ne", "nw", "se", "sw"].map((d) => (
        <div key={d} className={`rsz rsz-${d}`} onMouseDown={startResize(d)} />
      ))}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   Finder window
   ════════════════════════════════════════════════════════════════════════ */
const SIDEBAR = [
  { glyph: "home", label: "Home", path: "/" },
  { glyph: "docs", label: "Documents", path: "/Documents" },
  { glyph: "docs", label: "Iacon", path: "/Documents/Library" },
  { glyph: "media", label: "Media", path: "/Media" },
  { glyph: "projects", label: "Projects", path: "/Projects" },
  { glyph: "transfers", label: "Transfers", path: "/Transfers" },
];

function FinderWindow({ win, active, fs, loading, loadDir, notify, onError, drive, onLoadText,
                        onFocus, onClose, onMinimize, onZoom, onChange, onOpenText, onNewFinder }) {
  const { t, lang } = useLanguage();
  const bp = useResponsive();
  const isMobile = bp === "phone" || bp === "tablet";
  const [cwd, setCwd] = useState(win.initPath || "/");
  const [history, setHistory] = useState([win.initPath || "/"]);
  const [hi, setHi] = useState(0);
  const [sel, setSel] = useState(() => new Set());
  const [anchor, setAnchor] = useState(null);
  const [view, setView] = useState("grid");
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  // On mobile, sidebar and info panel start hidden — tap toggles them as overlays
  const [showInfo, setShowInfo] = useState(!isMobile);
  const [showSidebar, setShowSidebar] = useState(!isMobile);
  const [dragOver, setDragOver] = useState(false);
  const [ctx, setCtx] = useState(null);
  const [dlg, setDlg] = useState(null);
  const [band, setBand] = useState(null);
  const [ql, setQl] = useState(null);
  const [share, setShare] = useState(null);   // file name whose share dialog is open
  const [xfer, setXfer] = useState(null);   // in-flight upload, for the progress bar
  const fileInput = useRef();
  const areaRef = useRef();
  const xferRef = useRef(null);

  const dir = fs[cwd];
  const busy = loading.has(cwd);
  const items = useMemo(() => {
    const ch = (dir?.children || [])
      .map((name) => ({ name, node: fs[joinPath(cwd, name)] }))
      .filter((x) => x.node)
      .filter((x) => !query || x.name.toLowerCase().includes(query.toLowerCase()));
    ch.sort((a, b) => {
      const ad = a.node.type === "dir", bd = b.node.type === "dir";
      if (ad !== bd) return ad ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    return ch;
  }, [fs, cwd, dir, query]);

  // ── navigation ──
  // Every directory this window shows is (re)fetched on entry — the vault is
  // shared with agents, Forge and the owner's other devices, so a cached
  // listing is always potentially stale.
  useEffect(() => { loadDir(cwd); }, [cwd, loadDir]);

  const navigate = (path) => {
    if (path === "/Documents/Library") { onNewFinder(path); return; }
    if (fs[path] && fs[path].type !== "dir") return;
    const h = [...history.slice(0, hi + 1), path];
    setHistory(h); setHi(h.length - 1); setCwd(path); setSel(new Set()); setAnchor(null); setQuery("");
  };
  const goBack = () => { if (hi > 0) { setHi(hi - 1); setCwd(history[hi - 1]); setSel(new Set()); } };
  const goFwd = () => { if (hi < history.length - 1) { setHi(hi + 1); setCwd(history[hi + 1]); setSel(new Set()); } };

  // Quick Look on a text file needs its bytes; images and video stream
  // straight from the download endpoint and need nothing fetched up front.
  const quickLook = (name) => {
    const path = joinPath(cwd, name);
    const node = fs[path];
    if (node?.type === "file" && node.content == null &&
        TEXT_EXTS.includes((node.ext || "").toLowerCase())) {
      onLoadText(path);
    }
    setQl(name);
  };

  const openItem = (name) => {
    const path = joinPath(cwd, name);
    const node = fs[path];
    if (!node) return;
    if (node.type === "dir") navigate(path);
    else if (TEXT_EXTS.includes((node.ext || "").toLowerCase())) onOpenText(path);
    else quickLook(name);
  };

  // ── filesystem ops — every one is a server call, then a re-list ──
  // Re-listing rather than patching state locally keeps this window honest
  // about what the server actually did (deposits suffixed a name, Drive
  // renamed a Google Doc, another device changed something mid-operation).
  const doMkdir = async (name) => {
    const nm = name.trim(); if (!nm) return;
    try {
      await api.mkdir(cwd, nm);
      await loadDir(cwd);
      setSel(new Set([nm]));
    } catch (err) { onError(err); }
  };

  const doRename = async (oldName, newName) => {
    const nm = newName.trim(); if (!nm || nm === oldName) return;
    try {
      const result = await api.rename(joinPath(cwd, oldName), nm);
      await loadDir(cwd);
      setSel(new Set([result?.name || nm]));
    } catch (err) { onError(err); }
  };

  const doDelete = async (names) => {
    if (!names.length) return;
    setSel(new Set());
    try {
      // Sequential, not parallel: the trash names files by timestamp and the
      // server is a single small box — a burst of concurrent deletes buys
      // nothing and makes failures harder to report.
      for (const name of names) await api.remove(joinPath(cwd, name));
      await loadDir(cwd);
      notify(names.length === 1 ? t("moved_to_trash") : `${names.length} ${t("items_trashed")}`);
    } catch (err) {
      onError(err);
      loadDir(cwd);
    }
  };

  const doUpload = async (fileList) => {
    setDragOver(false);
    const files = Array.from(fileList || []);
    if (!files.length) return;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const label = files.length > 1 ? `${file.name} (${i + 1}/${files.length})` : file.name;
      setXfer({ name: label, loaded: 0, total: file.size, pct: 0 });
      try {
        const task = api.upload(cwd, file, {
          onProgress: (loaded, total) =>
            setXfer({ name: label, loaded, total, pct: total ? loaded / total : 0 }),
        });
        xferRef.current = task;
        await task;
      } catch (err) {
        setXfer(null);
        xferRef.current = null;
        onError(err);
        await loadDir(cwd);
        return;
      }
    }
    setXfer(null);
    xferRef.current = null;
    await loadDir(cwd);
    notify(files.length === 1 ? `${files[0].name} ${t("uploaded")}` : `${files.length} ${t("files_uploaded")}`);
  };

  const doDownload = (names) => {
    // One click per file: the browser handles the transfer, and a zip endpoint
    // would mean the server buffering multi-GB archives it has no room for.
    names.forEach((name) => api.saveAs(joinPath(cwd, name)));
  };

  // ── selection ──
  const clickItem = (e, name, idx) => {
    e.stopPropagation();
    if (e.metaKey || e.ctrlKey) {
      const n = new Set(sel); n.has(name) ? n.delete(name) : n.add(name); setSel(n); setAnchor(idx);
    } else if (e.shiftKey && anchor != null) {
      const [a, b] = [anchor, idx].sort((x, y) => x - y);
      const n = new Set(); for (let i = a; i <= b; i++) n.add(items[i].name); setSel(n);
    } else { setSel(new Set([name])); setAnchor(idx); }
  };

  const onAreaDown = (e) => {
    // Touch events don't have .button; gate only for mouse
    const isTouch = e.type === "touchstart";
    if (!isTouch && e.button !== 0) return;
    if (e.target.closest(".fitem,.lrow,.ctx,.lhead")) return;
    setSel(new Set()); setAnchor(null); setCtx(null);
    const sx = isTouch ? e.touches[0].clientX : e.clientX;
    const sy = isTouch ? e.touches[0].clientY : e.clientY;
    const move = (ev) => {
      const cx = ev.touches ? ev.touches[0].clientX : ev.clientX;
      const cy = ev.touches ? ev.touches[0].clientY : ev.clientY;
      const x = Math.min(sx, cx), y = Math.min(sy, cy);
      const w = Math.abs(cx - sx), h = Math.abs(cy - sy);
      setBand({ x, y, w, h });
      if (w < 3 && h < 3) return;
      const r = { left: x, top: y, right: x + w, bottom: y + h };
      const next = new Set();
      areaRef.current?.querySelectorAll("[data-name]").forEach((el) => {
        const b = el.getBoundingClientRect();
        if (!(b.right < r.left || b.left > r.right || b.bottom < r.top || b.top > r.bottom)) next.add(el.getAttribute("data-name"));
      });
      setSel(next);
    };
    const up = () => {
      setBand(null);
      document.removeEventListener("mousemove", move); document.removeEventListener("mouseup", up);
      document.removeEventListener("touchmove", move); document.removeEventListener("touchend", up);
    };
    document.addEventListener("mousemove", move); document.addEventListener("mouseup", up);
    document.addEventListener("touchmove", move, { passive: false }); document.addEventListener("touchend", up);
  };

  const moveSel = (key) => {
    if (!items.length) return;
    const cur = sel.size ? items.findIndex((i) => i.name === [...sel][sel.size - 1]) : -1;
    const delta = key === "ArrowRight" || key === "ArrowDown" ? 1 : -1;
    const ni = Math.max(0, Math.min(items.length - 1, cur < 0 ? 0 : cur + delta));
    setSel(new Set([items[ni].name])); setAnchor(ni);
  };

  // ── keyboard (only when this window is active and not typing) ──
  useEffect(() => {
    if (!active) return;
    const onKey = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (dlg) return;
      if (e.key === "Escape") { setCtx(null); setQl(null); return; }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "a") { e.preventDefault(); setSel(new Set(items.map((i) => i.name))); return; }
      if (e.key === "Delete" || e.key === "Backspace") { if (sel.size) { e.preventDefault(); doDelete([...sel]); } return; }
      if (e.key === " ") { if (sel.size === 1) { e.preventDefault(); ql ? setQl(null) : quickLook([...sel][0]); } return; }
      if (e.key === "Enter") { if (sel.size === 1) openItem([...sel][0]); return; }
      if (["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown"].includes(e.key)) { e.preventDefault(); moveSel(e.key); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, sel, items, dlg]);

  const selName = sel.size === 1 ? [...sel][0] : null;
  const selNode = selName ? fs[joinPath(cwd, selName)] : null;
  const crumbs = cwd === "/" ? [{ label: t("home"), path: "/" }] : [{ label: t("home"), path: "/" }, ...cwd.slice(1).split("/").map((p, i, arr) => {
    const translated = t(p.toLowerCase());
    return { label: translated !== p.toLowerCase() ? translated : p, path: "/" + arr.slice(0, i + 1).join("/") };
  })];

  // ── toolbar ──
  const toolbar = (
    <div className="tb">
      <button className="tb-btn" onClick={goBack} disabled={hi === 0}><TbGlyph name="back" /></button>
      <button className="tb-btn" onClick={goFwd} disabled={hi === history.length - 1}><TbGlyph name="fwd" /></button>
      <button className="tb-btn" title={t("sidebar")} onClick={() => setShowSidebar((v) => !v)}><TbGlyph name="sidebar" /></button>
      <div className="crumbs">
        {crumbs.map((c, i) => (
          <span key={c.path} style={{ display: "flex", alignItems: "center", gap: 2, minWidth: 0 }}>
            {i > 0 && <span className="crumb-sep">›</span>}
            <button className={`crumb${i === crumbs.length - 1 ? " cur" : ""}`} onClick={() => navigate(c.path)}>{c.label}</button>
          </span>
        ))}
      </div>
      <div className="segmented">
        <button className={`seg${view === "grid" ? " on" : ""}`} onClick={() => setView("grid")}><TbGlyph name="grid" /></button>
        <button className={`seg${view === "list" ? " on" : ""}`} onClick={() => setView("list")}><TbGlyph name="list" /></button>
      </div>
      <button className="tb-btn" title={t("get_info")} onClick={() => setShowInfo((v) => !v)}><TbGlyph name="info" /></button>
      <button className="tb-btn" title={t("download")} disabled={!sel.size}
        onClick={() => doDownload([...sel].filter((n) => fs[joinPath(cwd, n)]?.type === "file"))}>
        <TbGlyph name="download" />
      </button>
      <button className="tb-btn" title={t("upload")} onClick={() => fileInput.current?.click()}><TbGlyph name="upload" /></button>
      <button className="tb-btn" title={t("new_folder")} onClick={() => setDlg({ type: "mkdir", value: t("untitled_folder") })}><TbGlyph name="newfolder" /></button>
      <div className={`search-wrap${searchOpen || query ? " open" : ""}`}>
        <TbGlyph name="search" />
        <input placeholder={t("search")} value={query} onFocus={() => setSearchOpen(true)} onBlur={() => setSearchOpen(false)} onChange={(e) => setQuery(e.target.value)} />
      </div>
      <input ref={fileInput} type="file" multiple style={{ display: "none" }} onChange={(e) => doUpload(e.target.files)} />
    </div>
  );

  return (
    <>
      <WindowShell win={win} active={active} side={showSidebar} title="Finder" toolbar={toolbar}
        onFocus={onFocus} onClose={onClose} onMinimize={onMinimize} onZoom={onZoom} onChange={onChange}>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", position: "relative" }}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={(e) => { if (e.currentTarget === e.target) setDragOver(false); }}
          onDrop={(e) => { e.preventDefault(); doUpload(e.dataTransfer.files); }}>
          <div className="win-body" style={{ flex: 1 }}>
            {showSidebar && (
              <>
                {isMobile && <div style={{ position: "absolute", inset: 0, zIndex: 49 }} onMouseDown={() => setShowSidebar(false)} onTouchStart={() => setShowSidebar(false)} />}
                <div className={`sidebar no-drag${showSidebar ? " open" : ""}`} onClick={isMobile ? () => setShowSidebar(false) : undefined}>
                <div className="side-head">{t("favorites")}</div>
                {SIDEBAR.map((s) => (
                  <div key={s.path} className={`side-item${cwd === s.path ? " on" : ""}`} onClick={() => navigate(s.path)}>
                    <span className="gl"><SideGlyph name={s.glyph} /></span>{t(s.label.toLowerCase())}
                  </div>
                ))}
                {drive?.connected && (
                  <>
                    <div className="side-head" style={{ marginTop: 8 }}>{t("cloud")}</div>
                    <div className={`side-item${isDrivePath(cwd) ? " on" : ""}`} onClick={() => navigate(DRIVE_MOUNT)}>
                      <span className="gl"><DriveGlyph /></span>{t("google_drive")}
                    </div>
                  </>
                )}
                </div>
              </>
            )}

            <div className="area" ref={areaRef} onMouseDown={onAreaDown} onTouchStart={onAreaDown}
              onContextMenu={(e) => { e.preventDefault(); setCtx({ x: e.clientX, y: e.clientY, target: null }); }}>
              {busy && items.length === 0 ? (
                <div className="empty"><span className="spinner" />{t("loading")}</div>
              ) : items.length === 0 ? (
                <div className="empty">{query ? t("no_matching_items") : t("empty_folder")}</div>
              ) : view === "grid" ? (
                <div className="grid">
                  {items.map(({ name, node }, idx) => (
                    <div key={name} data-name={name} className={`fitem${sel.has(name) ? " sel" : ""}`}
                      onClick={(e) => clickItem(e, name, idx)}
                      onDoubleClick={() => openItem(name)}
                      onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); if (!sel.has(name)) setSel(new Set([name])); setAnchor(idx); setCtx({ x: e.clientX, y: e.clientY, target: name }); }}>
                      <div className="ic"><ItemIcon node={node} s={58} /></div>
                      <div className="fname">{name}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="list">
                  <div className="lhead"><span style={{ flex: 1 }}>{t("name")}</span><span style={{ width: 74, textAlign: "right" }}>{t("size")}</span><span style={{ width: 90, textAlign: "right" }}>{t("modified")}</span></div>
                  {items.map(({ name, node }, idx) => (
                    <div key={name} data-name={name} className={`lrow${sel.has(name) ? " sel" : ""}`}
                      onClick={(e) => clickItem(e, name, idx)}
                      onDoubleClick={() => openItem(name)}
                      onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); if (!sel.has(name)) setSel(new Set([name])); setAnchor(idx); setCtx({ x: e.clientX, y: e.clientY, target: name }); }}>
                      <span className="lname"><ItemIcon node={node} s={18} /><span>{name}</span></span>
                      <span className="lmeta">{node.type === "dir" ? "--" : node.size}</span>
                      <span className="lmeta" style={{ width: 90 }}>{node.modified || "--"}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {showInfo && selNode && (
              <>
                {isMobile && <div style={{ position: "absolute", inset: 0, zIndex: 49 }} onMouseDown={() => setShowInfo(false)} onTouchStart={() => setShowInfo(false)} />}
                <div className={`info no-drag${showInfo ? " open" : ""}`}>
                  {isMobile && (
                    <span style={{ position: "absolute", top: 12, right: 10, zIndex: 2 }}><LightButton kind="close" label={t("close")} onClick={() => setShowInfo(false)} /></span>
                  )}
                  <div className="info-ic"><ItemIcon node={selNode} s={88} /></div>
                  <div className="info-name">{selName}</div>
                  <div className="info-sep" />
                  <div className="info-row"><span className="info-k">{t("kind")}</span><span className="info-v">{selNode.type === "dir" ? t("folder") : `${(selNode.ext || "file").toUpperCase()} ${t("document")}`}</span></div>
                  {selNode.type === "dir" ? (
                    <div className="info-row"><span className="info-k">{t("items")}</span><span className="info-v">{selNode.children.length}</span></div>
                  ) : (
                    <div className="info-row"><span className="info-k">{t("size")}</span><span className="info-v">{selNode.size}</span></div>
                  )}
                  {selNode.modified && <div className="info-row"><span className="info-k">{t("modified")}</span><span className="info-v">{selNode.modified}</span></div>}
                  <div className="info-row"><span className="info-k">{t("where")}</span><span className="info-v">{cwd}</span></div>
                  {selNode.content && (<><div className="info-sep" /><div className="info-pre">{selNode.content}</div></>)}
                </div>
              </>
            )}
          </div>

          {xfer && (
            <div className="xfer no-drag">
              <div className="xfer-top">
                <span className="xfer-name">{xfer.name}</span>
                <span className="xfer-pct">
                  {api.fmtBytes(xfer.loaded)} / {api.fmtBytes(xfer.total)} · {Math.round(xfer.pct * 100)}%
                </span>
                <button className="xfer-cancel" title={t("cancel")}
                  onClick={() => xferRef.current?.abort?.()}>×</button>
              </div>
              <div className="xfer-track"><div className="xfer-fill" style={{ width: `${xfer.pct * 100}%` }} /></div>
            </div>
          )}

          <div className="statusbar">
            <span>
              {lang === "tr"
                ? `${items.length} ${t("items")}${sel.size ? `, ${sel.size} ${t("selected")}` : ""}`
                : `${items.length} ${items.length === 1 ? t("item") : t("items")}${sel.size ? `, ${sel.size} ${t("selected")}` : ""}`}
            </span>
            <span>
              {isDrivePath(cwd) ? `Google Drive${cwd.slice(DRIVE_MOUNT.length)}` : cwd}
            </span>
          </div>

          {dragOver && <div className="drop">{t("drop_to_upload")}</div>}
        </div>
      </WindowShell>

      {/* rubber band */}
      {band && <div className="band" style={{ left: band.x, top: band.y, width: band.w, height: band.h }} />}

      {/* context menu */}
      {ctx && (
        <>
          <div style={{ position: "fixed", inset: 0, zIndex: 9650 }} onMouseDown={() => setCtx(null)} onTouchStart={() => setCtx(null)} onContextMenu={(e) => { e.preventDefault(); setCtx(null); }} />
          <div className="ctx" style={{ left: Math.max(0, Math.min(ctx.x, window.innerWidth - 200)), top: Math.max(0, Math.min(ctx.y, window.innerHeight - 220)) }}>
            {ctx.target ? (
              <>
                <div className="ctx-row" onClick={() => { openItem(ctx.target); setCtx(null); }}>{t("open")}</div>
                <div className="ctx-row" onClick={() => { quickLook(ctx.target); setCtx(null); }}>{t("quick_look")}<span className="menu-key">Space</span></div>
                {fs[joinPath(cwd, ctx.target)]?.type === "file" && (
                  <div className="ctx-row" onClick={() => { doDownload(sel.size ? [...sel] : [ctx.target]); setCtx(null); }}>{t("download")}</div>
                )}
                {fs[joinPath(cwd, ctx.target)]?.type === "file" && (
                  <div className="ctx-row" onClick={() => { setShare(ctx.target); setCtx(null); }}>{t("share_link")}</div>
                )}
                {fs[joinPath(cwd, ctx.target)]?.webLink && (
                  <div className="ctx-row" onClick={() => { window.open(fs[joinPath(cwd, ctx.target)].webLink, "_blank", "noopener"); setCtx(null); }}>{t("open_in_drive")}</div>
                )}
                <div className="ctx-sep" />
                <div className="ctx-row" onClick={() => { setDlg({ type: "rename", target: ctx.target, value: ctx.target }); setCtx(null); }}>{t("rename")}</div>
                <div className="ctx-row" onClick={() => { fileInput.current?.click(); setCtx(null); }}>{t("upload_here")}</div>
                <div className="ctx-sep" />
                <div className="ctx-row danger" onClick={() => { doDelete(sel.size ? [...sel] : [ctx.target]); setCtx(null); }}>{t("move_to_trash")}<span className="menu-key">⌘⌫</span></div>
              </>
            ) : (
              <>
                <div className="ctx-row" onClick={() => { setDlg({ type: "mkdir", value: t("untitled_folder") }); setCtx(null); }}>{t("new_folder")}<span className="menu-key">⇧⌘N</span></div>
                <div className="ctx-row" onClick={() => { fileInput.current?.click(); setCtx(null); }}>{t("upload_files")}</div>
                <div className="ctx-sep" />
                <div className="ctx-row" onClick={() => { setView(view === "grid" ? "list" : "grid"); setCtx(null); }}>{view === "grid" ? t("view_as_list") : t("view_as_icons")}</div>
                <div className="ctx-row" onClick={() => { onNewFinder(cwd); setCtx(null); }}>{t("open_new_window")}</div>
              </>
            )}
          </div>
        </>
      )}

      {/* dialog */}
      {dlg && (
        <DialogPrompt
          title={dlg.type === "mkdir" ? t("dialog_new_folder_title") : t("dialog_rename_title")}
          desc={dlg.type === "mkdir" ? t("dialog_new_folder_desc") + cwd : t("dialog_rename_desc").replace("{name}", dlg.target)}
          initial={dlg.value}
          okLabel={dlg.type === "mkdir" ? t("create") : t("rename")}
          onCancel={() => setDlg(null)}
          onOk={(v) => { dlg.type === "mkdir" ? doMkdir(v) : doRename(dlg.target, v); setDlg(null); }}
        />
      )}

      {/* share link */}
      {share && (
        <ShareDialog name={share} path={joinPath(cwd, share)} notify={notify} onError={onError}
          onClose={() => setShare(null)} />
      )}

      {/* quick look */}
      {ql && fs[joinPath(cwd, ql)] && (
        <QuickLook name={ql} node={fs[joinPath(cwd, ql)]} path={joinPath(cwd, ql)} onClose={() => setQl(null)} />
      )}
    </>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   Share link dialog
   ════════════════════════════════════════════════════════════════════════ */
function ShareDialog({ name, path, notify, onError, onClose }) {
  const { t } = useLanguage();
  const [links, setLinks] = useState(null);
  const [mode, setMode] = useState("protected");
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    api.listShares(path).then((r) => setLinks(r.shares)).catch((e) => { onError(e); setLinks([]); });
  }, [path, onError]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const k = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);

  const copy = async (u) => {
    try { await navigator.clipboard.writeText(u); notify(t("share_copied")); }
    // No clipboard access (plain HTTP, embedded browser): the link is shown
    // in a selectable field above, so leave copying to the user.
    catch { /* fall through */ }
  };
  const run = async (fn) => {
    setBusy(true);
    try { await fn(); } catch (e) { onError(e); } finally { setBusy(false); load(); }
  };
  const create = () => run(async () => { const s = await api.createShare(path, mode); await copy(s.url); });

  const radio = (value, label) => (
    <label style={{ display: "flex", gap: 8, alignItems: "flex-start", fontSize: 14, margin: "9px 0", cursor: "pointer" }}>
      <input type="radio" name="share-mode" checked={mode === value} onChange={() => setMode(value)}
        style={{ width: "auto", marginTop: 2 }} />
      <span>{label}</span>
    </label>
  );

  return (
    <div className="dialog-bg" onMouseDown={onClose} onTouchStart={onClose}>
      <div className="dialog" style={{ width: 460 }}
        onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()}>
        <h3>{t("share_title").replace("{name}", name)}</h3>
        <p>{t("share_desc")}</p>

        {links === null ? <p>{t("loading")}</p> : links.map((s) => (
          <div key={s.id} style={{ padding: "8px 0", borderTop: "1px solid var(--sep)" }}>
            <input readOnly value={s.url} onFocus={(e) => e.target.select()}
              style={{ fontSize: 13 }} />
            <div style={{ display: "flex", gap: 6, alignItems: "center", marginTop: 6, flexWrap: "wrap" }}>
              <select value={s.mode} disabled={busy}
                onChange={(e) => run(() => api.updateShare(s.id, e.target.value))}
                style={{ flex: 1, minWidth: 160, fontSize: 13.5, height: 34, padding: "0 8px", borderRadius: 10,
                         background: "var(--field)", color: "var(--txt)", border: "1px solid var(--sep2)" }}>
                <option value="protected">{t("share_mode_protected")}</option>
                <option value="public">{t("share_mode_public")}</option>
              </select>
              <button className="btn sec" onClick={() => copy(s.url)}>{t("share_copy")}</button>
              <button className="btn sec" style={{ color: "var(--red)" }} disabled={busy}
                onClick={() => run(async () => { await api.revokeShare(s.id); notify(t("share_revoked")); })}>
                {t("share_revoke")}</button>
            </div>
            <div style={{ fontSize: 12.5, color: "var(--txt3)", marginTop: 6 }}>{s.downloads} {t("share_downloads")}</div>
          </div>
        ))}

        <div style={{ borderTop: "1px solid var(--sep)", paddingTop: 8, marginTop: 4 }}>
          {radio("protected", t("share_mode_protected"))}
          {radio("public", t("share_mode_public"))}
        </div>

        <div className="dialog-actions" style={{ justifyContent: "space-between" }}>
          <button className="btn sec" onClick={() => api.openSharing()}>{t("share_manage")}</button>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn sec" onClick={onClose}>{t("share_done")}</button>
            <button className="btn pri" disabled={busy} onClick={create}>{t("share_create")}</button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   Dialog prompt
   ════════════════════════════════════════════════════════════════════════ */
function DialogPrompt({ title, desc, initial, okLabel, onOk, onCancel }) {
  const { t } = useLanguage();
  const [v, setV] = useState(initial || "");
  const ref = useRef();
  useEffect(() => { ref.current?.focus(); ref.current?.select(); }, []);
  return (
    <div className="dialog-bg" onMouseDown={onCancel} onTouchStart={onCancel}>
      <div className="dialog" onMouseDown={(e) => e.stopPropagation()}>
        <h3>{title}</h3>
        <p>{desc}</p>
        <input ref={ref} value={v} onChange={(e) => setV(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") onOk(v); if (e.key === "Escape") onCancel(); }} />
        <div className="dialog-actions">
          <button className="btn sec" onClick={onCancel}>{t("cancel")}</button>
          <button className="btn pri" onClick={() => onOk(v)}>{okLabel}</button>
        </div>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   Quick Look
   ════════════════════════════════════════════════════════════════════════ */
function QuickLook({ name, node, path, onClose }) {
  const { t } = useLanguage();
  useEffect(() => {
    const k = (e) => { if (e.key === "Escape" || e.key === " ") { e.preventDefault(); onClose(); } };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);

  // Media is streamed straight from the download endpoint; the session cookie
  // rides along because it is the same origin, so no blob juggling is needed.
  const kind = extMeta(node.ext).kind;
  const src = path ? api.downloadUrl(path, true) : null;
  const media = node.type === "file" && src && (
    kind === "image" ? <img className="ql-img" src={src} alt={name} />
    : kind === "video" ? <video className="ql-img" src={src} controls autoPlay muted />
    : (node.ext || "").toLowerCase() === "pdf" ? <iframe className="ql-frame" src={src} title={name} />
    : (node.ext || "").toLowerCase() === "mp3" || (node.ext || "").toLowerCase() === "wav"
      ? <audio src={src} controls autoPlay style={{ width: "80%" }} />
    : null
  );
  return (
    <div className="ql-bg" onMouseDown={onClose} onTouchStart={onClose}>
      <div className="ql" onMouseDown={(e) => e.stopPropagation()}>
        <div className="ql-bar">
          <div className="win-ctrls no-drag"><LightButton kind="close" label={t("close")} onClick={onClose} /></div>
          <div className="t">{name}</div>
        </div>
        <div className="ql-body">
          {media ? (
            media
          ) : node.content ? (
            <div className="ql-pre">{node.content}</div>
          ) : node.loadingText ? (
            <div className="ql-blank"><span className="spinner" />{t("loading")}</div>
          ) : (
            <div className="ql-blank">
              <ItemIcon node={node} s={120} />
              <div style={{ fontWeight: 600, fontSize: 15 }}>{name}</div>
              <div style={{ fontSize: 12, opacity: .7 }}>{node.size} · {t("no_preview")}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   TextEdit window
   ════════════════════════════════════════════════════════════════════════ */
function TextEditWindow({ win, active, fs, onFocus, onClose, onMinimize, onZoom, onChange }) {
  const { t } = useLanguage();
  const node = fs[win.path];
  const name = baseName(win.path || "");
  return (
    <WindowShell win={win} active={active} compact title={name} onFocus={onFocus} onClose={onClose} onMinimize={onMinimize} onZoom={onZoom} onChange={onChange}>
      <div style={{ flex: 1, overflow: "auto", padding: "26px 30px", fontFamily: "var(--mono)", fontSize: 13, lineHeight: 1.65, whiteSpace: "pre-wrap", wordBreak: "break-word", color: "var(--txt)" }}>
        {node?.content ?? t("empty_file")}
      </div>
    </WindowShell>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   Spotlight
   ════════════════════════════════════════════════════════════════════════ */
function Spotlight({ fs, onClose, onOpen }) {
  const { t } = useLanguage();
  const [q, setQ] = useState("");
  const [idx, setIdx] = useState(0);
  const ref = useRef();
  useEffect(() => { ref.current?.focus(); }, []);

  const results = useMemo(() => {
    if (!q.trim()) return [];
    const targetTerm = q.toLowerCase();
    return Object.keys(fs)
      .filter((p) => p !== "/" && baseName(p).toLowerCase().includes(targetTerm))
      .slice(0, 8)
      .map((p) => ({ path: p, node: fs[p] }));
  }, [q, fs]);

  useEffect(() => { setIdx(0); }, [q]);

  const choose = (r) => { onOpen(r.path, r.node); onClose(); };

  return (
    <div className="spot-bg" onMouseDown={onClose} onTouchStart={onClose}>
      <div className="spot" onMouseDown={(e) => e.stopPropagation()}>
        <div className="spot-input">
          <span className="gl"><TopGlyph name="search" /></span>
          <input ref={ref} value={q} placeholder={t("spotlight_search")} onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") onClose();
              else if (e.key === "ArrowDown") { e.preventDefault(); setIdx((i) => Math.min(results.length - 1, i + 1)); }
              else if (e.key === "ArrowUp") { e.preventDefault(); setIdx((i) => Math.max(0, i - 1)); }
              else if (e.key === "Enter" && results[idx]) choose(results[idx]);
            }} />
        </div>
        {q.trim() && (
          <div className="spot-res">
            {results.length === 0 ? (
              <div className="spot-empty">{t("no_results").replace("{query}", q)}</div>
            ) : results.map((r, i) => (
              <div key={r.path} className={`spot-row${i === idx ? " on" : ""}`} onMouseEnter={() => setIdx(i)} onClick={() => choose(r)}>
                <ItemIcon node={r.node} s={26} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 14.5, fontWeight: 600 }}>{baseName(r.path)}</div>
                  <div style={{ fontSize: 12.5, opacity: .75 }}>{r.path}</div>
                </div>
                <span className="sp-meta">{r.node.type === "dir" ? t("folder") : r.node.size}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   Dock
   ════════════════════════════════════════════════════════════════════════ */
function Dock({ running, bouncing, minimized, onOpenFinder, onOpenIacon, onToggleTheme, onRestore }) {
  const { t } = useLanguage();
  const bp = useResponsive();
  const isMobile = bp === "phone" || bp === "tablet";
  const [mx, setMx] = useState(null);
  const ref = useRef();
  const BASE = 54, MAX = 30, RANGE = 90;

  const apps = [
    { id: "finder", label: t("dock_finder"), icon: <IcFinder />, on: onOpenFinder },
    { id: "iacon", label: t("iacon"), icon: <IcIacon />, on: onOpenIacon },
    { id: "share", label: t("dock_share"), icon: <IcShare />, on: () => api.openSharing() },
    { id: "settings", label: t("dock_appearance"), icon: <IcAppearance />, on: onToggleTheme },
  ];

  // Flat layout: apps · [minimized windows] · trash (separators between groups)
  const entries = [];
  apps.forEach((a) => entries.push({ ...a, run: running.has(a.id) }));
  if (minimized.length) {
    entries.push({ sep: true, id: "sep-min" });
    minimized.forEach((m) => entries.push({
      id: "min-" + m.id, label: m.title, run: true, mini: true,
      icon: m.kind === "iacon" ? <IcIacon /> : m.kind === "about" ? <DriveIcon s={48} /> : m.kind === "finder" ? <IcFinder /> : <IcTextEdit />,
      on: () => onRestore(m.id),
    }));
  }
  entries.push({ sep: true, id: "sep-trash" });
  entries.push({ id: "trash", label: t("dock_trash"), icon: <IcTrash /> });

  const scaleFor = (centerX) => {
    if (mx == null || centerX == null) return 0;
    const d = Math.abs(mx - centerX);
    if (d > RANGE) return 0;
    return MAX * (1 - d / RANGE);
  };

  // per-entry approximate centers (icons BASE+gap; separators ~11px)
  const centers = useMemo(() => {
    const arr = []; let x = 9;
    entries.forEach((en) => {
      if (en.sep) { x += 11; arr.push(null); }
      else { arr.push(x + BASE / 2); x += BASE + 6; }
    });
    return arr;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entries.length]);

  return (
    <div className="dock-wrap">
      <div className="dock" ref={ref}
        onMouseMove={isMobile ? undefined : (e) => { const r = ref.current.getBoundingClientRect(); setMx(e.clientX - r.left); }}
        onMouseLeave={isMobile ? undefined : () => setMx(null)}>
        {entries.map((en, i) => {
          if (en.sep) return <div key={en.id} className="dock-sep" />;
          const grow = isMobile ? 0 : scaleFor(centers[i]);
          return (
            <div key={en.id}
              className={`dock-item${en.run ? " run" : ""}${en.mini ? " mini" : ""}${bouncing === en.id ? " bounce" : ""}`}
              style={{ transform: isMobile ? undefined : `translateY(${-grow * 0.45}px) scale(${1 + grow / BASE})` }}
              onClick={en.on}>
              <div className="dock-tip">{en.label}</div>
              <div className="dock-ic">{en.icon}</div>
              <div className="dock-dot" />
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   Login (macOS lock screen)
   ════════════════════════════════════════════════════════════════════════ */
function Login({ theme, user, onLogin }) {
  const { t, lang } = useLanguage();
  const now = useNow();
  const [pwd, setPwd] = useState("");
  const [err, setErr] = useState(false);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  const fail = (message) => {
    setErr(true);
    setMsg(message || null);
    setTimeout(() => setErr(false), 400);
  };

  const submit = async () => {
    if (!pwd || busy) { if (!pwd) fail(null); return; }
    setBusy(true);
    setMsg(null);
    try {
      await api.login(pwd, user);
      setPwd("");
      onLogin();
    } catch (e) {
      // A 429 is worth naming — otherwise a rate-limited owner just sees
      // "wrong password" and keeps making it worse.
      fail(e?.status === 429 ? t("too_many_attempts") : e?.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="os" data-theme={theme}>
      <style>{css}</style>
      <div className="wallpaper" />
      <div className="login">
        <div className="login-clock">
          <div className="d">{now.toLocaleDateString(lang === "tr" ? "tr-TR" : "en-US", { weekday: "long", month: "long", day: "numeric" })}</div>
          <div className="t">{now.toLocaleTimeString(lang === "tr" ? "tr-TR" : "en-US", { hour: "2-digit", minute: "2-digit", hour12: false })}</div>
        </div>
        <div className={`login-card${err ? " shake" : ""}`}>
          <div className="login-av">{user.charAt(0).toUpperCase()}</div>
          <div className="login-user">{user}</div>
          <div className="login-pwd">
            <input type="password" placeholder={t("enter_password")} value={pwd} autoFocus disabled={busy}
              onChange={(e) => setPwd(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submit()} />
            <button className="login-go" onClick={submit} disabled={busy} aria-label={t("unlock")}>
              {busy ? <span className="spinner" style={{ margin: 0, borderTopColor: "currentColor" }} />
                : <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h9.5M8.5 3.8L12.7 8l-4.2 4.2" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" /></svg>}
            </button>
          </div>
          <div className={msg || err ? "login-err" : "login-hint"}>
            {msg || (err ? t("password_required") : t("appName_subtitle"))}
          </div>
          <InstallAppButton className="login-install" />
        </div>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   Desktop (window manager)
   ════════════════════════════════════════════════════════════════════════ */
function Desktop({ theme, setTheme, user, onLogout }) {
  const { t, lang } = useLanguage();
  const bp = useResponsive();
  const isMobile = bp === "phone" || bp === "tablet";
  const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
  const vh = typeof window !== "undefined" ? window.innerHeight : 800;

  const [fs, setFs] = useState(initFS);
  const [loading, setLoading] = useState(() => new Set());
  const [toast, setToast] = useState(null);
  // Mirror of `fs` for callbacks that must read the latest cache without
  // taking a dependency on it (and re-creating every child handler).
  const fsRef = useRef(fs);
  useEffect(() => { fsRef.current = fs; }, [fs]);
  const [drive, setDrive] = useState({ enabled: false, connected: false });

  const notify = useCallback((message, kind = "info") => {
    setToast({ message, kind, id: Date.now() });
  }, []);

  // Someone opened a protected share link: say so, so it can be approved on
  // the Sharing page. Polling is enough for a one-owner system.
  const seenRequests = useRef(null);
  useEffect(() => {
    let alive = true;
    const check = () => api.shareRequests().then(({ requests }) => {
      if (!alive) return;
      const pending = requests.filter((r) => r.status === "pending").map((r) => r.id);
      const known = seenRequests.current;
      if (known && pending.some((id) => !known.has(id))) notify(t("share_pending"));
      seenRequests.current = new Set([...(known || []), ...pending]);
    }).catch(() => { /* not fatal: the Sharing page shows the same list */ });
    check();
    const id = setInterval(check, 15000);
    return () => { alive = false; clearInterval(id); };
  }, [notify, t]);

  // A 401 anywhere means the session expired — drop straight to the lock
  // screen instead of letting the desktop rot into a wall of failed requests.
  const handleError = useCallback((err) => {
    if (err?.status === 401) { onLogout(); return; }
    notify(err?.message || String(err), "error");
  }, [notify, onLogout]);

  /** Hydrate one directory from the server and merge it into the cache. */
  const loadDir = useCallback(async (path) => {
    setLoading((s) => new Set(s).add(path));
    try {
      const { dirNode, nodes } = await api.listDir(path, lang);
      setFs((prev) => {
        const next = { ...prev };
        // Drop cache entries for children that no longer exist server-side,
        // so a delete made from another device disappears here too.
        const stale = (prev[path]?.children || []).filter((c) => !dirNode.children.includes(c));
        stale.forEach((name) => {
          const p = joinPath(path, name);
          Object.keys(next).forEach((k) => { if (k === p || k.startsWith(p + "/")) delete next[k]; });
        });
        Object.entries(nodes).forEach(([p, node]) => {
          const old = prev[p];
          // Keep an already-loaded subdirectory's children; the parent listing
          // does not know them and would blank the folder out.
          next[p] = node.type === "dir" && old?.loaded
            ? { ...node, children: old.children, loaded: true }
            : { ...(old || {}), ...node };
        });
        next[path] = dirNode;
        return next;
      });
    } catch (err) {
      handleError(err);
    } finally {
      setLoading((s) => { const n = new Set(s); n.delete(path); return n; });
    }
  }, [lang, handleError]);

  // Drive availability decides whether the mount appears in the sidebar and
  // on the desktop at all.
  const refreshDrive = useCallback(async () => {
    try { setDrive(await api.driveStatus()); } catch { /* Drive is optional */ }
  }, []);

  useEffect(() => { loadDir("/"); refreshDrive(); }, [loadDir, refreshDrive]);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), toast.kind === "error" ? 6000 : 3200);
    return () => clearTimeout(id);
  }, [toast]);

  const doLogout = useCallback(async () => {
    // Clear the cookie server-side too; dropping only the client state would
    // leave a live session behind on a shared device.
    try { await api.logout(); } catch { /* logging out locally regardless */ }
    onLogout();
  }, [onLogout]);

  const connectDrive = useCallback(async () => {
    try {
      const ok = await api.driveConnect();
      await refreshDrive();
      await loadDir("/");
      notify(ok ? t("drive_connected") : t("drive_cancelled"), ok ? "info" : "error");
    } catch (err) { handleError(err); }
  }, [refreshDrive, loadDir, notify, t, handleError]);

  const disconnectDrive = useCallback(async () => {
    try {
      await api.driveDisconnect();
      await refreshDrive();
      await loadDir("/");
      notify(t("drive_disconnected"));
    } catch (err) { handleError(err); }
  }, [refreshDrive, loadDir, notify, t, handleError]);
  const [windows, setWindows] = useState(() => {
    const route = new URLSearchParams(window.location.hash.slice(1));
    const incident = route.get("incident");
    const validIncident = incident && /^[a-f0-9]{32}$/.test(incident);
    if (route.has("incident-journal") || validIncident) {
      const w = isMobile ? vw : Math.min(vw, 1000), h = isMobile ? vh - MENUBAR_H : 620;
      return [{ id: 1, kind: "iacon", initialJournal: true, initialIncident: validIncident ? incident : null, x: Math.round((vw - w) / 2),
        y: isMobile ? MENUBAR_H : 72, w, h, z: 10, minimized: false, maximized: isMobile }];
    }
    const w = 880, h = 560;
    return [{ id: 1, kind: "finder", initPath: "/", x: Math.round((vw - w) / 2), y: 72, w, h, z: 10, minimized: false, maximized: false }];
  });
  const [activeId, setActiveId] = useState(1);
  const [spotlight, setSpotlight] = useState(false);
  const [bouncing, setBouncing] = useState(null);
  const zRef = useRef(10);
  const idRef = useRef(2);

  // Desktop icons — draggable, snap to a Windows-style grid on drop
  const [deskIcons, setDeskIcons] = useState(() => [
    { id: "iacon", label: "Library", path: "/Documents/Library", iacon: true, ...gridPos(0, 5) },

    { id: "reserve", label: "Reserve", path: "/", drive: true, ...gridPos(0, 0) },
    { id: "documents", label: "Documents", path: "/Documents", ...gridPos(0, 1) },
    { id: "media", label: "Media", path: "/Media", ...gridPos(0, 2) },
    { id: "projects", label: "Projects", path: "/Projects", ...gridPos(0, 3) },
    { id: "transfers", label: "Transfers", path: "/Transfers", ...gridPos(0, 4) },
  ]);
  const [deskSel, setDeskSel] = useState(null);
  const [deskDrag, setDeskDrag] = useState(null);

  // The Drive icon appears and disappears with the connection rather than
  // sitting there dead when Drive is not linked.
  useEffect(() => {
    setDeskIcons((ds) => {
      const has = ds.some((d) => d.id === "gdrive");
      if (drive.connected && !has) {
        return [...ds, { id: "gdrive", label: "Google Drive", path: DRIVE_MOUNT, gdrive: true, ...gridPos(0, ds.length) }];
      }
      if (!drive.connected && has) return ds.filter((d) => d.id !== "gdrive");
      return ds;
    });
  }, [drive.connected]);

  const snapToGrid = (id, fx, fy) => setDeskIcons((ds) => {
    let { col, row } = gridCell(fx, fy);
    const lvw = window.innerWidth, lvh = window.innerHeight;
    const maxCol = Math.max(0, Math.floor((lvw - DGRID.ox - 84) / DGRID.cw));
    const maxRow = Math.max(0, Math.floor((lvh - DGRID.oy - 70) / DGRID.ch));
    col = Math.min(col, maxCol); row = Math.min(row, maxRow);
    const taken = new Set(ds.filter((d) => d.id !== id).map((d) => { const c = gridCell(d.x, d.y); return c.col + ":" + c.row; }));
    let guard = 0;
    while (taken.has(col + ":" + row) && guard < 300) { row++; if (row > maxRow) { row = 0; col++; } guard++; }
    return ds.map((d) => (d.id === id ? { ...d, ...gridPos(col, row) } : d));
  });

  const dragDesk = (id) => (e) => {
    if (isMobile) return;
    if (e.button !== 0) return;
    e.stopPropagation();
    setDeskSel(id);
    setDeskDrag(id);
    const start = deskIcons.find((d) => d.id === id);
    if (!start) return;
    const sx = e.clientX, sy = e.clientY, ox = start.x, oy = start.y;
    let last = { x: ox, y: oy };
    const lvw = window.innerWidth, lvh = window.innerHeight;
    const move = (ev) => {
      last = { x: Math.max(0, Math.min(lvw - 84, ox + (ev.clientX - sx))), y: Math.max(MENUBAR_H + 4, Math.min(lvh - 96, oy + (ev.clientY - sy))) };
      setDeskIcons((ds) => ds.map((d) => (d.id === id ? { ...d, ...last } : d)));
    };
    const up = () => {
      document.removeEventListener("mousemove", move);
      document.removeEventListener("touchmove", move);
      document.removeEventListener("mouseup", up);
      document.removeEventListener("touchend", up);
      setDeskDrag(null);
      snapToGrid(id, last.x, last.y);
    };
    document.addEventListener("mousemove", move); document.addEventListener("mouseup", up);
    document.addEventListener("touchmove", move); document.addEventListener("touchend", up);
  };

  const focus = useCallback((id) => {
    zRef.current += 1;
    setWindows((ws) => ws.map((w) => (w.id === id ? { ...w, z: zRef.current, minimized: false } : w)));
    setActiveId(id);
  }, []);

  const bounce = (app) => { setBouncing(app); setTimeout(() => setBouncing(null), 700); };

  const openFinder = useCallback((initPath = "/") => {
    const n = windows.filter((w) => w.kind === "finder").length;
    const w = isMobile ? vw : 980, h = isMobile ? (vh - MENUBAR_H) : 600;
    const id = idRef.current++;
    zRef.current += 1;
    setWindows((ws) => [...ws, {
      id, kind: initPath === "/Documents/Library" ? "iacon" : "finder", initPath,
      x: isMobile ? 0 : Math.round((vw - w) / 2) + n * 28,
      y: isMobile ? MENUBAR_H : 72 + n * 28,
      w, h,
      z: zRef.current, minimized: false, maximized: isMobile,
    }]);
    setActiveId(id);
    bounce("finder");
  }, [windows, vw, vh, isMobile, bounce]);

  const openAbout = () => {
    const open = windows.find((w) => w.kind === "about");
    if (open) return focus(open.id);
    const w = isMobile ? vw : Math.min(1000, vw - 40), h = isMobile ? vh - MENUBAR_H : Math.min(660, vh - MENUBAR_H - 110);
    const id = idRef.current++;
    zRef.current += 1;
    setWindows((ws) => [...ws, {
      id, kind: "about", x: Math.round((vw - w) / 2), y: isMobile ? MENUBAR_H : MENUBAR_H + 18, w, h,
      z: zRef.current, minimized: false, maximized: isMobile,
    }]);
    setActiveId(id);
  };

  // Dock Finder icon: focus the front Finder if visible, restore one if all are
  // minimized, else open a fresh window.
  const dockFinder = () => {
    const fw = windows.filter((w) => w.kind === "finder");
    const visible = fw.filter((w) => !w.minimized);
    if (visible.length) return focus(visible.reduce((a, b) => (a.z > b.z ? a : b)).id);
    if (fw.length) return focus(fw[fw.length - 1].id);
    openFinder("/");
  };

  /** Pull a text file's bytes into the cache the first time it is opened. */
  const loadText = useCallback(async (path) => {
    setFs((prev) => (prev[path] ? { ...prev, [path]: { ...prev[path], loadingText: true } } : prev));
    try {
      const node = fsRef.current[path];
      const text = await api.readText(path, node?.bytes);
      setFs((prev) => (prev[path]
        ? { ...prev, [path]: { ...prev[path], content: text, loadingText: false } }
        : prev));
    } catch (err) {
      setFs((prev) => (prev[path] ? { ...prev, [path]: { ...prev[path], loadingText: false } } : prev));
      handleError(err);
    }
  }, [handleError]);

  const openText = useCallback((path) => {
    if (fsRef.current[path]?.content == null) loadText(path);
    const existing = windows.find((w) => w.kind === "textedit" && w.path === path);
    if (existing) { focus(existing.id); return; }
    const n = windows.filter((w) => w.kind === "textedit").length;
    const w = isMobile ? vw : 560, h = isMobile ? (vh - MENUBAR_H) : 460;
    const id = idRef.current++;
    zRef.current += 1;
    setWindows((ws) => [...ws, {
      id, kind: "textedit", path,
      x: isMobile ? 0 : Math.round((vw - w) / 2) + 40 + n * 26,
      y: isMobile ? MENUBAR_H : 110 + n * 26,
      w, h,
      z: zRef.current, minimized: false, maximized: isMobile,
    }]);
    setActiveId(id);
    bounce("textedit");
  }, [windows, vw, vh, isMobile, focus, loadText, bounce]);

  const closeWin = (id) => {
    setWindows((ws) => ws.filter((w) => w.id !== id));
    setActiveId((cur) => {
      if (cur !== id) return cur;
      const rest = windows.filter((w) => w.id !== id);
      return rest.length ? rest.reduce((a, b) => (a.z > b.z ? a : b)).id : null;
    });
  };
  const minimize = (id) => { setWindows((ws) => ws.map((w) => (w.id === id ? { ...w, minimized: true } : w))); setActiveId(null); };
  const change = (id, patch) => setWindows((ws) => ws.map((w) => (w.id === id ? { ...w, ...patch } : w)));
  const zoom = (id) => setWindows((ws) => ws.map((w) => {
    if (w.id !== id) return w;
    if (w.maximized) return { ...w, ...w.prev, maximized: false };
    return { ...w, prev: { x: w.x, y: w.y, w: w.w, h: w.h }, x: 0, y: MENUBAR_H, w: vw, h: vh - MENUBAR_H, maximized: true };
  }));

  const running = useMemo(() => {
    const s = new Set();
    if (windows.some((w) => w.kind === "finder")) s.add("finder");
    if (windows.some((w) => w.kind === "iacon")) s.add("iacon");
    if (windows.some((w) => w.kind === "textedit")) s.add("textedit");
    return s;
  }, [windows]);

  const minimized = useMemo(() => windows.filter((w) => w.minimized).map((w) => ({
    id: w.id, kind: w.kind, title: w.kind === "iacon" ? t("iacon") : w.kind === "about" ? t("about_reserve") : w.kind === "finder" ? t("dock_finder") : baseName(w.path || "Untitled"),
  })), [windows, t]);

  // global shortcuts
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.code === "Space") { e.preventDefault(); setSpotlight((v) => !v); }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "n" && document.activeElement?.tagName !== "INPUT") { e.preventDefault(); openFinder("/"); }
      if (e.key === "Escape" && spotlight) setSpotlight(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [spotlight, openFinder]);

  const spotOpen = (path, node) => { if (node.type === "dir") openFinder(path); else if (TEXT_EXTS.includes((node.ext || "").toLowerCase())) openText(path); };

  return (
    <div className="os" data-theme={theme}>
      <style>{css}</style>
      <IconDefs />
      <div className="wallpaper" onMouseDown={() => setDeskSel(null)} onTouchStart={() => setDeskSel(null)} />

      <MenuBar user={user} theme={theme}
        onToggleTheme={() => setTheme(theme === "dark" ? "light" : "dark")}
        onLogout={doLogout} onNewFinder={() => openFinder("/")}
        drive={drive} onConnectDrive={connectDrive} onDisconnectDrive={disconnectDrive}
        onAbout={openAbout}
        onSpotlight={() => setSpotlight(true)} />

      {!isMobile && deskIcons.map((d) => (
        <div key={d.id} className={`desk-ic${deskSel === d.id ? " sel" : ""}${deskDrag === d.id ? " drag" : ""}`} style={{ left: d.x, top: d.y }}
          onMouseDown={dragDesk(d.id)} onDoubleClick={() => openFinder(d.path)}>
          <div className="pic">{d.gdrive ? <DriveGlyph s={52} /> : d.drive ? <DriveIcon s={56} /> : d.iacon ? <IaconIcon s={56} /> : <FolderIcon s={60} />}</div>
          <div className="lbl">{d.gdrive ? t("google_drive") : t(d.id)}</div>
        </div>
      ))}

      {toast && <div className={`toast ${toast.kind}`}>{toast.message}</div>}

      {windows.map((w) => w.kind === "iacon" ? (
        <WindowShell key={w.id} win={w} active={activeId === w.id} compact title={t("iacon")}
          onFocus={() => focus(w.id)} onClose={() => closeWin(w.id)} onMinimize={() => minimize(w.id)}
          onZoom={() => zoom(w.id)} onChange={(p) => change(w.id, p)}>
          <HallOfRecords lang={lang} onError={handleError} notify={notify}
            initialJournal={w.initialJournal} initialIncident={w.initialIncident} />
        </WindowShell>
      ) : w.kind === "about" ? (
        <WindowShell key={w.id} win={w} active={activeId === w.id} compact title={t("about_reserve")}
          onFocus={() => focus(w.id)} onClose={() => closeWin(w.id)} onMinimize={() => minimize(w.id)}
          onZoom={() => zoom(w.id)} onChange={(p) => change(w.id, p)}>
          <AboutHisar lang={lang} user={user} />
        </WindowShell>
      ) : w.kind === "finder" ? (
        <FinderWindow key={w.id} win={w} active={activeId === w.id} fs={fs}
          loading={loading} loadDir={loadDir} notify={notify} onError={handleError}
          drive={drive} onLoadText={loadText}
          onFocus={() => focus(w.id)} onClose={() => closeWin(w.id)} onMinimize={() => minimize(w.id)}
          onZoom={() => zoom(w.id)} onChange={(p) => change(w.id, p)}
          onOpenText={openText} onNewFinder={openFinder} />
      ) : (
        <TextEditWindow key={w.id} win={w} active={activeId === w.id} fs={fs}
          onFocus={() => focus(w.id)} onClose={() => closeWin(w.id)} onMinimize={() => minimize(w.id)}
          onZoom={() => zoom(w.id)} onChange={(p) => change(w.id, p)} />
      ))}

      <Dock running={running} bouncing={bouncing} minimized={minimized}
        onOpenFinder={dockFinder} onOpenIacon={() => openFinder("/Documents/Library")} onRestore={focus}
        onToggleTheme={() => setTheme(theme === "dark" ? "light" : "dark")} />

      {spotlight && <Spotlight fs={fs} onClose={() => setSpotlight(false)} onOpen={spotOpen} />}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   Root
   ════════════════════════════════════════════════════════════════════════ */
export default function App() {
  const [theme, setTheme] = useState("dark");
  const [user, setUser] = useState(null);
  const [lang, setLang] = useState(() => {
    try { return localStorage.getItem("hisar-language") === "tr" ? "tr" : "en"; }
    catch { return "en"; }
  });
  useEffect(() => { try { localStorage.setItem("hisar-language", lang); } catch { /* storage may be disabled */ } }, [lang]);
  const [booted, setBooted] = useState(false);
  const [USERNAME, setUsername] = useState("ahmet");

  // Resume an existing session cookie instead of re-prompting on every reload.
  // When there is no session, the owner's name still has to come from the
  // server: the lock screen submits it as the username, and a stale hardcoded
  // fallback would fail the comparison for any owner not called "ahmet".
  useEffect(() => {
    api.me()
      .then((who) => { setUsername(who.user); setUser(who.user); })
      .catch(() =>
        api.owner()
          .then((who) => setUsername(who.user))
          .catch(() => { /* server unreachable — the fallback name will do */ })
      )
      .finally(() => setBooted(true));
  }, []);

  const t = useCallback((key) => {
    return TRANSLATIONS[lang]?.[key] || TRANSLATIONS["en"]?.[key] || key;
  }, [lang]);

  const value = useMemo(() => ({ lang, setLang, t }), [lang, t]);

  // Keep the install listener active while checking the session.
  return (
    <LanguageContext.Provider value={value}>
      <InstallAppProvider t={t}>
        {!booted ? (
          <div className="os" data-theme={theme}>
            <style>{css}</style>
            <div className="wallpaper" />
          </div>
        ) : user ? (
          <Desktop theme={theme} setTheme={setTheme} user={user} onLogout={() => setUser(null)} />
        ) : (
          <Login theme={theme} user={USERNAME} onLogin={() => setUser(USERNAME)} />
        )}
      </InstallAppProvider>
    </LanguageContext.Provider>
  );
}
