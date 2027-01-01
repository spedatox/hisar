import { useState, useEffect, useRef, useCallback, useMemo, createContext, useContext } from "react";
import * as api from "./api.js";
import HallOfRecords from "./HallOfRecords.jsx";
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
    about_reserve: "About This Reserve",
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
    dock_terminal: "Terminal",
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
    about_reserve: "Bu Rezerv Hakkında",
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
    dock_terminal: "Terminal",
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

// ── Web fonts (SF Pro substitutes for non-Apple platforms) ──────────────────
(() => {
  if (typeof document === "undefined") return;
  if (document.getElementById("hisar-fonts")) return;
  const l = document.createElement("link");
  l.id = "hisar-fonts";
  l.rel = "stylesheet";
  l.href =
    "https://fonts.googleapis.com/css2?family=Rajdhani:wght@300;400;500;600;700&family=Share+Tech+Mono&display=swap";
  document.head.appendChild(l);
})();

const MENUBAR_H = 28;
const TEXT_EXTS = ["txt", "md", "py", "json", "js", "csv", "log", "yml", "yaml", "sh", "ts", "jsx"];

// Desktop icon grid (Windows-style snap-to-grid), anchored top-left
const DGRID = { ox: 22, oy: MENUBAR_H + 16, cw: 92, ch: 98 };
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
  txt: { label: "TXT", color: "#8E8E93" },
  md: { label: "MD", color: "#5E5CE6" },
  py: { label: "PY", color: "#4B8BBE" },
  js: { label: "JS", color: "#E6B800" },
  jsx: { label: "JSX", color: "#61DAFB" },
  ts: { label: "TS", color: "#3178C6" },
  json: { label: "JSON", color: "#FF9F0A" },
  csv: { label: "CSV", color: "#34C759" },
  png: { label: "PNG", color: "#BF5AF2", kind: "image" },
  jpg: { label: "JPG", color: "#BF5AF2", kind: "image" },
  jpeg: { label: "JPG", color: "#BF5AF2", kind: "image" },
  gif: { label: "GIF", color: "#BF5AF2", kind: "image" },
  svg: { label: "SVG", color: "#FF9500", kind: "image" },
  mp4: { label: "MP4", color: "#FF375F", kind: "video" },
  mov: { label: "MOV", color: "#FF375F", kind: "video" },
  pdf: { label: "PDF", color: "#FF453A" },
  zip: { label: "ZIP", color: "#A2845E" },
  default: { label: "DOC", color: "#8E8E93" },
};
const extMeta = (ext) => EXT_META[(ext || "").toLowerCase()] || EXT_META.default;

// ── Path helpers ────────────────────────────────────────────────────────────
const joinPath = (base, name) => (base === "/" ? `/${name}` : `${base}/${name}`);
const baseName = (p) => p.split("/").pop();

/* ════════════════════════════════════════════════════════════════════════
   ICONS — hand-built SVGs (no emoji) for a native feel
   ════════════════════════════════════════════════════════════════════════ */

// Arc-reactor system indicator (JARVIS signature) — replaces the Apple mark
const ArcReactor = ({ s = 15 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden>
    <circle cx="12" cy="12" r="10.2" fill="none" stroke="currentColor" strokeWidth="1.1" opacity=".35" />
    <circle cx="12" cy="12" r="6.6" fill="none" stroke="currentColor" strokeWidth="1.1" opacity=".65" />
    <g stroke="currentColor" strokeWidth="1" opacity=".55">
      <line x1="12" y1="2" x2="12" y2="5.4" /><line x1="12" y1="18.6" x2="12" y2="22" />
      <line x1="2" y1="12" x2="5.4" y2="12" /><line x1="18.6" y1="12" x2="22" y2="12" />
    </g>
    <circle cx="12" cy="12" r="3.1" fill="currentColor" />
  </svg>
);

// Stark tech folder icon — fluid glass tabbed folder with corrected aspect ratio
const FolderIcon = ({ s = 30 }) => (
  <svg width={s} height={Math.round(s * 52 / 64)} viewBox="0 0 64 52" aria-hidden style={{ display: "block" }}>
    {/* Folder back tab (open path at bottom to avoid overlapping wireframe stroke inside the glass body) */}
    <path d="M6 17V10a3 3 0 0 1 3-3h12l4 4h32a3 3 0 0 1 3 3v3" fill="rgba(54,171,202,0.08)" stroke="var(--dock-gly)" strokeWidth="1.2" opacity="0.75" />
    {/* Folder front body */}
    <rect x="4" y="17" width="56" height="30" rx="6" fill="rgba(54,171,202,0.12)" stroke="var(--dock-gly)" strokeWidth="1.2" />
    {/* specular reflection glaze */}
    <path d="M4 23a6 6 0 0 1 6-6h44a6 6 0 0 1 6 6v2H4z" fill="#fff" opacity="0.06" />
    {/* tech detail lines */}
    <line x1="16" y1="28" x2="48" y2="28" stroke="var(--dock-gly)" strokeWidth="1" opacity="0.35" />
    <line x1="16" y1="34" x2="38" y2="34" stroke="var(--dock-gly)" strokeWidth="1" opacity="0.35" />
    {/* activity node */}
    <circle cx="48" cy="34" r="2.4" fill="var(--amber-bright)" />
  </svg>
);

// Reserve drive (storage) — glass slab with cyan platter + amber activity light

const IaconIcon = ({ s = 56 }) => (
  <span aria-hidden="true" style={{ display: "block", width: s, height: s,
    background: "var(--cyan-bright, #83dff3)",
    mask: 'url("/optimus.svg") center / contain no-repeat',
    WebkitMask: 'url("/optimus.svg") center / contain no-repeat' }} />
);

const DriveIcon = ({ s = 56 }) => (
  <svg width={s} height={s} viewBox="0 0 64 56" aria-hidden style={{ display: "block" }}>
    <rect x="5" y="8" width="54" height="40" rx="8" fill="rgba(54,171,202,0.14)" stroke="rgba(150,205,245,0.42)" strokeWidth="1.2" />
    <path d="M5 16a8 8 0 0 1 8-8h38a8 8 0 0 1 8 8z" fill="#fff" opacity=".07" />
    <circle cx="28" cy="28" r="12" fill="none" stroke="#8fdcef" strokeWidth="2.4" />
    <circle cx="28" cy="28" r="3.2" fill="#8fdcef" />
    <circle cx="48" cy="40" r="2.4" fill="#f2b75c" />
  </svg>
);

// Generic document: white sheet, folded corner, colored ext label
const DocIcon = ({ ext, s = 30 }) => {
  const m = extMeta(ext);
  return (
    <svg width={s} height={s} viewBox="0 0 52 64" aria-hidden style={{ display: "block" }}>
      <path d="M8 2h26l12 12v44a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V6a4 4 0 0 1 4-4z" fill="#E7F0F4" stroke="rgba(120,180,205,.55)" strokeWidth="1" />
      <path d="M34 2l12 12H38a4 4 0 0 1-4-4z" fill="#CDDEE6" />
      {m.kind === "image" ? (
        <>
          <rect x="11" y="24" width="30" height="20" rx="2" fill={m.color} opacity=".16" />
          <circle cx="18" cy="31" r="3" fill={m.color} />
          <path d="M13 44l8-9 6 6 5-5 6 8z" fill={m.color} opacity=".7" />
        </>
      ) : m.kind === "video" ? (
        <>
          <rect x="11" y="24" width="30" height="20" rx="3" fill={m.color} opacity=".16" />
          <path d="M23 30l9 5-9 5z" fill={m.color} />
        </>
      ) : (
        <g stroke="#A6C5D2" strokeWidth="2" strokeLinecap="round">
          <line x1="12" y1="28" x2="40" y2="28" />
          <line x1="12" y1="34" x2="40" y2="34" />
          <line x1="12" y1="40" x2="32" y2="40" />
        </g>
      )}
      <rect x="2" y="46" width="34" height="13" rx="3" fill={m.color} />
      <text x="19" y="55.5" textAnchor="middle" fontSize="9" fontWeight="700" fill="#fff" fontFamily="Albert Sans, sans-serif">{m.label}</text>
    </svg>
  );
};

const ItemIcon = ({ node, s }) =>
  node?.type === "dir" ? <FolderIcon s={s} /> : <DocIcon ext={node?.ext} s={s} />;

// Dock app icons — fluid-glass tiles with cyan line glyphs
const GLY = "var(--dock-gly)";
const Tile = () => (
  <>
    <rect x="3" y="3" width="58" height="58" rx="15" fill="rgba(54,171,202,0.10)" stroke="rgba(150,205,245,0.32)" strokeWidth="1" />
    <path d="M3 18a15 15 0 0 1 15-15h28a15 15 0 0 1 15 15z" fill="#fff" opacity=".06" />
  </>
);
const IcFinder = () => (
  <svg viewBox="0 0 64 64" width="100%" height="100%">
    <Tile />
    <g fill="none" stroke={GLY} strokeWidth="3" strokeLinejoin="round">
      <rect x="17" y="15" width="30" height="9.5" rx="3" />
      <rect x="17" y="27.5" width="30" height="9.5" rx="3" />
      <rect x="17" y="40" width="30" height="9.5" rx="3" />
    </g>
    <g fill={GLY}><circle cx="23" cy="19.7" r="1.7" /><circle cx="23" cy="32.2" r="1.7" /><circle cx="23" cy="44.7" r="1.7" /></g>
  </svg>
);
const IcIacon = () => (
  <svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true">
    <Tile />
    <g transform="translate(11 11) scale(.42)" fill={GLY}><path d="M34.10 12.27L66.36 12.27C65.25 13.23 50.16 23.79 50.00 23.79C49.96 23.79 34.49 12.86 34.09 12.28L34.10 12.27ZM19.25 7.57C19.68 9.41 20.22 11.48 20.79 13.30C21.79 16.54 21.21 15.72 23.88 17.49C26.84 19.44 29.60 21.40 32.55 23.36C34.28 24.52 49.64 35.15 50.00 35.15C50.33 35.15 75.86 17.82 78.48 16.06C78.48 13.91 80.00 10.10 80.00 7.72C80.00 6.69 69.74 3.70 68.00 3.36C65.58 2.90 63.62 2.48 61.12 2.06C59.90 1.85 58.66 1.71 57.54 1.55C57.20 1.49 53.66 1.21 53.64 1.21L49.85 1.21C44.23 1.21 38.21 2.34 33.48 3.33C29.57 4.14 22.21 6.01 19.25 7.57L19.25 7.57ZM88.03 27.89L88.03 30.30L65.33 45.19L65.31 42.88L88.03 27.88L88.03 27.89ZM90.68 16.86L90.76 19.24L68.05 34.11L68.02 31.81L90.68 16.86ZM82.12 7.41L80.47 17.29L61.84 29.25L58.50 51.42L79.95 46.91L93.82 36.19L100.00 5.91L99.39 5.86L82.12 7.41ZM11.97 28.18L34.68 43.06L34.88 44.39L34.85 45.46C34.25 45.30 24.67 38.77 23.34 37.88C22.10 37.05 11.97 30.80 11.97 30.15L11.97 28.18ZM9.40 17.12L32.07 32.06L32.12 34.39L9.40 19.39L9.40 17.12ZM41.67 51.67L38.34 29.54C36.40 28.53 33.81 26.68 31.88 25.39C29.83 24.03 27.52 22.47 25.41 21.26C24.34 20.65 23.22 19.87 22.18 19.18C21.10 18.46 19.76 18.11 19.49 16.58C19.18 14.96 19.01 13.72 18.76 12.00C18.55 10.65 17.99 8.93 17.88 7.59L0.00 6.06C0.20 8.44 1.51 12.53 1.94 15.03C2.39 17.73 3.01 21.62 3.73 24.15C4.43 26.57 5.21 30.68 5.61 33.19C5.91 35.08 5.85 36.12 7.15 37.10C8.22 37.89 9.16 38.64 10.25 39.46C12.33 41.03 14.36 42.60 16.39 44.22C19.46 46.65 19.08 46.96 23.65 47.87C26.64 48.46 29.59 49.17 32.64 49.79C35.26 50.32 39.28 51.47 41.67 51.67ZM29.41 58.50L29.36 67.28L29.58 92.84L36.37 98.49C36.88 96.28 41.52 86.12 41.52 85.32L41.52 84.55L58.48 84.55C58.48 85.59 62.97 96.94 63.64 98.34L63.74 98.46L70.42 92.73L70.61 62.43L70.61 58.50L58.48 53.35L58.48 76.83L41.52 76.83L41.49 53.27L29.41 58.51L29.41 58.50ZM43.59 51.04L43.49 74.55L56.66 74.55L56.62 50.00L59.24 31.37C58.00 31.65 50.31 37.27 50.00 37.27C48.85 37.27 42.56 31.76 40.99 31.38L43.59 51.05L43.59 51.04ZM91.44 40.92L91.30 40.82L79.78 49.00L79.85 52.89L72.60 57.62L72.39 91.37L72.43 91.82L88.62 78.49L91.44 40.92ZM18.07 83.75C19.61 85.15 21.37 86.37 22.84 87.77C23.96 88.82 26.35 90.86 27.58 91.67L27.39 67.28L27.42 57.27L20.22 52.64L20.15 48.94C20.15 48.40 9.83 41.24 8.64 40.61C8.64 42.28 8.78 43.31 8.93 44.71C9.06 45.90 8.95 47.79 9.15 48.88C9.60 51.31 9.41 54.54 9.71 57.12C10.00 59.59 9.95 62.80 10.34 65.28C10.62 67.07 11.05 71.32 11.07 73.18C11.08 74.17 11.10 76.45 11.24 77.40C11.42 78.61 12.45 79.02 13.30 79.74C14.86 81.06 16.59 82.40 18.06 83.75L18.07 83.75ZM37.98 98.77L62.27 98.79L62.15 98.39L62.03 97.99L61.91 97.60L61.79 97.20L61.66 96.80L61.53 96.41L61.39 96.02L61.26 95.62L61.12 95.23L60.97 94.84L60.83 94.45L60.68 94.06L60.52 93.68L60.37 93.29L60.21 92.91L60.04 92.52C59.65 91.69 58.18 86.52 57.58 86.52L42.92 86.54L37.98 98.77Z" /></g>
  </svg>
);
const IcTerminal = () => (
  <svg viewBox="0 0 64 64" width="100%" height="100%">
    <Tile />
    <polyline points="19,25 28,33 19,41" fill="none" stroke={GLY} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="31" y="39" width="15" height="3.4" rx="1.7" fill={GLY} />
  </svg>
);
const IcTextEdit = () => (
  <svg viewBox="0 0 64 64" width="100%" height="100%">
    <Tile />
    <g stroke={GLY} strokeWidth="3" strokeLinecap="round">
      <line x1="20" y1="22" x2="44" y2="22" /><line x1="20" y1="30" x2="44" y2="30" />
      <line x1="20" y1="38" x2="44" y2="38" /><line x1="20" y1="46" x2="36" y2="46" />
    </g>
  </svg>
);
const IcSettings = () => (
  <svg viewBox="0 0 64 64" width="100%" height="100%">
    <Tile />
    <circle cx="32" cy="32" r="14" fill="none" stroke={GLY} strokeWidth="3.2" strokeDasharray="3 6.2" />
    <circle cx="32" cy="32" r="6" fill="none" stroke={GLY} strokeWidth="3.2" />
  </svg>
);
const IcTrash = ({ full }) => (
  <svg viewBox="0 0 64 64" width="100%" height="100%">
    <path d="M19 22h26l-2.6 32a4 4 0 0 1-4 3.7H25.6a4 4 0 0 1-4-3.7z" fill="none" stroke={GLY} strokeWidth="3" strokeLinejoin="round" />
    <line x1="14" y1="20" x2="50" y2="20" stroke={GLY} strokeWidth="3" strokeLinecap="round" />
    <path d="M26 13h12" stroke={GLY} strokeWidth="3" strokeLinecap="round" fill="none" />
    <g stroke={GLY} strokeWidth="2" opacity=".7"><line x1="28" y1="30" x2="29" y2="51" /><line x1="36" y1="30" x2="35" y2="51" /></g>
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

.os{
  --font:'Rajdhani',-apple-system,'Segoe UI',sans-serif;
  --mono:'Share Tech Mono',ui-monospace,Menlo,monospace;
  --accent:#36abca;
  font-family:var(--font);
  -webkit-font-smoothing:antialiased;
  position:fixed;
  inset:env(safe-area-inset-top, 0px) env(safe-area-inset-right, 0px)
    env(safe-area-inset-bottom, 0px) env(safe-area-inset-left, 0px);
  overflow:hidden;
}
/* SPEDA Mark VI — fluid-glass FUI. Liquid glass = whisper-white fill + deep
   frost + lit cyan rim + specular catch. Cyan accent; amber = folders /
   selection / timestamps. No grids, brackets, ticks or scanlines. */
.os[data-theme="dark"]{
  --accent:#36abca; --accent-bright:#5fcce6; --amber:#d99c44; --amber-bright:#f2b75c;
  --txt:#cadbe2; --txt2:#7a96a1; --txt3:#46626d;
  --sep:rgba(95,165,188,.14); --sep2:rgba(150,205,245,.24);
  --mat:rgba(190,215,235,.05); --mat-bar:rgba(10,16,26,.34); --mat-side:rgba(6,11,19,.32);
  --ctl:rgba(95,165,188,.08); --ctl-h:rgba(95,165,188,.16);
  --sheet:#e7f0f4;
  --shadow:inset 0 1px 0 0 rgba(255,255,255,.22),inset 0 -1px 0 0 rgba(255,255,255,.06),0 18px 50px rgba(0,0,0,.5);
  --menu:rgba(11,21,29,.5); --selrow:rgba(95,165,188,.06);
  --dock-gly:#8fdcef;
  --mb-brand-color:var(--accent-bright);
}
.os[data-theme="light"]{
  --accent:#1f7e99; --accent-bright:#36abca; --amber:#b9802f; --amber-bright:#d99c44;
  --txt:rgba(8,28,36,.9); --txt2:rgba(8,28,36,.68); --txt3:rgba(8,28,36,.45);
  --sep:rgba(40,90,110,.24); --sep2:rgba(40,110,140,.36);
  --mat:rgba(226,240,245,.7); --mat-bar:rgba(220,238,245,.82); --mat-side:rgba(214,232,238,.6);
  --ctl:rgba(40,90,110,.10); --ctl-h:rgba(40,90,110,.18);
  --sheet:#fff;
  --shadow:inset 0 1px 0 0 rgba(255,255,255,.7),inset 0 -1px 0 0 rgba(255,255,255,.3),0 18px 50px rgba(20,40,60,.22);
  --menu:rgba(230,242,246,.85); --selrow:rgba(40,90,110,.08);
  --dock-gly:var(--accent);
  --mb-brand-color:var(--accent);
  --desk-lbl-txt:var(--txt);
  --desk-lbl-bg:rgba(226,240,245,.75);
  --desk-lbl-border:.5px solid rgba(40,90,110,.2);
  --desk-lbl-bf:blur(8px);
  --desk-lbl-sel-txt:#fff;
}

/* ── Wallpaper — sleeping-system void: drifting petrol/teal pools, no grids ── */
.wallpaper{position:absolute;inset:0;z-index:0;overflow:hidden;}
.os[data-theme="dark"] .wallpaper{background:linear-gradient(160deg,#03070a 0%,#060d14 38%,#08131d 62%,#040a10 100%);}
.os[data-theme="light"] .wallpaper{background:linear-gradient(160deg,#dde9ef 0%,#e9f1f5 40%,#dae8ee 70%,#e6eef2 100%);}
.wallpaper::before{content:'';position:absolute;inset:-40%;pointer-events:none;
  animation:hbDrift 18s ease-in-out infinite alternate;will-change:transform;}
.os[data-theme="dark"] .wallpaper::before{
  background:
    radial-gradient(ellipse 42% 36% at 28% 26%,rgba(30,86,112,.5),transparent 62%),
    radial-gradient(ellipse 38% 34% at 74% 72%,rgba(18,58,80,.44),transparent 60%),
    radial-gradient(ellipse 26% 24% at 56% 42%,rgba(36,105,128,.22),transparent 65%);}
.os[data-theme="light"] .wallpaper::before{
  background:
    radial-gradient(ellipse 42% 36% at 28% 26%,rgba(120,185,210,.45),transparent 62%),
    radial-gradient(ellipse 38% 34% at 74% 72%,rgba(150,205,225,.4),transparent 60%),
    radial-gradient(ellipse 26% 24% at 56% 42%,rgba(180,150,90,.18),transparent 65%);}
@keyframes hbDrift{from{transform:translate3d(-2.5%,-2%,0) scale(1);}to{transform:translate3d(2.5%,2.5%,0) scale(1.07);}}
.wallpaper::after{content:'';position:absolute;inset:0;opacity:.04;
  background:url("data:image/svg+xml,%3Csvg viewBox='0 0 160 160' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");}

/* ── Menubar ── */
.menubar{position:absolute;top:0;left:0;right:0;height:${MENUBAR_H}px;z-index:9000;
  display:flex;align-items:center;gap:2px;padding:0 10px;color:var(--txt);
  background:var(--mat-bar);backdrop-filter:blur(24px) saturate(180%);-webkit-backdrop-filter:blur(24px) saturate(180%);
  border-bottom:.5px solid var(--sep);font-size:13px;}
.mb-brand{font:inherit;font-weight:700;font-size:14px;letter-spacing:.16em;padding:3px 11px 3px 12px;border:0;border-radius:5px;background:none;cursor:pointer;
  color:var(--mb-brand-color);text-shadow:0 0 12px color-mix(in srgb,var(--mb-brand-color) 60%,transparent);}
.mb-brand:hover,.mb-brand.open{background:var(--ctl-h);}
.mb-item{padding:3px 9px;border-radius:5px;cursor:default;white-space:nowrap;line-height:1;font-weight:500;letter-spacing:.04em;}
.mb-item.bold{font-weight:700;}
.mb-item:hover,.mb-item.open{background:var(--accent);color:#fff;}
.mb-right{margin-left:auto;display:flex;align-items:center;gap:3px;}
.mb-tray{display:flex;align-items:center;justify-content:center;padding:3px 6px;border-radius:5px;cursor:default;color:var(--txt2);}
.mb-tray:hover{background:var(--ctl-h);color:var(--txt);}
.mb-tray.arc{color:var(--accent-bright);filter:drop-shadow(0 0 4px color-mix(in srgb,var(--accent) 70%,transparent));animation:arcPulse 3.2s ease-in-out infinite;}
@keyframes arcPulse{0%,100%{opacity:.82;}50%{opacity:1;}}
.mb-clock{font-family:var(--mono);font-size:12px;padding:3px 6px;white-space:nowrap;letter-spacing:.06em;color:var(--txt);}

/* ── Dropdown menus ── */
.menu{position:absolute;top:${MENUBAR_H - 1}px;z-index:9500;min-width:200px;padding:5px;
  background:var(--menu);backdrop-filter:blur(40px) saturate(180%);-webkit-backdrop-filter:blur(40px) saturate(180%);
  border:.5px solid var(--sep2);border-radius:10px;box-shadow:var(--shadow);
  animation:menuIn .11s ease;color:var(--txt);font-size:13px;}
@keyframes menuIn{from{opacity:0;transform:translateY(-4px) scale(.99);}to{opacity:1;transform:none;}}
.menu-row{display:flex;align-items:center;justify-content:space-between;gap:24px;padding:5px 9px;border-radius:6px;cursor:default;}
.menu-install{width:100%;min-height:34px;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer;}
.menu-row:hover{background:var(--accent);color:#fff;}
.menu-row.disabled{opacity:.38;}
.menu-row.disabled:hover{background:transparent;color:var(--txt);}
.menu-key{font-size:12px;opacity:.7;}
.menu-sep{height:.5px;background:var(--sep);margin:5px 8px;}

/* ── Windows ── */
.win{position:absolute;display:flex;flex-direction:column;border-radius:11px;overflow:hidden;
  background:var(--mat);backdrop-filter:blur(50px) saturate(180%);-webkit-backdrop-filter:blur(50px) saturate(180%);
  border:.5px solid var(--sep2);box-shadow:var(--shadow);color:var(--txt);
  transition:box-shadow .2s,transform .26s cubic-bezier(.3,1.2,.5,1),opacity .26s;}
.win{animation:winOpen .26s cubic-bezier(.3,1.2,.5,1);}
@keyframes winOpen{from{opacity:0;transform:scale(.95);}to{opacity:1;transform:scale(1);}}
.win:not(.active){box-shadow:0 18px 48px rgba(0,0,0,.35);}
.win.min{transform:scale(.18) translateY(60vh);opacity:0;pointer-events:none;}
.win-bar{height:48px;display:flex;align-items:center;gap:12px;padding:0 0 0 14px;flex-shrink:0;
  border-bottom:.5px solid var(--sep);cursor:default;user-select:none;}
.win-bar.compact{height:38px;}
.win-title{flex:1;text-align:left;font-size:13px;font-weight:600;color:var(--txt2);}

/* Windows Window Controls */
.win-ctrls{display:flex;align-self:stretch;height:100%;margin-left:auto;}
.win-btn{width:46px;height:100%;display:flex;align-items:center;justify-content:center;
  background:transparent;border:none;color:var(--txt2);cursor:pointer;transition:background .1s,color .1s;}
.win-btn:hover{background:var(--ctl-h);color:var(--txt);}
.win-btn.close:hover{background:#e81123!important;color:#fff!important;}
.win-btn svg{width:10px;height:10px;display:block;}

.win-body{flex:1;display:flex;overflow:hidden;}

/* resize handles */
.rsz{position:absolute;z-index:5;}
.rsz-n{top:-3px;left:8px;right:8px;height:6px;cursor:ns-resize;}
.rsz-s{bottom:-3px;left:8px;right:8px;height:6px;cursor:ns-resize;}
.rsz-e{right:-3px;top:8px;bottom:8px;width:6px;cursor:ew-resize;}
.rsz-w{left:-3px;top:8px;bottom:8px;width:6px;cursor:ew-resize;}
.rsz-ne{top:-4px;right:-4px;width:12px;height:12px;cursor:nesw-resize;}
.rsz-nw{top:-4px;left:-4px;width:12px;height:12px;cursor:nwse-resize;}
.rsz-se{bottom:-4px;right:-4px;width:12px;height:12px;cursor:nwse-resize;}
.rsz-sw{bottom:-4px;left:-4px;width:12px;height:12px;cursor:nesw-resize;}

/* ── Finder toolbar ── */
.tb{flex:1;display:flex;align-items:center;gap:7px;min-width:0;}
.tb-btn{height:26px;min-width:28px;padding:0 7px;display:flex;align-items:center;justify-content:center;gap:5px;
  background:transparent;border:none;border-radius:6px;color:var(--txt2);cursor:pointer;font-family:var(--font);font-size:12.5px;}
.tb-btn:hover{background:var(--ctl-h);color:var(--txt);}
.tb-btn:disabled{opacity:.3;cursor:default;background:transparent;}
.segmented{display:flex;background:var(--ctl);border-radius:7px;padding:2px;gap:2px;}
.seg{width:30px;height:22px;display:flex;align-items:center;justify-content:center;border:none;background:transparent;border-radius:5px;color:var(--txt2);cursor:pointer;}
.seg.on{background:var(--ctl-h);color:var(--txt);box-shadow:0 1px 2px rgba(0,0,0,.15);}
.crumbs{flex:1;display:flex;align-items:center;gap:2px;min-width:0;overflow:hidden;}
.crumb{font-size:13px;font-weight:500;color:var(--txt);padding:2px 6px;border-radius:5px;border:none;background:transparent;cursor:pointer;font-family:var(--font);white-space:nowrap;max-width:160px;overflow:hidden;text-overflow:ellipsis;}
.crumb:hover{background:var(--ctl-h);}
.crumb.cur{color:var(--txt2);}
.crumb-sep{color:var(--txt3);font-size:11px;flex-shrink:0;}
.search-wrap{display:flex;align-items:center;gap:6px;height:26px;padding:0 8px;border-radius:7px;background:var(--ctl);
  width:34px;transition:width .25s ease;color:var(--txt2);overflow:hidden;}
.search-wrap.open,.search-wrap:focus-within{width:170px;}
.search-wrap input{flex:1;background:transparent;border:none;outline:none;color:var(--txt);font-family:var(--font);font-size:12.5px;min-width:0;}
.search-wrap input::placeholder{color:var(--txt3);}

/* ── Sidebar ── */
.sidebar{width:178px;flex-shrink:0;background:var(--mat-side);border-right:.5px solid var(--sep);
  padding:10px 0;overflow-y:auto;}
.side-head{font-size:11px;font-weight:600;color:var(--txt3);padding:6px 16px 4px;letter-spacing:.2px;}
.side-item{display:flex;align-items:center;gap:9px;padding:5px 10px 5px 18px;font-size:13px;color:var(--txt);cursor:pointer;
  border-radius:7px;margin:1px 8px;}
.side-item:hover{background:var(--ctl-h);}
.side-item.on{background:var(--accent);color:#fff;}
.side-item .gl{color:var(--accent);display:flex;flex-shrink:0;}
.side-item.on .gl{color:#fff;}
.side-tag{width:11px;height:11px;border-radius:50%;flex-shrink:0;}

/* ── File area ── */
.area{flex:1;overflow-y:auto;padding:14px;position:relative;}
.area::-webkit-scrollbar{width:9px;}
.area::-webkit-scrollbar-thumb{background:transparent;border-radius:5px;}
.area:hover::-webkit-scrollbar-thumb{background:var(--ctl-h);}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:10px;align-content:start;}
.fitem{display:flex;flex-direction:column;align-items:center;gap:7px;padding:10px 6px 8px;border-radius:9px;cursor:default;text-align:center;}
.fitem .ic{filter:drop-shadow(0 3px 5px rgba(0,0,0,.22));transition:transform .1s;}
.fitem:hover{background:var(--ctl);}
.fitem.sel{background:color-mix(in srgb,var(--amber) 24%,transparent);}
.fname{font-size:12px;line-height:1.25;color:var(--txt);max-width:88px;word-break:break-word;padding:1px 5px;border-radius:4px;}
.fitem.sel .fname{background:var(--amber);color:#1b1206;}

.list{display:flex;flex-direction:column;}
.lhead{display:flex;align-items:center;gap:10px;padding:4px 10px;font-size:11px;color:var(--txt3);border-bottom:.5px solid var(--sep);font-weight:600;position:sticky;top:-14px;}
.lrow{display:flex;align-items:center;gap:10px;padding:5px 10px;border-radius:6px;cursor:default;font-size:13px;}
.lrow:hover{background:var(--ctl);}
.lrow.sel{background:var(--amber);color:#1b1206;}
.lrow .lname{flex:1;display:flex;align-items:center;gap:9px;min-width:0;}
.lrow .lname span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.lrow .lmeta{font-family:var(--mono);font-size:11px;color:var(--txt3);flex-shrink:0;width:74px;text-align:right;}
.lrow.sel .lmeta{color:rgba(27,18,6,.72);}
.empty{text-align:center;margin-top:64px;color:var(--txt3);font-size:13px;}

/* ── Info pane ── */
.info{width:218px;flex-shrink:0;background:var(--mat-side);border-left:.5px solid var(--sep);padding:18px 16px;overflow-y:auto;display:flex;flex-direction:column;gap:12px;}
.info-ic{display:flex;justify-content:center;margin-bottom:2px;filter:drop-shadow(0 5px 10px rgba(0,0,0,.28));}
.info-name{text-align:center;font-size:14px;font-weight:600;word-break:break-word;}
.info-row{display:flex;justify-content:space-between;gap:12px;font-size:12px;}
.info-k{color:var(--txt3);}
.info-v{color:var(--txt2);text-align:right;}
.info-sep{height:.5px;background:var(--sep);}
.info-pre{font-family:var(--mono);font-size:11px;line-height:1.55;color:var(--txt2);background:var(--ctl);border-radius:8px;padding:10px;white-space:pre-wrap;word-break:break-word;max-height:200px;overflow-y:auto;}

/* ── Status bar ── */
.statusbar{height:24px;flex-shrink:0;border-top:.5px solid var(--sep);display:flex;align-items:center;justify-content:center;gap:14px;font-size:11px;color:var(--txt3);background:var(--mat-side);}

/* ── Drop overlay & rubber band ── */
.drop{position:absolute;inset:8px;border:2px dashed var(--accent);border-radius:12px;
  background:color-mix(in srgb,var(--accent) 10%,transparent);display:flex;align-items:center;justify-content:center;
  z-index:60;pointer-events:none;color:var(--accent);font-size:16px;font-weight:600;animation:menuIn .15s ease;}
.band{position:fixed;z-index:8000;border:1px solid var(--accent);background:color-mix(in srgb,var(--accent) 18%,transparent);pointer-events:none;border-radius:2px;}

/* ── Context menu ── */
.ctx{position:fixed;z-index:9700;min-width:184px;padding:5px;background:var(--menu);
  backdrop-filter:blur(40px) saturate(180%);-webkit-backdrop-filter:blur(40px) saturate(180%);
  border:.5px solid var(--sep2);border-radius:10px;box-shadow:var(--shadow);color:var(--txt);font-size:13px;animation:menuIn .1s ease;}
.ctx-row{display:flex;align-items:center;justify-content:space-between;gap:24px;padding:5px 9px;border-radius:6px;cursor:default;}
.ctx-row:hover{background:var(--accent);color:#fff;}
.ctx-row.danger{color:#ff453a;}
.ctx-row.danger:hover{background:#ff453a;color:#fff;}
.ctx-row.disabled{opacity:.4;}
.ctx-row.disabled:hover{background:transparent;color:var(--txt);}
.ctx-sep{height:.5px;background:var(--sep);margin:5px 8px;}

/* ── Dialog ── */
.dialog-bg{position:fixed;inset:0;z-index:9800;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.35);backdrop-filter:blur(3px);}
.dialog{width:330px;padding:22px;border-radius:14px;background:var(--mat);backdrop-filter:blur(50px) saturate(180%);-webkit-backdrop-filter:blur(50px) saturate(180%);border:.5px solid var(--sep2);box-shadow:var(--shadow);color:var(--txt);animation:winOpen .18s ease;}
.dialog h3{font-size:14px;font-weight:600;margin-bottom:4px;}
.dialog p{font-size:12px;color:var(--txt2);margin-bottom:14px;}
.dialog input{width:100%;padding:8px 11px;border-radius:8px;border:1px solid var(--sep2);background:var(--sheet);color:#111;font-family:var(--font);font-size:13px;outline:none;}
.os[data-theme="dark"] .dialog input{background:rgba(255,255,255,.07);color:var(--txt);}
.dialog input:focus{border-color:var(--accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 25%,transparent);}
.dialog-actions{display:flex;justify-content:flex-end;gap:9px;margin-top:18px;}
.btn{padding:7px 16px;border-radius:8px;font-family:var(--font);font-size:13px;font-weight:500;cursor:pointer;border:none;}
.btn.sec{background:var(--ctl);color:var(--txt);}
.btn.sec:hover{background:var(--ctl-h);}
.btn.pri{background:var(--accent);color:#fff;}
.btn.pri:hover{filter:brightness(1.08);}

/* ── Quick Look ── */
.ql-bg{position:fixed;inset:0;z-index:9600;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.4);backdrop-filter:blur(6px);animation:menuIn .15s ease;}
.ql{width:min(560px,72vw);max-height:78vh;border-radius:14px;overflow:hidden;background:var(--mat);backdrop-filter:blur(50px) saturate(180%);-webkit-backdrop-filter:blur(50px) saturate(180%);border:.5px solid var(--sep2);box-shadow:var(--shadow);display:flex;flex-direction:column;animation:winOpen .2s cubic-bezier(.3,1.2,.5,1);}
.ql-bar{height:42px;display:flex;align-items:center;padding:0 0 0 14px;border-bottom:.5px solid var(--sep);}
.ql-bar .t{flex:1;text-align:left;font-size:13px;font-weight:600;color:var(--txt2);}
.ql-body{padding:26px;overflow:auto;color:var(--txt);}
.ql-pre{font-family:var(--mono);font-size:13px;line-height:1.6;white-space:pre-wrap;word-break:break-word;}
.ql-blank{display:flex;flex-direction:column;align-items:center;gap:14px;padding:30px;color:var(--txt2);}

/* ── Dock ── */
.dock-wrap{position:absolute;bottom:8px;left:0;right:0;z-index:8500;display:flex;justify-content:center;pointer-events:none;}
.dock{display:flex;align-items:flex-end;gap:6px;padding:7px 9px;pointer-events:auto;
  background:var(--mat);backdrop-filter:blur(40px) saturate(180%);-webkit-backdrop-filter:blur(40px) saturate(180%);
  border:.5px solid var(--sep2);border-radius:20px;box-shadow:0 14px 40px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.10);}
.dock-item{position:relative;display:flex;flex-direction:column;align-items:center;cursor:pointer;transition:transform .14s cubic-bezier(.3,1.2,.5,1);transform-origin:bottom center;will-change:transform;}
.dock-ic{width:54px;height:54px;}
.dock-ic svg{filter:drop-shadow(0 0 5px rgba(95,204,230,.40));}
.dock-item.mini .dock-ic{width:44px;height:44px;}
.dock-dot{width:4px;height:4px;border-radius:50%;background:var(--txt2);margin-top:3px;opacity:0;}
.dock-item.run .dock-dot{opacity:1;}
.dock-tip{position:absolute;bottom:100%;margin-bottom:10px;padding:4px 10px;border-radius:7px;font-size:12px;white-space:nowrap;
  background:var(--menu);backdrop-filter:blur(20px);border:.5px solid var(--sep2);box-shadow:var(--shadow);color:var(--txt);
  opacity:0;transform:translateY(4px);transition:opacity .12s,transform .12s;pointer-events:none;}
.dock-item:hover .dock-tip{opacity:1;transform:translateY(0);}
.dock-sep{width:.5px;height:42px;background:var(--sep2);margin:0 5px;align-self:center;}
@keyframes bounce{0%,100%{transform:translateY(0);}40%{transform:translateY(-22px);}70%{transform:translateY(-6px);}}
.dock-item.bounce{animation:bounce .7s ease;}

/* ── Desktop icons ── */
.desk-ic{position:absolute;width:84px;display:flex;flex-direction:column;align-items:center;gap:6px;padding:8px 6px;border-radius:10px;cursor:grab;user-select:none;transition:left .18s cubic-bezier(.3,1,.5,1),top .18s cubic-bezier(.3,1,.5,1);}
.desk-ic:active{cursor:grabbing;}
.desk-ic.drag{transition:none;z-index:10;}
.desk-ic:hover{background:rgba(150,205,245,.10);}
.desk-ic.sel{background:color-mix(in srgb,var(--accent) 22%,transparent);}
.desk-ic svg{filter:drop-shadow(0 5px 10px rgba(0,0,0,.45));}
.desk-ic .lbl{font-size:12px;color:var(--desk-lbl-txt, #eaf6fa);text-align:center;line-height:1.3;max-width:84px;word-break:break-word;background:var(--desk-lbl-bg, rgba(4,10,16,.42));padding:1px 7px;border-radius:6px;border:var(--desk-lbl-border, none);backdrop-filter:var(--desk-lbl-bf, none);}
.desk-ic.sel .lbl{background:var(--accent);color:var(--desk-lbl-sel-txt, #04141a);}

/* ── Spotlight ── */
.spot-bg{position:absolute;inset:0;z-index:9900;display:flex;flex-direction:column;align-items:center;padding-top:18vh;background:rgba(0,0,0,.06);}
.spot{width:min(620px,86vw);border-radius:16px;overflow:hidden;background:var(--menu);
  backdrop-filter:blur(50px) saturate(180%);-webkit-backdrop-filter:blur(50px) saturate(180%);
  border:.5px solid var(--sep2);box-shadow:0 40px 100px rgba(0,0,0,.5);animation:spotIn .18s cubic-bezier(.3,1.1,.5,1);}
@keyframes spotIn{from{opacity:0;transform:translateY(-12px) scale(.97);}to{opacity:1;transform:none;}}
.spot-input{display:flex;align-items:center;gap:14px;padding:16px 20px;}
.spot-input .gl{color:var(--txt3);display:flex;}
.spot-input input{flex:1;background:transparent;border:none;outline:none;color:var(--txt);font-family:var(--font);font-size:22px;font-weight:300;}
.spot-input input::placeholder{color:var(--txt3);}
.spot-res{border-top:.5px solid var(--sep);max-height:46vh;overflow-y:auto;padding:6px;}
.spot-row{display:flex;align-items:center;gap:12px;padding:8px 12px;border-radius:9px;cursor:pointer;color:var(--txt);}
.spot-row.on{background:var(--accent);color:#fff;}
.spot-row .sp-meta{margin-left:auto;font-size:11px;font-family:var(--mono);opacity:.6;}
.spot-empty{padding:18px;text-align:center;color:var(--txt3);font-size:13px;}

/* ── Login ── */
.login{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;z-index:10;animation:fadeIn .5s ease;}
@keyframes fadeIn{from{opacity:0;}to{opacity:1;}}
.login-clock{position:absolute;top:14vh;text-align:center;color:#fff;text-shadow:0 2px 12px rgba(0,0,0,.4);}
.login-clock .d{font-size:19px;font-weight:500;opacity:.92;letter-spacing:.3px;}
.login-clock .t{font-size:88px;font-weight:600;line-height:1;letter-spacing:-2px;margin-top:2px;}
.login-card{display:flex;flex-direction:column;align-items:center;gap:14px;animation:fadeUp .6s ease both;}
@keyframes fadeUp{from{opacity:0;transform:translateY(16px);}to{opacity:1;transform:none;}}
.login-av{width:88px;height:88px;border-radius:50%;display:flex;align-items:center;justify-content:center;
  background:linear-gradient(150deg,#5fcce6,#1d5d70);color:#04141a;font-size:34px;font-weight:700;letter-spacing:.08em;
  box-shadow:0 10px 30px rgba(0,0,0,.4),inset 0 1px 0 rgba(255,255,255,.3);}
.login-user{color:#fff;font-size:20px;font-weight:500;text-shadow:0 1px 8px rgba(0,0,0,.5);}
.login-pwd{display:flex;align-items:center;gap:8px;width:230px;padding:8px 8px 8px 16px;border-radius:20px;
  background:rgba(255,255,255,.22);backdrop-filter:blur(14px);border:.5px solid rgba(255,255,255,.3);}
.login-pwd input{flex:1;background:transparent;border:none;outline:none;color:#fff;font-family:var(--font);font-size:14px;}
.login-pwd input::placeholder{color:rgba(255,255,255,.7);}
.login-go{width:30px;height:30px;border-radius:50%;border:none;background:rgba(255,255,255,.85);color:#222;cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:15px;flex-shrink:0;}
.login-go:hover{background:#fff;}
.login-hint{color:rgba(255,255,255,.7);font-size:12px;height:16px;}
.login-err{color:#ff6b6b;font-size:12px;height:16px;font-family:var(--mono);}
.login-brand{position:absolute;bottom:6vh;display:flex;flex-direction:column;align-items:center;gap:3px;padding:0 16px;text-align:center;color:#fff;}
.login-brand .n{font-size:15px;font-weight:600;letter-spacing:.5px;text-shadow:0 1px 8px rgba(0,0,0,.5);}
.login-brand .s{font-size:11px;font-family:var(--mono);letter-spacing:2px;text-transform:uppercase;opacity:.65;}
.login-install{min-height:44px;margin-top:8px;padding:0 15px;border:1px solid #8dd9eb80;border-radius:10px;
  color:#e5f8ff;background:#101d2a;font:600 13px var(--font);cursor:pointer;}
.login-install:hover{background:#1b3546;}
.login-install:focus-visible,.menu-install:focus-visible,.mb-brand:focus-visible{outline:2px solid var(--accent-bright);outline-offset:2px;}
.shake{animation:shake .35s;}
@keyframes shake{0%,100%{transform:translateX(0);}20%,60%{transform:translateX(-7px);}40%,80%{transform:translateX(7px);}}

/* ── Backend-era chrome: transfer progress, async state, notifications ── */
.spinner{display:inline-block;width:13px;height:13px;margin-right:8px;vertical-align:-2px;
  border:1.5px solid var(--accent);border-right-color:transparent;border-radius:50%;
  animation:spin .7s linear infinite;}
@keyframes spin{to{transform:rotate(360deg);}}

/* Upload progress sits above the status bar — a file-transfer system that
   gives no feedback on a multi-GB upload is not usable over a phone link. */
.xfer{display:flex;flex-direction:column;gap:5px;padding:8px 14px 9px;
  border-top:.5px solid var(--sep);background:var(--mat-side);}
.xfer-top{display:flex;align-items:center;gap:10px;font-size:11px;color:var(--txt2);}
.xfer-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--txt);}
.xfer-pct{font-family:var(--mono);color:var(--amber-bright);white-space:nowrap;}
.xfer-cancel{background:none;border:none;color:var(--txt3);cursor:pointer;font-size:18px;
  line-height:1;padding:4px 6px;min-width:32px;min-height:32px;}
.xfer-cancel:hover{color:#ff6b6b;}
.xfer-track{height:3px;border-radius:2px;background:var(--sep);overflow:hidden;}
.xfer-fill{height:100%;border-radius:2px;background:linear-gradient(90deg,var(--accent),var(--amber-bright));
  transition:width .18s ease-out;}

.toast{position:fixed;left:50%;transform:translateX(-50%);bottom:96px;z-index:9800;
  max-width:min(560px,86vw);padding:10px 18px;border-radius:11px;font-size:13px;
  border:.5px solid var(--sep2);background:var(--mat);color:var(--txt);
  backdrop-filter:blur(22px) saturate(160%);box-shadow:0 10px 34px rgba(0,0,0,.42);
  animation:toast-in .22s ease-out;}
.toast.error{border-color:rgba(255,107,107,.5);color:#ff9b9b;}
@keyframes toast-in{from{opacity:0;transform:translate(-50%,10px);}to{opacity:1;transform:translate(-50%,0);}}

.ql-img{max-width:100%;max-height:100%;object-fit:contain;border-radius:6px;}
.ql-frame{width:100%;height:100%;border:none;border-radius:6px;background:#fff;}

/* ══════════════════════════════════════════════════════════════════════════
   RESPONSIVE — tablet (≤1024px) and phone (≤640px)
   ──────────────────────────────────────────────────────────────────────────
   The desktop metaphor adapts rather than being replaced. Windows go
   full-width, the sidebar and info panel become overlay drawers, the dock
   shrinks, and the menu bar condenses. Touch is the primary input on mobile
   so tap targets are enlarged.
   ════════════════════════════════════════════════════════════════════════ */

/* ── Shared utility: hide-on-mobile ── */
@media (max-width:640px){.hide-on-mobile{display:none!important;}}

/* ── Tablet (≤1024px) ── */
@media (max-width:1024px){
  /* Menubar — tighter spacing, smaller clock */
  .menubar{font-size:12px;padding:0 6px;gap:1px;}
  .mb-brand{font-size:12px;padding:2px 7px;letter-spacing:.08em;}
  .mb-item{padding:2px 6px;font-size:11px;}
  .mb-clock{font-size:10px;padding:2px 4px;}
  .mb-tray{padding:2px 4px;}

  /* Windows — full-width, stacked */
  .win{left:0!important;top:28px!important;width:100%!important;height:calc(100% - 28px)!important;
    border-radius:0;border-left:none;border-right:none;}
  .win.min{transform:scale(.18) translateY(60vh);opacity:0;pointer-events:none;}
  .win-bar{height:44px;padding:0 0 0 10px;gap:8px;}
  .win-bar.compact{height:34px;}
  .win-btn{width:42px;}

  /* Hide resize handles on mobile — windows are always full-width */
  .rsz{display:none;}

  /* Sidebar becomes overlay drawer */
  .sidebar{position:absolute;top:44px;bottom:24px;left:0;z-index:50;width:220px;
    box-shadow:4px 0 30px rgba(0,0,0,.5);}
  .sidebar:not(.open){display:none;}

  /* Info panel slides up as a bottom sheet */
  .info{position:absolute;bottom:24px;right:0;z-index:50;width:100%;max-height:220px;
    flex-direction:row;flex-wrap:wrap;gap:8px;padding:12px 16px;
    border-left:none;border-top:.5px solid var(--sep);border-radius:14px 14px 0 0;
    box-shadow:0 -6px 28px rgba(0,0,0,.35);}
  .info:not(.open){display:none;}
  .info-ic{display:none;}
  .info-name{width:100%;text-align:left;font-size:13px;}
  .info-row{width:100%;}
  .info-pre{max-height:100px;}

  /* Finder toolbar — wrap */
  .tb{flex-wrap:wrap;gap:4px;}
  .crumbs{order:10;flex-basis:100%;}
  .search-wrap.open,.search-wrap:focus-within{width:120px;}

  /* Grid — fewer columns */
  .grid{grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:6px;}
  .fitem{padding:8px 4px 6px;gap:4px;}
  .fname{font-size:11px;max-width:72px;}

  /* Dock — smaller, bottom-anchored */
  .dock-wrap{bottom:4px;}
  .dock{gap:3px;padding:5px 7px;border-radius:18px;}
  .dock-ic{width:42px;height:42px;}
  .dock-item.mini .dock-ic{width:34px;height:34px;}
  .dock-dot{width:3px;height:3px;margin-top:2px;}
  .dock-sep{height:32px;margin:0 3px;}
  /* Kill magnification on tablet — it chugs */
  .dock-item{transform:none!important;}

  /* Desktop icons — use a tighter grid */
  .desk-ic{width:72px;gap:3px;padding:5px 4px;}
  .desk-ic .lbl{font-size:10px;max-width:64px;padding:1px 5px;}

  /* Spotlight */
  .spot{width:92vw;}
  .spot-input input{font-size:18px;}

  /* Login */
  .login-clock .t{font-size:60px;}
  .login-clock .d{font-size:16px;}
}

/* ── Phone (≤640px) ── */
@media (max-width:640px){
  /* Menubar — hide non-essential items */
  .menubar{gap:0;padding:0 4px;justify-content:flex-start;}
  .menubar .mb-item:nth-child(n+3){display:none;} /* hide File/Edit/View/Go */
  .mb-brand{font-size:11px;padding:2px 6px;}
  .mb-clock{font-size:9px;padding:1px 3px;}
  .mb-tray{padding:1px 3px;}
  /* Keep language toggle */
  .mb-item.lang-toggle{display:inline!important;}
  /* Right-side clock moves to the right with flex */
  .mb-right{margin-left:auto;gap:1px;}

  /* Windows — same full-width, but title bar shorter */
  .win-bar{height:40px;}
  .win-bar.compact{height:30px;}
  .win-btn{width:38px;}
  .win-title{font-size:11px;}

  /* Sidebar narrower overlay */
  .sidebar{top:40px;bottom:0;width:200px;}

  /* Info panel slimmer */
  .info{bottom:0;max-height:180px;padding:10px 14px;gap:6px;}

  /* Toolbar — icons only where possible */
  .tb{gap:3px;}
  .tb-btn{padding:0 5px;min-width:26px;height:24px;font-size:11px;}
  .seg{width:26px;height:20px;}
  .crumbs{font-size:11px;}
  .crumb{font-size:11px;max-width:100px;}

  /* File grid — more columns for phone portrait, smaller items */
  .grid{grid-template-columns:repeat(auto-fill,minmax(76px,1fr));gap:4px;}
  .fitem{padding:6px 2px 4px;gap:3px;border-radius:7px;}
  .fitem .ic svg{transform:scale(.85);transform-origin:center;}
  .fname{font-size:10px;max-width:64px;}

  /* List view — compact */
  .lrow{padding:4px 8px;font-size:11px;gap:6px;}
  .lhead{padding:3px 8px;font-size:10px;}
  .lrow .lmeta{font-size:10px;width:50px;}

  /* Context menu — larger tap targets */
  .ctx{min-width:160px;}
  .ctx-row{padding:7px 10px;font-size:12px;}

  /* Dialog — full-width modal */
  .dialog{width:92vw;padding:18px;}
  .dialog h3{font-size:13px;}
  .dialog p{font-size:11px;}

  /* Quick Look — full screen on phone */
  .ql{width:96vw;max-height:85vh;border-radius:12px;}
  .ql-body{padding:18px;}
  .ql-bar{height:38px;}

  /* Dock — bottom bar style */
  .dock-wrap{bottom:2px;}
  .dock{gap:2px;padding:4px 5px;border-radius:14px;}
  .dock-ic{width:36px;height:36px;}
  .dock-item.mini .dock-ic{width:28px;height:28px;}
  .dock-sep{height:24px;margin:0 2px;}
  /* Hide tooltips on mobile — no hover */
  .dock-tip{display:none;}

  /* Desktop icons — possibly hidden or reduced */
  .desk-ic{width:64px;gap:2px;padding:4px 2px;}
  .desk-ic .lbl{font-size:9px;max-width:56px;padding:1px 4px;}

  /* Spotlight — full width */
  .spot{width:96vw;border-radius:12px;}
  .spot-input{padding:12px 16px;gap:10px;}
  .spot-input input{font-size:16px;}
  .spot-bg{padding-top:12vh;}

  /* Login */
  .login-clock{top:10vh;}
  .login-clock .t{font-size:46px;}
  .login-clock .d{font-size:14px;}
  .login-user{font-size:17px;}
  .login-pwd{width:200px;}
  .login-brand{bottom:4vh;}
  .login-brand .n{font-size:13px;}
  .login-brand .s{font-size:10px;}

  /* Toast — narrower */
  .toast{max-width:92vw;bottom:80px;font-size:11px;padding:8px 14px;}

  /* Status bar */
  .statusbar{font-size:10px;gap:8px;height:22px;}
}

/* ── Tall narrow phone (≤400px) extra compactness ── */
@media (max-width:400px){
  .grid{grid-template-columns:repeat(auto-fill,minmax(68px,1fr));gap:3px;}
  .dock-ic{width:32px;height:32px;}
  .dock{gap:1px;padding:3px 4px;border-radius:12px;}
  .mb-brand{font-size:10px;}
  .login-clock .t{font-size:38px;}
}

@media (max-height:530px){
  .login{position:relative;min-height:100%;height:100%;justify-content:safe center;gap:20px;padding:16px;overflow-y:auto;}
  .login-clock,.login-brand{position:static;}
  .login-clock .t{font-size:38px;}
  .login-av{width:54px;height:54px;font-size:24px;}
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
      <div className="menu" style={{ left: 10 }}>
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
    finder: (
      <div className="menu" style={{ left: 56 }}>
        <Row label={t("about_finder")} on={onAbout} />
        <Sep />
        <Row label={t("preferences")} disabled />
        <Sep />
        <Row label={t("empty_trash")} disabled />
      </div>
    ),
    file: (
      <div className="menu" style={{ left: 96 }}>
        <Row label={t("new_finder_window")} k="⌘N" on={onNewFinder} />
        <Row label={t("new_folder")} k="⇧⌘N" disabled />
        <Sep />
        <Row label={t("find")} k="⌘F" on={onSpotlight} />
      </div>
    ),
    view: (
      <div className="menu" style={{ left: 180 }}>
        <Row label={theme === "dark" ? t("light_appearance") : t("dark_appearance")} on={onToggleTheme} />
        <Sep />
        <Row label={t("show_spotlight")} k="⌘Space" on={onSpotlight} />
      </div>
    ),
    lang: (
      <div className="menu" style={{ right: 80, minWidth: 140 }}>
        <Row label="Türkçe (TR)" on={() => setLang("tr")} />
        <Row label="English (EN)" on={() => setLang("en")} />
      </div>
    ),
  };

  const item = (id, label, bold) => (
    <span
      className={`mb-item${bold ? " bold" : ""}${open === id ? " open" : ""}`}
      onMouseDown={(e) => { e.stopPropagation(); setOpen(open === id ? null : id); }}
      onMouseEnter={() => open && setOpen(id)}
    >{label}</span>
  );

  return (
    <div className="menubar" ref={ref}>
      <button type="button" className={`mb-brand${open === "apple" ? " open" : ""}`}
        aria-expanded={open === "apple"}
        onClick={() => setOpen(open === "apple" ? null : "apple")}
        onMouseEnter={() => open && setOpen("apple")}>H.İ.S.A.R.</button>
      {item("file", t("file"))}
      {item("edit", t("edit"))}
      {item("view", t("view"))}
      {item("go", t("go"))}
      {open && menus[open]}

      <div className="mb-right">
        <span className="mb-tray arc" title="System nominal"><ArcReactor /></span>
        <span className="mb-tray" title={t("find")} onMouseDown={(e) => { e.stopPropagation(); onSpotlight(); }}><TopGlyph name="search" /></span>
        <span
          className={`mb-item lang-toggle${open === "lang" ? " open" : ""}`}
          onMouseDown={(e) => { e.stopPropagation(); setOpen(open === "lang" ? null : "lang"); }}
          onMouseEnter={() => open && setOpen("lang")}
          style={{ fontWeight: 600, fontSize: 12, fontFamily: "var(--mono)", cursor: "default", padding: "3px 8px", borderRadius: "5px", textShadow: "none" }}
        >
          {lang.toUpperCase()}
        </span>
        <span className="mb-clock">
          {now.toLocaleDateString(lang === "tr" ? "tr-TR" : "en-US", { weekday: "short", month: "short", day: "numeric" }).toUpperCase()}
          {"  "}
          {now.toLocaleTimeString(lang === "tr" ? "tr-TR" : "en-GB", { hour: "2-digit", minute: "2-digit" })}
        </span>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   Window shell (drag, resize, focus, traffic lights)
   ════════════════════════════════════════════════════════════════════════ */
function WindowShell({ win, active, compact, title, toolbar, onFocus, onClose, onMinimize, onZoom, onChange, children }) {
  const MINW = 460, MINH = 320;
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
      className={`win${active ? " active" : ""}${win.minimized ? " min" : ""}`}
      style={{ left: win.x, top: win.y, width: win.w, height: win.h, zIndex: win.z }}
      onMouseDown={onFocus}
      onTouchStart={onFocus}
    >
      <div className={`win-bar${compact ? " compact" : ""}`} onMouseDown={startDrag} onTouchStart={startDrag} onDoubleClick={onZoom}>
        {compact ? <div className="win-title">{title}</div> : toolbar}
        <div className="win-ctrls no-drag" onMouseDown={(e) => e.stopPropagation()}>
          <button className="win-btn" title="Minimize" onClick={onMinimize}>
            <svg viewBox="0 0 10 10"><line x1="1" y1="9" x2="9" y2="9" stroke="currentColor" strokeWidth="1.2" fill="none" /></svg>
          </button>
          {!isMobile && (
            <button className="win-btn" title={win.maximized ? "Restore" : "Maximize"} onClick={onZoom}>
              {win.maximized ? (
                <svg viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1">
                  <rect x="1.5" y="3.5" width="5" height="5" />
                  <path d="M3.5 3.5V1.5h5v5H6.5" />
                </svg>
              ) : (
                <svg viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.2"><rect x="1.5" y="1.5" width="7" height="7" /></svg>
              )}
            </button>
          )}
          <button className="win-btn close" title="Close" onClick={onClose}>
            <svg viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.2"><path d="M1.5 1.5l7 7M8.5 1.5l-7 7" /></svg>
          </button>
        </div>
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
      <WindowShell win={win} active={active} title="Finder" toolbar={toolbar}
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
                <div className="side-head" style={{ marginTop: 8 }}>{t("tags")}</div>
                {[["#ff5f57", "Red"], ["#febc2e", "Orange"], ["#28c840", "Green"], ["#0a84ff", "Blue"]].map(([c, n]) => (
                  <div key={n} className="side-item"><span className="side-tag" style={{ background: c }} />{t(n.toLowerCase())}</div>
                ))}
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
                      <div className="ic"><ItemIcon node={node} s={52} /></div>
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
                    <button className="win-btn close" style={{ position: "absolute", top: 6, right: 6, width: 28, height: 28, zIndex: 2 }}
                      onClick={() => setShowInfo(false)}>
                      <svg viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.2"><path d="M1.5 1.5l7 7M8.5 1.5l-7 7" /></svg>
                    </button>
                  )}
                  <div className="info-ic"><ItemIcon node={selNode} s={64} /></div>
                  <div className="info-name">{selName}</div>
                  <div className="info-sep" />
                  <div className="info-row"><span className="info-k">{t("kind")}</span><span className="info-v">{selNode.type === "dir" ? t("folder") : `${(selNode.ext || "file").toUpperCase()} ${t("document")}`}</span></div>
                  {selNode.type === "dir" ? (
                    <div className="info-row"><span className="info-k">{t("items")}</span><span className="info-v">{selNode.children.length}</span></div>
                  ) : (
                    <div className="info-row"><span className="info-k">{t("size")}</span><span className="info-v">{selNode.size}</span></div>
                  )}
                  {selNode.modified && <div className="info-row"><span className="info-k">{t("modified")}</span><span className="info-v" style={{ color: "var(--amber-bright)", fontFamily: "var(--mono)" }}>{selNode.modified}</span></div>}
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
            <span style={{ fontFamily: "var(--mono)" }}>
              {isDrivePath(cwd) ? `drive:${cwd.slice(DRIVE_MOUNT.length) || "/"}` : `sandbox:${cwd}`}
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
    <label style={{ display: "flex", gap: 8, alignItems: "flex-start", fontSize: 12, margin: "6px 0", cursor: "pointer" }}>
      <input type="radio" name="share-mode" checked={mode === value} onChange={() => setMode(value)}
        style={{ width: "auto", marginTop: 2 }} />
      <span>{label}</span>
    </label>
  );

  return (
    <div className="dialog-bg" onMouseDown={onClose} onTouchStart={onClose}>
      <div className="dialog" style={{ width: 400, maxWidth: "92vw" }}
        onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()}>
        <h3>{t("share_title").replace("{name}", name)}</h3>
        <p>{t("share_desc")}</p>

        {links === null ? <p>{t("loading")}</p> : links.map((s) => (
          <div key={s.id} style={{ padding: "8px 0", borderTop: ".5px solid var(--sep2)" }}>
            <input readOnly value={s.url} onFocus={(e) => e.target.select()}
              style={{ fontFamily: "var(--mono, monospace)", fontSize: 11 }} />
            <div style={{ display: "flex", gap: 6, alignItems: "center", marginTop: 6, flexWrap: "wrap" }}>
              <select value={s.mode} disabled={busy}
                onChange={(e) => run(() => api.updateShare(s.id, e.target.value))}
                style={{ flex: 1, minWidth: 160, fontSize: 12, padding: "4px 6px", borderRadius: 6,
                         background: "transparent", color: "var(--txt)", border: "1px solid var(--sep2)" }}>
                <option value="protected">{t("share_mode_protected")}</option>
                <option value="public">{t("share_mode_public")}</option>
              </select>
              <button className="btn sec" onClick={() => copy(s.url)}>{t("share_copy")}</button>
              <button className="btn sec" style={{ color: "#ff453a" }} disabled={busy}
                onClick={() => run(async () => { await api.revokeShare(s.id); notify(t("share_revoked")); })}>
                {t("share_revoke")}</button>
            </div>
            <div style={{ fontSize: 11, color: "var(--txt2)", marginTop: 4 }}>{s.downloads} {t("share_downloads")}</div>
          </div>
        ))}

        <div style={{ borderTop: ".5px solid var(--sep2)", paddingTop: 8, marginTop: 4 }}>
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
          <div className="t">{name}</div>
          <div className="win-ctrls no-drag">
            <button className="win-btn close" title="Close" onClick={onClose}>
              <svg viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.2"><path d="M1.5 1.5l7 7M8.5 1.5l-7 7" /></svg>
            </button>
          </div>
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
                  <div style={{ fontSize: 13, fontWeight: 500 }}>{baseName(r.path)}</div>
                  <div style={{ fontSize: 11, opacity: .6, fontFamily: "var(--mono)" }}>{r.path}</div>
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
    { id: "terminal", label: t("dock_terminal"), icon: <IcTerminal />, on: () => {} },
    { id: "textedit", label: t("dock_textedit"), icon: <IcTextEdit />, on: () => {} },
    { id: "settings", label: t("dock_appearance"), icon: <IcSettings />, on: onToggleTheme },
  ];

  // Flat layout: apps · [minimized windows] · trash (separators between groups)
  const entries = [];
  apps.forEach((a) => entries.push({ ...a, run: running.has(a.id) }));
  if (minimized.length) {
    entries.push({ sep: true, id: "sep-min" });
    minimized.forEach((m) => entries.push({
      id: "min-" + m.id, label: m.title, run: true, mini: true,
      icon: m.kind === "iacon" ? <IcIacon /> : m.kind === "finder" ? <IcFinder /> : <IcTextEdit />,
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
            <button className="login-go" onClick={submit} disabled={busy}>{busy ? "…" : "→"}</button>
          </div>
          <div className={msg || err ? "login-err" : "login-hint"}>
            {msg || (err ? t("password_required") : t("touch_id_or_password"))}
          </div>
        </div>
        <div className="login-brand">
          <div className="n">H.İ.S.A.R.</div>
          <div className="s">{t("appName_subtitle")}</div>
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
    const w = isMobile ? vw : 880, h = isMobile ? (vh - MENUBAR_H) : 560;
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
    id: w.id, kind: w.kind, title: w.kind === "iacon" ? t("iacon") : w.kind === "finder" ? t("dock_finder") : baseName(w.path || "Untitled"),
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
      <div className="wallpaper" onMouseDown={() => setDeskSel(null)} onTouchStart={() => setDeskSel(null)} />

      <MenuBar user={user} theme={theme}
        onToggleTheme={() => setTheme(theme === "dark" ? "light" : "dark")}
        onLogout={doLogout} onNewFinder={() => openFinder("/")}
        drive={drive} onConnectDrive={connectDrive} onDisconnectDrive={disconnectDrive}
        onAbout={() => openFinder("/")}
        onSpotlight={() => setSpotlight(true)} />

      {!isMobile && deskIcons.map((d) => (
        <div key={d.id} className={`desk-ic${deskSel === d.id ? " sel" : ""}${deskDrag === d.id ? " drag" : ""}`} style={{ left: d.x, top: d.y }}
          onMouseDown={dragDesk(d.id)} onDoubleClick={() => openFinder(d.path)}>
          {d.gdrive ? <DriveGlyph s={56} /> : d.drive ? <DriveIcon s={56} /> : d.iacon ? <IaconIcon s={56} /> : <FolderIcon s={56} />}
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
