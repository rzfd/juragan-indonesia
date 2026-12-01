// Fase 4 — cangkang UI (DOM) untuk dunia v3: HUD atas (avatar/nama/level/
// XP/kas/energi/jam/cuaca/suhu/notifikasi/pengaturan), rail kiri yang bisa
// collapse, bar bawah (aksi + jeda/1x/2x/4x + audio + fullscreen),
// ringkasan pendapatan harian yang bisa collapse, popover notifikasi &
// pengaturan. Elemen statis dibangun SEKALI; teks berubah lewat update()
// 2 Hz (node bertarget) — tanpa rebuild per frame (spec §Performance).
// Ikon jalur stroke disalin dari peta IC legacy (game.js baris 318) dan
// ikon kas/permata/energi dari I_CASH/I_GEM/I_BOLT (baris 320-322).
import type { SaveState } from '../../ts/types';
import { LOGO_MARK_SVG } from '../brand';
import type { SectionId } from './panels';
import type { HudAlert } from '../../ts/hud';
import { claimableOf } from '../../ts/missions';
import { tutCard, type TutCardView } from '../../ts/tutorial';

/** Ikon stroke (salinan pilihan IC game.js baris 318). */
const IC: Record<string, string> = {
  dunia: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  bisnis: '<path d="M3 9l2-5h14l2 5"/><path d="M3 9h18v1.5a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0z"/><path d="M5 13v7h14v-7"/><path d="M10 20v-4h4v4"/>',
  produksi: '<path d="M3 21V11l5 3v-3l5 3v-3l5 3V4h3v17z"/><path d="M7 18h2M12 18h2"/>',
  logistik: '<path d="M2 6h11v10H2z"/><path d="M13 9h4l4 4v3h-8"/><circle cx="6" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
  sdm: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M15.5 14.2c3 .2 5.5 2.4 5.5 5.8"/>',
  keuangan: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18"/><circle cx="16" cy="14.5" r="1.5"/>',
  riset: '<path d="M9 3h6"/><path d="M10 3v6L4.5 18.5A2 2 0 0 0 6.2 21h11.6a2 2 0 0 0 1.7-2.5L14 9V3"/><path d="M7 15h10"/>',
  misi: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  event: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="M8 14h2M14 14h2M8 17h2"/>',
  // Ikon piala = salinan IC.leaderboard legacy (game.js baris 318).
  peringkat: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H4.5a3 3 0 0 0 3.5 4M16 6h3.5a3 3 0 0 1-3.5 4"/><path d="M12 13v4M8 21h8M9.5 17h5v4h-5z"/>',
};
const I_CASH = '<svg class="i" viewBox="0 0 24 24"><rect x="2" y="7" width="20" height="12" rx="2" fill="#2e9d5a"/><rect x="4" y="5" width="20" height="12" rx="2" fill="#45c07a"/><circle cx="14" cy="11" r="3" fill="#bdf0d1"/></svg>';
const I_BOLT = '<svg class="i" viewBox="0 0 24 24"><path d="M13 2 4 14h7l-1 8 9-12h-7z" fill="#ffad1f" stroke="#d98300" stroke-width=".8"/></svg>';
/** Fase 9 (QA visual P1-7) — ikon koin & permata HUD (vektor, tanpa aset baru). */
const I_COIN = '<svg class="i" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#f2b632" stroke="#c98a12" stroke-width="1.2"/><circle cx="12" cy="12" r="6.6" fill="none" stroke="#fde28a" stroke-width="1.4"/><path d="M12 8.2v7.6M9.6 10.2h4.2a1.4 1.4 0 0 1 0 2.8h-3.6a1.4 1.4 0 0 0 0 2.8h4.2" fill="none" stroke="#a8700c" stroke-width="1.3" stroke-linecap="round"/></svg>';
const I_GEM = '<svg class="i" viewBox="0 0 24 24"><path d="M6 3h12l4 6-10 12L2 9z" fill="#4aa3f0" stroke="#2a73c0" stroke-width="1"/><path d="M2 9h20M9 3 7 9l5 12 5-12-2-6" fill="none" stroke="#bfe2ff" stroke-width="1"/></svg>';
/** Ikon cuaca kapsul HUD (P1-7): cerah / berawan / hujan / malam. */
export const WX_ICON: Record<'sun' | 'cloud' | 'rain' | 'moon', string> = {
  sun: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="5" fill="#ffc533" stroke="#f0a000"/><g stroke="#f5a800" stroke-width="1.8" stroke-linecap="round"><path d="M12 1.8v2.6M12 19.6v2.6M1.8 12h2.6M19.6 12h2.6M4.8 4.8l1.8 1.8M17.4 17.4l1.8 1.8M4.8 19.2l1.8-1.8M17.4 6.6l1.8-1.8"/></g></svg>',
  cloud: '<svg viewBox="0 0 24 24"><circle cx="9" cy="9" r="4.2" fill="#ffc533"/><path d="M7 19h11a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.4 1.7A3.2 3.2 0 0 0 7 19z" fill="#fff" stroke="#9fb6c9" stroke-width="1.2"/></svg>',
  rain: '<svg viewBox="0 0 24 24"><path d="M6.5 14h11a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.4 1.7A3.2 3.2 0 0 0 6.5 14z" fill="#e9f0f5" stroke="#8aa3b8" stroke-width="1.2"/><path d="M8 17l-1.2 3M12 17l-1.2 3M16 17l-1.2 3" stroke="#4a90d9" stroke-width="1.8" stroke-linecap="round"/></svg>',
  moon: '<svg viewBox="0 0 24 24"><path d="M15.5 3.5a8.5 8.5 0 1 0 5 13.6A7 7 0 0 1 15.5 3.5z" fill="#f6d77a" stroke="#d9b24a" stroke-width="1"/></svg>',
};
/** Ikon tombol aksi bawah (P1-6) — gaya ilustratif sederhana berwarna. */
const BB_ICON: Record<string, string> = {
  build: '<svg viewBox="0 0 32 32"><path d="M5 26 17 14l3 3L8 29z" fill="#b07a46" stroke="#7a4f26" stroke-width="1.2"/><path d="M15 7l7-3 6 6-3 7-5-1-6-6z" fill="#8e9aa6" stroke="#5b6670" stroke-width="1.2"/></svg>',
  manage: '<svg viewBox="0 0 32 32"><rect x="6" y="5" width="20" height="24" rx="3" fill="#fff" stroke="#6f8aa3" stroke-width="1.6"/><rect x="11" y="3" width="10" height="5" rx="1.6" fill="#a6b9cc" stroke="#6f8aa3" stroke-width="1.2"/><path d="M10 14h12M10 19h12M10 24h7" stroke="#6f8aa3" stroke-width="1.8" stroke-linecap="round"/></svg>',
  upgrade: '<svg viewBox="0 0 32 32"><path d="M5 17 16 7l11 10v11H5z" fill="#f4e6c8" stroke="#a77d43" stroke-width="1.4"/><path d="M16 26V14m-5 5 5-5 5 5" stroke="#2e9d5a" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  move: '<svg viewBox="0 0 32 32"><path d="M16 3v26M3 16h26" stroke="#6f8aa3" stroke-width="2.2" stroke-linecap="round"/><path d="M12 7l4-4 4 4M12 25l4 4 4-4M7 12l-4 4 4 4M25 12l4 4-4 4" fill="none" stroke="#6f8aa3" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  logistics: '<svg viewBox="0 0 32 32"><path d="M3 9h15v12H3z" fill="#e45a4f" stroke="#a83a31" stroke-width="1.2"/><path d="M18 13h6l5 5v3H18z" fill="#f08c6a" stroke="#a83a31" stroke-width="1.2"/><circle cx="9" cy="23" r="3" fill="#3a3f45"/><circle cx="23" cy="23" r="3" fill="#3a3f45"/></svg>',
  reports: '<svg viewBox="0 0 32 32"><rect x="4" y="4" width="24" height="24" rx="4" fill="#fff" stroke="#8aa58a" stroke-width="1.4"/><path d="M9 22v-5M14 22v-9M19 22v-6M24 22V9" stroke="#2e9d5a" stroke-width="3" stroke-linecap="round"/></svg>',
};
/** Debug/dev UI hanya dengan ?debug=1 (QA visual P0-4). */
const DEBUG = typeof location !== 'undefined' && /[?&]debug=1\b/.test(location.search);

export interface RailItem { id: SectionId | 'dunia'; label: string; icon: string }

export const RAIL: RailItem[] = [
  { id: 'dunia', label: 'Dunia', icon: IC.dunia },
  { id: 'bisnis', label: 'Bisnis', icon: IC.bisnis },
  { id: 'produksi', label: 'Produksi', icon: IC.produksi },
  { id: 'logistik', label: 'Logistik', icon: IC.logistik },
  { id: 'sdm', label: 'SDM', icon: IC.sdm },
  { id: 'keuangan', label: 'Keuangan', icon: IC.keuangan },
  { id: 'riset', label: 'Riset', icon: IC.riset },
  { id: 'misi', label: 'Misi', icon: IC.misi },
  { id: 'peringkat', label: 'Peringkat', icon: IC.peringkat },
  { id: 'event', label: 'Event', icon: IC.event },
];

export interface ShellDeps {
  state: SaveState;
  cityName: string;
  /** Avatarnya dipotong dari atlas (frame `bos`). */
  atlas: Record<string, { x: number; y: number; w: number; h: number }>;
  atlasW: number;
  atlasH: number;
  onSpeed(v: 0 | 1 | 2 | 4): void;
  onRail(id: SectionId | 'dunia'): void;
  onBottom(action: string): void;
  onFullscreen(): void;
  onAudioToggle(): void;
  onResetCamera(): void;
  /** Klik item notifikasi (peringatan) → buka seksi rail terkait. */
  onAlertGo(rail: string): void;
  /** Opsional (dipasang main.ts): buka/tutup popover & isi ringkasan. */
  onBellToggle?(): void;
  onGearToggle?(): void;
  onSumExpand?(): void;
  /** Fase 6 — klik "Masuk / daftar akun" saat tamu → buka gerbang overlay. */
  onAccountOpen?(): void;
  /** Fase 6 — klik "Keluar akun" → logout (main.ts: api.logout + reload). */
  onLogout?(): void;
  /** Fase 6 subsistem 2 — klik "Simpan ke cloud" (push manual versi-atomik). */
  onCloudPush?(): void;
  /** Fase 6 subsistem 2 — klik "Muat dari cloud" (pull + konflik ditawarkan). */
  onCloudPull?(): void;
  /** Fase 6 subsistem 3 — profil & pengaturan akun: nama perusahaan
   *  (rename legacy), nama tampilan akun, ganti kata sandi. */
  onProfile?(kind: 'corp' | 'dname' | 'pass'): void;
  /** Fase 7 subsistem 1 — tombol "Lewati" kartu tutorial (tutskip game.js 717). */
  onTutSkip?(): void;
  /** Fase 7 subsistem 1 — baris "Ulangi tutorial" popover pengaturan
   *  (tutreset game.js 718 — replayable dari langkah pertama). */
  onTutReset?(): void;
  /** Fase 7 subsistem 2 — slider volume popover (listener input data-vol
   *  game.js 738): k = amb/mus/sfx, raw = nilai slider 0..100 (main.ts
   *  membagi 100, persis handler legacy). */
  onVolume?(k: 'amb' | 'mus' | 'sfx', raw: number): void;
  /** Fase 7 subsistem 2 — sfx host toast (padanan toast() v2.js 27:
   *  `sfx(k==='bad'?'err':'ok')` — dipetakan DI SINI supaya satu
   *  kebijakan untuk semua pemanggil toast). */
  onSfx?(k: string): void;
  /** Fase 7 #43 — klik chip ENERGI HUD → buka toko permata (padanan
   *  chipc data-a="gemshop" game.js 369; legacy juga memasangnya di chip
   *  permata — HUD v3 tidak punya chip permata, chip energi yang membuka). */
  onGemshop?(): void;
  /** Fase 7 #43 — baris "Simpan sekarang" popover (savenow game.js 708). */
  onSavenow?(): void;
  /** Fase 7 #43 — baris "Game baru" popover (newgame game.js 709 — modal
   *  pilihan skenario + konfirmasi di src/app/newgame.ts). */
  onNewgame?(): void;
  /** Fase 7 #43 — teks kecil baris Simpan sekarang (stempel saved state —
   *  padanan vSet game.js 568; dipanggil tiap popover dibuka). */
  saveInfo?(): string;
}

export interface ShellInfo {
  day: number; hour: number;
  clock: string; wx: string; temp: number;
  cash: string; energy: string; xpPct: number;
  /** Fase 9 QA visual P1-7 — angka XP "sekarang / target", gelar dari
   *  RANKS legacy, permata, dan jenis ikon cuaca kapsul. Opsional supaya
   *  pemanggil lama tetap sah. */
  xpText?: string; rank?: string; gems?: string; wxKind?: keyof typeof WX_ICON;
  /** Game feel — nilai kas numerik: pil kas berkedip hijau/merah saat berubah. */
  cashNum?: number;
  fps: string; badge: number;
  /** Fase 9 — jumlah peringatan per seksi rail (badge merah item rail,
   *  padanan "badge merah untuk item yang perlu perhatian" referensi
   *  pemilik; sumber = alertsOf yang sama dengan lonceng notifikasi). */
  railAlerts: Record<string, number>;
  /** Nama perusahaan (rename fase 6 — HUD mengikuti state.name). */
  name: string;
  /** Kartu tutorial fase 7 (tutCard murni src/ts/tutorial.ts; null = sembunyi). */
  tut: TutCardView | null;
}

export interface Shell {
  update(info: ShellInfo): void;
  setRailActive(id: string | null): void;
  setSpeed(speed: number, paused: boolean): void;
  setAudio(muted: boolean): void;
  /** Fase 6 — blok akun popover pengaturan: null = tamu (klik buka
   *  gerbang), akun = identitas + tombol keluar. */
  setAccount(acc: { username: string; displayName: string; email: string; verified: boolean } | null): void;
  /** Fase 6 subsistem 2 — status sinkron cloud (null/tamu: baris cloud
   *  disembunyikan; teks dari cloudStatusText src/app/cloud.ts). */
  setCloud(info: { sub: string; pill: string; bad?: boolean } | null): void;
  /** Isi ulang popover notifikasi (saat dibuka; data segar dari pemanggil). */
  setNotes(alerts: HudAlert[], news: { d: number; h: number; t: string; k?: string }[]): void;
  openNotes(v: boolean): void;
  openGear(v: boolean): void;
  /** Fase 7 — kartu tutorial (padanan tutCard v2.js 32); null = sembunyi.
   *  Dilukis ulang HANYA saat label berubah (event-driven, bukan per frame). */
  setTutorial(v: TutCardView | null): void;
  /** Fase 7 — host toast (padanan toast() v2.js 22: maks 3 tumpuk,
   *  auto-hilang 4,2 dtk, tombol ✕; sfx menyusul bersama audio fase 7). */
  toast(msg: string, kind?: 'good' | 'bad' | 'or'): void;
  /** Game feel — spanduk perayaan singkat (naik level); klik tembus ke dunia. */
  celebrate(title: string, sub?: string): void;
  /** Kilas berita: judul berita game TERBARU (state.news) tampil 5 dtk di tengah-atas. */
  newsFlash(text: string, kind?: string): void;
  /** Rekap tutup buku harian (angka buku nyata) — pil kecil 4 dtk di bawah jam. */
  dayRecap(day: number, netText: string, good: boolean): void;
}

const esc = (s: string): string => s.replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch] as string));

/** Potongan atas sprite bos untuk avatar HUD (lingkaran). */
function avatarHTML(d: ShellDeps): string {
  const f = d.atlas.bos;
  if (!f) return '';
  const s = 40 / f.w;                       // fase 9 — avatar 40px (kartu identitas referensi)
  return `<span class="avaspr" style="width:40px;height:40px;border-radius:50%;overflow:hidden;display:inline-block;flex:none;
    background-image:url(atlas.png);background-position:${(-f.x * s).toFixed(1)}px ${(-f.y * s - 6).toFixed(1)}px;
    background-size:${(d.atlasW * s).toFixed(1)}px ${(d.atlasH * s).toFixed(1)}px"></span>`;
}

export function createShell(d: ShellDeps): Shell {
  const state = d.state;
  /** Identitas akun gerbang (fase 6) — null = tamu. */
  let account: { username: string; email: string; verified: boolean } | null = null;

  /* ---------- HUD atas ---------- */
  /* Fase 9 — tiga zona HUD mengikuti referensi pemilik
   * docs/design/references/master-gameplay.png: atas-KIRI identitas
   * (avatar+nama+level+XP), atas-TENGAH kas+energi, atas-KANAN
   * jam/cuaca/suhu + notifikasi + pengaturan. Elemen & id tidak berubah
   * (test memilih via id) — hanya pengelompokan + CSS. */
  const hud = document.createElement('header');
  hud.id = 'hud';
  hud.innerHTML = `
    <div class="brand" aria-label="Juragan Indonesia">${LOGO_MARK_SVG}<b>Juragan<br>Indonesia</b></div>
    <div class="hgroup hleft">
      ${avatarHTML(d)}
      <div class="who">
        <b id="hudname">${esc(state.name)}</b>
        <span class="lvrow"><span class="pill" id="hudlvl"></span><small class="rank" id="hudrank"></small></span>
        <div class="xpwrap"><div class="xpbar" aria-label="Progress level"><i id="hudxp"></i></div><small class="xpnum" id="hudxpnum"></small></div>
      </div>
    </div>
    <div class="hgroup hcenter">
      <div class="chip res" title="Kas">${I_COIN}<div><small>Kas</small><b id="hudcash">—</b></div></div>
      <div class="chip res" id="hudgemchip" title="Permata — buka toko permata" style="cursor:pointer">${I_GEM}<div><small>Permata</small><b id="hudgems">—</b></div><span class="plus" aria-hidden="true">+</span></div>
      <div class="chip res" id="gemshopbtn" title="Toko permata — isi energi / tukar permata" style="cursor:pointer">${I_BOLT}<div><small>Energi</small><b id="hudenergy">—</b></div><span class="plus" aria-hidden="true">+</span></div>
    </div>
    <div class="hgroup hright">
      <div class="chip wxchip"><span class="wxic" id="hudwxic" aria-hidden="true">${WX_ICON.sun}</span><div><b id="hudclock">—</b><small id="hudwx">—</small></div></div>
      <small class="fps" id="fps">— fps</small>
      <button class="hbtn" id="bell" aria-label="Notifikasi">🔔<span class="badge" id="hudbadge" hidden></span></button>
      <button class="hbtn" id="gear" aria-label="Pengaturan">⚙</button>
    </div>`;

  /* ---------- rail kiri ---------- */
  const rail = document.createElement('nav');
  rail.id = 'rail';
  rail.innerHTML = `<button id="railtoggle" aria-label="Ciutkan/lebarkan rail">«</button>`
    + RAIL.map(it => `<button class="ritem" data-rail="${it.id}" title="${it.label}">
        <svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${it.icon}</svg><span class="rlabel">${it.label}</span>
        <span class="rbadge" hidden></span></button>`).join('');

  /* ---------- bar bawah ---------- */
  const bbar = document.createElement('div');
  bbar.id = 'bbar';
  bbar.innerHTML = `
    <button class="act" data-bb="build">${BB_ICON.build}<span>Bangun</span></button>
    <button class="act" data-bb="upgrade">${BB_ICON.upgrade}<span>Upgrade</span></button>
    <button class="act" data-bb="manage">${BB_ICON.manage}<span>Kelola</span></button>
    <button class="act" data-bb="move" title="Mode pindah, rotasi & jual bangunan (subsistem fase 5)">${BB_ICON.move}<span>Pindah</span></button>
    <button class="act" data-bb="logistics" title="Rute & kurir: armada, pengiriman, optimasi rute">${BB_ICON.logistics}<span>Rute &amp; Kurir</span></button>
    <button class="act" data-bb="reports">${BB_ICON.reports}<span>Laporan</span></button>
    <span class="sep"></span>
    <button data-speed="0" id="spd0" title="Jeda / jalankan">⏸</button>
    <button data-speed="1" class="spd on">1x</button>
    <button data-speed="2" class="spd">2x</button>
    <button data-speed="4" class="spd">4x</button>
    <span class="sep"></span>
    <button id="audiobtn" aria-label="Bisukan suara">🔊</button>
    <button id="fscrbtn" aria-label="Layar penuh">⛶</button>`;

  /* ---------- ringkasan harian (collapse) ---------- */
  const sum = document.createElement('div');
  sum.id = 'sum';
  sum.className = 'card';
  sum.innerHTML = `
    <button id="sumtoggle" aria-expanded="false" aria-label="Buka ringkasan hari">▸</button>
    <div class="sumhead"><small>Kinerja hari ini</small><b id="sumnet">—</b></div>
    <div class="sumkpi">
      <div><i class="ki up" aria-hidden="true">▲</i><span><small>Pendapatan</small><b class="gn" id="suminc">—</b></span></div>
      <div><i class="ki dn" aria-hidden="true">▼</i><span><small>Pengeluaran</small><b class="rd" id="sumexp">—</b></span></div>
    </div>
    <div id="sumspark"></div>
    <div id="sumbody" hidden></div>`;

  /* ---------- popover notifikasi & pengaturan ---------- */
  const notes = document.createElement('div');
  notes.id = 'notes';
  notes.className = 'card pop';
  notes.hidden = true;
  const gear = document.createElement('div');
  gear.id = 'gearpop';
  gear.className = 'card pop';
  gear.hidden = true;
  gear.innerHTML = `
    <div class="prow" id="g-account"><span class="grow"><b id="g-acc-who">Masuk / daftar akun</b><span class="mut small" id="g-acc-sub">progres hanya tersimpan di perangkat ini</span></span><span class="pill gr" id="g-acc-pill">Tamu</span></div>
    <div class="prow click" id="g-dname" hidden><span class="grow">Nama tampilan akun<small class="mut" id="g-dname-sub"></small></span><span aria-hidden="true">✎</span></div>
    <div class="prow click" id="g-pass" hidden><span class="grow">Ganti kata sandi<small class="mut">semua sesi dikeluarkan setelah diganti</small></span><span aria-hidden="true">🔑</span></div>
    <div class="prow click" id="g-logout" hidden><span class="grow">Keluar akun<span class="mut small" id="g-acc-mail"></span></span><span aria-hidden="true">⎋</span></div>
    <div class="prow" id="g-cloudrow" hidden><span class="grow">Sinkron cloud<span class="mut small" id="g-cloud-sub">—</span></span><span class="pill" id="g-cloud-pill">—</span></div>
    <div class="prow click" id="g-push" hidden><span class="grow">Simpan ke cloud<small class="mut">unggah progres akun (versi atomik)</small></span><span aria-hidden="true">↑</span></div>
    <div class="prow click" id="g-pull" hidden><span class="grow">Muat dari cloud<small class="mut">ganti progres lokal dengan simpanan akun</small></span><span aria-hidden="true">↓</span></div>
    <div class="prow click" id="g-corp"><span class="grow">Nama perusahaan<small class="mut" id="g-corp-sub"></small></span><span aria-hidden="true">✎</span></div>
    <div class="prow click" id="g-tutreset"><span class="grow">Ulangi tutorial<small class="mut">kartu bimbingan muncul lagi dari langkah pertama</small></span><span aria-hidden="true">↺</span></div>
    <div class="prow click" id="g-savenow"><span class="grow">Simpan sekarang<small class="mut" id="g-save-sub">—</small></span><span aria-hidden="true">💾</span></div>
    <div class="prow click" id="g-newgame"><span class="grow">Game baru<small class="mut">skenario Juragan Lv 24 atau mulai dari nol (progres lama dicadangkan)</small></span><span aria-hidden="true">⟳</span></div>
    <div class="prow click" id="g-audio"><span class="grow">Bisukan semua suara</span><span class="pill gr" id="g-audiostate">mati</span></div>
    <div class="prow"><span class="grow">Suasana kota</span><input type="range" id="vol_amb" data-vol="amb" min="0" max="100" value="40" style="max-width:180px"></div>
    <div class="prow"><span class="grow">Musik</span><input type="range" id="vol_mus" data-vol="mus" min="0" max="100" value="30" style="max-width:180px"></div>
    <div class="prow"><span class="grow">Efek suara</span><input type="range" id="vol_sfx" data-vol="sfx" min="0" max="100" value="60" style="max-width:180px"></div>
    <div class="prow"><span class="mut small">Semua suara dibuat langsung oleh game (tanpa file musik dari luar).</span></div>
    <div class="prow click" id="g-reset"><span class="grow">Kamera reset</span><span aria-hidden="true">↺</span></div>
    <div class="prow"><span class="mut small">Pintasan: <b>Spasi</b> jeda · <b>1 / 2 / 4</b> kecepatan · <b>B</b> bangun · <b>H</b> mode foto (sembunyikan UI) · <b>WASD</b>/panah geser kamera · klik ganda fokus.</span></div>`;

  /* ---------- kartu tutorial (fase 7 — padanan tutCard v2.js 32) ----------
   * Ikon buku = salinan SVG legacy; pointer-events NONE pada kartu supaya
   * klik dunia TEMBUS (dunia tetap interaktif — hanya tombol yang hidup). */
  const tutcardEl = document.createElement('div');
  tutcardEl.className = 'tutcard';
  tutcardEl.id = 'tutcard';
  tutcardEl.hidden = true;

  /** Host toast (padanan #toasts legacy; struktur toast() v2.js 22). */
  const toastsEl = document.createElement('div');
  toastsEl.id = 'toasts';

  /* ---------- klaster dev/paritas kiri-bawah (fase 2 dipertahankan) ---------- */
  const devbar = document.createElement('div');
  devbar.className = 'devbar';
  devbar.innerHTML = `
    <button id="toggle" class="pri">Paritas: SVG</button>
    <button id="reset">Kamera reset</button>`;

  const cheer = document.createElement('div');
  cheer.id = 'cheer';
  cheer.hidden = true;
  cheer.setAttribute('role', 'status');
  let cheerTimer = 0, lastCash: number | null = null, recapTimer = 0;
  const recap = document.createElement('div');
  recap.id = 'dayrecap';
  recap.hidden = true;
  recap.setAttribute('role', 'status');
  const flash = document.createElement('div');
  flash.id = 'newsflash';
  flash.hidden = true;
  flash.setAttribute('role', 'status');
  let flashTimer = 0;
  document.body.append(hud, rail, sum, notes, gear, tutcardEl, toastsEl, bbar, devbar, cheer, recap, flash);
  // QA visual P0-4 — kontrol paritas/kamera & penghitung fps hanya untuk
  // pengembang (?debug=1); "Kamera reset" pemain ada di popover pengaturan.
  document.body.classList.toggle('debug', DEBUG);

  /* ---------- perilaku ---------- */

  rail.addEventListener('click', ev => {
    const t = (ev.target as HTMLElement).closest('[data-rail]') as HTMLElement | null;
    if (t) {
      // fase 9 (P0-5) — di HP rail adalah menu lipat: tutup setelah memilih
      if (window.matchMedia('(max-width:720px)').matches) rail.classList.remove('collapsed');
      d.onRail(t.dataset.rail as SectionId | 'dunia');
      return;
    }
    if (ev.target === rail.querySelector('#railtoggle')) {
      rail.classList.toggle('collapsed');
      (rail.querySelector('#railtoggle') as HTMLElement).textContent = rail.classList.contains('collapsed') ? '»' : '«';
    }
  });

  bbar.addEventListener('click', ev => {
    const el = ev.target as HTMLElement;
    const bb = el.closest('[data-bb]') as HTMLElement | null;
    if (bb) { d.onBottom(bb.dataset.bb!); return; }
    const sp = el.closest('[data-speed]') as HTMLElement | null;
    if (sp) { d.onSpeed(Number(sp.dataset.speed) as 0 | 1 | 2 | 4); return; }
    if (el.id === 'audiobtn') d.onAudioToggle();
    else if (el.id === 'fscrbtn') d.onFullscreen();
  });

  const bellBtn = hud.querySelector('#bell') as HTMLElement;
  bellBtn.addEventListener('click', () => { d.onBellToggle?.(); });
  (hud.querySelector('#gear') as HTMLElement).addEventListener('click', () => { d.onGearToggle?.(); });
  (gear.querySelector('#g-audio') as HTMLElement).addEventListener('click', () => d.onAudioToggle());
  (gear.querySelector('#g-reset') as HTMLElement).addEventListener('click', () => d.onResetCamera());
  // Blok akun (fase 6): tamu → buka gerbang; keluar hanya saat masuk.
  (gear.querySelector('#g-account') as HTMLElement).addEventListener('click', () => {
    if (!account) d.onAccountOpen?.();
  });
  (gear.querySelector('#g-logout') as HTMLElement).addEventListener('click', () => d.onLogout?.());
  // Sinkron cloud (fase 6 subsistem 2): hanya masuk akun (baris disembunyikan saat tamu).
  (gear.querySelector('#g-push') as HTMLElement).addEventListener('click', () => d.onCloudPush?.());
  (gear.querySelector('#g-pull') as HTMLElement).addEventListener('click', () => d.onCloudPull?.());
  // Profil & pengaturan akun (fase 6 subsistem 3): modal src/app/profile.ts.
  (gear.querySelector('#g-corp') as HTMLElement).addEventListener('click', () => d.onProfile?.('corp'));
  (gear.querySelector('#g-dname') as HTMLElement).addEventListener('click', () => d.onProfile?.('dname'));
  (gear.querySelector('#g-pass') as HTMLElement).addEventListener('click', () => d.onProfile?.('pass'));
  // Tutorial fase 7: Lewati pada kartu + Ulangi tutorial di popover
  // pengaturan (padanan tombol vSet game.js 572 → tutskip/tutreset).
  tutcardEl.addEventListener('click', (ev: MouseEvent) => {
    if ((ev.target as HTMLElement).id === 'tutskip') d.onTutSkip?.();
  });
  (gear.querySelector('#g-tutreset') as HTMLElement).addEventListener('click', () => d.onTutReset?.());
  // Fase 7 #43 — savenow game.js 708 (baris vSet 568) + newgame 709
  // (blok vSet 569 — modal skenario/konfirmasi di src/app/newgame.ts).
  (gear.querySelector('#g-savenow') as HTMLElement).addEventListener('click', () => d.onSavenow?.());
  (gear.querySelector('#g-newgame') as HTMLElement).addEventListener('click', () => d.onNewgame?.());
  // Fase 7 #43 — chip energi HUD membuka toko permata (padanan chipc
  // data-a="gemshop" game.js 369).
  (hud.querySelector('#gemshopbtn') as HTMLElement).addEventListener('click', () => d.onGemshop?.());
  (hud.querySelector('#hudgemchip') as HTMLElement).addEventListener('click', () => d.onGemshop?.());
  // Slider volume fase 7 (padanan blok Audio vSet game.js 571 + listener
  // input data-vol game.js 738 — label EKSAK legacy: Suasana kota / Musik /
  // Efek suara; nilai mentah 0..100, main.ts membagi 100).
  gear.querySelectorAll<HTMLInputElement>('[data-vol]').forEach(el => {
    el.addEventListener('input', () => d.onVolume?.(el.dataset.vol as 'amb' | 'mus' | 'sfx', Number(el.value)));
  });

  const sumtoggle = sum.querySelector('#sumtoggle') as HTMLElement;
  sumtoggle.addEventListener('click', () => {
    const open = sum.classList.toggle('open');
    (sum.querySelector('#sumbody') as HTMLElement).hidden = !open;
    sumtoggle.textContent = open ? '▾' : '▸';
    sumtoggle.setAttribute('aria-expanded', String(open));
    if (open) d.onSumExpand?.();
  });

  const $ = (id: string): HTMLElement => document.getElementById(id) as HTMLElement;

  /* ---------- kartu tutorial + host toast (fase 7 subsistem 1) ----------
   * Dilukis ulang hanya saat LABEL berubah (step/total terkode di label)
   * — event-driven pada kadens updateHud 2 Hz, bukan per frame. */
  let tutKey = '\u0000';
  function paintTutorial(v: TutCardView | null): void {
    const key = v ? v.label : '\u2205';
    if (key === tutKey) return;
    tutKey = key;
    if (!v) {
      tutcardEl.hidden = true;
      tutcardEl.innerHTML = '';
      return;
    }
    // Ikon buku + struktur = salinan tutCard() v2.js 32 (label "Tutorial
    // (x/y)", judul, title-attr petunjuk, bar progress, tombol Lewati).
    tutcardEl.innerHTML = `
      <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#3f9a45" stroke-width="1.8" aria-hidden="true"><path d="M3 5h7a3 3 0 0 1 2 1 3 3 0 0 1 2-1h7v14h-7a2 2 0 0 0-2 1 2 2 0 0 0-2-1H3z"/><path d="M12 6v14"/></svg>
      <div class="grow"><b>${esc(v.label)}</b><div class="small" title="${esc(v.hint)}">${esc(v.title)}</div>
        <div class="bar"><i style="width:${v.pct}%"></i></div></div>
      <button id="tutskip">Lewati</button>`;
    tutcardEl.hidden = false;
  }
  paintTutorial(tutCard(state));      // lukis sekali saat boot (sebelum tick 2 Hz pertama)

  function pushToast(msg: string, kind: 'good' | 'bad' | 'or'): void {
    // Struktur salinan toast() v2.js 22: ikon chip + judul jenis + pesan +
    // tombol tutup; maks 3 tumpuk (buang tertua), auto-hilang 4,2 dtk.
    // Fase 7 subsistem 2: sfx dipanggil persis di ujung toast() legacy
    // (v2.js 27: k==='bad'→'err', selainnya→'ok') — satu kebijakan untuk
    // SEMUA pemanggil toast lewat dep onSfx.
    const el = document.createElement('div');
    el.className = 'toast ' + kind;
    const bg = kind === 'bad' ? '#f2b33d' : kind === 'or' ? '#5b8fd6' : '#4caf50';
    const mark = kind === 'bad' ? '!' : kind === 'or' ? 'i' : '\u2713';
    const title = kind === 'bad' ? 'Perhatian' : kind === 'or' ? 'Info' : 'Berhasil';
    el.innerHTML = `<span class="ti" style="background:${bg}">${mark}</span>
      <div class="tt"><b></b><span></span></div>
      <button class="tx" aria-label="Tutup notifikasi">\u2715</button>`;
    (el.querySelector('.tt b') as HTMLElement).textContent = title;
    (el.querySelector('.tt span') as HTMLElement).textContent = msg;
    (el.querySelector('.tx') as HTMLElement).addEventListener('click', () => el.remove());
    toastsEl.appendChild(el);
    window.setTimeout(() => el.remove(), 4200);
    if (toastsEl.children.length > 3) (toastsEl.children[0] as HTMLElement).remove();
    d.onSfx?.(kind === 'bad' ? 'err' : 'ok');
  }

  return {
    update(info) {
      $('hudname').textContent = info.name;   // rename fase 6 — HUD mengikuti state.name
      $('hudlvl').textContent = `Lv ${state.lvl}`;
      ($('hudxp') as HTMLElement).style.width = Math.max(2, Math.min(100, info.xpPct)).toFixed(1) + '%';
      $('hudcash').textContent = info.cash;
      if (info.cashNum !== undefined) {
        if (lastCash !== null && info.cashNum !== lastCash) {
          const chip = $('hudcash').closest('.chip') as HTMLElement;
          chip.classList.remove('up', 'down');
          void chip.offsetWidth;                       // mulai ulang animasi CSS
          chip.classList.add(info.cashNum > lastCash ? 'up' : 'down');
        }
        lastCash = info.cashNum;
      }
      if (info.xpText !== undefined) $('hudxpnum').textContent = info.xpText;
      if (info.rank !== undefined) $('hudrank').textContent = info.rank;
      if (info.gems !== undefined) $('hudgems').textContent = info.gems;
      if (info.wxKind && $('hudwxic').dataset.k !== info.wxKind) {
        $('hudwxic').dataset.k = info.wxKind;
        $('hudwxic').innerHTML = WX_ICON[info.wxKind];
      }
      $('hudenergy').textContent = info.energy;
      $('hudclock').textContent = info.clock;
      $('hudwx').textContent = info.wx;
      $('fps').textContent = info.fps;
      const badge = $('hudbadge');
      badge.hidden = info.badge <= 0;
      badge.textContent = String(info.badge);
      // fase 9 — badge merah per seksi rail (jumlah peringatan yang sama
      // dengan lonceng; disembunyikan bila nol — tanpa dekorasi palsu).
      rail.querySelectorAll<HTMLElement>('.ritem').forEach(el => {
        const rb = el.querySelector('.rbadge') as HTMLElement;
        const n = (info.railAlerts && info.railAlerts[el.dataset.rail ?? '']) || 0;
        rb.hidden = n <= 0;
        rb.textContent = String(n);
      });
      document.title = 'Juragan Indonesia 3.0 — ' + info.clock;
      paintTutorial(info.tut);                // fase 7 — kartu tutorial mengikuti state
    },
    setRailActive(id) {
      rail.querySelectorAll('.ritem').forEach(el =>
        el.classList.toggle('on', (el as HTMLElement).dataset.rail === id));
    },
    setSpeed(speed, paused) {
      bbar.querySelectorAll<HTMLElement>('[data-speed]').forEach(el => {
        const v = Number(el.dataset.speed);
        el.classList.toggle('on', v === 0 ? paused : !paused && speed === v);
      });
    },
    setAudio(muted) {
      const btn = ($('audiobtn') as HTMLElement);
      btn.textContent = muted ? '🔇' : '🔊';
      btn.setAttribute('aria-label', muted ? 'Bisukan suara' : 'Nyalakan suara');
      const pill = ($('g-audiostate') as HTMLElement);
      pill.textContent = muted ? 'mati' : 'hidup';
      pill.className = 'pill' + (muted ? ' gr' : '');
    },
    setAccount(acc) {
      account = acc;
      const row = gear.querySelector('#g-account') as HTMLElement;
      const pill = gear.querySelector('#g-acc-pill') as HTMLElement;
      const sub = gear.querySelector('#g-acc-sub') as HTMLElement;
      const out = gear.querySelector('#g-logout') as HTMLElement;
      const mail = gear.querySelector('#g-acc-mail') as HTMLElement;
      // baris sinkron cloud + profil akun (fase 6 subsistem 2/3) hanya saat masuk akun
      const accRows = ['#g-dname', '#g-pass'].map(id => gear.querySelector(id) as HTMLElement);
      const cloudRows = ['#g-cloudrow', '#g-push', '#g-pull'].map(id => gear.querySelector(id) as HTMLElement);
      accRows.forEach(el => { el.hidden = !acc; });
      cloudRows.forEach(el => { el.hidden = !acc; });
      // nama perusahaan (fase 6 subsistem 3) dari state — segarkan tiap kali blok akun dicat
      (gear.querySelector('#g-corp-sub') as HTMLElement).textContent = state.name;
      if (!acc) {
        (row.querySelector('#g-acc-who') as HTMLElement).textContent = 'Masuk / daftar akun';
        sub.textContent = 'progres hanya tersimpan di perangkat ini';
        pill.textContent = 'Tamu';
        pill.className = 'pill gr';
        row.classList.add('click');              // tamu: baris = tombol buka gerbang
        out.hidden = true;
        return;
      }
      (row.querySelector('#g-acc-who') as HTMLElement).textContent = acc.username;
      sub.textContent = acc.email + (acc.verified ? '' : ' · belum terverifikasi');
      pill.textContent = 'Akun';
      pill.className = 'pill';
      row.classList.remove('click');             // akun: baris identitas, bukan tombol
      (gear.querySelector('#g-dname-sub') as HTMLElement).textContent = acc.displayName;
      out.hidden = false;
      mail.textContent = 'sesi berakhir & kembali ke gerbang';
    },
    setCloud(info) {
      const sub = gear.querySelector('#g-cloud-sub') as HTMLElement;
      const pill = gear.querySelector('#g-cloud-pill') as HTMLElement;
      if (!info) {
        sub.textContent = '—';
        pill.textContent = '—';
        pill.className = 'pill';
        return;
      }
      sub.textContent = info.sub;
      pill.textContent = info.pill;
      pill.className = 'pill' + (info.bad ? ' bad' : '');
    },
    setNotes(alerts, news) {
      const rows = alerts.map(a =>
        `<div class="prow click" data-gorail="${a.rail}"><span class="grow">${esc(a.text)}</span><span aria-hidden="true">›</span></div>`).join('');
      const ns = news.slice(0, 6).map(n =>
        `<div class="prow"><span class="mut small nw">H${n.d} ${String(n.h).padStart(2, '0')}:00</span><span class="grow small">${esc(n.t)}</span></div>`).join('');
      notes.innerHTML = `<div class="ptitle">Notifikasi</div>`
        + (rows || '<div class="prow"><span class="mut">Tidak ada peringatan.</span></div>')
        + `<div class="ptitle">Berita</div>` + (ns || '<div class="prow"><span class="mut">Belum ada berita.</span></div>');
      notes.querySelectorAll<HTMLElement>('[data-gorail]').forEach(el =>
        el.addEventListener('click', () => { d.onAlertGo(el.dataset.gorail!); notes.hidden = true; }));
    },
    openNotes(v) {
      notes.hidden = !v;
      if (v) gear.hidden = true;
    },
    openGear(v) {
      gear.hidden = !v;
      if (v) {
        notes.hidden = true;
        // Baris "Simpan sekarang" mengikuti stempel save (padanan vSet
        // game.js 568: 'Terakhir: hari X, HH:00' / 'Belum tersimpan').
        const sub = gear.querySelector('#g-save-sub') as HTMLElement | null;
        if (sub) sub.textContent = d.saveInfo ? d.saveInfo() : '—';
        // Slider volume mengikuti state SETIAP kali popover dibuka (padanan
        // vSet legacy yang me-render ulang tampilan pengaturan: `value=
        // Math.round(((S.set.vol||{})[k]||0)*100)` — game.js 571).
        const vol = (state.set.vol || {}) as Partial<Record<'amb' | 'mus' | 'sfx', number>>;
        for (const k of ['amb', 'mus', 'sfx'] as const) {
          const inp = gear.querySelector('#vol_' + k) as HTMLInputElement | null;
          if (inp) inp.value = String(Math.round((vol[k] || 0) * 100));
        }
      }
    },
    setTutorial(v) { paintTutorial(v); },
    toast(msg, kind) { pushToast(msg, kind || 'good'); },
    newsFlash(text, kind) {
      flash.innerHTML = '<i></i><span></span>';
      (flash.querySelector('span') as HTMLElement).textContent = text;
      flash.className = kind === 'bad' ? 'bad' : kind === 'good' ? 'good' : '';
      flash.hidden = false;
      flash.classList.remove('show');
      void flash.offsetWidth;
      flash.classList.add('show');
      window.clearTimeout(flashTimer);
      flashTimer = window.setTimeout(() => { flash.hidden = true; }, 5000);
    },
    dayRecap(day, netText, good) {
      recap.innerHTML = '<span></span><b></b>';
      (recap.querySelector('span') as HTMLElement).textContent = `Hari ${day} ditutup · laba`;
      const b = recap.querySelector('b') as HTMLElement;
      b.textContent = netText;
      b.className = good ? 'gn' : 'rd';
      recap.hidden = false;
      recap.classList.remove('show');
      void recap.offsetWidth;
      recap.classList.add('show');
      window.clearTimeout(recapTimer);
      recapTimer = window.setTimeout(() => { recap.hidden = true; }, 4000);
    },
    celebrate(title, sub) {
      cheer.innerHTML = '<b></b><span></span>';
      (cheer.querySelector('b') as HTMLElement).textContent = title;
      (cheer.querySelector('span') as HTMLElement).textContent = sub || '';
      cheer.hidden = false;
      cheer.classList.remove('show');
      void cheer.offsetWidth;
      cheer.classList.add('show');
      window.clearTimeout(cheerTimer);
      cheerTimer = window.setTimeout(() => { cheer.hidden = true; }, 3200);
    },
  };
}
