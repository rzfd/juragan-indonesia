// Fase 8 subsistem 2 — BOTTOM SHEET mobile (spec §Fullscreen shell:
// "Desktop floating panels, mobile bottom sheets").
// Perilaku (lapisan aplikasi murni-DOM, tanpa keadaan per frame):
// - panel kontekstual (#ctx — src/app/shell/panels.ts) TETAP menjadi
//   tampilan yang sama di desktop & mobile; di layar sempit kolom kanan
//   (#rcol) berubah jadi lembaran bawah: PEEK (gagang + ringkasan +
//   minimap terlihat, dunia tetap primer) ↔ TERBUKA (panel penuh,
//   maksimum 72vh, digulir di dalam).
// - keadaan buka/tutup = SATU sumber: atribut hidden #ctx (Mutation-
//   Observer — semua jalur menutup panel: tombol ✕, rail "Dunia",
//   klik luar via bar bawah, Escape, dll. otomatis ikut); kelas .open
//   pada #rcol hanya mengikuti, tidak pernah memutuskan sendiri.
// - menutup dari lembaran: ketuk gagang ATAU seret gagang ke bawah
//   (>64px) → onHide (panel.clear + rail Dunia — keputusan pemanggil).
// Desktop: gagang disembunyikan CSS (media query); observer tetap jalan
// tanpa efek (kelas .open tak berarti di layout mengambang).
import type { CtxPanel } from './shell/panels';

export interface Sheet {
  /** Gagang lembaran (button #sheetgr) — disisipkan pemanggil ke #rcol. */
  root: HTMLElement;
  /** Keadaan buka saat ini (kelas .open pada lembaran). */
  isOpen(): boolean;
}

/** Ambang seret-ke-bawah (px) agar dianggap menutup (bukan ketukan). */
const DISMISS_PX = 64;

export function createSheet(deps: {
  sheetEl: HTMLElement;
  /** Elemen panel kontekstual (atribut hidden = sumber keadaan). */
  content: CtxPanel['root'];
  /** Permintaan pemain menutup panel dari lembaran (gagang/seret). */
  onHide(): void;
}): Sheet {
  const { sheetEl, content, onHide } = deps;

  /* Gagang: bilah kecil + label — target sentuh ≥ 40px (readable touch
   * controls, spec §Performance and QA). */
  const gr = document.createElement('button');
  gr.id = 'sheetgr';
  gr.type = 'button';
  gr.setAttribute('aria-label', 'Tutup panel');
  gr.innerHTML = '<span class="grbar" aria-hidden="true"></span><span class="grlab">Tutup panel</span>';

  /* SATU sumber keadaan: hidden #ctx → kelas .open lembaran. */
  const sync = (): void => { sheetEl.classList.toggle('open', !content.hidden); };
  const mo = new MutationObserver(sync);
  mo.observe(content, { attributes: true, attributeFilter: ['hidden'] });
  sync();

  /* Ketuk gagang = tutup (saat terbuka). */
  gr.addEventListener('click', () => {
    if (suppressClick) { suppressClick = false; return; }
    if (sheetEl.classList.contains('open')) onHide();
  });

  /* Seret gagang ke bawah = tutup (> DISMISS_PX); seret kecil/ke atas =
   * kembali (transisi CSS). Inline transform ditimpa selama seret lalu
     dilepas — transisi kelas yang menuntaskan sisanya. */
  let dragging = false;
  let dy = 0;
  let suppressClick = false;
  gr.addEventListener('pointerdown', e => {
    dragging = true;
    dy = 0;
    startY = e.clientY;
    gr.setPointerCapture(e.pointerId);
  });
  let startY = 0;
  gr.addEventListener('pointermove', e => {
    if (!dragging) return;
    dy = Math.max(0, e.clientY - startY);
    sheetEl.style.transform = dy > 0 ? 'translateY(' + dy + 'px)' : '';
  });
  const end = (): void => {
    if (!dragging) return;
    dragging = false;
    sheetEl.style.transform = '';
    if (dy > DISMISS_PX) {
      suppressClick = true;              // klik pasca-seret besar: jangan tutup dua kali
      if (sheetEl.classList.contains('open')) onHide();
    } else if (dy > 8) {
      suppressClick = true;              // seret kecil: bukan ketukan — biarkan transisi kembali
    }
    dy = 0;
  };
  gr.addEventListener('pointerup', end);
  gr.addEventListener('pointercancel', end);

  return {
    root: gr,
    isOpen: () => sheetEl.classList.contains('open'),
  };
}
