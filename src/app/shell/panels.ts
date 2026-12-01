// Fase 4 — panel kanan kontekstual (DOM). Dua mode:
// 1) seksi rail (bisnis/produksi/logistik/sdm/keuangan/riset/misi/event)
// 2) bangunan terpilih dengan 8 tab lokal (spec §Buildings):
//    ringkas/operasi/karyawan/inventaris/harga/pemasaran/perawatan/keuangan
// Semua angka dari state fixture + katalog TS + sistem aktor hidup —
// tidak ada nilai karangan. Baris "menyusul fase 5" menandai alur yang
// memang dijadwalkan fase konstruksi/ekonomi (tombol aksi nyata), bukan
// data palsu. Konten dibangun ulang HANYA saat event (buka seksi/ganti
// tab/seleksi); angka hidup diperbarui 2 Hz lewat node bertarget
// (#selops/#live-deliv) — tanpa rebuild per frame (spec §Performance).
// Salinan tampilan (pola salinan-EXAK seperti world.ts/actors.ts):
// bizStatus (game.js 516), ROLESPR (game.js 355), nama resep (game.js 20),
// biaya promosi (game.js 805), sewa gudang (game.js 208), hunian kos &
// kapasitas gudang (game.js 455). Tombol aksi fase 5 subsistem 2 memakai
// rumus murni src/ts/manage.ts (upbiz/upasset/promo/pause/recipe/target/
// autobuy/buyporsi — salinan EKSA game.js 663-695).
// Fase 5 paritas penuh: tab Harga = btab harga legacy (game.js 412-414 —
// slider #price + KPI pengaruh/acuan/margin + pembelian item menu dari
// btab menu game.js 411), tab Operasi = jadwal operasional (hoursmodal
// game.js 675 + change hopen/hclose game.js 736), tab Karyawan =
// staffmodal/massign (game.js 668-669). Angka diperbarui TANPA re-render
// saat slider digeser (padanan listener input legacy).
// Fase 5 (sapu sisa alur interaksi panel — KNOWN-ISSUES #41): seksi SDM
// = vSdm legacy (game.js 456-469 — kandidat Rekrut, kartu detail
// pelatihan/naik level, konfirmasi berhentikan), seksi Riset = vRiset
// (game.js 496-504 — daftar + kartu biaya + mulai/percepat), seksi Misi
// = tombol klaim vMisi (game.js 540), seksi Keuangan = blok pinjaman
// vKeuangan ftab pinj (game.js 480) — semua aksi lewat mesin murni
// src/ts/company.ts (salinan EKSA game.js 687-701).
import type { Asset, Biz, CityId, SaveState, Staff } from '../../ts/types';
import { CITY, CURVE, MENU, REG, T } from '../../ts/data';
import {
  A, RES, V, bizName, fmt, gudangUsed, isOpen, openCost,
  opexPerDay, rp, rps, todayOf, upCost,
} from '../../ts/hud';
import { ACH, DAILY, MAIN, type Mission, claimableOf, isDone, missionProgress, worth } from '../../ts/missions';
import { lbView, type LbState } from '../../ts/leaderboard';
import { bizOps, deliveryOps, type ActorSys } from '../../ts/actors';
import { cityItems, spriteKeyOf } from '../../ts/world';
import { BUILDABLE, BUILD_ENERGY, canAfford, type BuildUIState } from '../../ts/build';
import {
  MAX_ASSET_LVL, PORSI_PER_BUY, PROMO_ENERGY, TARGET_MAX, TARGET_MIN,
  UPGRADE_ENERGY, assetUpCost, porsiPrice, promoCost,
} from '../../ts/manage';
import { dfac, homeCity, logCost, avgRep, bumbuPrice, menuMult, priceF, supMod, type Shipment } from '../../ts/economy';
import { ROUTE_OPT_COST, ROUTE_OPT_ENERGY, serviceCost } from '../../ts/fleet';
import {
  FIRE_SEVERANCE_DAYS, LOAN_STEPS, MAX_STAFF_LV, REPAY_STEPS, RESEARCH_ENERGY,
  RUSH_GEMS_PER_HOUR, TRAIN_ENERGY, franchiseSlots, hasAsset, loanLimit, lvlUpAvgNeed, lvlUpCost,
  maxStaff, resCost, resLocked, trainCost,
} from '../../ts/company';
import type { CityTool, MoveUIState, PickedInfo } from '../moveMode';

export type SectionId = 'bisnis' | 'produksi' | 'logistik' | 'sdm' | 'keuangan' | 'riset' | 'misi' | 'peringkat' | 'event' | 'bangun' | 'pindah';
export type BuildingTab = 'ringkas' | 'operasi' | 'karyawan' | 'inventaris' | 'harga' | 'pemasaran' | 'perawatan' | 'keuangan';

export const BUILDING_TABS: [BuildingTab, string][] = [
  ['ringkas', 'Ringkas'], ['operasi', 'Operasi'], ['karyawan', 'Karyawan'],
  ['inventaris', 'Inventaris'], ['harga', 'Harga'], ['pemasaran', 'Pemasaran'],
  ['perawatan', 'Perawatan'], ['keuangan', 'Keuangan'],
];

/** Sprite karyawan per peran (salinan ROLESPR game.js baris 355). */
const ROLESPR: Record<string, string> = {
  Koki: 'koki', Pelayan: 'staf', Kasir: 'staf', Operator: 'opbiru', Peternak: 'petani', Manajer: 'bos',
};

/** Nama resep pabrik (salinan RECIPE game.js baris 20). */
const RECIPE_N: Record<string, string> = { auto: 'Otomatis', ag: 'Ayam goreng untuk restoran', ng: 'Nugget beku (dijual grosir)' };

const clamp = (x: number, a: number, b: number): number => Math.max(a, Math.min(b, x));
const bar = (p: number, c = ''): string =>
  `<div class="bar ${c}"><i style="width:${clamp(p, 0, 100).toFixed(1)}%"></i></div>`;
const kpi = (l: string, v: string, c = ''): string => `<div class="kpi"><small>${l}</small><b class="${c}">${v}</b></div>`;
/** kpi dengan node hidup (id) — diisi ulang 2 Hz oleh updateLive (ekonomi per jam fase 5.3). */
const kpiLive = (l: string, id: string, v: string, c = ''): string => `<div class="kpi"><small>${l}</small><b class="${c}" id="${id}">${v}</b></div>`;
const esc = (s: string): string => s.replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch] as string));
const hourLabel = (b: { hours: [number, number] }): string => `${b.hours[0]}:00–${b.hours[1] === 24 ? '24' : b.hours[1]}:00`;

/** Status bisnis (salinan bizStatus game.js baris 516, murni atas jam). */
function bizStatus(b: Biz, hour: number): string {
  if (!isOpen(b, hour)) return '<span class="pill gr">Tutup</span>';
  if (b.type === 'pabrik' && b.paused) return '<span class="pill gr">Dijeda</span>';
  if ((b.type === 'pabrik' && b.short) || (b.type === 'resto' && b.stock < 10)) return '<span class="pill or">Bahan kurang</span>';
  return '<span class="pill">Operasional</span>';
}

/** Kurva permintaan kategori pada jam h (fraksi 0..1 → persen). */
const curvePct = (cat: string, h: number): number => {
  const arr = (CURVE as unknown as Record<string, number[]>)[cat];
  return arr ? Math.round((arr[h] || 0) * 100) : 0;
};

export interface PanelDeps {
  state: SaveState;
  city: CityId;
  atlas: Record<string, { x: number; y: number; w: number; h: number }>;
  atlasW: number;
  atlasH: number;
  /** Jam tampilan saat ini (dipakai status buka/tutup & kurva). */
  hour(): number;
  onPickBiz(id: string): void;
  onClose(): void;
  /** Mode bangun fase 5: status mesin (null = mode tidak aktif). */
  buildUI(): BuildUIState | null;
  /** Klik baris katalog (masuk mode bangun + pilih tipe). */
  onBuildPick(type: string): void;
  /** Batal konfirmasi / keluar mode (gratis). */
  onBuildCancel(): void;
  /** Bangun sekarang — charge atomik divalidasi ulang oleh mesin mode. */
  onBuildConfirm(): void;
  /** Aksi bangunan fase 5 (subsistem 2) — rumus murni src/ts/manage.ts.
   *  Kembalikan hasil untuk umpan balik panel (sukses hijau/gagal merah). */
  onBizAction(action: string, id: string, arg?: string): { ok: boolean; msg: string };
  /** Mode pindah/rotasi/jual fase 5: status mesin (null = mode tak aktif). */
  moveUI(): MoveUIState | null;
  /** Info item terpilih mode pindah (nama untuk instruksi panel). */
  movePicked(): PickedInfo | null;
  /** Bisnis yang menunggu konfirmasi jual (kartu: nama + harga terima). */
  movePending(): { id: string; name: string; price: string } | null;
  /** Ganti sub-mode (chip Pindah/Rotasi/Jual). */
  onMoveTool(tool: CityTool): void;
  /** Batal kartu jual / keluar mode — gratis. */
  onMoveCancel(): void;
  /** Konfirmasi jual (validasi ulang atomik oleh mesin). */
  onMoveConfirmSell(): void;
  /** Aksi armada fase 5 (subsistem 3 langkah 2) — rumus murni
   *  src/ts/fleet.ts (servis/buyveh/route legacy). Hasil ditampilkan
   *  sebagai umpan balik panel (sukses hijau/gagal merah). */
  onFleetAction(action: string, arg?: string): { ok: boolean; msg: string };
  /** Aksi perusahaan fase 5 (sapu sisa alur panel — KNOWN-ISSUES #41):
   *  rekrut/pelatihan/naik level/berhentikan karyawan, mulai/percepat
   *  riset, klaim misi, pinjaman/cicil — rumus murni src/ts/company.ts
   *  (hire/train/lvlstaff/fire/dores/rushres/claim/loan/repay legacy).
   *  Hasil = umpan balik panel; save hanya saat sukses (main.ts). */
  onCorpAction(action: string, arg?: string): { ok: boolean; msg: string };
  /** Jurnal pengiriman nyata terakhir (ring lapisan aplikasi) — baris
   *  muatan rute panel Logistik (Shipment src/ts/economy.ts). */
  ships(): Shipment[];
  /** Snapshot leaderboard (fase 6 subsistem 4 — src/ts/leaderboard.ts):
   *  status jujur (idle/loading/ok/error, guest) + data server terakhir.
   *  Panel di-render ulang oleh main.ts saat hasil tiba (event, bukan
   *  per frame). */
  leaderboard(): LbState;
  /** Klik "Muat ulang" seksi Peringkat → ambil ulang async (jujur saat
   *  gagal; tamu = tanpa jaringan). */
  onLeaderboardRefresh(): void;
}

interface PanelMode {
  kind: 'section' | 'building' | null;
  id: string | null;
  tab: BuildingTab | null;
}

export interface CtxPanel {
  root: HTMLElement;
  openSection(id: SectionId): void;
  openBuilding(id: string, tab?: BuildingTab): void;
  clear(): void;
  readonly mode: () => PanelMode;
  /** Angka hidup 2 Hz (ops aktor + total kiriman seksi logistik). */
  updateLive(sys: ActorSys): void;
}

/** Potong sprite dari atlas.png sebagai elemen background (tanpa canvas). */
function thumb(deps: PanelDeps, key: string, dispW: number): string {
  const f = deps.atlas[key];
  if (!f) return '';
  const s = dispW / f.w;
  return `<span class="spr" style="width:${dispW}px;height:${Math.round(f.h * s)}px;` +
    `background-image:url(atlas.png);background-position:${(-f.x * s).toFixed(1)}px ${(-f.y * s).toFixed(1)}px;` +
    `background-size:${(deps.atlasW * s).toFixed(1)}px ${(deps.atlasH * s).toFixed(1)}px"></span>`;
}

/** Sprite wajah karyawan (potongan atas badan, ala face() legacy). */
function face(deps: PanelDeps, s: Staff): string {
  return `<span class="face">${thumb(deps, ROLESPR[s.role] || 'staf', 92)}</span>`;
}

export function createPanel(deps: PanelDeps): CtxPanel {
  const state = deps.state;
  let mode: PanelMode = { kind: null, id: null, tab: null };

  const root = document.createElement('aside');
  root.id = 'ctx';
  root.hidden = true;
  root.innerHTML = `
    <div class="ctxhead"><b id="ctxtitle">—</b><button id="ctxclose" aria-label="Tutup panel">✕</button></div>
    <div class="ctxsub" id="ctxsub"></div>
    <div class="ctxtabs" id="ctxtabs" role="tablist"></div>
    <div class="ctxbody" id="ctxbody"></div>`;
  root.querySelector('#ctxclose')!.addEventListener('click', () => deps.onClose());

  const title = root.querySelector('#ctxtitle') as HTMLElement;
  const sub = root.querySelector('#ctxsub') as HTMLElement;
  const tabsEl = root.querySelector('#ctxtabs') as HTMLElement;
  const body = root.querySelector('#ctxbody') as HTMLElement;

  const histRows = (bid: string, n = 5): string => {
    const days = state.hist.slice(-n);
    return days.map(d => {
      const x = (d.biz[bid] || { rev: 0, cost: 0 }) as { rev: number; cost: number };
      return `<div class="row"><span class="mut small nw">Hari ${d.day}</span>
        <span class="grow small">${rps(x.rev)}</span>
        <b class="small ${x.rev - x.cost < 0 ? 'rd' : 'gn'}">${rps(x.rev - x.cost)}</b></div>`;
    }).join('') || '<div class="empty">Belum ada riwayat.</div>';
  };

  /* ---------- seksi rail ---------- */

  function sectionBisnis(): string {
    const rows = state.biz.map(b => {
      const st = (todayOf(state).biz[b.id] || { rev: 0, cost: 0 }) as { rev: number; cost: number };
      return `<div class="row click" data-pick="${b.id}" tabindex="0">
        ${thumb(deps, spriteKeyOf(b.type), 40)}
        <div class="grow"><b>${esc(bizName(b))}</b>
          <div class="small mut">Lv. ${b.lvl} · ${esc(CITY[b.city].n)} · ${T[b.type].cat}</div></div>
        ${bizStatus(b, deps.hour())}
        <b class="num nw ${st.rev - st.cost < 0 ? 'rd' : 'gn'}" data-biznet="${b.id}">${rps(st.rev - st.cost)}</b></div>`;
    }).join('');
    return corpMsgHTML()
      + rows
      + '<p class="note">Klik baris untuk fokus kamera + panel bangunan. Kolom kanan laba hari ini — berjalan nyata per jam (ekonomi v3, rumus legacy simHour) dan mengikuti tokoh di panel tiap ½ detik.</p>'
      + assetBlock();
  }

  /** Blok "Aset & properti" (padanan view Aset legacy game.js 492 +
   *  modal assetshop 693 — label tombol salinan EKSAK: harga rps atau
   *  'Dimiliki' nonaktif untuk aset satu-untuk-semua A.one). Kendaraan
   *  TIDAK diduplikasi di sini — beli armada sudah NYATA di seksi
   *  Logistik sejak fase 5.3(2). */
  function assetBlock(): string {
    const owned = state.assets.map(x => `<div class="row">
      ${thumb(deps, spriteKeyOf(x.type), 34)}
      <div class="grow"><b>${esc(A[x.type].n)}</b>
        <div class="small mut">${A[x.type].cat} · Lv. ${x.lvl ?? 0} · ${esc(CITY[x.city].n)} · investasi ${rps(x.inv)}</div></div>
      <span class="pill nw">${x.type === 'kos' ? (x.occ || 0) + ' hunian' : x.type === 'gudang' ? fmt(12000 * (x.lvl || 0)) + ' kg' : x.type === 'lahan' ? (x.ha || 2) + ' ha' : 'Mesin'}</span></div>`).join('');
    const catalog = (Object.keys(A) as string[]).map(k => {
      const a = A[k], own = a.one && hasAsset(state, k);
      return `<div class="row">
        <div class="grow"><b>${esc(a.n)}</b><div class="small mut">${a.cat} · ${esc(a.d)}</div></div>
        <button class="btn sm ${own ? '' : 'pri'}" data-corp="buyasset" data-arg="${k}" ${own ? 'disabled' : ''}>${own ? 'Dimiliki' : rps(a.cost)}</button></div>`;
    }).join('');
    return `<h4>Aset & properti</h4>` + (owned || '<div class="empty">Belum punya aset.</div>')
      + `<h4>Beli aset</h4>` + catalog
      + `<p class="note">Harga aset = CAPEX (investasi, dihitung di kekayaan bersih; aset tidak bisa dijual — aturan legacy). Aset properti baru muncul di dunia tanpa reload; kota terkunci → ditempatkan di Kota Sukamaju (aturan legacy buyasset). Beli armada ada di seksi Logistik.</p>`;
  }

  function sectionProduksi(): string {
    const units = state.biz.filter(b => b.type === 'pabrik' || b.type === 'ternak');
    // Mesin produksi (padanan tombol kartu pabrik/ternak legacy game.js
    // 429-430): goreng = output pabrik +20%, inkubator = output ternak
    // +20% — satu-untuk-semua (A.one), nonaktif "terpasang" jujur.
    const unitRows = units.map(b => {
      const machine = b.type === 'pabrik'
        ? `<button class="btn sm ${hasAsset(state, 'goreng') ? '' : 'pri'}" data-corp="buyasset" data-arg="goreng" ${hasAsset(state, 'goreng') ? 'disabled' : ''}>${hasAsset(state, 'goreng') ? 'Mesin otomatis terpasang' : 'Upgrade mesin · ' + rps(A.goreng.cost)}</button>`
        : `<button class="btn sm ${hasAsset(state, 'inkubator') ? '' : 'pri'}" data-corp="buyasset" data-arg="inkubator" ${hasAsset(state, 'inkubator') ? 'disabled' : ''}>${hasAsset(state, 'inkubator') ? 'Inkubator terpasang' : 'Inkubator · ' + rps(A.inkubator.cost)}</button>`;
      return `<div class="row click" data-pick="${b.id}" tabindex="0">
        ${thumb(deps, spriteKeyOf(b.type), 40)}
        <div class="grow"><b>${esc(bizName(b))}</b>
          <div class="small mut">Lv. ${b.lvl} · ${b.type === 'pabrik' ? 'Resep: ' + RECIPE_N[b.recipe] : 'Panen daging'} · buka ${hourLabel(b)}</div></div>
        ${bizStatus(b, deps.hour())}${machine}</div>`;
    }).join('');
    // Pasar & gudang (padanan blok produksi legacy game.js 435-439 +
    // supplier 447): beli bumbu manual, jual/beli daging, cadangan &
    // pengalih jual surplus — semua aksi game.js 678-682 via corpAction.
    // (Stok daging/bumbu sudah tampil hidup di KPI atas — tidak diduplikasi.)
    const market = `<h4>Pasar & gudang</h4>
      <div class="acts2">
        <button class="btn" data-corp="bumbu" data-arg="50">Beli bumbu 50 kg · ${rps(50 * bumbuPrice(state))}</button>
        <button class="btn" data-corp="bumbu" data-arg="150">Beli bumbu 150 kg · ${rps(150 * bumbuPrice(state))}</button>
        <button class="btn" data-corp="selldaging">Jual daging 100 kg</button>
        <button class="btn" data-corp="buydaging">Beli daging 100 kg · ${rps(100 * state.econ.daging)}</button>
      </div>
      <div class="row click" data-corp="set" data-arg="autoBumbu" tabindex="0"><span class="grow">Beli bumbu otomatis saat sisa di bawah 20 kg</span><span class="pill ${state.set.autoBumbu ? '' : 'gr'}">${state.set.autoBumbu ? 'Aktif' : 'Mati'}</span></div>
      <div class="row click" data-corp="set" data-arg="sellSurplus" tabindex="0"><span class="grow">Jual surplus daging jam 21:00, sisakan ${fmt(state.set.reserve)} kg</span><span class="pill ${state.set.sellSurplus ? '' : 'gr'}">${state.set.sellSurplus ? 'Aktif' : 'Mati'}</span></div>
      <div class="acts2">
        <button class="btn" data-corp="reserve" data-arg="-50">Cadangan -50 kg</button>
        <button class="btn" data-corp="reserve" data-arg="50">Cadangan +50 kg</button>
      </div>`;
    return corpMsgHTML()
      + unitRows
      + `<div class="kpin">${kpiLive('Daging di gudang', 'prod-daging', fmt(state.inv.daging) + ' kg')}${kpiLive('Bumbu di gudang', 'prod-bumbu', fmt(state.inv.bumbu) + ' kg')}${kpiLive('Ayam goreng siap kirim', 'prod-ag', fmt(state.inv.ag) + ' porsi')}</div>`
      + market
      + '<p class="note">Panen & olahan berjalan nyata per jam (rumus legacy prodRate × efisiensi tim); angka gudang hidup mengikuti tiap jam dunia. Hasil produksi & panen terkirim ke gudang sebagai pengiriman NYATA — kurir dunia hidup bongkar muat di gudang, rute & muatan terlihat di panel Logistik. Pasar manual: jual daging 85% harga pasar, surplus jam 21 sisakan cadangan.</p>';
  }

  /** Status rute pengiriman satu restoran (tampilan jujur atas state):
   *  armada hidup? jam jendela kirim 07–20? stok? gudang? — tanpa rumus
   *  baru, hanya predikat atas aturan legacy (logistics game.js 185). */
  function shipStatus(b: Biz, hour: number): { cls: string; text: string } {
    if (!state.fleet.some(v => v.cond >= 20)) return { cls: 'rd', text: 'Armada rusak' };
    if (hour < 7 || hour > 20) return { cls: 'gr', text: 'Jeda malam · jalan 07:00' };
    if (b.stock >= b.target) return { cls: 'gr', text: 'Stok penuh' };
    if (state.inv.ag <= 0) return { cls: 'or', text: 'Gudang kosong' };
    return { cls: 'gn', text: 'Aktif · kiriman jam ini' };
  }

  function sectionLogistik(): string {
    const fb = fleetMsg ? `<p class="note ${fleetMsg.ok ? 'gn' : 'rd'}">${esc(fleetMsg.msg)}</p>` : '';
    // Armada + tombol servis (salinan tampil vSupply tab armada game.js 445:
    // bar, pill Perawatan <40 / Rusak <20, tombol nonaktif jujur cond ≥ 99).
    const fleet = state.fleet.map(v => `<div class="row">
        ${thumb(deps, v.type === 'truk' ? 'truck' : v.type === 'pickup' ? 'angkot' : 'motor', 34)}
        <div class="grow"><b>${V[v.type].n}</b>
          <div class="small mut">Kapasitas ${fmt(V[v.type].cap)} kg${v.cond < 40 ? v.cond < 20 ? ' <span class="pill rd">Rusak</span>' : ' <span class="pill or">Perawatan</span>' : ''}</div></div>
        <div style="width:22%">${bar(v.cond, v.cond < 40 ? 'or' : '')}</div><b class="small nw">${Math.round(v.cond)}%</b>
        <button class="btn sm ${v.cond >= 99 ? '' : 'pri'}" data-fleet="servis" data-arg="${v.id}" ${v.cond >= 99 ? 'disabled' : ''}>${v.cond >= 99 ? 'Prima' : 'Servis ' + rps(serviceCost(v))}</button></div>`).join('')
      || '<div class="empty">Belum punya armada — beli di bawah.</div>';
    // Beli armada (acts legacy game.js 445: satu tombol per tipe katalog V).
    const buy = `<div class="acts2">${(Object.keys(V) as (keyof typeof V)[]).map(k =>
      `<button class="btn" data-fleet="buyveh" data-arg="${k}">Beli ${V[k].n} · ${rps(V[k].cost)}</button>`).join('')}</div>`;
    const capKg = state.fleet.filter(v => v.cond >= 20).reduce((a, v) => a + V[v.type].cap, 0);
    // Rute gudang → restoran (salinan vSupply tab rute game.js 446) +
    // muatan jam terakhir (jurnal pengiriman nyata) + status hidup.
    const home = homeCity(state);
    const routes = state.biz.filter(b => b.type === 'resto').map(b => {
      const st = shipStatus(b, deps.hour());
      return `<div class="row">
        <div class="grow"><b>Gudang ${CITY[home].n.replace('Kota ', '')} → ${esc(bizName(b))}</b>
          <div class="small mut">Faktor jarak ${dfac(state, b.city)}x · stok ${fmt(b.stock)} / ${fmt(b.target)} porsi · ${rp(logCost(state, b))}/porsi</div>
          <div class="small">Muatan terakhir <b class="nw" data-ship="${b.id}">—</b></div></div>
        <span class="pill nw ${st.cls}" data-shipstat="${b.id}">${st.text}</span></div>`;
    }).join('') || '<div class="empty">Belum ada rute restoran.</div>';
    const opt = `<div class="acts2"><button class="btn ${state.routeOpt > 0 ? '' : 'pri'} full" data-fleet="routeopt" ${state.routeOpt > 0 ? 'disabled' : ''}>${state.routeOpt > 0 ? 'Optimasi aktif · ' + state.routeOpt + ' hari lagi' : 'Optimasi rute · ' + rps(ROUTE_OPT_COST) + ' · ' + ROUTE_OPT_ENERGY + ' energi'}</button></div>`;
    const cap = state.assets.filter(a => a.type === 'gudang').reduce((s, a) => s + 12000 * a.lvl, 0)
      + state.assets.filter(a => a.type === 'freezer').length * 6000 || 3000;
    const used = gudangUsed(state);
    return fb + fleet + buy
      + `<div class="kpin">${kpi('Kapasitas armada', fmt(capKg) + ' kg/hari')}${kpiLive('Terkirim truk hari ini', 'log-moved', fmt(todayOf(state).moved) + ' kg')}${kpi('Optimasi rute', state.routeOpt > 0 ? state.routeOpt + ' hari lagi' : 'Tidak aktif', state.routeOpt > 0 ? 'gn' : '')}</div>`
      + '<h4>Rute gudang → restoran</h4>' + routes + opt
      + `<p class="note">Optimasi rute memangkas biaya kirim 20% selama 7 hari (aturan legacy route). Riset Rantai Pasok memangkas biaya secara permanen. Truk mengirim tiap jam 07:00–20:00, armada kondisi ≥ 20, hujan melambatkan.</p>`
      + `<div class="kpin">${kpi('Kapasitas gudang', fmt(cap) + ' kg')}${kpiLive('Terpakai', 'log-used', fmt(used) + ' kg')}${kpiLive('Sisa', 'log-free', fmt(Math.max(0, cap - used)) + ' kg')}</div>`
      + `<div class="row"><span class="grow">Kiriman kurir diterima (pengiriman nyata)</span><b id="live-deliv" class="nw">—</b></div>`
      + '<p class="note">Kurir dunia hidup kini digerakkan pengiriman NYATA per jam (logistik gudang→restoran, produksi/panen → gudang — fase 5); tanpa pengiriman tidak ada kurir bongkar muat.</p>';
  }

  function sectionSdm(): string {
    const tired = state.staff.filter(s => s.stam < 25).length;
    const un = state.staff.filter(s => !s.biz).length;
    const max = maxStaff(state);
    // Daftar tim (padanan vSdm tab tim game.js 461): baris klik-able →
    // kartu detail dengan tombol Pelatihan/Naik level/Berhentikan.
    const rows = state.staff.map(s => {
      const b = s.biz ? state.biz.find(x => x.id === s.biz) : null;
      return `<div class="row click ${s.id === selStaff ? 'on' : ''}" data-selstaff="${s.id}" tabindex="0">
        ${face(deps, s)}<div class="grow"><b>${esc(s.name)}</b>
          <div class="small mut">${s.role}, Lv ${s.lvl} · ${b ? esc(bizName(b)) : 'Belum ditugaskan'}</div></div>
        <div style="width:24%">${bar(s.stam, s.stam < 25 ? 'rd' : s.stam < 50 ? 'or' : '')}</div>
        <b class="small nw">${Math.round(s.stam)}%</b></div>`;
    }).join('');
    // Kandidat hari ini (padanan vSdm tab rekrut game.js 462 — teks
    // salinan EKSA): Rekrut = 3× gaji pertama, nonaktif jujur saat slot
    // penuh (padanan guard hire game.js 687).
    const cands = state.cands.map(c => `<div class="row">${face(deps, c)}
      <div class="grow"><b>${esc(c.name)}</b>
        <div class="small mut">${c.role}, Lv ${c.lvl} · gaji ${rps(c.sal)}/hari</div>
        <div class="small">Kec ${c.spd} · Kual ${c.qual} · Lay ${c.svc}</div></div>
      <button class="btn sm pri" data-corp="hire" data-arg="${c.id}" ${state.staff.length >= max ? 'disabled' : ''}>Rekrut ${rps(c.sal * 3)}</button></div>`).join('')
      || '<div class="empty">Kandidat habis. Datang lagi besok.</div>';
    // Kartu detail karyawan terpilih (padanan vSdm det game.js 463-468 —
    // bar kemampuan, gaji, tombol aksi) ATAU kartu konfirmasi berhentikan
    // (padanan confirmM fire game.js 690 — batal gratis).
    const sel = selStaff ? state.staff.find(x => x.id === selStaff) : null;
    const fire = firePending ? state.staff.find(x => x.id === firePending) : null;
    let detail = '';
    if (fire) {
      detail = `<h4>Berhentikan ${esc(fire.name)}?</h4>
        <p class="note">Pesangon ${rp(fire.sal * FIRE_SEVERANCE_DAYS)} dibayar sekarang.</p>
        <div class="acts2"><button class="btn" id="firecancel">Batal</button><button class="btn red" id="fireconfirm">Berhentikan</button></div>
        <p class="note">Padanan modal konfirmasi legacy (game.js 690). Membatalkan bebas biaya; pesangon dicatat sebagai pengeluaran gaji.</p>`;
    } else if (sel) {
      const statRow = (l: string, v: number): string =>
        `<div class="row"><span style="width:7em">${l}</span>${bar(v, l === 'Stamina' && v < 25 ? 'rd' : '')}<b class="small nw">${Math.round(v)}</b></div>`;
      const maxL = sel.lvl >= MAX_STAFF_LV;
      detail = `<h4>${esc(sel.name)}</h4>
        <div class="mut b">${sel.role} · Lv. ${sel.lvl}</div>`
        + statRow('Kecepatan', sel.spd) + statRow('Kualitas', sel.qual)
        + statRow('Pelayanan', sel.svc) + statRow('Stamina', sel.stam)
        + `<div class="row"><span class="grow">Gaji</span><b>${rp(sel.sal)} / hari</b></div>
        <div class="acts2">
          <button class="btn" data-corp="train" data-arg="${sel.id}">Pelatihan · ${rps(trainCost(sel))} · ${TRAIN_ENERGY} energi</button>
          <button class="btn pri" data-corp="lvlstaff" data-arg="${sel.id}" ${maxL ? 'disabled' : ''}>Naik level · ${rps(lvlUpCost(sel))}</button>
          <button class="btn red full" data-corp="firestart" data-arg="${sel.id}">Berhentikan</button>
        </div>
        <p class="note">Naik level butuh rata-rata kemampuan minimal ${lvlUpAvgNeed(sel)}. Peran yang cocok dengan jenis bisnis memberi bonus efisiensi 10%.</p>`;
    }
    return corpMsgHTML()
      + rows
      + `<div class="kpin">${kpi('Karyawan', state.staff.length + ' / ' + max)}${kpi('Kelelahan', String(tired), tired ? 'rd' : '')}${kpi('Belum ditugaskan', String(un), un ? 'or' : '')}</div>`
      + `<h4>Kandidat hari ini</h4><p class="note">Kandidat baru tiap pagi.</p>` + cands
      + detail
      + '<p class="note">Rekrut (3× gaji), pelatihan, naik level, berhentikan — aturan legacy SDM penuh; penugasan tetap lewat tab Karyawan bangunan (massign, gratis). Rekrut menambah kandidat baru tiap pagi endDay.</p>';
  }

  function sectionKeuangan(): string {
    const t = todayOf(state);
    const y = state.hist.length ? state.hist[state.hist.length - 1] : null;
    const days = state.hist.slice(-7);
    const rows = days.map(d => `<div class="row"><span class="mut small nw">Hari ${d.day}</span>
      <span class="grow small">${rps(d.inc)}</span><span class="small nw">${rps(d.exp)}</span>
      <b class="small nw ${d.inc - d.exp < 0 ? 'rd' : 'gn'}">${rps(d.inc - d.exp)}</b></div>`).join('') || '<div class="empty">Belum ada riwayat.</div>';
    return corpMsgHTML()
      + `<div class="kpin">${kpiLive('Kas', 'fin-cash', rp(state.cash), state.cash < 0 ? 'rd' : 'gn')}${kpi('Utang', rps(state.debt), state.debt ? 'rd' : '')}${kpi('Kekayaan bersih', rps(worth(state)))}</div>`
      + `<h4>Hari ini</h4>
      <div class="row"><span class="grow">Pendapatan</span><b class="gn nw" id="fin-inc">${rps(t.inc)}</b></div>
      <div class="row"><span class="grow">Pengeluaran</span><b class="rd nw" id="fin-exp">${rps(t.exp)}</b></div>
      <div class="row"><span class="grow">Laba bersih</span><b class="nw ${t.inc - t.exp < 0 ? 'rd' : 'gn'}" id="fin-net">${rps(t.inc - t.exp)}</b></div>`
      + (y ? `<h4>Kemarin (hari ${y.day})</h4><div class="row"><span class="grow">Laba bersih</span><b class="nw ${y.inc - y.exp < 0 ? 'rd' : 'gn'}">${rps(y.inc - y.exp)}</b></div>` : '')
      + `<h4>7 hari terakhir</h4>${rows}`
      + loanBlock()
      + franchiseBlock()
      + '<p class="note">Kolom hari: pendapatan · pengeluaran · laba. Angka hari ini BERJALAN nyata per jam dunia (ekonomi v3 fase 5, rumus legacy simHour) dan diisi ulang tiap ½ detik; tutup buku tengah malam (endDay) memindahkannya ke riwayat.</p>';
  }

  /** Blok pinjaman (padanan vKeuangan ftab 'pinj' game.js 480 — teks
   *  & nominal salinan EKSA): KPI utang/bunga/plafon + Pinjam 10/25/50 jt
   *  (nonaktif jujur di atas plafon) + Bayar 10/25 jt & Lunasi semua
   *  (nonaktif jujur saat tanpa utang). Pinjam/cicil TIDAK menyentuh
   *  buku harian (aturan legacy loan/repay — langsung ke kas/utang). */
  function loanBlock(): string {
    const lim = loanLimit(state);
    const noDebt = state.debt <= 0;
    return `<h4>Pinjaman</h4>
      <div class="kpin">${kpi('Pinjaman berjalan', rp(state.debt), state.debt ? 'rd' : '')}${kpi('Bunga', rp(state.debt * .0008) + '/hari')}${kpi('Plafon tersisa', rps(lim))}</div>
      <div class="acts2">${LOAN_STEPS.map(v =>
        `<button class="btn" data-corp="loan" data-arg="${v}" ${v > lim ? 'disabled' : ''}>Pinjam ${rps(v)}</button>`).join('')}</div>
      <div class="acts2">${REPAY_STEPS.map(v =>
        `<button class="btn pri" data-corp="repay" data-arg="${v}" ${noDebt ? 'disabled' : ''}>Bayar ${rps(v)}</button>`).join('')}
        <button class="btn pri full" data-corp="repay" data-arg="all" ${noDebt ? 'disabled' : ''}>Lunasi semua</button></div>
      <p class="note">Bunga 0,08% per hari (sekitar 2,4% per bulan), ditagih tiap tengah malam. Plafon 50% dari nilai aset.</p>`;
  }

  /** Blok franchise (padanan vFranchise legacy game.js 545-549 + baris
   *  frmodal 702 — teks/KPI salinan EKSAK): riset Franchise 0 → kartu
   *  TERKUNCI dengan 3 syarat + pratinjau; sudah dibuka → KPI cabang/
   *  omzet/royalti/kualitas merek + baris mitra + baris kota yang bisa
   *  dijual lisensinya (kota terbuka & belum punya mitra; slot penuh =
   *  tanpa baris jual, jujur). Royalti 5% omzet mitra tercatat tiap
   *  tutup buku (endDay) sebagai pendapatan 'Royalti Franchise'. */
  function franchiseBlock(): string {
    const slots = franchiseSlots(state);
    if (!state.res.fr) {
      const rq: [string, number, number][] = [
        ['Capai Lv 30', state.lvl, 30],
        ['Riset Manajemen Operasional Lv 3', state.res.ops, 3],
        ['Riset Franchise Lv 1', state.res.fr, 1],
      ];
      const rows = rq.map(([l, c, t]) => `<div class="row"><span class="grow small">${l}</span>
        <div style="width:30%">${bar(c / t * 100)}</div><b class="small nw">${Math.min(c, t)}/${t}</b></div>`).join('');
      const roy = 8e6 * 4 / 3 * .05 * (1 + .05 * state.res.mkt) * ((avgRep(state, 'resto') || 70) / 85);
      return `<h4>Franchise Restoran Ayam <span class="pill rd">Terkunci</span></h4>
        <p class="note">Jual lisensi merek restoranmu ke mitra di kota lain. Mitra membayar biaya awal Rp 50 jt dan royalti 5% omzet setiap hari, tanpa kamu mengelola operasionalnya.</p>
        ${rows}
        <div class="kpin">${kpi('Biaya awal dari mitra', 'Rp 50 jt')}${kpi('Royalti per mitra', rps(roy) + '/hari')}${kpi('Slot per level riset', '5 mitra')}</div>
        <p class="note">Perkiraan untuk kota berdaya beli 4, mengikuti reputasi restoranmu saat ini. Naikkan riset Franchise di seksi Riset untuk membuka.</p>`;
    }
    const om = state.fr.reduce((a, f) => a + (f.last || f.base), 0);
    const mitra = state.fr.map(f => `<div class="row">
      <div class="grow"><b>Mitra ${esc(CITY[f.city].n)}</b><div class="small mut">Sejak hari ${f.day}</div></div>
      <b class="num nw">${rps((f.last || f.base) * .05)}/hari</b></div>`).join('');
    const full = state.fr.length >= slots;
    const cities = full ? '' : (Object.keys(CITY) as CityId[])
      .filter(k => state.lvl >= (REG[CITY[k].r] as { lv: number }).lv && !state.fr.some(f => f.city === k))
      .map(k => `<div class="row">
        <div class="grow"><b>${esc(CITY[k].n)}</b><div class="small mut">Perkiraan omzet ${rps(8e6 * CITY[k].beli / 3)}/hari</div></div>
        <button class="btn sm pri" data-corp="sellfr" data-arg="${k}">Jual lisensi</button></div>`).join('');
    return `<h4>Franchise Restoran Ayam</h4>
      <div class="kpin">${kpi('Cabang franchise', state.fr.length + ' / ' + slots)}${kpi('Omzet mitra per hari', rps(om))}${kpi('Royalti per hari', rps(om * .05), 'gn')}${kpi('Kualitas merek', Math.round(avgRep(state, 'resto') || 0) + '%')}</div>`
      + (mitra || '<div class="empty">Belum ada mitra franchise.</div>')
      + (full ? '<p class="note">Slot franchise penuh — riset Franchise menambah 5 slot per level.</p>'
        : `<h4>Jual lisensi baru</h4>` + (cities || '<div class="empty">Semua kota terbuka sudah punya mitra.</div>')
          + '<p class="note">Mitra membayar Rp 50 jt di awal dan royalti 5% dari omzet harian. Royalti mengikuti reputasi rata-rata restoranmu sendiri — jaga kualitas restoran agar mitra laris.</p>');
  }

  function sectionRiset(): string {
    const a = state.active;
    // Riset berjalan + percepat permata (padanan vRiset game.js 499:
    // bar progres + tombol "Selesaikan · ceil(left×4) permata").
    const activeRow = a ? `<div class="row"><span class="grow"><b>${RES[a.id].n} → Lv ${(state.res[a.id] || 0) + 1}</b>
        <div class="small mut">Sisa ${Math.round(a.left)} jam</div></span>
      <div style="width:30%">${bar((1 - a.left / a.tot) * 100, 'or')}</div>
      <button class="btn sm pri" data-corp="rushres">Selesaikan · ${Math.ceil(a.left * RUSH_GEMS_PER_HOUR)} permata</button></div>` : '';
    // Daftar riset (padanan treeHTML game.js 371): label Lv x/y atau
    // "Terbuka di Lv. N" saat terkunci level, penanda kunci/berjalan.
    const list = Object.entries(RES).map(([k, r]) => {
      const lv = state.res[k] || 0;
      const lock = resLocked(state, k);
      return `<div class="row click ${k === selRes ? 'on' : ''}" data-selres="${k}" tabindex="0">
        <div class="grow"><b>${r.n}</b>
          <div class="small mut">${lock && r.lv && state.lvl < r.lv ? 'Terbuka di Lv. ' + r.lv : 'Lv ' + lv + '/' + r.max}</div></div>
        ${a && a.id === k ? `<span class="pill or nw">${Math.round(a.left)} jam</span>` : ''}
        ${lock ? '<span class="pill rd nw">🔒</span>' : lv >= r.max ? '<span class="pill gr nw">Maks</span>' : ''}</div>`;
    }).join('');
    // Kartu riset terpilih (padanan vRiset game.js 501-503): KPI
    // biaya/lama/poin + tombol Mulai riset dengan label nonaktif jujur
    // ('Lab sedang dipakai'/'Sudah maksimal') persis legacy.
    const r = RES[selRes] || RES.auto;
    const lv = state.res[selRes] || 0;
    const c = resCost(state, selRes);
    const lk = resLocked(state, selRes);
    const max = lv >= r.max;
    const detail = `<h4>${r.n}</h4>
      <div class="mut b">Lv ${lv} → ${max ? 'maksimal' : 'Lv ' + (lv + 1)}</div>
      <p class="note">${r.fx}</p>
      <div class="kpin">${kpi('Biaya riset', rps(c.m))}${kpi('Lama riset', c.h + ' jam')}${kpi('Poin riset', fmt(c.p))}</div>
      ${lk ? `<p><span class="pill rd">${lk}</span></p>` : ''}
      <div class="acts2"><button class="btn pri full" data-corp="dores" data-arg="${selRes}" ${lk || max || a ? 'disabled' : ''}>${a ? 'Lab sedang dipakai' : max ? 'Sudah maksimal' : 'Mulai riset · ' + RESEARCH_ENERGY + ' energi'}</button></div>
      <p class="note">Poin riset bertambah tiap hari, lebih banyak bila bisnismu banyak. Selesaikan cepat memakai permata; riset selesai normal tiap jam dunia (simHour).</p>`;
    return corpMsgHTML()
      + `<div class="kpin">${kpi('Poin riset', fmt(state.rp))}${kpi('Sedang berjalan', a ? RES[a.id].n : '—')}${kpi('Permata', fmt(state.gems))}</div>`
      + activeRow + list + detail;
  }

  function sectionMisi(): string {
    const groups: [string, Mission[]][] = [['Misi utama', MAIN], ['Misi harian', DAILY], ['Pencapaian', ACH]];
    const html = groups.map(([label, list]) => `<h4>${label}</h4>` + list.map(m => {
      const p = missionProgress(state, m);
      const done = isDone(state, m);
      const claimed = m.id.startsWith('d') ? !!todayOf(state).claimed[m.id] : !!state.claimed[m.id];
      // Klaim (padanan vMisi game.js 540): pill "Diklaim" bila sudah,
      // tombol aktif bila selesai, nonaktif jujur bila belum — atribut
      // aksi tetap terpasang seperti markup legacy.
      const claimState = claimed
        ? '<span class="pill gr nw">Diklaim</span>'
        : `<button class="btn sm ${done ? 'pri' : ''}" data-corp="claim" data-arg="${m.id}" ${done ? '' : 'disabled'}>Klaim</button>`;
      return `<div class="row"><div class="grow"><b>${esc(m.n)}</b>
        <div class="small mut">${fmt(p.cur)} / ${fmt(p.tot)}</div>${bar(p.cur / Math.max(1, p.tot) * 100, done ? '' : 'or')}</div>
        <span class="pill bl nw">+${m.g} permata</span>${claimState}</div>`;
    }).join('')).join('');
    return corpMsgHTML()
      + `<div class="kpin">${kpi('Siap diklaim', String(claimableOf(state)), 'gn')}${kpi('Permata', fmt(state.gems))}</div>` + html
      + '<p class="note">Progres dihitung dengan definisi misi legacy (salinan EXAK) dari save yang sama. Hadiah: permata + bonus kas LangSUNG tanpa masuk buku harian (aturan legacy claim); misi harian reset tiap tutup buku.</p>';
  }

  /** Seksi Peringkat (fase 6 subsistem 4 — padanan vLeader tab 'lb'
   *  game.js 552-554): daftar gabungan lbView (NPC lokal + pemain server
   *  + KAMU, sort legacy), KPI peringkat/total/kekayaan dengan label
   *  sumber jujur (server|lokal), tombol muat ulang (akun saja). Nilai
   *  pemain = hitungan SERVER atas save VER 3 terunggah — bukan klaim
   *  klien (spec §Cloud persistence). Prestasi legacy (tab 'pr') sudah
   *  tercakup seksi Misi (grup Pencapaian). */
  function sectionPeringkat(): string {
    const lb = deps.leaderboard();
    const v = lbView(state.rivals, lb.data, { n: state.name, lv: state.lvl, w: worth(state) });
    // Baris = salinan bentuk baris leaderboard legacy (game.js 553):
    // nomor urut · nama · pill jenis · Lv · kekayaan; baris KAMU disorot
    // (.on = padanan .sel legacy).
    const rows = v.rows.map((r, i) => `<div class="row ${r.kind === 'Kamu' ? 'on' : ''}">
      <b class="nw" style="width:2em">${i + 1}</b>
      <div class="grow"><b>${esc(r.n)}</b></div>
      <span class="pill ${r.kind === 'NPC' ? 'gr' : ''}">${r.kind}</span>
      <span class="small mut nw">Lv ${r.lv}</span>
      <b class="nw" style="min-width:7em">${rps(r.w)}</b></div>`).join('');
    const srcPill = v.meRow.src === 'server'
      ? '<span class="pill">server</span>' : '<span class="pill gr">lokal</span>';
    const kpis = `<div class="kpin">
      <div class="kpi"><small>Peringkat kamu</small><b>#${v.rank}</b></div>
      <div class="kpi"><small>Perusahaan</small><b>${fmt(v.rows.length)}</b></div>
      <div class="kpi"><small>Kekayaan bersih (Kamu)</small><b class="nw">${rps(v.meRow.w)} ${srcPill}</b></div></div>`;
    let notes: string;
    if (lb.guest) {
      notes = '<p class="note">Kamu bermain sebagai tamu — peringkat pemain lain tidak dimuat dan baris Kamu memakai kekayaan lokalmu (belum diunggah). Masuk / daftar akun untuk ikut peringkat yang dihitung server dari save cloud. NPC adalah pesaing simulasi lokal (aturan legacy lbAll).</p>';
    } else if (lb.status === 'loading') {
      notes = '<p class="note">Memuat peringkat server… menampilkan peringkat lokal sementara itu.</p>';
    } else if (lb.status === 'error') {
      notes = `<p class="note rd">Peringkat server gagal dimuat: ${esc(lb.error || 'galat tak dikenal')}. ${lb.data ? 'Menampilkan data terakhir yang berhasil (bisa basi).' : 'Menampilkan peringkat lokal (NPC + kamu) — pemain lain belum termuat.'}</p>`;
    } else if (lb.status === 'ok') {
      notes = `<p class="note">Peringkat SEMENTARA: kekayaan pemain dihitung SERVER dari save VER 3 yang mereka unggah (rumus kekayaan bersih legacy worth()). Save dikirim dari perangkat pemain, jadi peringkat ini belum anti-curang.${lb.data && !lb.data.me ? ' Save akunmu belum terunggah — baris Kamu masih memakai nilai lokal; unggah lewat "Simpan ke cloud".' : ''} NPC adalah pesaing simulasi lokal. Peringkat kamu = posisi di daftar gabungan (semantik legacy lbAll).</p>`;
    } else {
      notes = '<p class="note">Peringkat server belum dimuat — menampilkan peringkat lokal (NPC + kamu).</p>';
    }
    const refresh = lb.guest ? '' : '<div class="acts2"><button class="btn full" data-lb="refresh">Muat ulang peringkat server</button></div>';
    return kpis + '<h4>Peringkat kekayaan bersih</h4>' + rows + notes + refresh;
  }

  function sectionEvent(): string {
    const news = state.news.slice(0, 8).map(n => `<div class="row">
      <span class="mut small nw">H${n.d} ${String(n.h).padStart(2, '0')}:00</span>
      <span class="grow small">${esc(n.t)}</span></div>`).join('') || '<div class="empty">Belum ada berita.</div>';
    const fx = state.fx.map(f => `<div class="row"><span class="grow">${esc(f.n)}</span><span class="pill or nw">${f.left} hari</span></div>`).join('');
    const e = state.eh.length ? state.eh[state.eh.length - 1] : null;
    const econ = e ? `<div class="kpin">${kpi('Daging', rp(e.daging) + '/kg')}${kpi('Bumbu', rp(e.bumbu) + '/kg')}${kpi('Daya beli', String(Math.round(e.beli)))}${kpi('Inflasi', e.infl.toFixed(1).replace('.', ',') + '%')}</div>` : '';
    return news + (fx ? `<h4>Efek berjalan</h4>${fx}` : '') + `<h4>Ekonomi terakhir</h4>${econ}`;
  }

  /** Katalog bangun (bar bawah) — fase 5: baris klik memilih tipe, ghost di
   *  dunia, konfirmasi sebelum charge (padanan panel sisi vKota v2.js 176-177).
   *  Urutan katalog = BUILDABLE legacy (v2.js baris 169). */
  function sectionBangun(): string {
    const ui = deps.buildUI();
    if (ui && ui.pending) {
      const p = ui.pending, t = T[p.type], cost = openCost(p.type, deps.city);
      const after = state.cash - cost;
      return `<h4>Konfirmasi bangun</h4>
        <div class="row">${thumb(deps, spriteKeyOf(p.type), 56)}
          <div class="grow"><b>${esc(t.n)}</b>
            <div class="small mut">${esc(CITY[deps.city].n)} · petak (${p.i + 1},${p.j + 1}) · ${esc(t.cat)}</div></div></div>
        <div class="kpin">${kpi('Biaya', rps(cost))}${kpi('Energi', String(BUILD_ENERGY))}${kpi('Kas setelah', rp(after), after < 0 ? 'rd' : '')}</div>
        <div class="acts2">
          <button class="btn" id="buildcancel">Batal</button>
          <button class="btn pri" id="buildconfirm">Bangun sekarang</button>
        </div>
        <p class="note">Dana & energi baru terpotong setelah konfirmasi; membatalkan bebas biaya.</p>`;
    }
    const hint = ui && ui.type
      ? `<div class="bhint"><b>${esc(T[ui.type].n)} dipilih.</b> Ketuk petak kosong di dunia — hijau bisa dibangun, merah tidak. <button id="buildcancel">Batalkan mode</button></div>`
      : '<p class="note">Pilih bangunan, lalu ketuk petak kosong di dunia. Grid bantuan hanya tampil selama mode bangun; membatalkan bebas biaya.</p>';
    const list = BUILDABLE.map(k => {
      const t = T[k];
      const afford = canAfford(state, k, deps.city);
      return `<div class="row click ${ui && ui.type === k ? 'on' : ''}" data-build="${k}" tabindex="0">
        ${thumb(deps, spriteKeyOf(k), 40)}
        <div class="grow"><b>${esc(t.n)}</b>
          <div class="small mut">${t.cat} · ${t.slots} slot${t.kind === 'shop' ? ' · buka ' + t.hours[0] + ':00–' + (t.hours[1] === 24 ? '24' : t.hours[1]) + ':00' : ''}${afford ? '' : ' · kas/energi kurang'}</div></div>
        <b class="num nw ${afford ? '' : 'rd'}">${rps(openCost(k, deps.city))}</b></div>`;
    }).join('');
    const msg = ui && ui.msg ? `<p class="note rd">${esc(ui.msg)}</p>` : '';
    return hint + msg + list
      + '<p class="note">Harga = katalog × pengali sewa kota ini (rumus legacy openCost) · 20 energi per bangunan. Mode tetap aktif setelah membangun — bangun lagi atau batalkan.</p>';
  }

  /** Mode pindah/rotasi/jual (bar bawah) — fase 5 subsistem 2 lanjutan.
   *  Chip sub-mode = padanan chip kmode vKota (v2.js 182) tanpa 'view';
   *  teks instruksi salinan EKSA panel sisi legacy (v2.js 178-181); kartu
   *  konfirmasi jual = confirmM sellbiz (game.js 664). */
  function sectionPindah(): string {
    const ui = deps.moveUI();
    if (!ui) return '';
    const chips: [CityTool, string][] = [['pindah', 'Pindah'], ['rotasi', 'Rotasi'], ['jual', 'Jual']];
    const head = `<div class="mtools">`
      + chips.map(([v, l]) => `<button class="${ui.tool === v ? 'on' : ''}" data-mtool="${v}">${l}</button>`).join('')
      + `</div>`;
    if (ui.pendingSell) {
      const p = deps.movePending();
      if (p) {
        return head + `<h4>Jual ${esc(p.name)}?</h4>
          <p class="note">Kamu menerima ${p.price}. Karyawannya akan jadi belum ditugaskan.</p>
          <div class="acts2">
            <button class="btn" id="sellcancel">Batal</button>
            <button class="btn pri" id="sellconfirm">Jual bisnis</button>
          </div>
          <p class="note">Harga jual = 50% total investasi (aturan legacy sellbiz). Konfirmasi dulu, membatalkan bebas biaya.</p>`;
      }
    }
    const msg = ui.msg ? `<p class="note ${ui.msgOk === false ? 'rd' : 'gn'}">${esc(ui.msg)}</p>` : '';
    if (ui.tool === 'pindah') {
      const p = deps.movePicked();
      const hint = p
        ? `<div class="bhint">${thumb(deps, spriteKeyOf(p.type), 44)}<b>${esc(p.name)}</b> dipilih. Ketuk petak kosong untuk memindahkannya.</div>`
        : '<p class="note">Ketuk bangunan yang mau dipindah.</p>';
      return head + hint + msg
        + '<p class="note">Pindah GRATIS tanpa biaya/energi — aturan legacy: petak tujuan harus kosong dan bukan jalan. Klik bangunan yang sama untuk membatalkan pilihan.</p>';
    }
    if (ui.tool === 'rotasi') {
      return head + '<p class="note">Ketuk bangunan untuk membalik arah hadapnya.</p>' + msg
        + '<p class="note">Rotasi GRATIS dan langsung tersimpan (aturan legacy flip). Berlaku untuk bisnis dan aset properti.</p>';
    }
    return head + '<p class="note">Ketuk bisnis yang mau dijual. Kamu menerima 50% dari total investasinya.</p>' + msg
      + '<p class="note">Aset properti tidak bisa dijual dari sini (aturan legacy). Karyawan bisnis yang dijual jadi belum ditugaskan.</p>';
  }

  const SECTIONS: Record<SectionId, { label: string; render: () => string }> = {
    bisnis: { label: 'Bisnis', render: sectionBisnis },
    produksi: { label: 'Produksi', render: sectionProduksi },
    logistik: { label: 'Logistik', render: sectionLogistik },
    sdm: { label: 'SDM', render: sectionSdm },
    keuangan: { label: 'Keuangan', render: sectionKeuangan },
    riset: { label: 'Riset', render: sectionRiset },
    misi: { label: 'Misi', render: sectionMisi },
    peringkat: { label: 'Peringkat', render: sectionPeringkat },
    event: { label: 'Event', render: sectionEvent },
    bangun: { label: 'Bangun', render: sectionBangun },
    pindah: { label: 'Pindah', render: sectionPindah },
  };

  /* ---------- bangunan terpilih (8 tab) ---------- */

  const bizOf = (id: string): Biz | undefined => state.biz.find(b => b.id === id);
  const assetOf = (id: string): Asset | undefined => state.assets.find(a => a.id === id);

  function tabRingkas(o: Biz | Asset, isBiz: boolean): string {
    if (!isBiz) {
      const a = o as Asset;
      const extra = a.type === 'kos' ? `<div class="row"><span class="grow">Hunian</span><b>${a.occ || 0} / ${10 * a.lvl} kamar</b></div>`
        : a.type === 'gudang' ? `<div class="row"><span class="grow">Kapasitas</span><b>${fmt(12000 * a.lvl)} kg</b></div>`
        : a.type === 'lahan' ? `<div class="row"><span class="grow">Luas</span><b>${a.ha || 2} ha</b></div>` : '';
      // Tombol upgrade aset: hanya kos/gudang, nonaktif di Lv 5 (game.js 487-488).
      const upA = a.type === 'kos' || a.type === 'gudang';
      const maxA = a.lvl >= MAX_ASSET_LVL;
      const actsA = upA
        ? `<div class="acts2"><button class="btn pri full" data-act="upasset" ${maxA ? 'disabled' : ''}>${maxA ? 'Level aset maksimal' : 'Upgrade aset · ' + rps(assetUpCost(a))}</button></div>`
        : '';
      return `<div class="row"><span class="grow">Tipe</span><b>${A[a.type].n}</b></div>
        <div class="row"><span class="grow">Level</span><b>Lv. ${a.lvl}</b></div>${extra}${actsA}
        <p class="note">${esc(A[a.type].d)}${upA ? ' · biaya upgrade = harga aset × 0,6 × level (rumus legacy upasset).' : ' · tipe aset ini tidak punya jalur upgrade di aturan legacy.'} Pindah/rotasi lewat tombol Pindah di bar bawah (aset tidak bisa dijual — aturan legacy).</p>`;
    }
    const x = o as Biz;
    const maxUp = x.lvl >= 10, cUp = upCost(x);
    // Tombol upgrade: padanan upbiz (game.js 406/663) — nonaktif hanya di
    // level maksimal; dana/energi kurang tetap bisa diklik dan ditolak
    // tanpa biaya oleh mesin murni (persis guard legacy useE/pay).
    return `<div class="row"><span class="grow">Tipe</span><b>${T[x.type].n} · ${T[x.type].cat}</b></div>
      <div class="row"><span class="grow">Kota</span><b>${esc(CITY[x.city].n)}</b></div>
      <div class="row"><span class="grow">Level</span><b>Lv. ${x.lvl} · upgrade ${rps(cUp)}</b></div>
      <div class="row"><span class="grow">Reputasi</span><b>${Math.round(x.rep)}%</b></div>${bar(x.rep)}
      <div class="row"><span class="grow">Jam buka</span><b>${hourLabel(x)}</b></div>
      <div class="row"><span class="grow">Status</span>${bizStatus(x, deps.hour())}</div>
      <div class="acts2"><button class="btn pri full" data-act="upgrade" ${maxUp ? 'disabled' : ''}>${maxUp ? 'Level maksimal' : 'Upgrade ke Lv ' + (x.lvl + 1) + ' · ' + rps(cUp) + ' · ' + UPGRADE_ENERGY + ' energi'}</button></div>
      <p class="note">Upgrade memotong kas + ${UPGRADE_ENERGY} energi dan menambah investasi (rumus legacy upCost · daya tarik naik Lv^0,85). Total investasi ${rps(x.inv)} — jual/pindah/rotasi lewat tombol Pindah di bar bawah (jual = 50% investasi, aturan legacy).</p>`;
  }

  function tabOperasi(o: Biz | Asset, isBiz: boolean): string {
    const live = `<div class="row"><span class="grow">${isBiz ? 'Aktivitas hidup' : 'Kiriman kurir diterima'}</span><b class="nw" id="selops">—</b></div>`;
    if (!isBiz) {
      const a = o as Asset;
      return live + (a.type === 'gudang'
        ? `<div class="row"><span class="grow">Kapasitas</span><b>${fmt(12000 * a.lvl)} kg</b></div><p class="note">Kurir dunia hidup bongkar muat di depan gudang saat ada pengiriman produksi/panen nyata (fase 5 — jurnal simHour).</p>`
        : '<p class="note">Aset ini bukan tujuan kurir.</p>');
    }
    const x = o as Biz;
    const shop = T[x.type].kind === 'shop';
    const dem = shop
      ? `<div class="row"><span class="grow">Permintaan sekarang (kurva katalog)</span><b>${curvePct(T[x.type].cat, deps.hour())}%</b></div>`
        + (T[x.type].cap ? `<div class="row"><span class="grow">Kapasitas layanan katalog</span><b>${fmt(T[x.type].cap as number)}/jam</b></div>` : '')
      : '';
    // Jeda/lanjut produksi pabrik (padanan pause game.js 677 — tombol pri
    // saat dijeda, persis kartu produksi legacy game.js 426).
    const pauseBtn = x.type === 'pabrik'
      ? `<div class="acts2"><button class="btn full ${x.paused ? 'pri' : ''}" data-act="pause">${x.paused ? 'Lanjutkan produksi' : 'Jeda produksi'}</button></div>`
      : '';
    // Jadwal operasional (padanan hoursmodal game.js 675): select buka
    // 0..22 / tutup 1..24 (label 24 → "00:00" seperti legacy) + tombol
    // kembalikan standar (hreset game.js 676); aturan penyesuaian
    // tutup ≤ buka ada di mesin murni setHours (game.js 736).
    const openOpts = Array.from({ length: 23 }, (_, i) => i)
      .map(i => `<option value="${i}" ${x.hours[0] === i ? 'selected' : ''}>${String(i).padStart(2, '0')}:00</option>`).join('');
    const closeOpts = Array.from({ length: 24 }, (_, i) => i + 1)
      .map(i => `<option value="${i}" ${x.hours[1] === i ? 'selected' : ''}>${String(i % 24).padStart(2, '0')}:00</option>`).join('');
    const sched = `<h4>Jadwal operasional</h4>
      <p class="note">Jam buka lebih panjang menambah pelanggan, tapi karyawan lebih cepat lelah.</p>
      <div class="row"><span class="grow">Buka</span><select data-hsel="hopen" aria-label="Jam buka">${openOpts}</select></div>
      <div class="row"><span class="grow">Tutup</span><select data-hsel="hclose" aria-label="Jam tutup">${closeOpts}</select></div>
      <div class="acts2"><button class="btn" data-act="hreset">Kembalikan jadwal standar</button></div>`;
    return live + dem + pauseBtn + sched
      + `<div class="row"><span class="grow">Slot karyawan</span><b>${state.staff.filter(s => s.biz === x.id).length}/${T[x.type].slots}</b></div>
      <p class="note">Pelanggan antre–masuk–belanja mengikuti kurva permintaan asli (fase 3); angka hidup diperbarui tiap ½ detik. Jadwal menggerakkan jam buka efektif simulasi (isOpen) untuk semua tipe bisnis.</p>`;
  }

  function tabKaryawan(o: Biz | Asset, isBiz: boolean): string {
    if (!isBiz) return '<p class="note">Aset properti tidak memakai karyawan.</p>';
    const x = o as Biz;
    // Penugasan NYATA (padanan isi modal staffmodal game.js 668): SEMUA
    // karyawan dengan tombol toggle Lepas/Tugaskan, nonaktif jujur saat
    // slot penuh dan karyawan itu di luar bisnis; aksi = massign murni
    // (game.js 669, gratis) lewat dispatcher onBizAction.
    const slots = T[x.type].slots;
    const cnt = state.staff.filter(s => s.biz === x.id).length;
    const head = `<p class="note">${esc(bizName(x))}: ${cnt}/${slots} slot terisi. Peran cocok: ${T[x.type].roles.join(', ')}.</p>`;
    const rows = state.staff.map(s => {
      const here = s.biz === x.id;
      const cur = s.biz ? state.biz.find(y => y.id === s.biz) : null;
      return `<div class="row">${face(deps, s)}<div class="grow"><b>${esc(s.name)}</b>
        <div class="small mut">${s.role}, Lv ${s.lvl} · ${cur ? esc(bizName(cur)) : 'Belum ditugaskan'}</div></div>
        <button class="btn sm ${here ? '' : 'pri'}" data-act="massign" data-arg="${s.id}" ${!here && cnt >= slots ? 'disabled' : ''}>${here ? 'Lepas' : 'Tugaskan'}</button></div>`;
    }).join('');
    return head + (rows || '<div class="empty">Belum ada karyawan.</div>')
      + '<p class="note">Menugaskan/melepas gratis dan seketika (aturan legacy massign — tanpa biaya/energi). Peran yang cocok dengan jenis bisnis memberi bonus efisiensi 10%.</p>';
  }

  function tabInventaris(o: Biz | Asset, isBiz: boolean): string {
    if (!isBiz) {
      const a = o as Asset;
      if (a.type === 'gudang') {
        const cap = 12000 * a.lvl, used = gudangUsed(state);
        return `<div class="kpin">${kpi('Kapasitas', fmt(cap) + ' kg')}${kpi('Terpakai', fmt(used) + ' kg')}${kpi('Sisa', fmt(Math.max(0, cap - used)) + ' kg')}</div>
          <div class="row"><span class="grow">Daging</span><b class="nw">${fmt(state.inv.daging)} kg</b></div>
          <div class="row"><span class="grow">Bumbu</span><b class="nw">${fmt(state.inv.bumbu)} kg</b></div>
          <div class="row"><span class="grow">Ayam goreng</span><b class="nw">${fmt(state.inv.ag)} porsi</b></div>`;
      }
      if (a.type === 'kos') return `<div class="row"><span class="grow">Hunian</span><b>${a.occ || 0} / ${10 * a.lvl} kamar</b></div>`;
      return '<p class="note">Aset ini tidak menyimpan stok.</p>';
    }
    const x = o as Biz;
    if (x.type === 'resto') {
      // Kelola stok (padanan stockmodal game.js 671): target ±50 clamp
      // 50..3000 (game.js 672), toggle beli otomatis (673), beli 200 porsi
      // supplier (674) — harga porsiPrice game.js 77.
      return `<div class="kpin">${kpi('Stok ayam goreng', fmt(x.stock) + ' porsi')}${kpi('Target', fmt(x.target) + ' porsi')}${kpi('Di gudang', fmt(state.inv.ag) + ' porsi')}</div>`
        + bar(x.stock / Math.max(1, x.target) * 100, x.stock < x.target * .3 ? 'or' : '')
        + `<div class="acts2"><button class="btn" data-act="target" data-arg="-50">Target −50</button><button class="btn" data-act="target" data-arg="50">Target +50</button></div>
        <div class="row click" data-act="autobuy" tabindex="0"><span class="grow">Beli dari supplier otomatis bila stok di bawah 30%</span><span class="pill ${x.auto ? '' : 'gr'}">${x.auto ? 'Aktif' : 'Mati'}</span></div>
        <div class="acts2"><button class="btn pri full" data-act="buyporsi">Beli ${PORSI_PER_BUY} porsi supplier · ${rps(PORSI_PER_BUY * porsiPrice(state))}</button></div>
        <p class="note">Target dikunci ${TARGET_MIN}–${TARGET_MAX} porsi (aturan legacy). Truk dari gudang mengirim tiap jam 07:00–20:00 (logistik simHour legacy — armada kondisi ≥20); beli otomatis supplier menyala bila stok &lt; 30% target.</p>`;
    }
    if (x.type === 'pabrik') {
      // Pilih resep produksi (padanan tab Menu/Resep game.js 409-410).
      const recipes: [string, string][] = [
        ['auto', 'Otomatis: penuhi stok restoran dulu, sisanya nugget'],
        ['ag', 'Ayam goreng untuk restoran'],
        ['ng', 'Nugget beku (dijual grosir)'],
      ];
      return `<div class="row"><span class="grow">Resep</span><b>${RECIPE_N[x.recipe]}</b></div>
        <h4>Pilih resep</h4>`
        + recipes.map(([v, l]) => `<div class="row click ${x.recipe === v ? 'on' : ''}" data-act="recipe" data-arg="${v}" tabindex="0">
          <span class="pill ${x.recipe === v ? '' : 'gr'}">${x.recipe === v ? 'Dipakai' : 'Pilih'}</span>
          <span class="grow small">${l}</span></div>`).join('')
        + `<div class="row"><span class="grow">Bahan di gudang</span><b class="nw">${fmt(state.inv.daging)} kg · ${fmt(state.inv.bumbu)} kg</b></div>
        <p class="note">1 porsi ayam goreng = 0,12 kg daging + 0,035 kg bumbu; 1 nugget = 0,05 kg + 0,01 kg (resep legacy).</p>`;
    }
    if (x.type === 'ternak') return '<p class="note">Hasil panen: daging ayam (kg). Surplus di atas cadangan gudang terjual ke pasar otomatis jam 21:00 (aturan legacy simHour, selama pengaturan jual-surplus aktif).</p>';
    if (T[x.type].kind === 'shop') {
      return `<div class="row"><span class="grow">Model pasokan</span><b>kontrak supplier otomatis</b></div>
        <p class="note">Biaya bahan ±${Math.round((T[x.type].cogs || 0) * 100)}% dari penjualan (katalog). Stok harian menyusul fase 5.</p>`;
    }
    return '<p class="note">Bisnis ini tidak menyimpan stok.</p>';
  }

  function tabHarga(o: Biz | Asset, isBiz: boolean): string {
    if (!isBiz) return '<p class="note">Aset tidak memiliki harga jual.</p>';
    const x = o as Biz;
    const t = T[x.type];
    // Non-shop (padanan btab harga legacy game.js 413): harga pasar, tanpa
    // slider — produk pabrik/peternakan memang mengikuti harga pasar.
    if (t.kind !== 'shop') {
      return `<div class="kpin">${kpi('Harga daging pasar', rp(state.econ.daging) + '/kg')}${kpi('Harga nugget grosir', rp(4500 * state.econ.daging / 30000))}${kpi('Harga bumbu', rp(bumbuPrice(state)) + '/kg')}</div>`
        + '<p class="note">Produk pabrik dan peternakan mengikuti harga pasar (aturan legacy). Lihat tren di seksi Event.</p>';
    }
    // Shop (padanan btab harga legacy game.js 414): slider #price 70..150
    // step 5 + KPI pengaruh permintaan (#pd live) + acuan pasar + margin
    // kotor (quirk legacy: resto menampilkan "stok" — disalin apa adanya),
    // lalu baris item menu (padanan btab menu game.js 411): item terbeli
    // bertanda "Tersedia", terkunci riset nonaktif jujur.
    const mm = menuMult(x);
    const unit = (t.ref as number) * x.price * mm.p;
    const menuRows = (MENU[x.type] || []).map(m => {
      const own = x.menu.includes(m.id);
      const lock = (m.req || 0) > state.res.menu;
      const fx = (m.d > 1 ? 'Permintaan +' + Math.round((m.d - 1) * 100) + '% ' : '')
        + (m.p > 1 ? 'Harga +' + Math.round((m.p - 1) * 100) + '% ' : '')
        + (m.d === 1 && m.p === 1 ? 'Menu dasar' : '')
        + (lock ? ' · butuh riset Pengembangan Menu Lv ' + m.req : '');
      return `<div class="row"><div class="grow"><b>${esc(m.n)}</b><div class="small mut">${fx}</div></div>`
        + (own ? '<span class="pill">Tersedia</span>'
          : `<button class="btn sm ${lock ? '' : 'pri'}" data-act="buymenu" data-arg="${m.id}" ${lock ? 'disabled' : ''}>${rps(m.c)}</button>`)
        + '</div>';
    }).join('');
    return `<div class="row"><span class="grow">Harga jual per ${t.unit}</span><b class="nw" id="pv">${rp(unit)}</b></div>
      <input type="range" id="pslider" min="70" max="150" step="5" value="${Math.round(x.price * 100)}" aria-label="Pengali harga jual (persen acuan)">
      <div class="kpin">${kpi('Pengaruh ke permintaan', '<span id="pd">' + Math.round(priceF(x) * 100) + '%</span>')}${kpi('Harga acuan pasar', rp((t.ref as number) * mm.p))}${kpi('Margin kotor', '<span id="pm">' + (x.type === 'resto' ? 'stok' : Math.round((1 - (t.cogs || 0) * supMod(state)) * 100) + '%') + '</span>')}</div>
      <h4>Item menu (${x.menu.length}/${(MENU[x.type] || []).length} terbuka)</h4>${menuRows}
      <p class="note">Harga di atas acuan menurunkan permintaan dan pelan-pelan menurunkan kepuasan. Harga murah menarik pelanggan, tapi pastikan kapasitas cukup. Membuka item menu = investasi (capex) yang menambah permintaan/harga jual (aturan legacy buymenu).</p>`;
  }

  function tabPemasaran(o: Biz | Asset, isBiz: boolean): string {
    if (!isBiz) return '<p class="note">Promosi hanya untuk bisnis.</p>';
    const x = o as Biz;
    const status = `<div class="row"><span class="grow">Promosi</span>${x.promo > 0 ? `<span class="pill or nw">Aktif · ${Math.round(x.promo)} jam lagi</span>` : '<span class="pill gr">Tidak aktif</span>'}</div>`;
    // Promosi nyata (padanan promo game.js 667): 1 jt × level + 10 energi,
    // tercatat sebagai PENGELUARAN pemasaran (exp), 24 jam permintaan +30%.
    // Tombol tetap aktif saat promosi berjalan — guard legacy menolaknya
    // tanpa biaya, sama seperti useE/pay pada upbiz.
    if (T[x.type].kind !== 'shop')
      return status + '<p class="note">Bisnis produksi tidak memakai promosi (aturan legacy).</p>';
    return status
      + `<div class="acts2"><button class="btn pri full" data-act="promo">Jalankan promosi · ${rps(promoCost(x))} · ${PROMO_ENERGY} energi</button></div>
      <p class="note">Promosi aktif 24 jam, permintaan +30% (aturan legacy). Biaya tercatat sebagai pengeluaran pemasaran, bukan investasi.</p>`;
  }

  function tabPerawatan(o: Biz | Asset, isBiz: boolean): string {
    if (!isBiz) {
      const a = o as Asset;
      if (a.type === 'gudang') return `<div class="row"><span class="grow">Sewa & operasional</span><b class="rd nw">${rps(150e3 * a.lvl)}/hari</b></div><p class="note">Ditagih tiap tutup buku (rumus legacy).</p>`;
      return `<p class="note">${esc(A[a.type].d)}. Tanpa beban harian.</p>`;
    }
    const x = o as Biz;
    return `<div class="row"><span class="grow">Sewa & operasional</span><b class="red nw">${rps(opexPerDay(x))}/hari</b></div>
      <div class="row"><span class="grow">Total investasi</span><b class="nw">${rps(x.inv)}</b></div>
      <p class="note">Opex = katalog × Lv^0,7 × sewa kota (rumus legacy endDay). Degradasi kondisi menyusul fase 5.</p>`;
  }

  function tabKeuangan(o: Biz | Asset): string {
    const id = o.id;
    const isBiz = bizOf(id) !== undefined;
    const t = todayOf(state);
    const st = (t.biz[id] || { rev: 0, cost: 0, cust: 0, made: 0 }) as { rev: number; cost: number; cust: number; made: number };
    const net = st.rev - st.cost;
    const shop = isBiz && T[bizOf(id)!.type].kind === 'shop';
    return `<div class="kpin">${kpiLive('Pendapatan hari ini', 'bk-rev', rps(st.rev), 'gn')}${kpiLive('Pengeluaran', 'bk-cost', rps(st.cost), 'rd')}${kpiLive('Laba bersih', 'bk-net', rps(net), net >= 0 ? 'gn' : 'rd')}${kpiLive(shop ? 'Pelanggan' : 'Output', 'bk-cust', fmt(shop ? st.cust : st.made))}</div>`
      + `<h4>5 hari terakhir</h4>${histRows(id)}`
      + '<p class="note">Angka hari ini berjalan nyata per jam dunia (ekonomi v3); buka ulang tab untuk menyegarkan tabel 5 hari.</p>';
  }

  /* ---------- kerangka ---------- */

  /** Umpan balik aksi bangunan (sukses hijau / gagal merah) — konsumsi
   *  sekali per render; ganti tab/seksi/objek otomatis menghapusnya. */
  let actMsg: { ok: boolean; msg: string } | null = null;
  const msgHTML = (): string => actMsg
    ? `<p class="note ${actMsg.ok ? 'gn' : 'rd'}">${esc(actMsg.msg)}</p>` : '';
  /** Umpan balik aksi armada (seksi Logistik) — pola yang sama. */
  let fleetMsg: { ok: boolean; msg: string } | null = null;
  /** Umpan balik aksi perusahaan (seksi SDM/Riset/Misi/Keuangan fase 5). */
  let corpMsg: { ok: boolean; msg: string } | null = null;
  const corpMsgHTML = (): string => corpMsg
    ? `<p class="note ${corpMsg.ok ? 'gn' : 'rd'}">${esc(corpMsg.msg)}</p>` : '';
  /** Karyawan terpilih di seksi SDM (padanan U.sdm legacy vSdm game.js 457). */
  let selStaff: string | null = null;
  /** Karyawan yang menunggu konfirmasi berhentikan (padanan confirmM
   *  fire legacy game.js 690 — konfirmasi = lapisan panel, gratis batal). */
  let firePending: string | null = null;
  /** Riset terpilih di seksi Riset (padanan U.res:'auto' legacy game.js 55). */
  let selRes = 'auto';

  function renderTabs(tab: BuildingTab | null): void {
    tabsEl.innerHTML = tab
      ? BUILDING_TABS.map(([v, l]) =>
        `<button role="tab" aria-selected="${v === tab}" class="${v === tab ? 'on' : ''}" data-tab="${v}">${l}</button>`).join('')
      : '';
  }

  function wireRows(): void {
    body.querySelectorAll<HTMLElement>('[data-pick]').forEach(el =>
      el.addEventListener('click', () => deps.onPickBiz(el.dataset.pick!)));
    // katalog bangun (fase 5): baris → pilih tipe, tombol konfirmasi/batal.
    body.querySelectorAll<HTMLElement>('[data-build]').forEach(el =>
      el.addEventListener('click', () => deps.onBuildPick(el.dataset.build!)));
    const cancel = body.querySelector('#buildcancel');
    if (cancel) (cancel as HTMLElement).addEventListener('click', () => deps.onBuildCancel());
    const confirmBtn = body.querySelector('#buildconfirm');
    if (confirmBtn) (confirmBtn as HTMLElement).addEventListener('click', () => deps.onBuildConfirm());
    // mode pindah/rotasi/jual (fase 5): chip sub-mode + kartu konfirmasi jual.
    body.querySelectorAll<HTMLElement>('[data-mtool]').forEach(el =>
      el.addEventListener('click', () => deps.onMoveTool(el.dataset.mtool as CityTool)));
    const sellCancel = body.querySelector('#sellcancel');
    if (sellCancel) (sellCancel as HTMLElement).addEventListener('click', () => deps.onMoveCancel());
    const sellConfirm = body.querySelector('#sellconfirm');
    if (sellConfirm) (sellConfirm as HTMLElement).addEventListener('click', () => deps.onMoveConfirmSell());
    // aksi bangunan (fase 5 subsistem 2): mesin murni src/ts/manage.ts
    // via main.ts; hasil ditampilkan sebagai umpan balik panel + re-render
    // HANYA saat event klik (tanpa rebuild dunia).
    body.querySelectorAll<HTMLElement>('[data-act]').forEach(el =>
      el.addEventListener('click', () => {
        if (mode.kind !== 'building' || !mode.id) return;
        actMsg = deps.onBizAction(el.dataset.act!, mode.id, el.dataset.arg);
        renderBuilding(mode.id, mode.tab || 'ringkas', true);
      }));
    // aksi armada (fase 5 subsistem 3): mesin murni src/ts/fleet.ts via
    // main.ts (servis/buyveh/routeopt) — umpan balik + re-render seksi.
    body.querySelectorAll<HTMLElement>('[data-fleet]').forEach(el =>
      el.addEventListener('click', () => {
        if (mode.kind !== 'section' || mode.id !== 'logistik') return;
        fleetMsg = deps.onFleetAction(el.dataset.fleet!, el.dataset.arg);
        openSection('logistik', true);
      }));
    // aksi perusahaan (fase 5 sapu sisa alur panel): mesin murni
    // src/ts/company.ts via main.ts (hire/train/lvlstaff/fire/dores/
    // rushres/claim/loan/repay) — umpan balik + re-render seksi TERBUKA.
    // 'firestart' = kartu konfirmasi lokal (gratis batal, tanpa mutasi).
    body.querySelectorAll<HTMLElement>('[data-corp]').forEach(el =>
      el.addEventListener('click', ev => {
        // fase 7 #43: tombol aksi boleh berada DI DALAM baris klik-able
        // (mis. mesin goreng/inkubator di baris unit produksi) — klik
        // tombol tidak boleh ikut memicu aksi baris (pilih bangunan);
        // semua elemen data-corp adalah kontrol aksi daun, jadi
        // stopPropagation aman untuk seluruh kelas ini.
        ev.stopPropagation();
        if (mode.kind !== 'section' || !mode.id) return;
        if (el.dataset.corp === 'firestart') {
          firePending = el.dataset.arg || null;
          openSection('sdm', true);
          return;
        }
        corpMsg = deps.onCorpAction(el.dataset.corp!, el.dataset.arg);
        if (el.dataset.corp === 'fire') firePending = null;
        openSection(mode.id as SectionId, true);
      }));
    // leaderboard (fase 6 subsistem 4): muat ulang manual — async di
    // main.ts; panel di-render ulang saat hasil tiba (event, bukan
    // per frame; gagal = pesan jujur, data lama tetap dilabel).
    body.querySelectorAll<HTMLElement>('[data-lb]').forEach(el =>
      el.addEventListener('click', () => {
        if (mode.kind !== 'section' || mode.id !== 'peringkat') return;
        deps.onLeaderboardRefresh();
      }));
    // pilih karyawan (padanan selstaff vSdm game.js 657) → kartu detail.
    body.querySelectorAll<HTMLElement>('[data-selstaff]').forEach(el =>
      el.addEventListener('click', () => {
        selStaff = el.dataset.selstaff || null;
        firePending = null;
        openSection('sdm', true);
      }));
    // pilih riset (padanan selres vRiset game.js 696) → kartu detail.
    body.querySelectorAll<HTMLElement>('[data-selres]').forEach(el =>
      el.addEventListener('click', () => {
        selRes = el.dataset.selres || 'auto';
        openSection('riset', true);
      }));
    // konfirmasi berhentikan (padanan confirmM fire game.js 690):
    // batal gratis; konfirmasi → fireStaff murni via dispatcher.
    const fireCancel = body.querySelector('#firecancel');
    if (fireCancel) (fireCancel as HTMLElement).addEventListener('click', () => {
      firePending = null;
      openSection('sdm', true);
    });
    const fireConfirm = body.querySelector('#fireconfirm');
    if (fireConfirm) (fireConfirm as HTMLElement).addEventListener('click', () => {
      corpMsg = deps.onCorpAction('fire', firePending || undefined);
      firePending = null;
      openSection('sdm', true);
    });
    // jadwal operasional (fase 5 paritas): select change → setHours murni
    // (game.js 736) via onBizAction; re-render tab = padanan renderModal
    // legacy (kedua select diisi ulang dari state setelah penyesuaian).
    body.querySelectorAll<HTMLSelectElement>('select[data-hsel]').forEach(el =>
      el.addEventListener('change', () => {
        if (mode.kind !== 'building' || !mode.id) return;
        actMsg = deps.onBizAction(el.dataset.hsel!, mode.id, el.value);
        renderBuilding(mode.id, mode.tab || 'operasi', true);
      }));
    // slider harga (fase 5 paritas): input → setPrice murni + save (main,
    // kebijakan fase 5) lalu #pv/#pd diperbaruh TANPA re-render supaya
    // geseran tetap mulus — padanan listener input legacy game.js 738
    // (mutasi + dua teks; teks tolakan hanya saat guard jujur menolak).
    const slider = body.querySelector<HTMLInputElement>('#pslider');
    if (slider) slider.addEventListener('input', () => {
      if (mode.kind !== 'building' || !mode.id) return;
      const r = deps.onBizAction('price', mode.id, slider.value);
      if (!r.ok) { actMsg = r; renderBuilding(mode.id, mode.tab || 'harga', true); return; }
      const x = bizOf(mode.id);
      if (x) {
        const mm = menuMult(x);
        const pv = body.querySelector('#pv');
        const pd = body.querySelector('#pd');
        if (pv) pv.textContent = rp((T[x.type].ref as number) * x.price * mm.p);
        if (pd) pd.textContent = Math.round(priceF(x) * 100) + '%';
      }
    });
  }

  function openSection(id: SectionId, keepMsg = false): void {
    if (!keepMsg) { actMsg = null; fleetMsg = null; corpMsg = null; }
    if (!keepMsg || id !== 'sdm') firePending = null;   // konfirmasi berhentikan hanya hidup di seksi SDM
    mode = { kind: 'section', id, tab: null };
    const s = SECTIONS[id];
    title.textContent = s.label;
    sub.textContent = '';
    renderTabs(null);
    body.innerHTML = s.render();
    root.hidden = false;
    wireRows();
  }

  function renderBuilding(id: string, tab: BuildingTab, keepMsg = false): void {
    const biz = bizOf(id), asset = biz ? undefined : assetOf(id);
    if (!biz && !asset) return;
    const o = (biz || asset) as Biz | Asset;
    const isBiz = !!biz;
    if (!keepMsg) actMsg = null;
    mode = { kind: 'building', id, tab };
    title.innerHTML = `${thumb(deps, spriteKeyOf(o.type), 30)}<span id="selname">${esc(isBiz ? bizName(biz!) : A[(o as Asset).type].n)}</span>`;
    const cityName = CITY[o.city].n;
    const typeN = isBiz ? T[(o as Biz).type].n : A[(o as Asset).type].n;
    sub.innerHTML = `<span id="selinfo">${esc(typeN)} · id ${esc(o.id)} · ${esc(cityName)}${o.tile ? ' · petak (' + (o.tile.i + 1) + ',' + (o.tile.j + 1) + ')' : ' · di luar kota ini'}</span>`;
    renderTabs(tab);
    const map: Record<BuildingTab, () => string> = {
      ringkas: () => tabRingkas(o, isBiz),
      operasi: () => tabOperasi(o, isBiz),
      karyawan: () => tabKaryawan(o, isBiz),
      inventaris: () => tabInventaris(o, isBiz),
      harga: () => tabHarga(o, isBiz),
      pemasaran: () => tabPemasaran(o, isBiz),
      perawatan: () => tabPerawatan(o, isBiz),
      keuangan: () => tabKeuangan(o),
    };
    body.innerHTML = msgHTML() + map[tab]();
    root.hidden = false;
    wireRows();
  }

  function openBuilding(id: string, tab: BuildingTab = 'ringkas'): void {
    renderBuilding(id, tab);
  }

  tabsEl.addEventListener('click', ev => {
    const btn = (ev.target as HTMLElement).closest('[data-tab]') as HTMLElement | null;
    if (!btn || mode.kind !== 'building' || !mode.id) return;
    openBuilding(mode.id, btn.dataset.tab as BuildingTab);
  });

  return {
    root,
    openSection,
    openBuilding,
    clear() { mode = { kind: null, id: null, tab: null }; root.hidden = true; },
    mode: () => ({ ...mode }),
    updateLive(sys) {
      if (mode.kind === 'building' && mode.tab === 'operasi' && mode.id) {
        const el = root.querySelector('#selops');
        if (el) {
          if (bizOf(mode.id)) {
            const op = bizOps(sys, mode.id);
            el.textContent = `dilayani ${op.served} · antre ${op.queue} · di dalam ${op.inside}`;
          } else el.textContent = String(deliveryOps(sys, mode.id));
        }
      }
      if (mode.kind === 'section' && mode.id === 'logistik') {
        const el = root.querySelector('#live-deliv');
        if (el) {
          let n = 0;
          for (const it of cityItems(state, deps.city)) n += deliveryOps(sys, it.o.id);
          el.textContent = fmt(n) + ' kiriman';
        }
        // muatan terakhir per rute + status hidup (jurnal pengiriman nyata).
        const ships = deps.ships();
        for (const sEl of root.querySelectorAll<HTMLElement>('[data-ship]')) {
          const last = [...ships].reverse().find(x => x.to === sEl.dataset.ship!);
          sEl.textContent = last
            ? fmt(last.amt) + (last.kind === 'ternak' ? ' kg' : ' porsi') + ' · ' + String(last.h).padStart(2, '0') + ':00'
            : '—';
        }
        for (const stEl of root.querySelectorAll<HTMLElement>('[data-shipstat]')) {
          const b = state.biz.find(x => x.id === stEl.dataset.shipstat!);
          if (!b) continue;
          const st = shipStatus(b, deps.hour());
          stEl.textContent = st.text;
          stEl.className = 'pill nw ' + st.cls;
        }
      }
      /* ---------- angka berjalan ekonomi per jam (fase 5 subsistem 3) ----------
       * Node bertarget (bukan rebuild): seksi Keuangan, tab Keuangan
       * bangunan, laba harian baris bisnis, gudang produksi/logistik.
       * Semua dijaga querySelector — no-op bila panelnya tidak terbuka. */
      if (mode.kind === 'section' && mode.id === 'keuangan') {
        const t = todayOf(state);
        const set = (sel: string, v: string) => { const el = root.querySelector(sel) as HTMLElement | null; if (el) el.textContent = v; };
        set('#fin-cash', rp(state.cash));
        set('#fin-inc', rps(t.inc));
        set('#fin-exp', rps(t.exp));
        set('#fin-net', rps(t.inc - t.exp));
      }
      if (mode.kind === 'building' && mode.tab === 'keuangan' && mode.id) {
        const st = (todayOf(state).biz[mode.id] || { rev: 0, cost: 0, cust: 0, made: 0 }) as { rev: number; cost: number; cust: number; made: number };
        const isShop = !!bizOf(mode.id) && T[bizOf(mode.id)!.type].kind === 'shop';
        const set = (sel: string, v: string) => { const el = root.querySelector(sel) as HTMLElement | null; if (el) el.textContent = v; };
        set('#bk-rev', rps(st.rev));
        set('#bk-cost', rps(st.cost));
        set('#bk-net', rps(st.rev - st.cost));
        set('#bk-cust', fmt(isShop ? st.cust : st.made));
      }
      if (mode.kind === 'section' && (mode.id === 'bisnis' || mode.id === 'produksi' || mode.id === 'logistik')) {
        for (const el of root.querySelectorAll<HTMLElement>('[data-biznet]')) {
          const st = (todayOf(state).biz[el.dataset.biznet!] || { rev: 0, cost: 0 }) as { rev: number; cost: number };
          el.textContent = rps(st.rev - st.cost);
          el.classList.toggle('rd', st.rev - st.cost < 0);
          el.classList.toggle('gn', st.rev - st.cost >= 0);
        }
        const set = (sel: string, v: string) => { const el = root.querySelector(sel) as HTMLElement | null; if (el) el.textContent = v; };
        set('#prod-daging', fmt(state.inv.daging) + ' kg');
        set('#prod-bumbu', fmt(state.inv.bumbu) + ' kg');
        set('#prod-ag', fmt(state.inv.ag) + ' porsi');
        set('#log-used', fmt(gudangUsed(state)) + ' kg');
        set('#log-moved', fmt(todayOf(state).moved) + ' kg');
        const cap = state.assets.filter(a => a.type === 'gudang').reduce((s, a) => s + 12000 * a.lvl, 0)
          + state.assets.filter(a => a.type === 'freezer').length * 6000 || 3000;
        set('#log-free', fmt(Math.max(0, cap - gudangUsed(state))) + ' kg');
      }
    },
  };
}
