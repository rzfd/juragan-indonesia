// Fase 5 (subsistem 3 langkah 3) — modul MURNI: rekonsiliasi waktu pergi
// (idle/offline) + laporan. Salinan EKSAK aturan legacy (v2.js 225-231):
// - OFF_MS / OFF_CAP           v2.js 226 — 1 jam game per 2 menit nyata,
//                              dibatasi 24 jam.
// - offlinePending             v2.js 227 — !lastTs → 0;
//                              h=floor((now−lastTs)/OFF_MS); clamp 0..CAP
//                              (lastTs di masa depan → 0 lewat clamp).
// - runOffline                 tubuh klaim claimOffline (v2.js 230) MINUS
//                              lapisan aplikasi: `if(h<1)return` → null;
//                              snapshot kas/hari; loop
//                              `for(;n<h;n++){if(S.cash<0)break;simHour()}`
//                              — guard kas dicek SEBELUM tiap jam (berhenti
//                              aman saat kas habis, persis legacy);
//                              TANPA lastTs/save/tut()/modal — urusan
//                              pemanggil (pembagian kerja economy.ts).
// Laporan (spec §Idle: time away/revenue/expenses/net profit/production/
// deliveries/events/shortages) — SEMUA angka dari buku legacy, rumus baru NOL:
// - pendapatan/pengeluaran/laba = delta total.inc/total.exp (buku akumulatif
//   yang hanya bertambah — inc()/exp() game.js 101-102);
// - pelanggan terlayani = delta cnt.cust (akumulatif, game.js 155);
// - produksi / jam-kehabisan-stok / pelanggan-tak-terlayani = delta slot
//   buku harian per jam (Σ made/out/lost — st.made game.js 160-172, st.out/
//   st.lost game.js 151-155). Jam yang me-rollover hari membaca buku selesai
//   di EKOR hist (endDay push lalu shift dari depan — D selalu berakhir di
//   hist[hist.length-1], game.js 219);
// - pengiriman = jurnal Shipment simHour (out-param observasi fase 5.3(2));
// - event = berita baru: news() selalu membuat objek BARU dan unshift di
//   kepala (game.js 240) → berjalan dari kepala sampai item pra-run pertama
//   (identitas objek, tak bisa salah hitung walau teks/hari sama).
// Kegagalan validasi tak tersentuh: h<1 → null TANPA mutasi (bukti
// tests/offline.test.js O2d — banding JSON penuh).
// Modul ini TIDAK masuk ts-bundle legacy: entry src/ts/index.ts tidak
// mengimpornya — dijaga tests/offline.test.js (penjaga E1).

import type { DayLog, SaveState } from './types';
import { simHour, type Shipment } from './economy';

/** 1 jam game per 2 menit nyata; batas maksimal 24 jam (identik v2.js 226). */
export const OFF_MS = 120000;
export const OFF_CAP = 24;

/**
 * Jam offline yang bisa diklaim (identik offlinePending v2.js 227; argumen
 * `now` eksplisit supaya murni/teruji). lastTs dicatat tiap save + tiap
 * detik selama tab terlihat (padanan loop() game.js 742) sehingga jaraknya
 * = waktu pergi murni, bukan waktu main.
 */
export function offlinePending(state: Pick<SaveState, 'lastTs'>, now: number): number {
  if (!state.lastTs) return 0;
  const h = Math.floor((now - state.lastTs) / OFF_MS);
  return Math.max(0, Math.min(OFF_CAP, h));
}

/** Berita baru selama offline (salinan bentuk NewsItem minus field UI). */
export interface OfflineEvent { d: number; h: number; t: string; k: string }

/** Laporan waktu pergi (angka dari buku legacy — lihat header modul). */
export interface OfflineReport {
  /** Jam yang benar-benar diproses (n). */
  hours: number;
  /** Jam yang diminta (h — klaim, ≤ OFF_CAP dari offlinePending). */
  asked: number;
  /** Berhenti lebih awal karena kas habis (n < h). */
  earlyStop: boolean;
  /** Hari/jam sim sebelum → sesudah. */
  day0: number; day1: number;
  /** Kas sebelum → sesudah + delta (padanan Perubahan kas modal legacy). */
  cash0: number; cash1: number; cashDiff: number;
  /** Buku akumulatif: pendapatan/pengeluaran/laba (delta total.*). */
  rev: number; exp: number; net: number;
  /** Pelanggan terlayani (delta cnt.cust — akumulatif). */
  cust: number;
  /** Produksi (Σ slot made — kg ternak / unit lain, campuran per jenis). */
  prod: number;
  /** Jam (resto) kehabisan stok (Σ slot out). */
  stockouts: number;
  /** Pelanggan tak terlayani (Σ slot lost). */
  lost: number;
  /** Pengiriman dari jurnal (0 bila pemanggil tak mengirim jurnal). */
  delivered: number;
  /** Porsi terkirim (logistik + produksi 'ag'). */
  porsi: number;
  /** Kg panen ternak → gudang. */
  kgTernak: number;
  /** Berita baru selama offline (urut terbaru; identitas objek). */
  events: OfflineEvent[];
}

/** Σ slot buku harian untuk kunci akumulatif (made/out/lost tak pernah turun). */
function daySum(D: DayLog, key: 'made' | 'out' | 'lost'): number {
  let s = 0;
  for (const id in D.biz) s += D.biz[id][key] || 0;
  return s;
}

/**
 * Proses klaim offline: h jam game (dari offlinePending — caller bertanggan
 * jawab cap; fungsi ini murni dan menerima apa adanya). Persis tubuh
 * claimOffline v2.js 230: h<1 → no-op (null); guard kas < 0 dicek SEBELUM
 * tiap jam sehingga simulasi berhenti aman saat kas habis. `ship` = jurnal
 * pengiriman opsional (observasi murni — kolom pengiriman laporan).
 * State tak tersentuh bila tidak ada jam yang diproses.
 */
export function runOffline(state: SaveState, h: number, ship?: Shipment[]): OfflineReport | null {
  if (!(h >= 1)) return null;                       // claimOffline: if(h<1)return
  const cash0 = state.cash, day0 = state.day;
  const inc0 = state.total.inc, exp0 = state.total.exp, cust0 = state.cnt.cust;
  const newsBefore = new Set<unknown>(state.news);  // identitas objek — news() selalu objek baru
  let prod = 0, stockouts = 0, lost = 0;
  let n = 0;
  for (; n < h; n++) {
    if (state.cash < 0) break;                      // guard EKSAK v2.js 230 — sebelum tiap jam
    const dBefore = state.day;
    const T0 = state.today;
    const made0 = T0 ? daySum(T0, 'made') : 0;
    const out0 = T0 ? daySum(T0, 'out') : 0;
    const lost0 = T0 ? daySum(T0, 'lost') : 0;
    simHour(state, ship);
    // Buku jam ini: rollover hari memindahkan buku lama (T0, sudah termutasi
    // jam ini) ke ekor hist; tanpa rollover buku tetap di state.today.
    const done: DayLog = state.day !== dBefore
      ? state.hist[state.hist.length - 1]
      : state.today!;
    prod += daySum(done, 'made') - made0;
    stockouts += daySum(done, 'out') - out0;
    lost += daySum(done, 'lost') - lost0;
  }
  // berita baru: dari kepala sampai item pra-run pertama (identitas objek —
  // kalau berita lama tergeser keluar cap 40, semua yang tersisa tetap baru).
  const events: OfflineEvent[] = [];
  for (const item of state.news) {
    if (newsBefore.has(item)) break;
    events.push({ d: item.d, h: item.h, t: item.t, k: item.k || '' });
  }
  const rev = state.total.inc - inc0, exp = state.total.exp - exp0;
  let porsi = 0, kgTernak = 0;
  if (ship) for (const s of ship) {
    if (s.kind === 'ternak') kgTernak += s.amt; else porsi += s.amt;
  }
  return {
    hours: n,
    asked: h,
    earlyStop: n < h,
    day0, day1: state.day,
    cash0, cash1: state.cash, cashDiff: state.cash - cash0,
    rev, exp, net: rev - exp,
    cust: state.cnt.cust - cust0,
    prod, stockouts, lost,
    delivered: ship ? ship.length : 0,
    porsi, kgTernak,
    events,
  };
}
