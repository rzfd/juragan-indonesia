// Fase 7 (subsistem penutup — sapu aksi legacy tanpa tombol v3,
// KNOWN-ISSUES #43) — TOKO PERMATA (padanan gemshop game.js 704):
// modal .ov/.dlg (struktur showModal game.js 636-638 — pola profile.ts)
// dengan isi salinan EKSAK legacy: KPI Permata/Energi + tombol
// "Isi penuh energi · 60 permata" (refill 705, nonaktif jujur saat
// permata < 60 — padanan disabled legacy) + "Tukar 100 permata jadi
// Rp 10 jt" (gem2cash 706, nonaktif < 100) + catatan kaki legacy eksak.
// Dibuka dari chip ENERGI HUD (padanan chipc data-a="gemshop"
// game.js 369 — legacy memasangnya di chip permata & energi; cangkang
// v3 tidak punya chip permata di HUD, jadi chip energi yang membuka).
// Aksi lewat dispatcher corpAction main.ts → modul murni company.ts
// (refillEnergy/gemsToCash); isi modal dilukis ulang dari state setelah
// aksi (padanan renderModal) supaya angka langsung segar.
// Escape/kulit latar/tutup = tanpa aksi. Tidak ada sukses palsu.
import type { SaveState } from '../ts/types';
import { fmt, maxE } from '../ts/hud';
import { GEM2CASH_GEMS, REFILL_GEMS } from '../ts/company';

export interface GemshopDeps {
  state: SaveState;
  /** dispatcher corpAction main.ts ('refill' / 'gem2cash'). */
  onAction(action: string): { ok: boolean; msg: string };
}

export interface GemshopUI {
  root: HTMLElement;
  open(): void;
  close(): void;
  isOpen(): boolean;
}

const esc = (s: string): string => s.replace(/[&<>"]/g, ch =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch] as string));

export function createGemshop(d: GemshopDeps): GemshopUI {
  const root = document.createElement('div');
  root.className = 'ov';
  root.id = 'gemov';
  root.hidden = true;
  let open = false;

  const paint = (msg: string | null, ok: boolean): void => {
    const s = d.state;
    // Teks salinan EKSAK gemshop game.js 704 (grid KPI memakai kelas
    // cangkang v3 .kpin — padanan .kpis legacy).
    root.innerHTML = `
      <div class="dlg" role="dialog" aria-modal="true" aria-label="Toko permata">
        <div class="hd"><h2>Toko permata</h2><button class="ib" data-gem="close" aria-label="Tutup">✕</button></div>
        <div class="kpin">
          <div class="kpi"><small>Permata</small><b>${fmt(s.gems)}</b></div>
          <div class="kpi"><small>Energi</small><b>${Math.floor(s.energy)} / ${maxE()}</b></div>
        </div>
        <div class="acts">
          <button class="btn pri" data-gem="refill" ${s.gems < REFILL_GEMS ? 'disabled' : ''}>Isi penuh energi · ${REFILL_GEMS} permata</button>
          <button class="btn" data-gem="gem2cash" ${s.gems < GEM2CASH_GEMS ? 'disabled' : ''}>Tukar ${GEM2CASH_GEMS} permata jadi Rp 10 jt</button>
        </div>
        ${msg ? `<p class="note ${ok ? 'gn' : 'rd'}">${esc(msg)}</p>` : ''}
        <p class="small mut">Energi pulih 2 per jam game dan terisi penuh saat naik level. Permata didapat dari misi dan naik level.</p>
      </div>`;
    root.querySelectorAll<HTMLElement>('[data-gem]').forEach(el =>
      el.addEventListener('click', () => {
        const k = el.dataset.gem!;
        if (k === 'close') { ui.close(); return; }
        const r = d.onAction(k);                    // corpAction → company.ts murni
        paint(r.ok ? r.msg : r.msg, r.ok);          // padanan renderModal: isi segar dari state
      }));
  };

  root.addEventListener('click', ev => {
    if (ev.target === root) ui.close();             // kulit latar = tutup, tanpa aksi
  });

  const ui: GemshopUI = {
    root,
    open() {
      open = true;
      root.hidden = false;
      paint(null, true);
    },
    close() {
      open = false;
      root.hidden = true;
      root.innerHTML = '';
    },
    isOpen() { return open; },
  };
  return ui;
}
