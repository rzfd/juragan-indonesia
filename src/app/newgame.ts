// Fase 7 (subsistem penutup — sapu aksi legacy tanpa tombol v3,
// KNOWN-ISSUES #43) — GAME BARU (padanan vSet "Game baru" game.js 569 +
// confirmM newgame game.js 709): modal dua tahap.
// Tahap 1 = pilihan skenario, label tombol salinan EKSAK legacy
// ("Skenario Juragan Lv 24" / "Mulai dari nol" — mid/fresh).
// Tahap 2 = kartu konfirmasi, teks confirmM legacy EKSAK
// ('Mulai game baru?' / 'Progres sekarang akan diganti.' / 'Mulai')
// + catatan jujur v3: save lama disalin dulu ke key cadangan
// `…:backup:newgame` (never delete progress) sebelum diganti —
// legacy menimpa langsung; v3 tidak pernah menghapus progres tanpa
// salinan. Batal/kulit latar/Escape = tanpa aksi (gratis).
// Eksekusi (newGameSave murni + cadangan + tulis + reload) = urutan
// main.ts (deps.onConfirm) supaya kebijakan persist tetap satu tempat.
import type { SaveState } from '../ts/types';

export interface NewgameDeps {
  /** Save aktif (dipakai caller; UI ini sendiri tak membaca state). */
  state: SaveState;
  /** Eksekusi skenario terpilih (main.ts: cadangan → tulis → reload). */
  onConfirm(mid: boolean): void;
}

export interface NewgameUI {
  root: HTMLElement;
  open(): void;
  close(): void;
  isOpen(): boolean;
}

export function createNewgame(d: NewgameDeps): NewgameUI {
  const root = document.createElement('div');
  root.className = 'ov';
  root.id = 'ngov';
  root.hidden = true;
  let pick: boolean | null = null;

  function paintPick(): void {
    pick = null;
    // Label skenario salinan EKSAK vSet game.js 569.
    root.innerHTML = `
      <div class="dlg" role="dialog" aria-modal="true" aria-label="Game baru">
        <div class="hd"><h2>Game baru</h2><button class="ib" data-ng="close" aria-label="Tutup">✕</button></div>
        <p class="small mut">Pilih skenario awal. Progres sekarang akan diganti — kamu diminta konfirmasi lagi sebelumnya.</p>
        <div class="acts2">
          <button class="btn" data-ng="mid">Skenario Juragan Lv 24</button>
          <button class="btn red" data-ng="fresh">Mulai dari nol</button>
        </div>
        <p class="note">Skenario menengah = 6 bisnis berjalan + 12 karyawan (hari 22). Dari nol = resto pertamamu di Kota Sukamaju (hari 1).</p>
      </div>`;
    wire();
  }

  function paintConfirm(mid: boolean): void {
    pick = mid;
    // Teks confirmM game.js 709 EKSAK + catatan cadangan jujur v3.
    root.innerHTML = `
      <div class="dlg" role="dialog" aria-modal="true" aria-label="Konfirmasi game baru">
        <div class="hd"><h2>Mulai game baru?</h2><button class="ib" data-ng="close" aria-label="Tutup">✕</button></div>
        <p class="small mut">Progres sekarang akan diganti.</p>
        <p class="note gn">Save lama disalin dulu ke key cadangan <b>…:backup:newgame</b> — progres tidak pernah hilang tanpa salinan.</p>
        <div class="acts">
          <button data-ng="cancel">Batal</button>
          <button class="pri" data-ng="go">Mulai</button>
        </div>
      </div>`;
    wire();
  }

  function wire(): void {
    root.querySelectorAll<HTMLElement>('[data-ng]').forEach(el =>
      el.addEventListener('click', () => {
        const k = el.dataset.ng!;
        if (k === 'close' || k === 'cancel') { ui.close(); return; }
        if (k === 'mid') { paintConfirm(true); return; }
        if (k === 'fresh') { paintConfirm(false); return; }
        if (k === 'go' && pick !== null) {
          const mid = pick;
          ui.close();
          d.onConfirm(mid);                    // cadangan → tulis → reload (main.ts)
        }
      }));
  }

  root.addEventListener('click', ev => {
    if (ev.target === root) ui.close();        // kulit latar = tanpa aksi
  });

  const ui: NewgameUI = {
    root,
    open() {
      root.hidden = false;
      paintPick();
    },
    close() {
      pick = null;
      root.hidden = true;
      root.innerHTML = '';
    },
    isOpen() { return !root.hidden; },
  };
  void d.state;
  return ui;
}
