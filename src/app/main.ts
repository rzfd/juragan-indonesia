// Fase 4 — entry dunia v3: renderer PixiJS + aktor hidup (fase 3) + cangkang
// HUD/navigasi/minimap/panel kontekstual (fase 4), semuanya digerakkan SATU
// jam animasi delta-time.
// Fase 5 (subsistem 1): mode bangun penuh — ghost/grid/validasi/konfirmasi/
// animasi konstruksi/charge atomik + save (src/app/buildMode.ts di atas
// rumus murni src/ts/build.ts), state dari save pemain VER 3 bila ada
// (src/app/persist.ts — demo fixture tidak menimpa save pemain).
// Fase 5 (subsistem 2): aksi bangunan nyata di panel kontekstual —
// upgrade bisnis/aset, promosi, jeda produksi, resep, target stok,
// beli otomatis, beli porsi (src/ts/manage.ts, salinan EKSA legacy);
// tombol bawah Upgrade/Kelola mendarat di tombol aksi itu.
// Fase 5 (subsistem 2 lanjutan): mode pindah/rotasi/jual nyata —
// ghost bangunan terpilih, validasi petak tujuan tileOk, flip arah
// hadap, jual 50% investasi + konfirmasi (src/ts/move.ts salinan EKSA
// v2.js 214-216 + game.js 664); tombol Pindah bar bawah kini aktif.
// Fase 5 (subsistem 3 langkah 1): ekonomi per jam NYATA — event jam
// dunia menjalankan simHour murni (src/ts/economy.ts salinan EKSAK
// legacy) sehingga kas/permintaan/stok/produksi berjalan mengikuti jam
// dunia; rollover hari → endDay tutup buku + save (stempel jam nyata).
// Fase 5 (subsistem 3 langkah 2): logistik nyata — servis/beli armada +
// optimasi rute (src/ts/fleet.ts salinan EKSAK game.js 683-685) di panel
// Logistik; simHour mencatat pengiriman NYATA per jam (jurnal Shipment)
// → kurir dunia hidup spawn per pengiriman (src/ts/actors.ts
// spawnDelivery — bukan target dekoratif), muatan & status rute hidup.
// Fase 5 (subsistem 3 langkah 3): idle/offline report — rekonsiliasi
// waktu pergi sesuai aturan legacy (src/ts/offline.ts salinan EKSAK
// v2.js 225-231: 1 jam game per 2 menit nyata, cap 24 jam, guard kas),
// modal "Selamat datang kembali"/"Hasil saat offline" (src/app/offline.ts),
// lastTs dicatat tiap detik selama tab terlihat (padanan loop() game.js
// 742) sehingga jaraknya = waktu pergi murni — tab tersembunyi/ aplikasi
// tertutup direkonsiliasi saat kembali (KNOWN-ISSUES #34 selesai).
// Fase 5 (paritas penuh): alur Kelola terakhir jadi NYATA — slider harga
// (#price game.js 738/414), jadwal operasional (hopen/hclose game.js
// 736), pembelian item menu (buymenu game.js 665), penugasan karyawan
// (massign game.js 669) — semua lewat dispatcher bizAction yang sama
// (modul murni src/ts/manage.ts; save hanya saat sukses).
// Fase 5 (sapu sisa alur interaksi panel — KNOWN-ISSUES #41): aksi
// perusahaan NYATA di seksi rail — rekrut/pelatihan/naik level/
// berhentikan karyawan, mulai/percepat riset, klaim misi, pinjaman/
// cicil (dispatcher corpAction → modul murni src/ts/company.ts,
// salinan EKSA game.js 687-701; save hanya saat sukses).
// Fase 6 (subsistem 1): gerbang akun v3 di atas backend sendiri —
// login/daftar/tamu/ingat-saya + sesi dipulihkan saat boot
// (src/app/auth.ts di atas klien src/ts/backend.ts, kontrak
// docs/BACKEND.md); blok akun di popover pengaturan + gerbang overlay
// untuk tamu; galat jujur saat server tak terjangkau, tanpa pernah
// memalsukan auth sukses.
// Fase 6 (subsistem 2): cloud save versi-atomik + konflik + migrasi
// tamu (src/app/cloud.ts) — key save per akun, putSave baseVersion,
// 409 ditawarkan ke pemain (pakai cloud/pakai lokal/tanpa aksi), save
// lokal yang digantikan disalin ke key cadangan, push otomatis
// rollover (throttle) saat bermain sebagai akun.
// Fase 6 (subsistem 3): profil & pengaturan akun (src/app/profile.ts)
// — ganti nama perusahaan (sapu rename legacy game.js 707 lewat
// corpAction → renameCompany), ganti nama tampilan akun
// (PATCH /api/me), ganti kata sandi (POST /api/me/password — semua
// sesi dicabut → jujur reload ke gerbang, tanpa sukses palsu).
// Fase 6 (penutup): MIGRASI SAVE LAMA (KNOWN-ISSUES #31 selesai) —
// save VER 3 parsal dinormalkan lewat src/ts/migrate.ts (salinan EKSAK
// migrate() game.js 746 + ensureTiles v2.js 55) di loadSave SEBELUM
// dunia boot; salinan asli byte-persis ke key `…:backup:migrate`
// (never delete progress); versi asing tetap ditolak jujur (paritas
// start() legacy).
// Fase 8 (subsistem 1): PROFIL & KUALITAS ADAPTIF — monitor frame-time
// murni src/ts/quality.ts diberi makan tiap frame; level → skala
// densitas AMBIENT dunia (world.q — aktor lalu-lalang saja, sim tak
// tersentuh); hook __W3.perf()/debug.setQuality/setResolution untuk
// harness profiling (tools/profile.mjs) + uji browser; otomasi uji
// (webdriver) = ukur-saja demi determinisme suite.
// - Jam dunia (src/app/clock.ts): 1 jam game per detik pada 1x (konvensi
//   legacy loop()); jeda/1x/2x/4x di bar bawah menggerakkan jam DAN
//   simulasi aktor bersama (dt × kecepatan) — hujan/awan tetap hidup saat
//   jeda (visual, seperti legacy). Ekonomi jam-nyata (kas/pendapatan
//   berjalan) menyusul fase 5; fase 4 jujur menampilkan nilai save.
// - Sumber data tetap save fixture (tests/fixtures/save-v3.json) — state
//   yang sama dengan uji paritas legacy. HUD menampilkan nilai asli save
//   (nama/level/XP/kas/energi/jam/cuaca/suhu) lewat helper murni src/ts.
// - Panel kanan kontekstual: seksi rail + 8 tab bangunan terpilih
//   (src/app/shell/panels.ts); minimap klik → animasi kamera + seleksi.
// Jalur legacy dist/index.html tidak tersentuh oleh fase ini.
import { Application, Assets, type Spritesheet } from 'pixi.js';
import { CITY, REG, T as BIZ_T, validateCatalog } from '../ts/index';
import type { Asset, Biz, BizId, CityId, SaveState } from '../ts/types';
import { buildCityScene, cityLight, entitySprite, freeTile, pickAt, PLACEABLE, raining, weatherOf, type CitySceneModel, type SceneSprite } from '../ts/world';
import { actorEnv, actorView, bizOps, cargoOps, createActorSys, deliveryOps, spawnDelivery, stepActorSys } from '../ts/actors';
import { A as ASSET_A, alertsOf, clockStr, dailySummary, maxE, need, partOfDay, rankOf, rp, rps, tempAt, wxLabel } from '../ts/hud';
import { claimableOf, MAIN as MAIN_MISSIONS, missionProgress, worth } from '../ts/missions';
import { lbView, type LbState, type LeaderboardData } from '../ts/leaderboard';
import {
  assignStaff, buyMenu, buyPorsi, promoBiz, resetHours, setHours, setPrice,
  setRecipe, shiftTarget, toggleAutoBuy, togglePause,
  upgradeAsset, upgradeBiz, type ManageResult,
} from '../ts/manage';
import { simHour, type Shipment } from '../ts/economy';
import { buyVeh, optimizeRoutes, serviceVeh } from '../ts/fleet';
import {
  buyAsset, claimMission, fireStaff, gemsToCash, hireStaff, levelStaff,
  refillEnergy, repayLoan, renameCompany, rushResearch, sellFranchise,
  startResearch, takeLoan, trainStaff, type CompanyResult,
} from '../ts/company';
import {
  buyBumbuManual, buyDaging, sellDaging, shiftReserve, toggleSetting, type MarketResult,
} from '../ts/market';
import { newGameSave } from '../ts/newgame';
import { offlinePending } from '../ts/offline';
import { createQualityMonitor, Q_DENSITY, type QualityMonitor } from '../ts/quality';
import { TUT, tutCard, tutEvent, tutReset, tutSkip, type TutAdvance } from '../ts/tutorial';
import { createAudio, type AudioEngine } from '../ts/audio';
import { createOffline, type OfflineUI } from './offline';
import { createGemshop, type GemshopUI } from './gemshop';
import { createNewgame, type NewgameUI } from './newgame';
import { browserAuthStorage, createBackend, BackendError, type BackendUser } from '../ts/backend';
import { createGate } from './auth';
import { createCloud, cloudStatusText } from './cloud';
import { createProfile } from './profile';
import { accountSaveKey, SAVE_KEY_BASE } from '../ts/types';
import { createCityStage, type CityStage } from './world/cityStage';
import { createCamera, type CityCamera } from './world/camera';
import { createMarkers, type MarkerCat, type MarkerInfo, type Markers } from './world/markers';
import { createWorldFx, type WorldFx } from './world/fx';
import { createActorLayer, type ActorLayer } from './world/actorLayer';
import { createAmbience, type Ambience } from './world/ambience';
import { renderCitySceneSVG, type AtlasIndex } from './world/svgRef';
import { createBuildLayer, type BuildLayer } from './world/buildLayer';
import { createBuildMode, type BuildMode } from './buildMode';
import { createMoveMode, type CityTool, type MoveMode, type PickedInfo } from './moveMode';
import { createSheet } from './sheet';
import { loadSave, makePersister, migrateBackupKey, newGameBackupKey, readRawSave, recoverSaveFromIdb, writeRawSave } from './persist';
import { createIdbMirror } from '../ts/idb';
import { createClock, type WorldClock } from './clock';
import { createShell, RAIL, type Shell } from './shell/shell';
import { createPanel, type CtxPanel, type SectionId } from './shell/panels';
import { createMiniMap, miniPick, type MiniMap } from './shell/minimap';

const $ = <T extends HTMLElement>(id: string): T => {
  const el = document.getElementById(id);
  if (!el) throw new Error('#' + id + ' tidak ditemukan');
  return el as T;
};

const CITY_ID = 'sukamaju' as const;
type AtlasJson = { frames: Record<string, { frame: { x: number; y: number; w: number; h: number } }>; meta: { size: { w: number; h: number } } };

/** Preferensi shell (gerbang-tamu; audio kini di SAVE game — fase 7) —
 *  key sendiri, tidak menyentuh save game. (prefs.muted era stopgap
 *  fase 4 dibiarkan di localStorage bila ada: tidak dipakai, tidak
 *  dihapus — bukan data game.) */
const PREFS_KEY = 'juragan-indonesia-v3:prefs';
const loadPrefs = (): { muted?: boolean; guest?: boolean } => {
  try { return JSON.parse(localStorage.getItem(PREFS_KEY) || '{}'); } catch { return {}; }
};
const savePrefs = (p: { guest?: boolean }): void => {
  try { localStorage.setItem(PREFS_KEY, JSON.stringify(p)); } catch { /* hilang tak masalah */ }
};

/**
 * FASE 8 SUBSISTEM 3 — PWA: daftarkan service worker app shell (sw.js
 * diakar dist — scope '/'). Dipanggil main() SEKARANG non-blocking.
 * JUJUR: build produksi saja (dev tanpa SW — cache basi tidak pernah
 * mengganggu pengembangan); http(s) saja (file:// tanpa SW); navigator
 * tanpa serviceWorker → no-op; setiap kegagalan = console.info, TIDAK
 * PERNAH error halaman — PWA adalah lapisan tambahan, bukan prasyarat.
 */
function registerServiceWorker(): void {
  try {
    const env = (import.meta as unknown as { env?: Record<string, string | boolean | undefined> }).env;
    const prod = !!env && env.PROD === true;
    const httpish = location.protocol === 'http:' || location.protocol === 'https:';
    if (!prod || !httpish || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('./sw.js').then(
      reg => console.info('Service worker v3 terpasang (scope ' + reg.scope + ') — app shell siap dipakai offline.'),
      err => console.info('Service worker tidak terpasang (game tetap jalan normal): ' + err),
    );
  } catch { /* fail-soft: PWA tidak pernah mematikan boot */ }
}

/** Layar pembuka: memudar begitu modul game mulai jalan (gerbang/dunia menyusul di bawahnya). */
function dropSplash(): void {
  const el = document.getElementById('splash');
  if (!el) return;
  el.classList.add('gone');
  window.setTimeout(() => el.remove(), 600);
}

async function main(): Promise<void> {
  dropSplash();
  const errs = validateCatalog();
  if (errs.length) console.error('validateCatalog', errs);

  // Atlas dari sprite yang sama dengan pack legacy (tools/build_atlas.py).
  const atlasJson: AtlasJson = await fetch('atlas.json').then(r => r.json());
  const atlasIndex: AtlasIndex = Object.fromEntries(
    Object.entries(atlasJson.frames).map(([k, f]) => [k, f.frame]));

  /* ---------- fase 8 subsistem 3 — PWA: service worker app shell ----------
   * Register SEKARANG (non-blocking — tidak menunggu gerbang dunia)
   * supaya precache (index/atlas/manifest) mulai mengisi sejak boot.
   * HANYA build produksi (import.meta.env.PROD — dev tetap TANPA SW
   * agar cache basi tidak pernah mengganggu pengembangan), protokol
   * http(s) (file:// jujur tanpa SW), navigator yang mendukung. Gagal
   * mendaftar = console.info jujur; game tetap jalan normal (PWA
   * tidak pernah mematikan jalur boot). sw.js tidak pernah menyentuh
   * /api/* (auth/cloud/leaderboard SELALU jaringan) — uji browser W121–
   * W125. */
  void registerServiceWorker();

  /* ---------- fase 6 — gerbang akun (backend sendiri, docs/BACKEND.md) ----------
   * Urutan boot spec §Application flow: restore session → login/register/
   * guest → load save → dunia. Sesi tersimpan (StoredAuth — ingat-saya:
   * localStorage 30 hari / sessionStorage 12 jam) dipulihkan DULU lewat
   * api.restore(); gerbang hanya tampil bila tidak ada sesi. Pilihan tamu
   * diingat di prefs → boot berikutnya langsung ke dunia (gerbang tetap
   * bisa dibuka dari popover pengaturan). JUJUR: server tak terjangkau →
   * banner + tombol tamu tetap hidup; tidak pernah memalsukan auth sukses
   * (uji: tests/auth.test.js + blok browser W85–W87).
   *
   * Fase 6 SUBSISTEM 2 — cloud save versi-atomik (src/app/cloud.ts):
   * - key save per akun `juragan-indonesia-v3:<userId>` (tamu = key dasar);
   * - setelah identitas akun diketahui (restore ATAU gerbang) →
   *   cloud.afterLogin SEBELUM loadSave: migrasi tamu (putSave base 0),
   *   muat-cloud perangkat baru, dan tawaran "cloud lebih baru" semua
   *   menulis key akun DULU supaya dunia boot dari keputusan itu;
   * - konflik (409) SELALU ditawarkan ke pemain — tidak pernah menimpa
   *   diam-diam; save lokal yang digantikan disalin ke key cadangan;
   * - push otomatis (throttle 30 dtk) setiap rollover hari saat bermain
   *   sebagai akun; gagal = status jujur, tidak pernah sukses palsu.
   */
  const prefs = loadPrefs();
  const authStore = browserAuthStorage();
  const api = createBackend({
    baseUrl: (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_API_URL ?? '',
    storage: authStore,
  });
  let account: BackendUser | null = null;
  try { account = await api.restore(); } catch { account = null; }
  if (!account && !prefs.guest) {
    const gate = createGate({
      api, storage: authStore,
      atlas: atlasIndex, atlasW: atlasJson.meta.size.w, atlasH: atlasJson.meta.size.h,
    });
    const res = await gate.open();
    if (res.mode === 'guest') savePrefs({ ...prefs, guest: true });
    else account = res.user;
  }

  /** Key save aktif: key dasar (tamu) atau key akun (fase 6 subsistem 2). */
  let saveKey = SAVE_KEY_BASE;
  /** Shell dipasang belakangan (fase 4) — onStatus cloud bisa menyala
   *  SEBELUM shell dibuat (afterLogin di boot) → guard lewat ref ini. */
  let shellRef: Shell | null = null;
  const cloud = createCloud({
    api,
    accountId: () => (account ? account.id : null),
    guestRaw: () => readRawSave(SAVE_KEY_BASE),
    accountRaw: () => (account ? readRawSave(accountSaveKey(account.id)) : null),
    writeAccount: raw => !!account && writeRawSave(accountSaveKey(account.id), raw),
    backupAccount: raw => !!account && writeRawSave(SAVE_KEY_BASE + ':backup:' + account.id, raw),
    onStatus: () => refreshAccountUI(),
    reload: () => location.reload(),
  });
  if (account) {
    saveKey = accountSaveKey(account.id);
    await cloud.afterLogin(account, 'boot');   // keputusan (migrasi/muat/banding) sebelum dunia dimuat
  }

  // Model dunia dari save pemain di key aktif bila ada (VER 3 — kini save
  // PARSAL dinormalkan dulu lewat migrateSave, padanan migrate() legacy
  // di start(); salinan asli ke key cadangan — never delete progress),
  // jika tidak fixture demo — hari 62 jam 0 (malam, tint aktif). Demo
  // fixture TIDAK menimpa save pemain (kebijakan src/app/persist.ts).
  //
  // FASE 8 SUBSISTEM 3 — cermin IndexedDB dipulihkan LEBIH DULU (hanya
  // bila key aktif BENAR-BENAR kosong; save yang ada TIDAK PERNAH
  // ditimpa) supaya loadSave berjalan persis jalur normal di atas
  // progres yang sama. Cermin ditulis ulang oleh persister setiap save
  // (fire-and-forget; bahkan saat localStorage menolak kuota).
  const idbMirror = createIdbMirror();
  const idbRecovery = await recoverSaveFromIdb(saveKey);
  if (idbRecovery.restored) {
    console.info('Save localStorage di ' + saveKey + ' kosong — dipulihkan dari cermin IndexedDB.'
      + (idbRecovery.writeBack ? ' Salinan ditulis balik ke localStorage.' : ' GAGAL menulis balik ke localStorage (kuota?) — salinan IndexedDB tetap utuh.'));
  }
  const { state, origin, migrated } = loadSave(saveKey);
  const persister = makePersister(origin, () => saveKey, idbMirror);

  /* ---------- fase 7 subsistem 2 — mesin audio (salinan EKSAK legacy) ----------
   * src/ts/audio.ts = AU/auInit/auApply/tone/auMusic/sfx v2.js 34–44
   * (ambient kota noise-loop + musik 16-langkah + SFX ok/err/coin/UI —
   * TANPA file eksternal). state disimpan sebagai referensi: set.mute/
   * set.vol (ternormalisasi migrate fase 6) langsung menggerakkan mesin.
   * RESPECT AUTOPLAY: ctx dibuat DI DALAM gesture (padanan pointerdown
   * game.js 739 `if(!S.set.mute)auInit()`) + resume() tambahan bila ctx
   * tertahan (penyimpangan jujur terdokumentasi di header modul).
   * Panggilan sfx per tempat legacy: toast → ok/err (v2.js 27), bangun
   * sukses → coin (kconfirm game.js 716), klik aksi → tap (delegasi
   * game.js 729). */
  const audio: AudioEngine = createAudio(state);
  const scene: CitySceneModel = buildCityScene(state, CITY_ID);

  // Jam dunia: 1x = 1 jam game/detik (konvensi legacy); jeda = 0x.
  const clock: WorldClock = createClock(state.day, state.hour, 1);
  const wseed = typeof state.wseed === 'number' ? state.wseed : 7;
  let envHour = clock.hour;
  let env = actorEnv(state, CITY_ID, envHour);

  let selected: SceneSprite | null = null;
  let refMode = false;
  let camera: CityCamera | null = null;
  let stage: CityStage | null = null;
  let sys: ReturnType<typeof createActorSys> | null = null;
  let actors: ActorLayer | null = null;
  let ambience: Ambience | null = null;
  let pixiApp: Application | null = null;
  let buildLayer: BuildLayer | null = null;
  let bm: BuildMode | null = null;
  let mm: MoveMode | null = null;
  let offline: OfflineUI | null = null;

  /** Jurnal pengiriman NYATA terakhir (ring 64 — observasi simHour):
   *  menggerakkan kurir dunia hidup (spawnDelivery per kiriman) + baris
   *  muatan rute di panel Logistik. Tidak pernah masuk save game. */
  const shipLog: Shipment[] = [];

  /** Antrean visual kiriman tertunda (armada layar penuh / portal ramai saat
   *  jam berganti): pengiriman SUDAH tercatat di sim (jurnal + stok bergerak
   *  — aturan legacy); kurir visualnya menyusul begitu ada slot, di-drain
   *  tiap frame ticker (murah — hampir selalu kosong). Batas 48: buang
   *  tertua (lapisan kosmetik, bukan sim). Tanpa ini penolakan spawn
   *  permanen: lalu lintas ambient menjaga pool di MAX_VEH dan kiriman
   *  logistik (entri terakhir per jam) selalu kalah slot (akar flake
   *  KNOWN-ISSUES #37 — terbukti diagnostik node 0/13 vs 6/7 sys segar). */
  const shipPending: { to: string; amt: number }[] = [];

  function drainShipPending(): void {
    for (let i = 0; i < shipPending.length; ) {
      const p = shipPending[i];
      if (sys && sys.doors[p.to] && spawnDelivery(sys, p.to, p.amt)) shipPending.splice(i, 1);
      else i++;
    }
  }

  /** Sebar jurnal satu jam: catat ring + antre kurir per kiriman nyata
   *  (hanya bila target ada di kota scene ini — kiriman kota lain tetap
   *  tercatat di sim, tanpa visual di scene ini). */
  function pushShips(ships: Shipment[]): void {
    for (const s of ships) {
      shipLog.push(s);
      if (sys && sys.doors[s.to]) {
        if (shipPending.length >= 48) shipPending.shift();
        shipPending.push({ to: s.to, amt: s.amt });
      }
    }
    if (shipLog.length > 64) shipLog.splice(0, shipLog.length - 64);
    drainShipPending();
  }

  /**
   * Satu jam ekonomi (ticker jam dunia DAN hook debug.simHours — wiring
   * identik): simHour murni + jurnal pengiriman → kurir nyata; rollover
   * hari → save (stempel jam dunia, kebijakan persist fase 5).
   */
  function runSimHour(): boolean {
    const ships: Shipment[] = [];
    const d0 = state.day;
    simHour(state, ships);
    pushShips(ships);
    if (state.day !== d0) {
      persister.save(state);
      // Push otomatis (fase 6 subsistem 2): hanya saat bermain SEBAGAI
      // akun dengan save lokal akun — throttle 30 dtk di cloud.ts; gagal
      // jaringan/konflik = status jujur di popover (409 tidak pernah
      // diresolusi diam-diam; auto-push berhenti sampai pemain memutus).
      if (account && origin === 'local' && saveKey === accountSaveKey(account.id)) void cloud.push('auto');
      return true;
    }
    return false;
  }

  /** Segarkan panel Bangun bila sedang terbuka (no-op untuk seksi lain). */
  function refreshBuildPanel(): void {
    const m = panel.mode();
    if (m.kind === 'section' && m.id === 'bangun') panel.openSection('bangun');
  }

  /** Segarkan panel Pindah bila sedang terbuka (no-op untuk seksi lain). */
  function refreshMovePanel(): void {
    const m = panel.mode();
    if (m.kind === 'section' && m.id === 'pindah') panel.openSection('pindah');
  }

  /* ---------- pilih entitas (klik petak / minimap / baris panel) ---------- */

  function select(sp: SceneSprite | null): void {
    selected = sp;
    stage?.select(sp ? sp.tile! : null);
    minimap.setSelection(sp ? sp.tile! : null);
    if (sp && sp.id) panel.openBuilding(sp.id);
    else if (panel.mode().kind === 'building') panel.clear();
    if (refMode) refreshRef();
  }

  /** Fokus kamera + pilih bisnis dari panel (baris klik / tombol bawah). */
  function focusBiz(id: string): void {
    const sp = scene.entities.find(e => e.id === id) || null;
    if (sp && camera && sp.tile) {
      const [x, y] = [sp.x, sp.y];
      camera.viewport.animate({ time: 300, ease: 'easeInOutSine', position: { x, y } });
    }
    select(sp);
    if (!sp) {
      // bisnis di kota lain: buka panel tanpa fokus (satu kota per scene v3).
      panel.openBuilding(id);
      shell.setRailActive(null);
    }
  }

  /* ---------- aksi bangunan (fase 5 subsistem 2) ---------- */

  /** Hook dunia untuk aset yang baru dibeli (dipasang setelah stage Pixi
   *  hidup di bawah; null sebelum itu / tanpa WebGL — aset tetap
   *  tersimpan di state, hanya tanpa sprite hidup saat itu). */
  let placeAssetWorld: ((a: Asset) => void) | null = null;

  /**
   * Toast kemajuan tutorial (teks EKSAK v2.js 31: 'Tutorial x/y selesai,
   * +20 permata') — lapisan aplikasi atas laporan modul murni.
   */
  function tutToast(adv: TutAdvance | null): void {
    if (adv) shell.toast('Tutorial ' + adv.step + '/' + adv.total + ' selesai, +20 permata', 'good');
  }

  /**
   * Dispatcher aksi panel bangunan → modul murni src/ts/manage.ts (salinan
   * EKSA upbiz/upasset/promo/pause/recipe/target/autobuy/buyporsi legacy).
   * SUKES: save mengikuti kebijakan fase 5 (hanya save pemain; demo fixture
   * tidak pernah menimpa) + HUD disegarkan seketika. GAGAL: state tak
   * tersentuh sama sekali (dibuktikan tests/manage.test.js) — cukup
   * kembalikan pesan untuk panel, tanpa save.
   */
  function bizAction(action: string, id: string, arg?: string): { ok: boolean; msg: string } {
    // Tutorial kontekstual (fase 7) — panggilan salinan PER TEMPAT legacy:
    // target/buyporsi → tut('stock') SEBELUM guard bayar (game.js 672/674 —
    // quirk legacy: kemajuan langkah tetap tercatat walau pembayaran gagal,
    // disalin apa adanya); massign → tut('worker') PRE (game.js 669);
    // price → listener input #price game.js 738 PRE.
    let preAdv: TutAdvance | null = null;
    if (action === 'target' || action === 'buyporsi') preAdv = tutEvent(state, 'stock');
    else if (action === 'massign') preAdv = tutEvent(state, 'worker');
    else if (action === 'price') preAdv = tutEvent(state, 'price');
    if (preAdv) tutToast(preAdv);
    let r: ManageResult;
    switch (action) {
      case 'upgrade': r = upgradeBiz(state, id); break;
      case 'upasset': r = upgradeAsset(state, id); break;
      case 'promo': r = promoBiz(state, id); break;
      case 'pause': r = togglePause(state, id); break;
      case 'recipe': r = setRecipe(state, id, arg || 'auto'); break;
      case 'target': r = shiftTarget(state, id, Number(arg || 0)); break;
      case 'autobuy': r = toggleAutoBuy(state, id); break;
      case 'buyporsi': r = buyPorsi(state, id); break;
      // fase 5 paritas penuh (alur Kelola yang tadinya "menyusul"):
      case 'price': r = setPrice(state, id, Number(arg || 0)); break;
      case 'buymenu': r = buyMenu(state, id, arg || ''); break;
      case 'hopen': r = setHours(state, id, 'open', Number(arg || 0)); break;
      case 'hclose': r = setHours(state, id, 'close', Number(arg || 0)); break;
      case 'hreset': r = resetHours(state, id); break;
      case 'massign': r = assignStaff(state, id, arg || ''); break;
      default: return { ok: false, msg: 'Aksi tidak dikenal.' };
    }
    if (r.ok) {
      // Perluasan spec fase 7: langkah 'upe'/'auto' maju SETELAH sukses.
      if (action === 'upgrade' || action === 'upasset') tutToast(tutEvent(state, 'upe'));
      if (action === 'autobuy') tutToast(tutEvent(state, 'auto'));
      // game feel: aksi sukses dirayakan DI bangunannya (pantul + kilau)
      if (stage && fx && (action === 'upgrade' || action === 'upasset' || action === 'promo')) {
        const top = stage.topOf(id);
        stage.pulse(id);
        if (top) {
          fx.burst(top.x, top.y + 18, 'spark');
          if (action !== 'promo') {
            const lv = (state.biz.find(b => b.id === id) || state.assets.find(a => a.id === id))?.lvl;
            if (lv) fx.floatText(top.x, top.y - 26, 'Lv ' + lv, 0xb8892a);
          } else fx.floatText(top.x, top.y - 26, 'Promo!', 0xd0675c);
        }
      }
      const wrote = persister.save(state);   // no-op demo fixture (tidak menimpa save pemain)
      if (origin === 'fixture' && !wrote) console.info('Aksi tersimpan di memori sesi (demo fixture tidak menulis localStorage).');
      if (pixiApp) updateHud(pixiApp.ticker.FPS);
    } else if (preAdv) {
      // PRE kemajuan tercatat walau aksi gagal (urutan legacy 672/674/738) —
      // simpan kemajuan itu (kebijakan persist fase 5; tanpa ini +20 permata
      // hilang saat reload — mutasi tetap identik dengan legacy).
      persister.save(state);
    }
    return { ok: r.ok, msg: r.msg };
  }

  /**
   * Dispatcher aksi armada panel Logistik → modul murni src/ts/fleet.ts
   * (salinan EKSAK servis/buyveh/route legacy game.js 683-685). SUKSES:
   * save mengikuti kebijakan fase 5 + HUD disegarkan seketika. GAGAL:
   * state tak tersentuh (dibuktikan tests/fleet.test.js) — pesan merah.
   */
  function fleetAction(action: string, arg?: string): { ok: boolean; msg: string } {
    let r: ManageResult;
    switch (action) {
      case 'servis': r = serviceVeh(state, arg || ''); break;
      case 'buyveh': r = buyVeh(state, arg || ''); break;
      case 'routeopt': r = optimizeRoutes(state); break;
      default: return { ok: false, msg: 'Aksi tidak dikenal.' };
    }
    if (r.ok) {
      const wrote = persister.save(state);   // no-op demo fixture (tidak menimpa save pemain)
      if (origin === 'fixture' && !wrote) console.info('Aksi armada tersimpan di memori sesi (demo fixture tidak menulis localStorage).');
      if (pixiApp) updateHud(pixiApp.ticker.FPS);
    }
    return { ok: r.ok, msg: r.msg };
  }

  /**
   * Dispatcher aksi perusahaan seksi rail (SDM/Riset/Misi/Keuangan) →
   * modul murni src/ts/company.ts (salinan EKSAK hire/train/lvlstaff/
   * fire/dores/rushres/claim/loan/repay legacy game.js 687-701).
   * SUKSES: save mengikuti kebijakan fase 5 (hanya save pemain; demo
   * fixture tidak pernah menimpa) + HUD disegarkan seketika. GAGAL:
   * state tak tersentuh sama sekali (dibuktikan tests/company.test.js
   * banding JSON penuh termasuk seed RNG) — cukup pesan merah, tanpa save.
   */
  function corpAction(action: string, arg?: string): { ok: boolean; msg: string } {
    let r: CompanyResult;
    switch (action) {
      case 'hire': r = hireStaff(state, arg || ''); break;
      case 'train': r = trainStaff(state, arg || ''); break;
      case 'lvlstaff': r = levelStaff(state, arg || ''); break;
      case 'fire': r = fireStaff(state, arg || ''); break;
      case 'dores': r = startResearch(state, arg || ''); break;
      case 'rushres': r = rushResearch(state); break;
      case 'claim': r = claimMission(state, arg || ''); break;
      case 'loan': r = takeLoan(state, Number(arg || 0)); break;
      case 'repay': r = arg === 'all' ? repayLoan(state, 'all') : repayLoan(state, Number(arg || 0)); break;
      // fase 6 subsistem 3 — sapu aksi legacy rename (game.js 707):
      // nama perusahaan dari popover pengaturan (UI src/app/profile.ts).
      case 'rename': r = renameCompany(state, arg || ''); break;
      // fase 7 #43 — sapu aksi legacy tanpa tombol v3 (KNOWN-ISSUES
      // #43): buyasset 694 (kota = kota dunia aktif, padanan U.city
      // legacy), sellfr 703, refill 705, gem2cash 706 (toko permata
      // dibuka dari chip energi HUD — modal src/app/gemshop.ts).
      case 'buyasset': r = buyAsset(state, arg || '', CITY_ID); break;
      case 'sellfr': r = sellFranchise(state, (arg || '') as CityId); break;
      case 'refill': r = refillEnergy(state); break;
      case 'gem2cash': r = gemsToCash(state); break;
      // aksi PASAR manual (src/ts/market.ts — game.js 678-682):
      // hasil dinormalkan ke CompanyResult (dispatcher hanya memakai
      // ok+msg; alasan tolakan tampil di pesannya masing-masing).
      case 'bumbu': case 'buydaging': case 'selldaging': case 'reserve': case 'set': {
        const m: MarketResult =
          action === 'bumbu' ? buyBumbuManual(state, Number(arg || 0))
          : action === 'buydaging' ? buyDaging(state)
          : action === 'selldaging' ? sellDaging(state)
          : action === 'reserve' ? shiftReserve(state, Number(arg || 0))
          : toggleSetting(state, arg || '');
        r = m.ok ? { ok: true, msg: m.msg } : { ok: false, reason: 'tidakada', msg: m.msg };
        break;
      }
      default: return { ok: false, msg: 'Aksi tidak dikenal.' };
    }
    if (r.ok && action === 'claim' && fx && camera) {
      // game feel: klaim misi sukses → kilau di tengah layar + bunyi koin (hadiah sudah masuk state)
      const c = camera.viewport.center;
      fx.burst(c.x, c.y, 'spark');
      audio.sfx('coin');
    }
    if (r.ok) {
      // Tutorial kontekstual (fase 7): hire legacy memanggil tut('worker')
      // SETELAH sukses (game.js 687) — KNOWN-ISSUES #39 selesai.
      if (action === 'hire') tutToast(tutEvent(state, 'worker'));
      // Aset properti baru (kos/gudang/lahan) tampil di dunia TANPA
      // reload: buyasset legacy membiarkan petak kosong (baru diisi
      // ensureTiles() MIGRATE saat boot berikutnya) — v3 menjalankan
      // freeTile (fungsi legacy yang sama) SEKARANG, lalu menempatkan
      // sprite lewat hook placeAssetWorld (dipasang setelah stage hidup;
      // satu kota per scene #26 → hanya aset kota dunia aktif yang
      // dirender, aset kota lain tetap tersimpan & terhitung).
      if (action === 'buyasset') {
        const a = state.assets[state.assets.length - 1];
        if (a && PLACEABLE[a.type] && !a.tile) {
          a.tile = freeTile(state, a.city);
          if (a.tile && a.city === CITY_ID) placeAssetWorld?.(a);
        }
      }
      const wrote = persister.save(state);   // no-op demo fixture (tidak menimpa save pemain)
      if (origin === 'fixture' && !wrote) console.info('Aksi perusahaan tersimpan di memori sesi (demo fixture tidak menulis localStorage).');
      if (pixiApp) updateHud(pixiApp.ticker.FPS);
    }
    return { ok: r.ok, msg: r.msg };
  }

  /* ---------- fase 6 subsistem 4 — leaderboard (GET /api/leaderboard) ----------
   * Peringkat pemain = hitungan SERVER atas save VER 3 yang diunggah
   * — SEMENTARA, belum anti-curang karena isi save dikirim klien
   * (spec §Cloud persistence: label provisional). Diambil SAAT seksi
   * Peringkat dibuka / tombol "Muat ulang" (tanpa polling); tamu =
   * tampilan lokal jujur TANPA jaringan. Gagal jaringan/kontrak →
   * pesan jujur; data terakhir yang berhasil tetap tampil (dilabel).
   */
  let lbFetch: { status: LbState['status']; data: LeaderboardData | null; error: string | null; at: number } | null = null;

  const lbSnapshot = (): LbState => ({
    guest: !account,                       // live: ikut identitas akun saat ini
    status: lbFetch?.status ?? 'idle',
    data: lbFetch?.data ?? null,
    error: lbFetch?.error ?? null,
    at: lbFetch?.at ?? 0,
  });

  /** Segarkan panel Peringkat bila sedang terbuka (no-op seksi lain). */
  function refreshLbPanel(): void {
    const m = panel.mode();
    if (m.kind === 'section' && m.id === 'peringkat') panel.openSection('peringkat');
  }

  async function ensureLeaderboard(): Promise<void> {
    if (!account) return;                  // tamu: tanpa jaringan, tampilan lokal jujur
    if (lbFetch?.status === 'loading') return;
    const prev = lbFetch?.data ?? null;    // data lama tetap tampil saat memuat
    lbFetch = { status: 'loading', data: prev, error: null, at: Date.now() };
    refreshLbPanel();
    try {
      const data = await api.leaderboard();
      lbFetch = { status: 'ok', data, error: null, at: Date.now() };
    } catch (err) {
      lbFetch = {
        status: 'error',
        data: prev,
        error: err instanceof BackendError ? err.message : 'galat tak dikenal',
        at: Date.now(),
      };
    }
    refreshLbPanel();
  }

  /* ---------- panel kontekstual ---------- */

  const panel: CtxPanel = createPanel({
    state, city: CITY_ID, atlas: atlasIndex,
    atlasW: atlasJson.meta.size.w, atlasH: atlasJson.meta.size.h,
    hour: () => clock.hour,
    onPickBiz: focusBiz,
    onClose() { panel.clear(); shell.setRailActive('dunia'); },
    buildUI: () => bm ? bm.ui : null,
    onBuildPick(type) { bm?.pickType(type as BizId); },
    onBuildCancel() {
      if (!bm) return;
      if (bm.snapshot().pending) bm.cancel();
      else bm.exit();
    },
    onBuildConfirm() { bm?.confirm(); },
    onBizAction(action, id, arg) { return bizAction(action, id, arg); },
    moveUI: () => mm ? mm.ui : null,
    movePicked: () => mm ? mm.pickedInfo() : null,
    movePending: () => mm ? mm.pendingInfo() : null,
    onMoveTool(tool) { mm?.setTool(tool as CityTool); },
    onMoveCancel() {
      if (!mm) return;
      if (mm.snapshot().pendingSell) mm.cancel();
      else mm.exit();
    },
    onMoveConfirmSell() { mm?.confirmSell(); },
    onFleetAction(action, arg) { return fleetAction(action, arg); },
    onCorpAction(action, arg) { return corpAction(action, arg); },
    ships: () => shipLog,
    leaderboard: () => lbSnapshot(),
    onLeaderboardRefresh() { void ensureLeaderboard(); },
  });

  /* ---------- minimap ---------- */

  const minimap: MiniMap = createMiniMap(scene);
  const mmhead = document.createElement('div');
  mmhead.className = 'mmaphd';
  mmhead.innerHTML = `<span><small class="reg">Wilayah: ${REG[CITY[CITY_ID].r].n}</small><b id="city">${CITY[CITY_ID].n}</b></span><span id="count">${scene.entities.length} / ${scene.sprites.length - scene.entities.length}</span>`;
  minimap.root.prepend(mmhead);
  const countEl = mmhead.querySelector('#count') as HTMLElement;
  minimap.onClickWorld((x, y, tile) => {
    if (camera) camera.viewport.animate({ time: 250, ease: 'easeInOutSine', position: { x, y } });
    if (bm?.active) bm.exit();      // memilih via minimap meninggalkan mode kota
    if (mm?.active) mm.exit();
    select(miniPick(scene, tile));
  });

  /* ---------- ringkasan harian ---------- */

  /** Kartu ringkasan terbuka? (menghemat DOM: isi ulang hanya saat terbuka). */
  const sumOpen = (): boolean =>
    !!document.getElementById('sum') && document.getElementById('sum')!.classList.contains('open');

  function fillSummary(): void {
    const { today, yesterday } = dailySummary(state);
    const net = today.inc - today.exp;
    const el = document.getElementById('sumbody');
    if (!el) return;
    el.innerHTML =
      `<div class="row"><span class="grow small">Pendapatan</span><b class="gn nw">${rps(today.inc)}</b></div>
       <div class="row"><span class="grow small">Pengeluaran</span><b class="rd nw">${rps(today.exp)}</b></div>
       <div class="row"><span class="grow small">Laba bersih</span><b class="nw">${rps(net)}</b></div>`
      + (yesterday ? `<div class="row"><span class="grow small">Kemarin (hari ${yesterday.day})</span>
        <b class="nw ${yesterday.inc - yesterday.exp < 0 ? 'rd' : 'gn'}">${rps(yesterday.inc - yesterday.exp)}</b></div>` : '')
      + '<p class="note">Angka berjalan mengikuti jam dunia (ekonomi per jam, rumus legacy simHour — fase 5); tutup buku tengah malam memindahkan hari ini ke riwayat.</p>';
    const netEl = document.getElementById('sumnet');
    if (netEl) netEl.textContent = rps(net);
  }

  /* ---------- cangkang (HUD/rail/bar bawah/popover) ---------- */

  /* Audio fase 7: sumber kebenaran mute/vol = SAVE (state.set — salinan
   * A_ACT.mute game.js 719 + listener input data-vol game.js 738), BUKAN
   * lagi preferensi shell prefs (stopgap fase 4, KNOWN-ISSUES #25 selesai).
   * prefs.muted lama di localStorage dibiarkan apa adanya (tidak dipakai,
   * tidak dihapus — bukan data game). */

  /** Pasang identitas akun + status sinkron cloud ke popover pengaturan
   *  (null = tamu). Dipanggil dari onStatus cloud SEBELUM shell dibuat →
   *  guard shellRef (status terakhir dibaca ulang saat shell siap). */
  function refreshAccountUI(): void {
    if (!shellRef) return;
    shellRef.setAccount(account ? { username: account.username, displayName: account.displayName, email: account.email, verified: account.emailVerified } : null);
    shellRef.setCloud(account ? cloudStatusText(cloud.status()) : null);
  }

  /* ---------- fase 6 subsistem 3 — profil & pengaturan akun ----------
   * Modal di src/app/profile.ts di atas baris popover pengaturan:
   * - 'corp'   : ganti nama perusahaan → corpAction('rename') →
   *              renameCompany murni (game.js 707: trim/slice 28) +
   *              save kebijakan fase 5 + HUD #hudname segar;
   * - 'dname'  : PATCH /api/me {displayName} — kontrak 1–40 karakter;
   *              sukses → identitas akun lokal = respons server;
   * - 'pass'   : POST /api/me/password — kontrak: SEMUA sesi dicabut
   *              server → flush live → disk dulu (progres tak pernah
   *              hilang), prefs tamu dibersihkan (boot berikutnya
   *              menampilkan GERBANG, bukan diam-diam jadi tamu), lalu
   *              reload — jujur kembali ke gerbang, tanpa sukses palsu.
   */
  const profile = createProfile({
    state,
    api,
    account: () => account,
    rename: v => corpAction('rename', v),
    onRenamed: () => refreshAccountUI(),       // baris popover mengikuti state.name
    onAccount(user) {
      account = user;                           // displayName baru dari respons server
      refreshAccountUI();
    },
    beforeGateReload() {
      if (origin === 'local') persister.save(state);   // never lose progress
      savePrefs({ ...loadPrefs(), guest: false });     // boot berikutnya = gerbang
    },
    reload: () => location.reload(),
  });
  document.body.append(profile.root);

  /* ---------- fase 7 #43 — toko permata + game baru (sapu #43) ----------
   * gemshop game.js 704 (dibuka chip energi HUD — padanan chipc 369) +
   * newgame 709 (modal skenario/konfirmasi src/app/newgame.ts). Aksi
   * lewat dispatcher corpAction yang sama (modul murni company.ts). */
  const gemshop: GemshopUI = createGemshop({ state, onAction: a => corpAction(a) });
  document.body.append(gemshop.root);
  const ngUI: NewgameUI = createNewgame({ state, onConfirm: executeNewgame });
  document.body.append(ngUI.root);

  let gateOpen = false;
  /** Gerbang DI ATAS dunia hidup (pemain tamu ingin masuk, dari popover
   *  pengaturan): dunia dijeda selama gerbang + keputusan cloud terbuka
   *  (jam + ekonomi + aktor — satu kebijakan jeda), lanjut mengikuti
   *  kondisi jeda pemain sebelumnya. Sukses → identitas + keputusan sinkron
   *  cloud (migrasi tamu dijalankan mulus di atas dunya hidup; memuat
   *  cloud butuh reload = pilihan eksplisit). */
  async function openAccountGate(): Promise<void> {
    if (gateOpen) return;
    gateOpen = true;
    shell.openGear(false);
    const wasPaused = clock.paused;
    if (!clock.paused) { clock.togglePause(); shell.setSpeed(clock.speed, clock.paused); }
    const gate = createGate({
      api, storage: authStore, overlay: true,
      atlas: atlasIndex, atlasW: atlasJson.meta.size.w, atlasH: atlasJson.meta.size.h,
    });
    const res = await gate.open();
    if (res.mode === 'user') {
      account = res.user;
      // Flush live → disk DULU (state tamu di key dasar masih key aktif)
      // supaya migrasi/push cloud membaca progres SUNGGUHAN yang berjalan.
      if (origin === 'local') persister.save(state);
      // Keputusan cloud (migrasi tamu / banding / muat) saat dunia dijeda;
      // 409 & pilihan selalu ditawarkan — tak pernah menimpa diam-diam.
      const { tookOver } = await cloud.afterLogin(res.user, 'overlay');
      if (tookOver) saveKey = accountSaveKey(res.user.id);   // progres tamu kini progres akun
      refreshAccountUI();
    }
    gateOpen = false;
    if (!wasPaused && clock.paused) clock.togglePause();
    shell.setSpeed(clock.speed, clock.paused);
  }

  /** Keluar akun (docs/BACKEND.md: logout → kembali ke gerbang): sesi
   *  lokal dihapus klien backend (walau server tak terjangkau), preferensi
   *  tamu dibersihkan supaya boot berikutnya menampilkan gerbang, lalu
   *  reload. Progres lokal tidak pernah dihapus. */
  async function logoutAccount(): Promise<void> {
    try { await api.logout(); } catch { /* klien sudah menghapus sesi lokal */ }
    savePrefs({ ...loadPrefs(), guest: false });
    location.reload();
  }

  /** Fase 7 #43 — eksekusi game baru (modal src/app/newgame.ts →
   *  newGameSave murni src/ts/newgame.ts, paritas byte vs legacy
   *  dibuktikan tests/newgame.test.js): cadangkan save lama
   *  byte-persis ke `…:backup:newgame` (never delete progress —
   *  legacy menimpa langsung, v3 selalu menyimpan salinan dulu),
   *  lalu tulis save baru ke KEY AKTIF dan reload (padanan
   *  newGame+save game.js 709; dunia hidup v3 dibangun sekali per
   *  boot — reload = padanan render penuh). Demo fixture: tidak ada
   *  save lama → tanpa cadangan, save baru MENJADI save pemain
   *  (aksi eksplisit pemain, bukan penimpaan diam-diam). Akun cloud:
   *  push versi-atomik berikutnya membawa save baru (konflik
   *  ditawarkan seperti biasa — tidak pernah menimpa diam-diam). */
  function executeNewgame(mid: boolean): void {
    const old = readRawSave(saveKey);
    if (old) writeRawSave(newGameBackupKey(saveKey), old);
    const fresh = newGameSave(mid);
    fresh.saved = { d: fresh.day, h: fresh.hour };
    fresh.localAt = Date.now();
    fresh.lastTs = Date.now();
    writeRawSave(saveKey, JSON.stringify(fresh));
    location.reload();
  }

  /** Simpan ke cloud (tombol popover): flush live → disk dulu supaya yang
   *  diunggah = progres SUNGGUHAN saat ini, lalu push versi-atomik. */
  async function cloudPush(): Promise<void> {
    if (account && origin === 'local' && saveKey === accountSaveKey(account.id)) persister.save(state);
    await cloud.push('manual');
  }

  /** Muat dari cloud (tombol popover): flush dulu (sisi "browser ini"
   *  current), lalu bandingkan bila ada lokal — tidak pernah menimpa
   *  diam-diam; tanpa lokal akun = muat langsung + reload. */
  async function cloudPull(): Promise<void> {
    if (account && origin === 'local' && saveKey === accountSaveKey(account.id)) persister.save(state);
    await cloud.pull();
  }

  const shell: Shell = createShell({
    state, cityName: CITY[CITY_ID].n,
    atlas: atlasIndex, atlasW: atlasJson.meta.size.w, atlasH: atlasJson.meta.size.h,
    onSpeed(v) {
      if (v === 0) clock.togglePause(); else clock.setSpeed(v);
      shell.setSpeed(clock.speed, clock.paused);
    },
    onRail(id) {
      shell.setRailActive(id);
      if (bm?.active) bm.exit();   // pindah seksi rail meninggalkan mode kota
      if (mm?.active) mm.exit();
      if (id === 'dunia') { panel.clear(); return; }
      panel.openSection(id as SectionId);
      if (id === 'peringkat') void ensureLeaderboard();   // fase 6 subsistem 4: ambil saat dibuka
    },
    onBottom(action) {
      const sel = selected && selected.id ? selected.id : null;
      if (action === 'build') {
        mm?.exit();                   // satu mode kota pada satu waktu
        shell.setRailActive(null);
        panel.openSection('bangun');
        bm?.enter();               // grid bantuan menyala (mode bangun fase 5)
        return;
      }
      if (action === 'move') {
        bm?.exit();                   // satu mode kota pada satu waktu
        shell.setRailActive(null);
        panel.openSection('pindah');
        mm?.enter('pindah');          // grid bantuan menyala (mode pindah fase 5)
        return;
      }
      bm?.exit();                  // aksi lain meninggalkan mode kota
      mm?.exit();
      if (action === 'manage') { if (sel) panel.openBuilding(sel, 'operasi'); else { shell.setRailActive('bisnis'); panel.openSection('bisnis'); } return; }
      if (action === 'upgrade') { if (sel) panel.openBuilding(sel, 'ringkas'); else { shell.setRailActive('bisnis'); panel.openSection('bisnis'); } return; }
      if (action === 'logistics') { shell.setRailActive('logistik'); panel.openSection('logistik'); return; }
      if (action === 'reports') { shell.setRailActive('keuangan'); panel.openSection('keuangan'); return; }
    },
    onFullscreen() {
      if (document.fullscreenElement) document.exitFullscreen?.();
      else document.documentElement.requestFullscreen?.().catch(() => { /* ditolak: abaikan */ });
    },
    onAudioToggle() {
      // A_ACT.mute game.js 719 salinan EKSAK: toggle S.set.mute → bila
      // membunyikan kembali, auInit (mesin hidup pertama kali di sini bila
      // pemain tidak pernah men-pointer dunia) → auApply. Legacy tidak
      // save() di aksi ini (menunggu save alami) — v3 menyimpan segera
      // (kelas penyimpangan #42, kebijakan persist fase 5/7) supaya
      // pilihan bertahan lintas reload.
      state.set.mute = !state.set.mute;
      if (!state.set.mute) audio.init();
      audio.apply();
      persister.save(state);
      shell.setAudio(state.set.mute);
    },
    onVolume(k, raw) {
      // Listener input data-vol game.js 738 salinan EKSAK: vol[k] = nilai/
      // 100 → auInit → auApply (tanpa re-render, padanan legacy). Simpan
      // segera = kelas #42 (legacy menunggu save alami).
      state.set.vol[k] = raw / 100;
      audio.init();
      audio.apply();
      persister.save(state);
    },
    onSfx: k => audio.sfx(k),
    onResetCamera() {
      camera?.goHome(300);   // fase 9 — tampilan rumah: pusat bisnis pemain, skala besar
    },
    onAlertGo(rail) {
      shell.setRailActive(rail as SectionId);
      if (rail === 'logistik' || rail === 'sdm' || rail === 'riset' || rail === 'misi'
        || rail === 'keuangan' || rail === 'produksi' || rail === 'bisnis' || rail === 'event')
        panel.openSection(rail as SectionId);
    },
    onBellToggle() {
      shell.setNotes(alertsOf(state, clock.hour, claimableOf(state)), state.news);
      shell.openNotes(true);
    },
    onGearToggle() { shell.openGear(true); },
    onSumExpand() { fillSummary(); },
    onAccountOpen() { void openAccountGate(); },
    onLogout() { void logoutAccount(); },
    onCloudPush() { void cloudPush(); },
    onCloudPull() { void cloudPull(); },
    onProfile(kind) { shell.openGear(false); profile.open(kind); },
    // Tutorial fase 7 — tutskip game.js 717 (kartu sembunyi, kemajuan
    // TIDAK direset) & tutreset game.js 718 (replayable dari langkah 1,
    // toast teks EKSAK legacy). Legacy tidak menyimpan di kedua aksi —
    // v3 menyimpan mengikuti kebijakan persist fase 5 (kelas penyimpangan
    // #42: slider harga) supaya pilihan pemain bertahan lintas reload.
    onTutSkip() {
      tutSkip(state);
      persister.save(state);
      if (pixiApp) updateHud(pixiApp.ticker.FPS);
    },
    onTutReset() {
      tutReset(state);
      persister.save(state);
      shell.toast('Tutorial dimulai ulang', 'good');
      if (pixiApp) updateHud(pixiApp.ticker.FPS);
    },
    // Fase 7 #43 — sapu aksi legacy tanpa tombol v3:
    // - chip energi HUD → toko permata (padanan chipc gemshop 369);
    // - savenow game.js 708: save + toast hasil jujur (teks legacy
    //   'Progres tersimpan'; demo fixture jujur tanpa tulisan —
    //   browser TIDAK sedang melarang penyimpanan, kebijakan demo-nya);
    // - newgame game.js 709 → modal skenario (src/app/newgame.ts);
    // - saveInfo = teks kecil baris Simpan sekarang (padanan vSet 568).
    onGemshop() {
      shell.openGear(false);
      gemshop.open();
    },
    onSavenow() {
      const wrote = persister.save(state);
      shell.toast(wrote ? 'Progres tersimpan'
        : origin === 'fixture' ? 'Demo fixture — aksi tersimpan di sesi ini saja (tidak menulis penyimpanan browser).'
        : 'Browser ini tidak mengizinkan penyimpanan', 'good');
      if (pixiApp) updateHud(pixiApp.ticker.FPS);
      shell.openGear(true);                 // segarkan teks stempel baris
    },
    onNewgame() {
      shell.openGear(false);
      ngUI.open();
    },
    saveInfo() {
      if (origin === 'fixture') return 'demo fixture — tidak menulis penyimpanan browser';
      return state.saved
        ? 'Terakhir: hari ' + state.saved.d + ', ' + String(state.saved.h).padStart(2, '0') + ':00'
        : 'Belum tersimpan';
    },
  });
  shellRef = shell;                                 // fase 6: onStatus cloud kini bisa mengecat
  shell.setAudio(state.set.mute);                   // fase 7: ikut save (set.mute ternormalisasi migrate)
  shell.setSpeed(1, false);
  refreshAccountUI();                               // fase 6: blok akun + status cloud di popover

  /* ---------- idle/offline (fase 5 subsistem 3 langkah 3) ---------- */

  /** Sinkronkan cangkang setelah klaim offline: jam dunia mengikuti state
   *  hasil simulasi (clock = tampilan, state = sumber — lockstep dipulihkan
   *  seperti setHour/setDay), panel yang sedang terbuka di-render ulang
   *  (angkanya melompat banyak jam sekaligus — padanan render() penuh
   *  claimOffline legacy), HUD/panel hidup menyusul pada kadens 2 Hz. */
  function syncAfterOffline(): void {
    clock.setDay(state.day);
    clock.setHour(state.hour);
    envHour = clock.hour;
    env = actorEnv(state, CITY_ID, envHour);
    const light = cityLight(envHour);
    stage?.setTint(light.opacity, light.color);
    const m = panel.mode();
    if (m.kind === 'building' && m.id) panel.openBuilding(m.id, m.tab || undefined);
    else if (m.kind === 'section' && m.id) panel.openSection(m.id as SectionId);
    if (sumOpen()) fillSummary();
    if (pixiApp) updateHud(pixiApp.ticker.FPS);
  }

  const offlineUI = createOffline({
    state, persister, onSync: syncAfterOffline,
    // Tutorial fase 7: toast kemajuan langkah 'afk' + HUD/kartu segar.
    onTutAdvance: adv => {
      tutToast(adv);
      if (pixiApp) updateHud(pixiApp.ticker.FPS);
    },
  });
  offline = offlineUI;
  document.body.append(offlineUI.root);
  // Tawaran waktu pergi saat boot (padanan offerOffline() game.js 782,
  // jalur dingin saja) — HANYA untuk save pemain (origin 'local'): demo
  // fixture tidak pernah menulis save, klaimnya tak bisa dijamin sekali;
  // padanan newGame legacy memberi lastTs segar (game.js 114). Anti-
  // duplikat/anti-refresh-exploit = warisan legacy: klaim me-reset lastTs
  // lalu save → boot berikutnya offlinePending 0; menutup tawaran TANPA
  // klaim tidak me-reset → waktu pergi bisa diklaim di boot berikutnya.
  if (origin === 'local') offlineUI.offer(offlinePending(state, Date.now()));

  // Tab tersembunyi lalu KEMBALI tanpa reload (KNOWN-ISSUES #34 — inti
  // langkah ini): rAF berhenti selama tersembunyi → jam dunia + ekonomi beku
  // DAN lastTs di memori beku di detik terakhir terlihat (ticker tsAcc di
  // bawah) → durasi tersembunyi dihitung SAMA persis dengan legacy yang
  // berjalan terus di background (setTimeout) — lalu TAWARAN rekonsiliasi
  // muncul saat kembali (padanan offerOffline game.js 782, tanpa reload):
  // offlinePending atas lastTs beku, offer() no-op bila < 1 jam. Modal yang
  // sedang terbuka tidak ditawari ulang; klaim tetap sekali-shoot lewat
  // tangkapan sesi (sessionH, padanan U.offH v2.js 228). Demo fixture tidak
  // pernah menawarkan (kebijakan W64). CATATAN jujur penyimpangan: legacy
  // ikut save() saat sembunyi (game.js 739) — v3 tidak; save-rollover tiap
  // ≤24 dtk saat bermain membuat lastTs terpersist paling tua 1 jendela
  // rollover, dan save-on-unload justru merusak jalur uji seed-reload.
  document.addEventListener('visibilitychange', () => {
    if (origin !== 'local' || document.hidden) return;
    if (!offlineUI.isOpen()) offlineUI.offer(offlinePending(state, Date.now()));
  });

  // kolom kanan: ringkasan + panel + minimap mengalir vertikal (flex).
  // Fase 8 subsistem 2: di layar sempit kolom ini menjadi BOTTOM SHEET
  // (spec §Fullscreen shell "mobile bottom sheets") — gagang #sheetgr
  // (ketuk/seret-ke-bawah = tutup) + kelas .open mengikuti atribut hidden
  // panel (satu sumber; semua jalur menutup panel ikut otomatis). Di
  // desktop gagang disembunyikan CSS, layout mengambang tak berubah.
  const rcol = document.createElement('div');
  rcol.id = 'rcol';
  rcol.append($('sum'), panel.root, minimap.root);
  const sheet = createSheet({
    sheetEl: rcol,
    content: panel.root,
    onHide() { panel.clear(); shell.setRailActive('dunia'); },
  });
  rcol.prepend(sheet.root);
  document.body.append(rcol);

  /* ---------- fase 9 QA visual P1-11: kartu event aktif + pintasan ----------
   * Kartu HANYA muncul bila ada efek berjalan NYATA di state (state.fx —
   * sumber yang sama dengan seksi Event); pintasan hanya ke fitur yang ada
   * (Peringkat, Misi dengan jumlah klaim nyata). Tanpa Pass/Hadiah Harian/
   * kotak surat — fitur itu tidak ada di game (docs/design/references/README.md). */
  const evbox = document.createElement('div');
  evbox.id = 'evbox';
  const railIcon = (id: string): string => RAIL.find(r => r.id === id)?.icon ?? '';
  evbox.innerHTML = `
    <button class="card evcard" id="evcard" data-go="event" hidden>
      <span class="evic" aria-hidden="true"><svg class="ic" viewBox="0 0 24 24">${railIcon('event')}</svg></span>
      <span class="grow"><small>Event berjalan</small><b id="evname">—</b><span class="mut small" id="evleft"></span></span>
      <span aria-hidden="true">›</span>
    </button>
    <button class="card goalcard" id="goalcard" data-go="misi" hidden>
      <span class="grow"><small>Tujuan berikutnya</small><b id="goalname">—</b>
        <span class="bar"><i id="goalbar"></i></span></span>
      <span class="goalrew" id="goalrew"></span>
    </button>
    <div class="evlinks">
      <button class="evlink" data-go="peringkat"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${railIcon('peringkat')}</svg><span>Peringkat</span></button>
      <button class="evlink" data-go="misi"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${railIcon('misi')}</svg><span>Misi</span><span class="badge2" id="evmisi" hidden></span></button>
    </div>`;
  rcol.insertBefore(evbox, panel.root);
  evbox.addEventListener('click', ev => {
    const go = (ev.target as HTMLElement).closest('[data-go]') as HTMLElement | null;
    // lewat tombol rail yang sama (satu jalur: aktifkan rail + buka seksi)
    if (go) (document.querySelector(`#rail [data-rail="${go.dataset.go}"]`) as HTMLElement | null)?.click();
  });
  function paintEvbox(): void {
    const fx = state.fx.length ? state.fx[0] : null;
    const card = document.getElementById('evcard') as HTMLElement;
    card.hidden = !fx;
    if (fx) {
      (document.getElementById('evname') as HTMLElement).textContent = fx.n + (state.fx.length > 1 ? ` (+${state.fx.length - 1})` : '');
      (document.getElementById('evleft') as HTMLElement).textContent = `sisa ${fx.left} hari`;
    }
    // tujuan berikutnya = misi utama pertama yang belum diklaim (data misi NYATA)
    const goal = MAIN_MISSIONS.find(m => !state.claimed[m.id]);
    const gc = document.getElementById('goalcard') as HTMLElement;
    gc.hidden = !goal;
    if (goal) {
      const p = missionProgress(state, goal);
      (document.getElementById('goalname') as HTMLElement).textContent = goal.n;
      (document.getElementById('goalbar') as HTMLElement).style.width = Math.max(3, Math.min(100, p.cur / Math.max(1, p.tot) * 100)).toFixed(0) + '%';
      const rw = document.getElementById('goalrew') as HTMLElement;
      rw.textContent = p.done ? 'Klaim!' : '+' + goal.g + ' 💎';
      gc.classList.toggle('ready', p.done);
    }
    const n = claimableOf(state);
    const b = document.getElementById('evmisi') as HTMLElement;
    b.hidden = n <= 0;
    b.textContent = String(n);
  }
  paintEvbox();
  /** Keadaan buka lembaran (hook uji __W3.sheet). */
  const sheetOpen = (): boolean => sheet.isOpen();

  // klik luar popover menutupnya.
  document.addEventListener('click', ev => {
    const t = ev.target as HTMLElement;
    if (!t.closest('#bell') && !t.closest('#notes')) shell.openNotes(false);
    if (!t.closest('#gear') && !t.closest('#gearpop')) shell.openGear(false);
  });

  /* ---------- fase 7 subsistem 2 — autoplay + sfx tap (salinan legacy) ----------
   * pointerdown game.js 739: `pDown=true;if(!S.set.mute)auInit()` — ctx
   * WebAudio dibuat DI DALAM gesture sehingga autoplay policy terpenuhi
   * (padanan implisit legacy); tambahan jujur v3: resume() bila ctx
   * tertahan 'suspended' (lihat header src/ts/audio.ts). */
  document.addEventListener('pointerdown', () => {
    if (!state.set.mute) audio.init();
    audio.resume();
  });
  // sfx('tap') klik aksi — padanan delegasi [data-a] game.js 729
  // (`sfx('tap')` SEBELUM aksi): listener CAPTURE di document supaya
  // bunyi tap mendahului handler elemen, urutan dengar = legacy. Cakupan
  // padanan kontrol aksi cangkang v3: tombol <button> + baris klik-able
  // popover (.prow.click) + baris klik-able panel (.row.click — katalog
  // bangun, toggle beli otomatis, resep, daftar karyawan/riset);
  // tombol disabled tidak mengirim click — silent, seperti legacy.
  document.addEventListener('click', ev => {
    const el = (ev.target as HTMLElement).closest('button, .prow.click, .row.click');
    if (el && !(el as HTMLElement).hasAttribute('disabled')) audio.sfx('tap');
  }, true);
  // Escape: tutup modal offline bila terbuka (lapisan cangkang), lalu
  // modal cloud (konflik/migrasi — tanpa aksi), lalu modal profil
  // (fase 6 subsistem 3 — profile.ts menangani sendiri, tanpa aksi),
  // lalu batalkan konfirmasi (gratis), lalu keluar mode kota aktif.
  document.addEventListener('keydown', ev => {
    if (ev.key !== 'Escape') return;
    if (offline && offline.isOpen()) { offline.close(); return; }
    const gov = document.getElementById('gemov');
    if (gov && !gov.hidden) { gemshop.close(); return; }  // toko permata: tutup tanpa aksi
    const nov = document.getElementById('ngov');
    if (nov && !nov.hidden) { ngUI.close(); return; }      // game baru: batal gratis
    const cov = document.getElementById('cloudov');
    if (cov && !cov.hidden) return;               // cloud.ts menangani sendiri (tanpa aksi)
    const pfv = document.getElementById('profov');
    if (pfv && !pfv.hidden) return;               // profile.ts menangani sendiri (tanpa aksi)
    if (bm && bm.active) {
      if (bm.snapshot().pending) bm.cancel();
      else bm.exit();
      return;
    }
    if (mm && mm.active) {
      if (mm.snapshot().pendingSell) mm.cancel();
      else mm.exit();
    }
  });

  /* ---------- 2 Hz: HUD + angka hidup panel (hemat DOM) ---------- */

  /** Fase 9 P1-10 — lapisan penanda (null sebelum Pixi siap / gagal). */
  let markers: Markers | null = null;
  /** Game feel — efek dunia (angka melayang, partikel, asap); null sebelum Pixi siap. */
  let fx: WorldFx | null = null;
  /** Pendapatan per bisnis yang belum ditampilkan sebagai angka melayang
   *  (diakumulasi dari buku NYATA today.biz[id].rev; tampil maks tiap ±1,3 dtk). */
  const revPending: Record<string, number> = {};
  const revShownAt: Record<string, number> = {};
  const revOf = (): Record<string, number> => {
    const out: Record<string, number> = {};
    const day = state.today;
    if (day && day.biz) for (const id of Object.keys(day.biz)) out[id] = day.biz[id].rev || 0;
    return out;
  };
  function flushRevenueFloats(nowMs: number): void {
    if (!fx || !stage) return;
    for (const id of Object.keys(revPending)) {
      if (revPending[id] <= 0 || nowMs - (revShownAt[id] || 0) < 1300) continue;
      const top = stage.topOf(id);
      // geser kecil per bangunan (tetap dari id) supaya angka tetangga tak bertumpuk
      const off = ((id.charCodeAt(id.length - 1) * 37) % 5 - 2) * 9;
      if (top) fx.floatText(top.x + off, top.y - 30 - Math.abs(off) * 0.8, '+' + rps(revPending[id]), undefined, id);
      revPending[id] = 0;
      revShownAt[id] = nowMs;
    }
  }
  function markerInfo(e: SceneSprite): MarkerInfo {
    if (e.kind === 'aset') {
      const cat = ASSET_A[e.type ?? '']?.cat;
      return { cat: (cat === 'Properti' || cat === 'Lahan' ? cat : 'Lain') as MarkerCat, alert: false, level: state.assets.find(x => x.id === e.id)?.lvl };
    }
    const b = state.biz.find(x => x.id === e.id);
    const cat = (BIZ_T[(e.type ?? '') as keyof typeof BIZ_T]?.cat ?? 'Lain') as MarkerCat;
    return { cat, alert: !!b && (b.paused || b.short), level: b?.lvl };
  }
  function syncMarkers(): void {
    markers?.sync(scene.entities, markerInfo);
    // hiasan level: bisnis milik pemain berhias sesuai level NYATA-nya (≥3 umbul-umbul, ≥5 bintang + balon)
    if (stage) {
      for (const e of scene.entities) {
        if (e.kind !== 'biz' || !e.id) continue;
        const lv = state.biz.find(x => x.id === e.id)?.lvl ?? 0;
        stage.setTier(e.id, lv >= 5 ? 5 : lv >= 3 ? 3 : 0);
      }
    }
    // asap hanya dari pabrik milik yang TIDAK dijeda (keadaan nyata)
    if (fx && stage) {
      const pts: { x: number; y: number }[] = [];
      for (const e of scene.entities) {
        if (e.type !== 'pabrik' || !e.id) continue;
        const b = state.biz.find(x => x.id === e.id);
        const top = stage.topOf(e.id);
        if (b && !b.paused && top) pts.push({ x: top.x + e.w * (e.flip ? -0.06 : 0.06), y: top.y + 6 });   // puncak cerobong tinggi model 3D
      }
      fx.setSmokers(pts);
    }
  }

  function updateHud(fps: number): void {
    const w = weatherOf(clock.day, wseed);
    const light = cityLight(clock.hour);
    const alerts = alertsOf(state, clock.hour, claimableOf(state));
    // fase 9 — badge merah rail: kelompokkan peringatan yang sama per seksi.
    const railAlerts: Record<string, number> = {};
    for (const a of alerts) railAlerts[a.rail] = (railAlerts[a.rail] || 0) + 1;
    shell.update({
      day: clock.day, hour: clock.hour,
      clock: `Hari ${clock.day} · ${clockStr(clock.hour)}`,
      wx: `${partOfDay(clock.hour)} · ${wxLabel(clock.day, clock.hour, wseed)} · ${tempAt(clock.day, clock.hour, wseed)}°C`
        + (w.kind === 'hujan' ? ` · hujan ${w.rs}–${w.re}` : ''),
      temp: tempAt(clock.day, clock.hour, wseed),
      cash: rp(state.cash),
      cashNum: state.cash,
      energy: `${Math.floor(state.energy)} / ${maxE()}`,
      xpPct: (state.xp / need(state.lvl)) * 100,
      xpText: `${Math.floor(state.xp).toLocaleString('id-ID')} / ${need(state.lvl).toLocaleString('id-ID')}`,
      rank: rankOf(state.lvl)[0],
      gems: Math.floor(state.gems).toLocaleString('id-ID'),
      wxKind: light.opacity > 0.15 ? 'moon' : raining(clock.day, clock.hour, wseed) ? 'rain' : w.kind === 'berawan' ? 'cloud' : 'sun',
      fps: Math.round(fps) + ' fps',
      badge: alerts.length,
      railAlerts,
      name: state.name,
      tut: tutCard(state),              // fase 7 — kartu tutorial mengikuti state
    });
    if (sys) panel.updateLive(sys);
    syncMarkers();
    paintEvbox();
    // laba hari berjalan di kepala ringkasan (kolaps maupun terbuka) —
    // ekonomi per jam fase 5 membuat angka ini hidup, bukan nilai save beku.
    const netEl = document.getElementById('sumnet');
    if (netEl) netEl.textContent = rps(state.today ? state.today.inc - state.today.exp : 0);
    // fase 9 QA visual P1-8 — tiga angka kartu "Kinerja hari ini" selalu tampil
    const incEl = document.getElementById('suminc'), expEl = document.getElementById('sumexp');
    if (incEl) incEl.textContent = rps(state.today ? state.today.inc : 0);
    if (expEl) expEl.textContent = rps(state.today ? state.today.exp : 0);
    // tren laba 7 hari terakhir (riwayat tutup buku NYATA) — garis kecil; disembunyikan bila < 2 hari
    const sp = document.getElementById('sumspark');
    if (sp) {
      const hs = state.hist.slice(-7).map(h => h.inc - h.exp);
      const key = hs.join(',');
      if (sp.dataset.k !== key) {
        sp.dataset.k = key;
        if (hs.length < 2) sp.innerHTML = '';
        else {
          // skala mengikuti rentang data (naik-turun terlihat); garis nol hanya bila termasuk rentang
          const lo = Math.min(...hs), hi = Math.max(...hs), W = 276, H = 30;
          const pts = hs.map((v, k) => `${(k / (hs.length - 1) * W).toFixed(1)},${(H - 3 - (v - lo) / (hi - lo || 1) * (H - 6)).toFixed(1)}`).join(' ');
          const zy = (H - 3 - (0 - lo) / (hi - lo || 1) * (H - 6)).toFixed(1);
          const zero = lo < 0 && hi > 0 ? `<line x1="0" y1="${zy}" x2="${W}" y2="${zy}" stroke="#d6cebd" stroke-dasharray="3 3"/>` : '';
          sp.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${zero}<polyline points="${pts}" fill="none" stroke="${hs[hs.length - 1] >= 0 ? '#45a35a' : '#d0675c'}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg><small>Laba ${hs.length} hari terakhir</small>`;
        }
      }
    }
  }

  /* ---------- paritas SVG (dev, fase 2) ---------- */

  function refreshRef(): void {
    $('ref').innerHTML = renderCitySceneSVG(scene, atlasIndex, selected?.tile ?? null);
  }
  $('toggle').addEventListener('click', () => {
    refMode = !refMode;
    $('toggle').textContent = refMode ? 'Paritas: PixiJS' : 'Paritas: SVG';
    $('toggle').classList.toggle('on', refMode);
    $('ref').style.display = refMode ? 'block' : 'none';
    if (refMode) refreshRef();
  });

  /* ---------- dunia Pixi (WebGL) ---------- */

  try {
    const app = new Application();
    await app.init({
      resizeTo: $('stage'),
      background: '#dbe9ef',
      antialias: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      autoDensity: true,
    });
    pixiApp = app;
    $('stage').appendChild(app.canvas);

    const sheet = await Assets.load('atlas.json') as Spritesheet;
    const stg = createCityStage(scene, sheet);
    stage = stg;
    const bld = createBuildLayer(sheet, scene);
    buildLayer = bld;
    stg.root.addChild(bld.under, bld.over);
    const cam = createCamera(app);
    camera = cam;
    // Fase 9 (QA visual P1-10) — gelembung penanda kategori/status di atas
    // bangunan milik pemain; klik = pilih bangunan (padanan klik sprite).
    const mk = createMarkers(sheet);
    markers = mk;
    stg.root.addChild(mk.layer);
    const wfx = createWorldFx({ reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches });
    fx = wfx;
    stg.root.addChild(wfx.layer);
    mk.onPick(id => {
      if (bm?.active || mm?.active) return;   // mode bangun/pindah memakai klik petak
      select(scene.entities.find(e => e.id === id) || null);
    });
    syncMarkers();
    // Fase 9 (QA visual P0-2) — kamera "rumah" berpusat di bangunan milik
    // pemain (centroid sprite entitas; naik ±40 px ke badan bangunan),
    // fallback tengah papan bila belum punya bangunan di kota ini.
    if (scene.entities.length) {
      // pusat KOTAK pembatas (bukan rata-rata) — gerombol bangunan utuh di layar sempit
      const xs = scene.entities.map(e => e.x), ys = scene.entities.map(e => e.y);
      cam.setHome((Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2 - 40);
    }
    cam.goHome(0);
    cam.viewport.addChild(stg.root);
    app.stage.addChild(cam.viewport);

    // Mode bangun fase 5: ghost/validasi/charge atomik (src/ts/build.ts),
    // scene + stage diperbarui TANPA rebuild penuh (tempatkan sprite,
    // buang dekorasi petak itu), animasi konstruksi dari SATU ticker.
    const placed = (b: Biz, sp: SceneSprite): void => {
      minimap.addOwned(sp);
      countEl.textContent = `${scene.entities.length} / ${scene.sprites.length - scene.entities.length}`;
      // Tutorial kontekstual (kconfirm game.js 716, urutan EKSAK: news →
      // sfx('coin') → tut('build') → tut('expand') bila bisnis PERTAMA di
      // kota itu → save): `first` legacy dihitung SEBELUM addBiz — bentuk
      // setara setelah addBiz = jumlah bisnis di kota itu === 1. (news
      // terjadi di dalam buildBiz murni — urutan relatif tetap.)
      audio.sfx('coin');
      fx?.burst(sp.x, sp.y - 6, 'dust');     // game feel: debu konstruksi di kaki bangunan
      tutToast(tutEvent(state, 'build'));
      if (state.biz.filter(x => x.city === b.city).length === 1) tutToast(tutEvent(state, 'expand'));
      const wrote = persister.save(state);   // no-op demo fixture (tidak menimpa save pemain)
      if (origin === 'fixture' && !wrote) console.info('Build tersimpan di memori sesi (demo fixture tidak menulis localStorage).');
      select(sp);                              // ring seleksi + panel bangunan baru
      if (pixiApp) updateHud(pixiApp.ticker.FPS);
    };
    bm = createBuildMode({ state, city: CITY_ID, scene, stage: stg, build: bld, refreshPanel: refreshBuildPanel, onPlaced: placed });

    // Mode pindah/rotasi/jual fase 5: ghost bangunan terpilih + validasi
    // tileOk + flip + jual 50% (src/ts/move.ts), scene/stage diperbarui
    // tanpa rebuild penuh (geser/balik/buang sprite + regrow dekorasi).
    const syncCounts = (): void => {
      countEl.textContent = `${scene.entities.length} / ${scene.sprites.length - scene.entities.length}`;
    };
    const movedCb = (info: PickedInfo, sp: SceneSprite): void => {
      minimap.moveOwned(sp);
      syncCounts();
      // ring seleksi mengikuti bila bangunan terpilih sedang dipindah.
      if (selected && selected.id === sp.id) {
        stage?.select(sp.tile ?? null);
        minimap.setSelection(sp.tile ?? null);
      }
      const wrote = persister.save(state);   // no-op demo fixture (tidak menimpa save pemain)
      if (origin === 'fixture' && !wrote) console.info('Pindah tersimpan di memori sesi (demo fixture tidak menulis localStorage).');
      if (pixiApp) updateHud(pixiApp.ticker.FPS);
    };
    const rotatedCb = (_info: PickedInfo, _sp: SceneSprite): void => {
      const wrote = persister.save(state);   // legacy rotate langsung save (v2.js 215)
      if (origin === 'fixture' && !wrote) console.info('Rotasi tersimpan di memori sesi (demo fixture tidak menulis localStorage).');
    };
    const soldCb = (id: string, _sp: SceneSprite): void => {
      fx?.burst(_sp.x, _sp.y - 6, 'dust');
      minimap.removeOwned(id);
      syncCounts();
      if (selected && selected.id === id) select(null);   // bangunan terpilih sudah tak ada
      const wrote = persister.save(state);
      if (origin === 'fixture' && !wrote) console.info('Jual tersimpan di memori sesi (demo fixture tidak menulis localStorage).');
      if (pixiApp) updateHud(pixiApp.ticker.FPS);
    };
    mm = createMoveMode({ state, city: CITY_ID, scene, stage: stg, build: bld, refreshPanel: refreshMovePanel, onMoved: movedCb, onRotated: rotatedCb, onSold: soldCb });

    // Fase 7 #43 — aset properti baru (buyasset) tampil di dunia tanpa
    // reload: buang dekorasi petak tujuan, sisip entitas, jaga urutan z,
    // sprite + titik minimap + animasi tumbuh — padanan langkah yang
    // dilakukan mode bangun (buildMode 142-147) untuk bentuk aset.
    placeAssetWorld = a => {
      const tile = a.tile!;
      scene.sprites = scene.sprites.filter(s =>
        !((s.kind === 'pohon' || s.kind === 'lampu') && s.tile && s.tile.i === tile.i && s.tile.j === tile.j));
      const sp = entitySprite('aset', a.type, a.id, tile);
      scene.sprites.push(sp);
      scene.sprites.sort((x, y) => x.z - y.z);
      scene.entities.push(sp);
      stg.placeEntity(sp);
      minimap.addOwned(sp);
      syncCounts();
    };

    // Dunia hidup fase 3 — sistem aktor di atas model scene yang sama.
    const world = createActorSys(state, CITY_ID, envHour);
    sys = world;

    /* ---------- fase 8 — kualitas adaptif (monitor frame-time) ----------
     * Spec §Performance and QA "adaptive low-end quality": monitor murni
     * src/ts/quality.ts (ring 64 frame + histeresis) diberi makan tiap
     * frame; level → skala densitas AMBIENT dunia (world.q — kendaraan/
     * pejalan lalu-lalang SAJA; pelanggan/antrean/kurir pengiriman adalah
     * representasi sim dan TIDAK pernah disembunyikan). KEJUJURAN UJI:
     * di bawah otomasi (navigator.webdriver — Playwright) monitor tetap
     * MENGUKUR + melapor via __W3.perf() tetapi TIDAK menerapkan
     * otomatis supaya suite browser tetap deterministik; pemain nyata
     * mendapatkan adaptasi. Paksa level lewat __W3.debug.setQuality
     * (berlaku juga di bawah otomasi — jalur penerapan tetap teruji).
     * Kalibrasi ambang terdokumentasi di docs/PERFORMANCE-REPORT.md. */
    const quality: QualityMonitor = createQualityMonitor();
    const automation = navigator.webdriver === true;
    let qForced: number | null = null;
    let qApplied = 2;
    const applyQuality = (lvl: number): void => {
      qApplied = lvl;
      world.q = Q_DENSITY[lvl];
      stg.setQuality(lvl);                    // perangkat lemah: lepas lapisan hias mahal (bayangan, kilau, awan)
    };

    const act = createActorLayer(sheet);
    actors = act;
    stg.spriteLayer.addChild(act.container);
    stg.root.addChild(act.shadows, act.lights);   // bayangan kaki aktor + lampu kendaraan malam
    const amb = createAmbience(sheet);
    ambience = amb;
    stg.overlay.addChild(amb.overlay);

    // klik petak: mode kota mengonsumsi klik (bangun/pindah/rotasi/jual),
    // seleksi bila tidak ada mode aktif.
    cam.viewport.on('clicked', e => { wfx.burst(e.world.x, e.world.y, 'tap'); });   // riak ketukan di dunia
    cam.onTileClick(tile => {
      if (markers?.justPicked()) return;     // klik penanda sudah memilih bangunan
      if (!tile) {
        if (bm?.active) return;              // klik luar grid: abaikan di mode
        if (mm?.active) return;
        select(null);
        return;
      }
      if (bm?.active) { bm.clickTile(tile); return; }
      if (mm?.active) { mm.clickTile(tile); return; }
      select(pickAt(scene, tile.i, tile.j));
    });
    // hover ghost mengikuti pointer (event, bukan per frame di DOM).
    cam.onTileHover(tile => {
      bm?.hoverTile(tile);
      mm?.hoverTile(tile);
      // game feel: sorot bangunan di bawah pointer (mode bangun/pindah punya sorotan sendiri)
      const ent = tile && !bm?.active && !mm?.active ? pickAt(scene, tile.i, tile.j) : null;
      stg.hover(ent ? tile : null);
      showTip(ent);
    });
    // tooltip bangunan (nama · level · pendapatan hari ini dari buku nyata), menempel di atas bangunan
    const tip = document.createElement('div');
    tip.id = 'wtip';
    tip.hidden = true;
    document.body.append(tip);
    let tipId = '';
    function showTip(e: SceneSprite | null): void {
      const fine = window.matchMedia('(hover: hover)').matches;
      if (!e || !e.id || !fine) { tip.hidden = true; tipId = ''; return; }
      const top = stg.topOf(e.id);
      if (!top) { tip.hidden = true; return; }
      if (tipId !== e.id) {
        tipId = e.id;
        const b = state.biz.find(x => x.id === e.id);
        const a = b ? null : state.assets.find(x => x.id === e.id);
        const name = b ? BIZ_T[b.type].n : ASSET_A[e.type ?? '']?.n ?? '';
        const lv = (b || a)?.lvl;
        const rev = b && state.today && state.today.biz[b.id] ? state.today.biz[b.id].rev : 0;
        tip.innerHTML = '<b></b><span></span>';
        (tip.querySelector('b') as HTMLElement).textContent = name + (lv ? ' · Lv ' + lv : '');
        (tip.querySelector('span') as HTMLElement).textContent = b ? 'Hari ini ' + rps(rev) + (b.paused ? ' · dijeda' : b.short ? ' · bahan kurang' : '') : 'Aset';
      }
      const p = cam.viewport.toScreen(top.x, top.y);
      tip.style.left = Math.round(p.x) + 'px';
      tip.style.top = Math.round(p.y - 46) + 'px';
      tip.hidden = false;
    }
    cam.viewport.on('moved', () => { tip.hidden = true; tipId = ''; });
    // pintasan papan ketik: Spasi = jeda, 1/2/4 = kecepatan, B = bangun
    document.addEventListener('keydown', ev => {
      const t = ev.target as HTMLElement | null;
      if (ev.ctrlKey || ev.metaKey || ev.altKey || gateOpen) return;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.tagName === 'BUTTON' || t.isContentEditable)) return;
      if (document.querySelector('.ov:not([hidden])')) return;   // modal terbuka
      const sel = ev.key === ' ' ? '#bbar [data-speed="0"]'
        : ev.key === '1' || ev.key === '2' || ev.key === '4' ? `#bbar [data-speed="${ev.key}"]`
        : ev.key.toLowerCase() === 'b' ? '#bbar [data-bb="build"]' : '';
      if (ev.key.toLowerCase() === 'h') {       // mode foto: sembunyikan/tampilkan seluruh UI
        document.body.classList.toggle('hideui');
        ev.preventDefault();
        return;
      }
      if (!sel) return;
      ev.preventDefault();
      (document.querySelector(sel) as HTMLElement | null)?.click();
    });
    $('stage').addEventListener('pointerleave', () => { bm?.hoverTile(null); mm?.hoverTile(null); });

    // minimap: persegi kamera mengikuti viewport (event, bukan per frame).
    const updateCam = (): void => {
      const b = cam.viewport.getVisibleBounds();
      minimap.setCamera(b.left, b.top, b.right - b.left, b.bottom - b.top);
    };
    cam.viewport.on('moved', updateCam);
    updateCam();

    // Tutorial langkah 'camera' (perluasan spec fase 7): kemajuan HANYA
    // atas INPUT pengguna (MovedEvent.type drag/wheel/pinch — di fase 8
    // juga WASD/panah via stepKeys), bukan gerakan programatik
    // (animate/snap/clamp dari minimap, fokus panel, kamera reset) —
    // 'moved' terpicu tiap frame saat menyeret, jadi guard urutan
    // tutEvent membuat ini murah (no-op kecuali langkah aktif memang
    // 'camera').
    const tutCameraInput = (): void => {
      const adv = tutEvent(state, 'camera');
      if (adv) {
        tutToast(adv);
        persister.save(state);              // kemajuan langkah tersimpan walau tanpa aksi lain
        if (pixiApp) updateHud(pixiApp.ticker.FPS);
      }
    };
    cam.viewport.on('moved', (e: { type: string }) => {
      if (e.type !== 'drag' && e.type !== 'wheel' && e.type !== 'pinch') return;
      tutCameraInput();
    });

    // Fase 8 subsistem 2 — klik-GANDA / ketuk-GANDA → fokus (spec
    // §Camera and world "double-click focus ... double tap"): klik
    // pertama tetap seleksi biasa (onTileClick di atas), klik kedua
    // cepat di titik yang sama menganimasikan kamera ke sana; petak
    // terisi juga memastikan bangunan terpilih (panel terbuka). Mode
    // kota (bangun/pindah) mengonsumsi klik — tanpa fokus ganda.
    cam.onTileDouble((tile, wpt) => {
      if (bm?.active || mm?.active) return;
      if (!tile) {                                    // luar grid: pusatkan ke titik itu saja
        cam.viewport.animate({ time: 300, ease: 'easeInOutSine', position: { x: wpt.x, y: wpt.y } });
        return;
      }
      const sp = pickAt(scene, tile.i, tile.j);
      if (sp) {
        select(sp);
        cam.viewport.animate({ time: 300, ease: 'easeInOutSine', position: { x: sp.x, y: sp.y } });
      } else {
        cam.viewport.animate({ time: 300, ease: 'easeInOutSine', position: { x: wpt.x, y: wpt.y } });
      }
    });

    window.addEventListener('resize', () => {
      cam.resize($('stage').clientWidth, $('stage').clientHeight);
      updateCam();
    });
    // Fase 9 — #stage bisa berukuran 0 saat kamera dibuat (layout seluler
    // belum mapan di balik gerbang akun) tanpa event resize jendela
    // sesudahnya: amati elemennya langsung supaya skala rumah dihitung
    // dari ukuran layar yang benar.
    if (typeof ResizeObserver !== 'undefined') {
      let lastW = -1, lastH = -1;
      new ResizeObserver(() => {
        const w = $('stage').clientWidth, h = $('stage').clientHeight;
        if (!w || !h || (w === lastW && h === lastH)) return;
        lastW = w; lastH = h;
        cam.resize(w, h);
        updateCam();
      }).observe($('stage'));
    }

    // Hook debug/uji (padanan window.__T legacy).
    (window as unknown as Record<string, unknown>).__W3 = {
      scene,
      viewport: cam.viewport,
      toScreen: (x: number, y: number) => cam.viewport.toScreen(x, y),
      selected: () => selected,
      actors: () => actorView(world).map(v => ({ ...v })),
      ops: (id: string) => ({ ...bizOps(world, id), delivered: deliveryOps(world, id), cargo: cargoOps(world, id) }),
      clock: () => ({ day: clock.day, hour: clock.hour, speed: clock.speed, paused: clock.paused }),
      panel: () => ({ ...panel.mode() }),
      build: () => bm ? bm.snapshot() : null,
      move: () => mm ? mm.snapshot() : null,
      /** Hook uji — sprite Pixi entitas (posisi/scale/flip nyata di stage). */
      sprite: (id: string) => {
        const sp = stg.spriteOf(id);
        return sp ? { x: Math.round(sp.x * 10) / 10, y: Math.round(sp.y * 10) / 10, zIndex: sp.zIndex, scaleX: Math.round(sp.scale.x * 1000) / 1000, alpha: sp.alpha } : null;
      },
      /** Hook uji — paritas model: scene hidup vs buildCityScene segar. */
      sceneCheck: () => {
        const fresh = buildCityScene(state, CITY_ID, clock.hour);
        const norm = (arr: SceneSprite[]) => JSON.stringify(arr.map(s =>
          [s.kind, s.key, Math.round(s.x * 10) / 10, Math.round(s.y * 10) / 10, s.w, s.z, s.flip === true, s.id ?? null, s.tile ? s.tile.i + ',' + s.tile.j : null].join('|')));
        return { equal: norm(scene.sprites) === norm(fresh.sprites), live: scene.entities.length, fresh: fresh.entities.length };
      },
      save: () => persister.stats(),
      /** Hook uji — modal offline: pending (menit→jam game, cap 24),
       *  sedang terbuka?, laporan klaim terakhir (null bila belum pernah). */
      offline: () => ({
        pending: offline ? offline.pending() : 0,
        open: !!offline && offline.isOpen(),
        report: offline ? offline.lastReport() : null,
      }),
      /** Hook uji fase 6 — identitas akun gerbang (null = tamu) + gerbang overlay terbuka? */
      auth: () => ({
        mode: account ? 'account' : 'guest',
        user: account ? { username: account.username, email: account.email, displayName: account.displayName, verified: account.emailVerified } : null,
        gateOpen,
      }),
      /** Hook uji fase 6 subsistem 2 — status/meta sinkron cloud + key save aktif. */
      cloud: () => ({
        status: cloud.status(),
        meta: cloud.meta(),
        key: saveKey,
        account: account ? account.id : null,
      }),
      /** Hook uji fase 6 subsistem 4 — snapshot leaderboard + baris KAMU
       *  hasil penggabungan (lbView) atas data server terakhir. */
      leaderboard: () => {
        const lb = lbSnapshot();
        const v = lbView(state.rivals, lb.data, { n: state.name, lv: state.lvl, w: worth(state) });
        return {
          guest: lb.guest, status: lb.status, error: lb.error,
          total: lb.data ? lb.data.total : null,
          entries: lb.data ? lb.data.entries.length : 0,
          me: lb.data ? lb.data.me : null,
          meRow: v.meRow, rank: v.rank,
        };
      },
      /** Hook uji fase 6 penutup — hasil migrasi save lama boot ini:
       *  field ternormalisasi (null bila tanpa migrasi) + salinan asli
       *  di key cadangan (null bila tidak ada/tak ditulis). */
      migrate: () => ({
        fields: migrated,
        backup: migrated ? readRawSave(migrateBackupKey(saveKey)) : null,
      }),
      /** Hook uji fase 8 subsistem 3 — cermin IndexedDB: key yang
       *  dipulihkan boot ini (null bila tanpa pemulihan), berhasilkah
       *  tulis-balik, dan keadaan penulis cermin (antrean/busy/
       *  penulisan/galat — cermin fail-soft, galat hanya dihitung). */
      idb: () => ({
        recovered: idbRecovery.restored ? idbRecovery.key : null,
        writeBack: idbRecovery.writeBack,
        mirror: idbMirror.state(),
      }),
      /** Hook uji fase 7 — state tutorial: langkah aktif, skip, total
       *  langkah (6 legacy + 3 perluasan spec), permata, label kartu
       *  (null bila kartu tersembunyi). */
      tut: () => ({
        step: state.tut ? state.tut.step : null,
        skip: !!(state.tut && state.tut.skip),
        total: TUT.length,
        gems: state.gems,
        card: tutCard(state) ? tutCard(state)!.label : null,
      }),
      /** Hook uji fase 7 subsistem 2 — mesin audio: hidup?, mute/vol
       *  (dari save), nilai gain NYATA node WebAudio (null bila mesin
       *  belum hidup — autoplay: mesin hanya dibuat di gesture), state
       *  ctx, jumlah resume, pemanggilan sfx per jenis (diagnostik
       *  wiring, dicatat sebelum guard mute). */
      audio: () => ({
        live: audio.live(),
        mute: state.set.mute,
        vol: { ...state.set.vol },
        gains: audio.gains(),
        ctxState: audio.ctxState(),
        resumes: audio.resumes(),
        calls: audio.calls(),
      }),
      /** Hook uji fase 8 — profil & kualitas adaptif: level keputusan
       *  monitor (murni dari frame nyata), level yang BENAR-BENAR
       *  diterapkan + faktor densitas ambient dunia, rata-rata frame,
       *  fps ticker, resolusi renderer, flag otomasi (webdriver →
       *  ukur-saja), paksaan debug, dan ring sampel frame terakhir. */
      perf: () => ({
        level: quality.level(),
        applied: qApplied,
        factor: world.q ?? 1,
        avgMs: Math.round(quality.avg() * 10) / 10,
        fpsTicker: Math.round(app.ticker.FPS * 10) / 10,
        resolution: app.renderer.resolution,
        webdriver: automation,
        forced: qForced,
        transitions: quality.transitions(),
        samples: quality.snapshot(),
      }),
      /** Hook uji fase 8 subsistem 2 — input kamera: tombol WASD/panah
       *  yang ditahan, pusat kamera (px dunia), skala zoom. */
      /** Hook uji fase 9 (QA visual P1-10/P0-2) — statistik penanda +
       *  tinggi layar (px) sprite bangunan milik pada skala kamera kini. */
      markers: () => (markers ? markers.stats() : null),
      /** Hook uji game feel — statistik efek dunia (angka melayang/partikel). */
      fx: () => (fx ? fx.stats() : null),
      stage3d: () => (stage ? stage.stats3d() : null),
      /** Hook uji — total pendapatan buku hari berjalan (Σ today.biz[id].rev). */
      revToday: () => Object.values(revOf()).reduce((a, b) => a + b, 0),
      ownedScreenH: () => scene.entities.map(e => {
        const sp = e.id ? stg.spriteOf(e.id) : null;
        return sp ? Math.round(sp.height * cam.viewport.scale.y) : 0;
      }),
      camera: () => ({
        keys: cam.keysHeld(),
        center: { x: Math.round(cam.viewport.center.x * 10) / 10, y: Math.round(cam.viewport.center.y * 10) / 10 },
        scale: Math.round(cam.viewport.scale.x * 1000) / 1000,
      }),
      /** Hook uji fase 8 subsistem 2 — bottom sheet mobile: keadaan buka
       *  (kelas .open #rcol mengikuti atribut hidden panel) + posisi
       *  layar lembaran (peek vs terbuka penuh). */
      sheet: () => ({
        open: sheetOpen(),
        hidden: panel.root.hidden,
        top: Math.round(rcol.getBoundingClientRect().top),
        height: Math.round(rcol.getBoundingClientRect().height),
      }),
      snap: () => ({
        cash: state.cash, energy: state.energy, biz: state.biz.length, uid: state.uid,
        news: state.news.length, news0: state.news.length ? state.news[0].t : null,
        day: state.day, hour: state.hour,
        todayInc: state.today ? state.today.inc : 0,
        todayExp: state.today ? state.today.exp : 0,
        serv: state.today ? state.today.serv : 0,
        moved: state.today ? state.today.moved : 0,
        fleet: state.fleet.length,
        routeOpt: state.routeOpt,
        ships: shipLog.length,
        staff: state.staff.length, cands: state.cands.length,
        gems: state.gems, rp: state.rp, debt: state.debt,
        // fase 7 #43 — pasar/aset/franchise (sapu aksi yatim):
        daging: state.inv.daging, bumbu: state.inv.bumbu, ag: state.inv.ag,
        reserve: state.set.reserve, autoBumbu: state.set.autoBumbu, sellSurplus: state.set.sellSurplus,
        assets: state.assets.length, assetIds: state.assets.map(a => a.type).join(','),
        fr: state.fr.length, fr0: state.fr.length ? { city: state.fr[0].city, base: state.fr[0].base, day: state.fr[0].day } : null,
      }),
      debug: {
        setHour(h: number) {
          clock.setHour(h);
          state.hour = clock.hour;            // state = sumber simulasi ekonomi (fase 5.3) — jaga searah
          envHour = clock.hour;
          env = actorEnv(state, CITY_ID, envHour);
          const light = cityLight(envHour);
          stg.setTint(light.opacity, light.color);
        },
        /** Pin hari (uji): cuaca/tint/ekonomi dievaluasi pada hari yang diminta. */
        setDay(d: number) {
          clock.setDay(d);
          state.day = clock.day;              // idem setHour — jam dunia & simulasi tetap lockstep
          env = actorEnv({ ...state, day: clock.day }, CITY_ID, clock.hour);
        },
        /**
         * Majukan ekonomi N jam secara deterministik (tanpa menunggu
         * real-time): simHour murni beruntun PERSIS wiring ticker (jurnal
         * pengiriman → kurir nyata; tiap rollover hari menulis save
         * pemain dengan stempel jam dunia). Jam dunia disinkronkan ke
         * posisi akhir. Hook uji fase 5.3.
         */
        simHours(n: number) {
          let rollovers = 0;
          for (let i = 0; i < n; i++) if (runSimHour()) rollovers++;
          clock.setDay(state.day);
          clock.setHour(state.hour);
          envHour = clock.hour;
          env = actorEnv(state, CITY_ID, envHour);
          const light = cityLight(envHour);
          stg.setTint(light.opacity, light.color);
          if (sumOpen()) fillSummary();
          if (pixiApp) updateHud(pixiApp.ticker.FPS);
          return { hours: n, day: state.day, hour: state.hour, rollovers };
        },
        /**
         * Injeksi state utuh untuk uji deterministik (padanan
         * `window.__T.set S(v)` legacy yang dipakai tests/smoke+balance):
         * ganti field state DI TEMPAT (identitas objek tetap — semua
         * pemegang referensi panel/mode tetap valid), lalu sinkronkan jam
         * dunia. Tidak menyentuh localStorage.
         */
        loadState(json: string) {
          const fresh = JSON.parse(json) as Record<string, unknown>;
          const target = state as unknown as Record<string, unknown>;
          for (const k of Object.keys(fresh)) target[k] = fresh[k];
          shipLog.length = 0;                 // jurnal pengiriman milik state lama — buang
          shipPending.length = 0;             // kurir visual tertundanya juga milik state lama
          clock.setDay(state.day);
          clock.setHour(state.hour);
          envHour = clock.hour;
          env = actorEnv(state, CITY_ID, envHour);
          const light = cityLight(envHour);
          stg.setTint(light.opacity, light.color);
          if (sumOpen()) fillSummary();
          if (pixiApp) updateHud(pixiApp.ticker.FPS);
          return { day: state.day, hour: state.hour, biz: state.biz.length };
        },
        /** Majukan model aktor N detik instan (tanpa menunggu real-time). */
        advance(sec: number) {
          for (let k = 0; k < sec; k += 0.1) stepActorSys(world, Math.min(0.1, sec - k), env);
        },
        /** Fase 8 — paksa level kualitas (0..2; null = kembali otomatis).
         *  Berlaku JUGA di bawah otomasi supaya jalur penerapan teruji;
         *  null di bawah otomasi kembali ke ukur-saja (level penuh). */
        setQuality(lvl: number | null) {
          qForced = lvl;
          if (lvl !== null) applyQuality(Math.max(0, Math.min(2, Math.round(lvl))));
          else applyQuality(automation ? 2 : quality.level());
          return { applied: qApplied, factor: world.q ?? 1, forced: qForced };
        },
        /** Fase 8 — resolusi renderer (resolution scaling, spec
         *  §Performance QA): dipakai harness profiling untuk A/B angka
         *  NYATA (docs/PERFORMANCE-REPORT.md). autoDensity menjaga ukuran
         *  CSS kanvas; nilai kembali = resolusi efektif renderer. */
        setResolution(r: number) {
          const stgEl = document.getElementById('stage');
          app.renderer.resize(stgEl ? stgEl.clientWidth : app.renderer.width, stgEl ? stgEl.clientHeight : app.renderer.height, r);
          return app.renderer.resolution;
        },
        /** Fase 8 subsistem 2 — tuas UJI jendela klik-ganda (produksi
         *  350 ms, diuji node tests/camerainput.test.js K1/D2): event
         *  loop headless terukur tersendat 400–1000 ms per macro-task
         *  (dblclick nyata 508–795 ms) sehingga wiring browser diuji
         *  dengan jendela diperlebar; pemain nyata selalu default. */
        setDblMs(n: number) {
          cam.setDblMs(n);
          return n > 0 ? n : 350;
        },
        rainOffset: () => amb.rainOffset(),
        rainDist: () => amb.rainDist(),
        raining: () => env.rain,
      },
    };

    $('reset').addEventListener('click', () => {
      cam.goHome(300);   // fase 9 — tampilan rumah (pusat bisnis pemain)
    });

    // SATU jam animasi delta-time:
    // - aktor maju dt × kecepatan (jeda = diam, 4x = 4× lebih hidup);
    // - jam dunia maju pada kadens legacy (1 jam/detik pada 1x);
    // - EKONOMI PER JAM (fase 5 subsistem 3): setiap jam dunia yang
    //   berganti menjalankan simHour murni (src/ts/economy.ts — salinan
    //   EKSAK legacy, paritas dibuktikan tests/economy.test.js) pada jam
    //   yang baru selesai; state.day/hour kini benar-benar maju mengikuti
    //   jam dunia (lockstep dengan clock — keduanya +1 per event dari
    //   titik awal yang sama) sehingga stempel save = jam dunia sungguhan
    //   (KNOWN-ISSUES #29 selesai). Rollover hari memicu endDay di dalam
    //   simHour (tutup buku tengah malam) lalu save di sini — padanan
    //   save() di akhir endDay legacy (kebijakan fase 5: demo fixture
    //   tidak pernah menimpa save pemain);
    // - hujan/awan tetap beranimasi dengan dt mentah (visual tetap hidup
    //   saat jeda, seperti aktor legacy yang tetap bergerak);
    // - animasi konstruksi (fase 5) maju dt mentah — bangunan selesai
    //   "tumbuh" meski waktu dijeda;
    // - HUD/panel diperbarui 2 Hz, bukan tiap frame.
    let acc = 0;
    let tsAcc = 0;                     // kadens lastTs (lihat komentar di ticker)
    app.ticker.add(t => {
      const dt = Math.min(t.deltaMS / 1000, 0.1);
      // Fase 8 subsistem 2 — WASD/panah: SATU ticker menggerakkan kamera
      // juga (spec §Architecture "one animation clock"). moved=true →
      // persegi kamera minimap segar + tutorial langkah 'camera' (input
      // pengguna sungguhan, padanan drag/wheel/pinch; 'moved' tidak
      // terpicu oleh moveCenter manual — updateCam eksplisit di sini).
      if (cam.stepKeys(dt)) { updateCam(); tutCameraInput(); }
      // Fase 8 — kualitas adaptif: satu frame = satu feed ke monitor murni
      // (ring + histeresis, src/ts/quality.ts). Penerapan otomatis hanya
      // untuk pemain nyata (bukan otomasi uji — lihat komentar blok quality
      // di atas); paksaan debug selalu menang.
      quality.feed(t.deltaMS);
      if (!automation && qForced === null && quality.level() !== qApplied) applyQuality(quality.level());
      const simDt = clock.paused ? 0 : dt * clock.speed;
      stepActorSys(world, simDt, env);
      act.sync(actorView(world), dt, stg.night());
      amb.update(dt, env.rain, stg.trees, stg.night());
      stg.stepSpawn(dt);
      let rainArea: { x: number; y: number; w: number; h: number } | null = null;
      if (env.rain) {
        const vb = cam.viewport.getVisibleBounds();
        const top = Math.max(vb.y, 100);                 // hanya daratan (di bawah cakrawala)
        rainArea = { x: vb.x, y: top, w: vb.width, h: Math.max(0, vb.y + vb.height - top) };
      }
      wfx.update(dt, simDt, rainArea);
      mk.bob(t.lastTime / 1000);
      flushRevenueFloats(t.lastTime);
      drainShipPending();                       // kurir tertunda menyusul begitu slot legang

      const ev = clock.tick(dt);
      if (ev === 'hour' || ev === 'day') {
        const rev0 = revOf(), lvl0 = state.lvl, day0 = state.day, news0 = state.news[0];
        runSimHour();                            // jam yang baru selesai → kas/permintaan/stok/produksi + kurir pengiriman nyata
        // game feel: pendapatan jam ini (selisih buku NYATA) → angka melayang
        if (state.day === day0) {
          const rev1 = revOf();
          for (const id of Object.keys(rev1)) {
            const dlt = rev1[id] - (rev0[id] || 0);
            if (dlt > 0) revPending[id] = (revPending[id] || 0) + dlt;
          }
        }
        // kilas berita: judul teratas berubah = ada berita baru dari simulasi jam ini
        const n0 = state.news[0];
        if (n0 && n0 !== news0 && (!news0 || n0.t !== news0.t)) shell.newsFlash(n0.t, n0.k);
        if (state.day !== day0) {               // tutup buku: rekap dari riwayat NYATA (hist terakhir)
          const y = state.hist[state.hist.length - 1];
          if (y) shell.dayRecap(y.day, rps(y.inc - y.exp), y.inc - y.exp >= 0);
          // kembang api bila laba hari yang baru ditutup memecahkan REKOR riwayat (data nyata, min. 3 hari riwayat)
          if (y && state.hist.length >= 3 && y.inc - y.exp > 0
            && state.hist.slice(0, -1).every(h => h.inc - h.exp < y.inc - y.exp)) {
            const c = cam.viewport.center;
            wfx.burst(c.x - 90, c.y - 150, 'firework');
            wfx.burst(c.x + 40, c.y - 190, 'firework');
            wfx.burst(c.x + 150, c.y - 140, 'firework');
            shell.toast('Rekor laba harian baru!', 'good');
            audio.sfx('level');
          }
        }
        if (state.lvl > lvl0) {                 // naik level sungguhan dari XP pendapatan
          const c = cam.viewport.center;
          wfx.burst(c.x, c.y - 40, 'confetti');
          audio.sfx('level');
          shell.celebrate(`Naik ke Level ${state.lvl}!`, rankOf(state.lvl)[0]);
        }
        envHour = clock.hour;
        env = actorEnv({ ...state, day: clock.day }, CITY_ID, envHour);
        const light = cityLight(envHour);
        stg.setTint(light.opacity, light.color);
        if (sumOpen()) fillSummary();          // angka berjalan di kartu ringkasan yang terbuka
      }

      acc += t.deltaMS;
      if (acc >= 500) {
        acc = 0;
        updateHud(app.ticker.FPS);
      }

      // lastTs segar tiap ±1 dtk NYATA selama ticker hidup = tab terlihat
      // (padanan loop() game.js 742 yang menulis lastTs tiap tick, jeda/modal
      // pun: cabang else-nya `S.lastTs=Date.now()`): saat tab tersembunyi /
      // aplikasi tertutup rAF berhenti → lastTs beku di waktu terakhir
      // terlihat → jarak waktu pergi direkonsiliasi saat kembali/boot
      // berikutnya (tawaran offline — KNOWN-ISSUES #34 selesai). Tanpa
      // save, persis legacy yang hanya menulis lastTs pada event save().
      tsAcc += t.deltaMS;
      if (tsAcc >= 1000) {
        tsAcc = 0;
        state.lastTs = Date.now();
      }
    });
  } catch (e) {
    console.error('PixiJS gagal mulai, mode referensi SVG tetap tersedia:', e);
    $('fps').textContent = 'tanpa WebGL';
    $('toggle').click(); // langsung tampilkan scene referensi SVG
  }
}

main().catch(e => {
  console.error(e);
  document.body.insertAdjacentHTML('beforeend',
    '<div class="card" style="position:fixed;inset:auto 12px 12px 12px;max-width:420px;border-color:#D49B92">' +
    '<b>Aplikasi dunia gagal mulai.</b><p class="note">' +
    (e instanceof Error ? e.message : String(e)) + '</p></div>');
});
