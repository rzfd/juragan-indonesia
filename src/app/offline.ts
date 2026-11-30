// Fase 5 (subsistem 3 langkah 3) — UI laporan waktu pergi (DOM, di atas
// cangkang fase 4): modal "Selamat datang kembali" (padanan offerOffline
// v2.js 228-229) lalu "Hasil saat offline" (padanan claimOffline v2.js
// 230-231 + struktur .ov/.dlg showModal game.js 636-638). Teks tawaran/
// peringatan/kpi legacy = salinan EKSAK; laporan hasil DIPERLUAS sesuai
// spec §Idle (pendapatan/pengeluaran/laba bersih/produksi/pengiriman/
// event/kekurangan) — angka dari OfflineReport modul murni, bukan karangan.
// - Urutan klaim = legacy: lastTs direset SEBELUM simulasi, runOffline
//   murni (guard kas), SATU persister.save (padanan save() claimOffline),
//   jam dunia disinkronkan pemanggil lewat onSync.
// - Anti-duplikat & anti-refresh-exploit = warisan legacy: klaim me-reset
//   lastTs lalu save → reload berikutnya offlinePending 0 (tidak ada
//   klaim kedua); menutup tawaran TANPA klaim tidak me-reset lastTs —
//   waktu pergi bisa diklaim di boot berikutnya (setiap reload legacy).
// - Kurir dunia TIDAK dibiarkan untuk pengiriman offline: pengiriman
//   offline terjadi di masa sim yang sudah lewat; kurir visual hanya
//   pengiriman jam berjalan (fase 5.3(2)) — laporan memakai angka jurnal.
import type { SaveState } from '../ts/types';
import type { Shipment } from '../ts/economy';
import { OFF_CAP, offlinePending, runOffline, type OfflineReport } from '../ts/offline';
import { tutEvent, type TutAdvance } from '../ts/tutorial';
import { fmt, rp } from '../ts/hud';

export interface OfflineDeps {
  state: SaveState;
  /** Persister fase 5 (demo fixture no-op — tidak menimpa save pemain). */
  persister: { save(state: SaveState): boolean };
  /** Sinkronkan jam dunia/HUD/ringkasan setelah klaim (dipasang main.ts). */
  onSync(): void;
  /** Kemajuan tutorial langkah 'afk' (fase 7): toast + HUD segar di
   *  main.ts — lapisan tampilan tidak hidup di modul ini. */
  onTutAdvance?(adv: TutAdvance): void;
}

export interface OfflineUI {
  /** Root overlay — append SEKALI ke body oleh pemanggil. */
  root: HTMLElement;
  /** offerOffline (v2.js 228): tampilkan tawaran bila h ≥ 1 (h ditangkap
   *  sesi seperti U.offH — klaim memakai nilai penawaran, bukan hitung ulang). */
  offer(h: number): boolean;
  /** offlinePending atas state sekarang (menit→jam, cap 24). */
  pending(): number;
  /** Modal terbuka? */
  isOpen(): boolean;
  /** Tutup tanpa klaim (✕/kulit latar/Escape) — lastTs TIDAK direset. */
  close(): void;
  /** Hook uji: laporan klaim terakhir (null bila belum pernah klaim). */
  lastReport(): OfflineReport | null;
}

const esc = (s: string): string => s.replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch] as string));
const kpi = (l: string, v: string, c = ''): string => `<div class="kpi"><small>${l}</small><b class="${c}">${v}</b></div>`;

export function createOffline(d: OfflineDeps): OfflineUI {
  const state = d.state;
  let sessionH = 0;                        // padanan U.offH (v2.js 228/230)
  let report: OfflineReport | null = null;
  const ships: Shipment[] = [];            // jurnal klaim terakhir (angka laporan)

  const root = document.createElement('div');
  root.className = 'ov';
  root.id = 'offov';
  root.hidden = true;

  /** Tawaran (teks salinan EKSAK offerOffline v2.js 229). */
  function showOffer(h: number): void {
    const mins = Math.round((Date.now() - state.lastTs) / 60000);
    root.innerHTML = `
      <div class="dlg" role="dialog" aria-modal="true" aria-label="Selamat datang kembali">
        <div class="hd"><h2>Selamat datang kembali</h2><button class="ib" data-off="close" aria-label="Tutup">✕</button></div>
        <p>Kamu pergi sekitar <b>${fmt(mins)} menit</b>. Bisnismu tetap berjalan selama <b>${h} jam game</b>${h >= OFF_CAP ? ' (batas maksimal ' + OFF_CAP + ' jam)' : ''}.</p>
        <p class="small mut">Waktu offline dihitung 1 jam game per 2 menit nyata. Gaji, sewa dan stok diproses seperti biasa. Simulasi berhenti lebih awal kalau kas habis.</p>
        <div class="acts"><button class="pri" data-off="claim">Klaim hasil</button></div>
      </div>`;
    root.hidden = false;
  }

  /** Laporan hasil — kpi legacy (jam/kas/hari) + perluasan spec §Idle. */
  function showReport(r: OfflineReport): void {
    const dayLabel = r.day0 === r.day1 ? 'Hari ' + r.day1 : 'Hari ' + r.day0 + ' ke ' + r.day1;
    const kpis = [
      kpi('Jam diproses', fmt(r.hours) + (r.earlyStop ? ' dari ' + fmt(r.asked) : '')),
      kpi('Perubahan kas', rp(r.cashDiff), r.cashDiff >= 0 ? 'gn' : 'rd'),
      kpi('Hari game', dayLabel),
      kpi('Pendapatan', rp(r.rev), 'gn'),
      kpi('Pengeluaran', rp(r.exp), 'rd'),
      kpi('Laba bersih', rp(r.net), r.net >= 0 ? 'gn' : 'rd'),
      kpi('Pelanggan terlayani', fmt(r.cust)),
      kpi('Produksi', fmt(r.prod) + ' kg/unit'),
      kpi('Pengiriman', fmt(r.delivered) + ' kiriman · ' + fmt(r.porsi) + ' porsi' + (r.kgTernak ? ' · ' + fmt(r.kgTernak) + ' kg' : '')),
      kpi('Tak terlayani', fmt(r.lost) + ' pelanggan'),
      kpi('Jam stok habis', fmt(r.stockouts), r.stockouts ? 'rd' : ''),
    ].join('');
    root.innerHTML = `
      <div class="dlg" role="dialog" aria-modal="true" aria-label="Hasil saat offline">
        <div class="hd"><h2>Hasil saat offline</h2><button class="ib" data-off="close" aria-label="Tutup">✕</button></div>
        <div class="kpin">${kpis}</div>
        ${r.earlyStop ? '<p class="rd small">Simulasi dihentikan karena kas habis. Ambil pinjaman atau kurangi biaya.</p>' : ''}
        ${r.events.length ? '<h4>Event selama offline</h4>' + r.events.slice(0, 6).map(ev =>
          `<div class="prow"><span class="pill ${ev.k === 'bad' ? 'bad' : ev.k === 'or' ? 'or' : ''} nw">${ev.d}/${String(ev.h).padStart(2, '0')}</span><span class="grow small">${esc(ev.t)}</span></div>`).join('') : ''}
        <div class="acts"><button class="pri" data-off="close">Lanjut main</button></div>
      </div>`;
    root.hidden = false;
  }

  /** claimOffline (urutan EKSAK v2.js 230, lapisan UI dipisah). */
  function claim(): void {
    const h = sessionH;
    sessionH = 0;
    state.lastTs = Date.now();             // SEBELUM simulasi (urutan legacy)
    ships.length = 0;
    const r = runOffline(state, h, ships);
    if (!r) {                              // h<1 → no-op total (legacy if(h<1)return)
      root.hidden = true;
      root.innerHTML = '';
      return;
    }
    report = r;
    d.persister.save(state);               // SATU save (padanan save() claimOffline)
    // Tutorial langkah 'afk' — urutan EKSAK legacy (v2.js 231: save() LALU
    // tut('afk'), kemajuan SETELAH save). v3 menyimpan sekali lagi bila
    // langkah benar-benar maju (kebijakan persist fase 5 — tanpa ini
    // +20 permata hilang saat reload; urutan mutasi tetap identik).
    const adv = tutEvent(state, 'afk');
    if (adv) {
      d.persister.save(state);
      d.onTutAdvance?.(adv);
    }
    d.onSync();                            // jam dunia/HUD mengikuti state hasil sim
    showReport(r);
  }

  root.addEventListener('click', ev => {
    if (ev.target === root) {              // kulit latar = tutup (padanan data-a=ovclose)
      root.hidden = true;
      root.innerHTML = '';
      return;
    }
    const t = (ev.target as HTMLElement).closest('[data-off]') as HTMLElement | null;
    if (!t) return;
    if (t.dataset.off === 'claim') claim();
    else {
      root.hidden = true;
      root.innerHTML = '';
    }
  });

  return {
    root,
    offer(h) {
      if (!(h >= 1)) return false;         // offerOffline: if(h<1)return
      sessionH = h;
      showOffer(h);
      return true;
    },
    pending: () => offlinePending(state, Date.now()),
    isOpen: () => !root.hidden,
    close() {
      root.hidden = true;
      root.innerHTML = '';
    },
    lastReport: () => report,
  };
}
