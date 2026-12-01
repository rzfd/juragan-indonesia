// Fase 7 (subsistem penutup — sapu aksi legacy tanpa tombol v3,
// KNOWN-ISSUES #43) — modul MURNI (tanpa DOM/Pixi): NEW GAME (game.js
// 709 → newGame game.js 113-140). Salinan EKSAK bentuk + URUTAN:
// - state dasar game.js 114 (skenario `mid` = hari 15 / Lv 24 / kas
//   185,62 jt / utang 40 jt / riset 6 bidang / tut step 1; `fresh` =
//   hari 1 / Lv 1 / kas 120 jt / 200 permata);
// - seed/wseed = 1+floor(rng×2147483645 / 1+floor(rng×9999) — rng
//   disuntik sebagai argumen murni untuk test (default Math.random,
//   semantik identik dengan pola migrate.ts);
// - addBizRaw = addBiz game.js 110 PERSIS (openCost awal, inv menumpuk
//   upCost per level, resto target = round(90×lvl^.85/10)×10 & stok =
//   target, menu override, no = jumlah tipe+kota +1, petak via
//   freeTile) — newGame membangun cabang TANPA charge (bukan buildBiz);
// - fresh: resto sukamaju rep 65 + Pak Bowo (Koki) + Mbak Sari (Kasir)
//   + pickup + gudang (game.js 137-139);
// - mid: 6 bisnis (resto 4/kopi 2/mini 3/ternak 3/pabrik 2/karaoke 1)
//   + 12 karyawan + 4 armada + 3 aset (game.js 116-125) lalu 7×24 jam
//   simHour QUIET (legacy mematikan toast — modul murni memang tanpa
//   toast) dengan keep {cash,xp,lvl,gems,rp,energy,inv} dipulihkan,
//   total/cnt.cust/news/fx/komp direset, stok resto = target, kondisi
//   armada dipulihkan per index (game.js 126-133);
// - genCands + ensureTiles (v2.js 55 salinan lokal — Set kota dari SEMUA
//   biz + aset PLACEABLE, item tanpa petak → freeTile || {0,0}) +
//   berita selamat datang + event musiman seasonAt (game.js 135-140).
// Paritas DIBUKTIKAN tests/newgame.test.js: newGame(false) DAN
// newGame(true) legacy ASLI dijalankan via jsdom (Math.random dipatok
// 0,5, Date.now dipatok) ≡ newGameSave dengan rng/now suntikan sama —
// JSON kanonik identik byte-per-byte (pola PR0 tests/progression).
// lastTs disuntik (now) untuk determinisme test; pemanggil aplikasi
// memakai Date.now() default. Modul ini TIDAK masuk ts-bundle legacy:
// entry src/ts/index.ts tidak mengimpornya — dijaga tests/newgame.test.js
// (penjaga E1).

import type { Asset, Biz, BizId, CityId, SaveState, Staff } from './types';
import { CITY, MENU, T } from './data';
import { emptyDay, openCost, upCost } from './hud';
import { genCands, mkStaff, seasonAt, simHour } from './economy';
import { PLACEABLE, cityItems, freeTile } from './world';
import { nid } from './build';

/** Rival leaderboard NPC (salinan EKSAK game.js baris 47). */
const RIVALS: [string, number, number][] = [
  ['Juragan Sentosa', 86, 12.4e9], ['Nusantara Group', 83, 10.8e9],
  ['Sukses Bersama', 80, 9.7e9], ['Dapur Sejahtera', 61, 4.2e9],
  ['Toko Rame Jaya', 48, 2.1e9], ['Kopi Kita Group', 35, 1.2e9],
  ['Mitra Tani Makmur', 28, 7.4e8], ['Warung Berkah', 22, 4.6e8],
  ['Rasa Nusantara', 19, 3.1e8],
];

type AddOpts = { rep?: number; menu?: string[] };

/**
 * addBiz (identik game.js baris 110 tanpa push sisi view): cabang baru
 * TANPA charge (dipakai newGame — beda dengan buildBiz yang membayar),
 * inv menumpuk harga upgrade per level, resto target/stok terisi,
 * nomor cabang = jumlah tipe+kota + 1, petak = o.tile || freeTile.
 */
function addBizRaw(state: SaveState, type: BizId, city: CityId, lvl: number, o: AddOpts = {}): Biz {
  const t = T[type];
  let inv = openCost(type, city);
  const b: Biz = {
    id: nid(state), type, city, lvl: 1, price: 1, rep: o.rep || 72,
    stock: 0, target: 0, hours: [t.hours[0], t.hours[1]], promo: 0,
    menu: MENU[type] ? [MENU[type]![0].id] : [], recipe: 'auto',
    paused: false, auto: true, short: false, inv: 0, no: 0, tile: null,
  };
  for (let l = 1; l < lvl; l++) { b.lvl = l; inv += upCost(b); }
  b.lvl = lvl;
  b.inv = inv;
  if (type === 'resto') {
    b.target = Math.round(90 * Math.pow(lvl, .85) / 10) * 10;
    b.stock = b.target;
  }
  if (o.menu) b.menu = [...o.menu];
  b.no = state.biz.filter(x => x.type === type && x.city === city).length + 1;
  b.tile = null;
  state.biz.push(b);
  b.tile = freeTile(state, city);                       // addBiz game.js 110: setelah push (freeTile mengabaikan item tanpa petak)
  return b;
}

/** ensureTiles (identik v2.js baris 55): petak untuk item kota tanpa petak. */
function ensureTiles(state: SaveState): void {
  const cities = new Set<CityId>([
    ...state.biz.map(b => b.city),
    ...state.assets.filter(a => PLACEABLE[a.type]).map(a => a.city),
  ]);
  for (const c of cities)
    for (const x of cityItems(state, c))
      if (!x.o.tile) x.o.tile = freeTile(state, c) || { i: 0, j: 0 };
}

/** news (identik game.js baris 240 tanpa toast): unshift + cap 40. */
function news(state: SaveState, t: string, k: 'good' | 'bad' | 'or' | ''): void {
  state.news.unshift({ d: state.day, h: state.hour, t, k });
  if (state.news.length > 40) state.news.pop();
}

/** Kandidat staff skenario mid (game.js 118: nama/gender/peran/lvl/3 stat/bisnis). */
const MID_STAFF: [string, 'm' | 'f', Staff['role'], number, number, number, number, 'resto' | 'kopi' | 'mini' | 'ternak' | 'pabrik' | 'karaoke'][] = [
  ['Pak Bowo', 'm', 'Koki', 5, 85, 95, 90, 'resto'],
  ['Mas Dika', 'm', 'Pelayan', 4, 80, 78, 85, 'resto'],
  ['Mbak Sari', 'f', 'Kasir', 4, 82, 80, 88, 'resto'],
  ['Mbak Wulan', 'f', 'Koki', 3, 75, 82, 78, 'kopi'],
  ['Mas Yoga', 'm', 'Kasir', 2, 70, 66, 72, 'kopi'],
  ['Bu Rina', 'f', 'Kasir', 3, 78, 70, 80, 'mini'],
  ['Mas Joko', 'm', 'Pelayan', 2, 72, 65, 70, 'mini'],
  ['Pak Darto', 'm', 'Peternak', 3, 70, 80, 62, 'ternak'],
  ['Pak Slamet', 'm', 'Peternak', 2, 68, 72, 56, 'ternak'],
  ['Pak Andi', 'm', 'Operator', 3, 78, 80, 65, 'pabrik'],
  ['Mas Rizki', 'm', 'Operator', 2, 70, 74, 60, 'pabrik'],
  ['Mbak Ayu', 'f', 'Pelayan', 2, 70, 68, 82, 'karaoke'],
];

/**
 * Bentuk save game baru (padanan newGame game.js 113-140 tanpa
 * U.view/save — urusan aksi pemanggil). `mid` = skenario "Juragan Lv 24"
 * (tombol vSet game.js 569); `fresh` = mulai dari nol. rng/now disuntik
 * untuk determinisme test (default Math.random/Date.now — semantik
 * identik legacy).
 */
export function newGameSave(
  mid: boolean,
  rng: () => number = Math.random,
  now: () => number = Date.now,
): SaveState {
  const S: SaveState = {
    v: 3, uid: 1, day: mid ? 15 : 1, hour: 8, lvl: mid ? 24 : 1,
    xp: mid ? 12450 : 0, cash: mid ? 185.62e6 : 120e6, gems: mid ? 3450 : 200,
    energy: 120, rp: mid ? 1200 : 200, speed: 1, run: true,
    name: 'Juragan Muda Group', biz: [], staff: [], cands: [],
    inv: { daging: mid ? 96 : 0, bumbu: mid ? 28 : 30, ag: mid ? 800 : 0 },
    fleet: [], assets: [], debt: mid ? 40e6 : 0,
    res: { ops: mid ? 2 : 0, auto: mid ? 2 : 0, eff: mid ? 2 : 0, rantai: mid ? 1 : 0, mkt: mid ? 2 : 0, menu: mid ? 1 : 0, fr: 0 },
    active: null, econ: { daging: 30000, bumbu: 22000, beli: 100, infl: 2.8 },
    eh: [], fx: [], komp: {}, routeOpt: 0, news: [], claimed: {},
    cnt: { cust: 0 }, hist: [], today: null, total: { inc: 0, exp: 0, capex: 0 },
    fr: [], rivals: RIVALS.map(r => ({ n: r[0], lv: r[1], w: r[2] })),
    set: { toast: true, autoBumbu: true, sellSurplus: true, reserve: 250, mute: true, vol: { amb: .4, mus: .3, sfx: .6 } },
    saved: null, seed: 1 + Math.floor(rng() * 2147483645),
    wseed: 1 + Math.floor(rng() * 9999), tut: { step: mid ? 1 : 0 },
    lastTs: 0,
  };
  S.today = emptyDay();
  if (mid) {
    // game.js 116-117: 6 bisnis skenario (rep/menu override, TANPA charge)
    const r = addBizRaw(S, 'resto', 'sukamaju', 4, { rep: 82, menu: ['ori', 'geprek'] });
    const k = addBizRaw(S, 'kopi', 'sukamaju', 2, { menu: ['tubruk', 'susu'] });
    const m = addBizRaw(S, 'mini', 'bandung', 3, { menu: ['sembako', 'snack'] });
    const te = addBizRaw(S, 'ternak', 'cirebon', 3, {});
    const p = addBizRaw(S, 'pabrik', 'cirebon', 2, {});
    const ka = addBizRaw(S, 'karaoke', 'gladong', 1, { rep: 70 });
    // game.js 118-119: 12 karyawan (urutan RNG LCG mkStaff sama persis)
    const byType: Record<'resto' | 'kopi' | 'mini' | 'ternak' | 'pabrik' | 'karaoke', Biz> =
      { resto: r, kopi: k, mini: m, ternak: te, pabrik: p, karaoke: ka };
    for (const x of MID_STAFF)
      S.staff.push(mkStaff(S, x[0], x[1], x[2], x[3], x[4], x[5], x[6], byType[x[7]].id));
    // game.js 120-121: armada + aset skenario (kondisi armada dipulihkan
    // setelah sim di bawah — index 0..3: 92/100/65/88)
    S.fleet = [
      { id: nid(S), type: 'truk', cond: 92 },
      { id: nid(S), type: 'pickup', cond: 100 },
      { id: nid(S), type: 'truk', cond: 65 },
      { id: nid(S), type: 'motor', cond: 88 },
    ];
    S.assets = [
      { id: nid(S), type: 'gudang', lvl: 2, city: 'sukamaju', inv: 160e6 },
      { id: nid(S), type: 'kos', lvl: 2, city: 'sukamaju', occ: 16, inv: 144e6 },
      // Lahan skenario TANPA field lvl, PERSIS legacy (game.js 122 tidak
      // menyetel lvl untuk lahan — buyasset memang menyetel 0, newGame
      // tidak; bentuk save legacy memang begitu, bandingkan fixture x25)
      // — cast lokal supaya tipe tetap ketat untuk jalur yang memakai
      // lvl (kos/gudang selalu ada).
      { id: nid(S), type: 'lahan', ha: 2, city: 'cirebon', inv: 60e6 } as unknown as Asset,
    ];
    genCands(S);
    // game.js 126-133: 7×24 jam sim QUIET (tanpa toast — modul murni),
    // lalu pulihkan {cash,xp,lvl,gems,rp,energy,inv} + reset buku akumulatif
    // + berita/fx/komp + stok resto = target + kondisi armada per index.
    const keep = { cash: S.cash, xp: S.xp, lvl: S.lvl, gems: S.gems, rp: S.rp, energy: S.energy, inv: { ...S.inv } };
    for (let i = 0; i < 7 * 24; i++) simHour(S);
    Object.assign(S, keep);
    S.total = { inc: 0, exp: 0, capex: 0 };
    S.cnt.cust = 0;
    S.news = []; S.fx = []; S.komp = {};
    for (const b of S.biz) if (b.type === 'resto') b.stock = b.target;
    const conds = [92, 100, 65, 88];
    S.fleet.forEach((v, i) => { v.cond = conds[i]; });
  } else {
    // game.js 137-139: resto pertama + 2 karyawan + pickup + gudang
    const r = addBizRaw(S, 'resto', 'sukamaju', 1, { rep: 65 });
    S.staff.push(mkStaff(S, 'Pak Bowo', 'm', 'Koki', 1, 58, 62, 55, r.id));
    S.staff.push(mkStaff(S, 'Mbak Sari', 'f', 'Kasir', 1, 55, 52, 60, r.id));
    S.fleet = [{ id: nid(S), type: 'pickup', cond: 100 }];
    S.assets = [{ id: nid(S), type: 'gudang', lvl: 1, city: 'sukamaju', inv: 100e6 }];
    genCands(S);
  }
  ensureTiles(S);
  S.lastTs = now();                                       // game.js 140
  const se = seasonAt(S.day);
  news(S, 'Selamat datang, Juragan! Kelola bisnismu, ekspansi ke kota lain, dan jadilah Business Empire.', 'good');
  if (se) news(S, 'Event musiman ' + se.n + ' sedang berlangsung: ' + se.d, 'or');
  return S;
}
