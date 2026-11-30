// Fase 6 (subsistem 3) — PROFIL & PENGATURAN AKUN v3: ganti nama
// perusahaan (sapu aksi legacy rename game.js 707 — padanan panel vSet
// "Pengaturan & Akun" game.js 567), ganti nama tampilan akun
// (PATCH /api/me {displayName}) dan ganti kata sandi
// (POST /api/me/password) di blok akun popover pengaturan.
// Kontrak: docs/BACKEND.md §Kontrak API + aturan eksak server/src/app.js
// 430-478 (displayName 1–40 karakter, trim lalu kosong → 400
// 'invalid_request'; currentPassword salah → 401 'invalid_credentials'
// 'Password saat ini salah'; newPassword lemah → 400 'weak_password';
// SUKSES password → SEMUA sesi dicabut → jujur kembali ke gerbang).
//
// Kejujuran yang sama dengan gerbang/cloud ("never fake success"):
// - Gagal validasi klien → pesan merah TANPA memanggil server.
// - Gagal jaringan / kontrak → pesan eksak server atau galat jaringan
//   yang dipisah teksnya; tidak pernah "sukses" palsu; sesi/meta tak
//   tersentuh.
// - Ganti sandi sukses = keputusan server (semua sesi dicabut di DB);
//   klien hanya flush live → disk dulu (progres tidak pernah hilang),
//   membersihkan prefs tamu supaya boot berikutnya menampilkan GERBANG
//   (bukan diam-diam lanjut sebagai tamu), lalu reload.
// - Tamu (account null): open('dname'/'pass') = no-op jujur (barisnya
//   memang disembunyikan shell; guard ganda di sini).
// UI: modal .ov/.dlg (padanan struktur showModal game.js 636-638) —
// gaya formulir .gfield/.gpwwrap/.gshow/.gmeter/.gerr/.gok dipakai dari
// stylesheet cangkang (sama dengan gerbang, tanpa CSS baru).
import { BackendError, type Backend, type BackendUser } from '../ts/backend';
import type { SaveState } from '../ts/types';
import { NAME_MAX } from '../ts/company';
import { pwStrength } from './auth';

export type ProfileKind = 'corp' | 'dname' | 'pass';

export interface ProfileDeps {
  state: SaveState;
  api: Backend;
  /** Akun aktif (null = tamu → dname/pass jujur no-op). */
  account(): BackendUser | null;
  /** Ganti nama perusahaan → dispatcher corpAction main.ts (renameCompany
   *  murni + save kebijakan fase 5 + HUD). Return pesan untuk modal. */
  rename(v: string): { ok: boolean; msg: string };
  /** Nama perusahaan berhasil diganti → segarkan baris popover + HUD. */
  onRenamed(): void;
  /** displayName berhasil diganti di server → main.ts memperbarui
   *  identitas akun + popover (semua nilai dari respons server). */
  onAccount(user: BackendUser): void;
  /** SEBELUM reload pasca ganti sandi: flush live → disk (never lose
   *  progress) + bersihkan prefs tamu (boot berikutnya = gerbang). */
  beforeGateReload(): void;
  reload(): void;
}

export interface ProfileUI {
  root: HTMLElement;
  /** Buka modal untuk satu pengaturan. Tamu + aksi akun → false jujur. */
  open(kind: ProfileKind): boolean;
  /** Modal terbuka? */
  isOpen(): boolean;
}

const esc = (s: string): string => s.replace(/[&<>"]/g, ch =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch] as string));

/** Batas kontrak server (schema PATCH /api/me maxLength 40 — server/src/app.js 436). */
export const DISPLAY_NAME_MAX = 40;
/** Minimum kata sandi (server passwordProblem — server/src/app.js 31). */
export const PW_MIN = 8;

/** Teks galat jujur (pola gerbang): pesan eksak server, jaringan dipisah. */
function errText(e: unknown): string {
  if (e instanceof BackendError) {
    if (e.code === 'network') return 'Tidak bisa terhubung ke server. Periksa koneksi lalu coba lagi.';
    return e.message;
  }
  return 'Terjadi kesalahan tak terduga. Coba lagi.';
}

export function createProfile(d: ProfileDeps): ProfileUI {
  const root = document.createElement('div');
  root.className = 'ov';
  root.id = 'profov';
  root.hidden = true;

  let kind: ProfileKind | null = null;
  let busy = false;

  const $ = <T extends HTMLElement>(sel: string): T => root.querySelector(sel) as T;

  function close(): void {
    kind = null;
    busy = false;
    root.hidden = true;
    root.innerHTML = '';
  }

  function showErr(msg: string): void {
    const el = $('#pf-err');
    el.textContent = msg;
    el.hidden = false;
    $('#pf-ok').hidden = true;
  }

  function showOk(msg: string): void {
    const el = $('#pf-ok');
    el.textContent = msg;
    el.hidden = false;
    $('#pf-err').hidden = true;
  }

  function setBusy(on: boolean): void {
    busy = on;
    const btn = $<HTMLButtonElement>('#pf-save');
    btn.disabled = on;
    if (on) { btn.dataset.label = btn.textContent || ''; btn.textContent = 'Memuat…'; }
    else if (btn.dataset.label) btn.textContent = btn.dataset.label;
  }

  const pwwrap = (id: string, label: string, autocomp: string): string =>
    `<label class="gfield">${label}
      <span class="gpwwrap"><input id="${id}" type="password" autocomplete="${autocomp}">
      <button class="gshow" type="button" data-prof="show" data-pw="${id}" aria-label="Tampilkan kata sandi">👁</button></span></label>`;

  function openCorp(): void {
    root.innerHTML = `
      <div class="dlg" role="dialog" aria-modal="true" aria-label="Ganti nama perusahaan">
        <div class="hd"><h2>Nama perusahaan</h2><button class="ib" data-prof="close" aria-label="Tutup">✕</button></div>
        <p class="small mut">Nama yang tampil di HUD dan laporan (padanan pengaturan legacy).</p>
        <label class="gfield">Nama perusahaan (maks. ${NAME_MAX} karakter)
          <input id="pf-name" maxlength="${NAME_MAX}" value="${esc(d.state.name)}" spellcheck="false"></label>
        <p class="gerr" id="pf-err" hidden></p>
        <p class="gok" id="pf-ok" hidden></p>
        <div class="acts"><button data-prof="cancel">Batal</button><button class="pri" id="pf-save" data-prof="save">Simpan</button></div>
      </div>`;
  }

  function openDname(acc: BackendUser): void {
    root.innerHTML = `
      <div class="dlg" role="dialog" aria-modal="true" aria-label="Ganti nama tampilan akun">
        <div class="hd"><h2>Nama tampilan akun</h2><button class="ib" data-prof="close" aria-label="Tutup">✕</button></div>
        <p class="small mut">Nama tampilan akun <b>${esc(acc.username)}</b> di cloud (maks. ${DISPLAY_NAME_MAX} karakter).</p>
        <label class="gfield">Nama tampilan
          <input id="pf-name" maxlength="64" value="${esc(acc.displayName)}" spellcheck="false"></label>
        <p class="gerr" id="pf-err" hidden></p>
        <p class="gok" id="pf-ok" hidden></p>
        <div class="acts"><button data-prof="cancel">Batal</button><button class="pri" id="pf-save" data-prof="save">Simpan</button></div>
      </div>`;
  }

  function openPass(acc: BackendUser): void {
    root.innerHTML = `
      <div class="dlg" role="dialog" aria-modal="true" aria-label="Ganti kata sandi">
        <div class="hd"><h2>Ganti kata sandi</h2><button class="ib" data-prof="close" aria-label="Tutup">✕</button></div>
        <p class="small mut">Akun <b>${esc(acc.username)}</b>. Setelah diganti, <b>semua sesi dikeluarkan</b> — kamu masuk lagi dengan kata sandi baru.</p>
        ${pwwrap('pf-cur', 'Kata sandi sekarang', 'current-password')}
        ${pwwrap('pf-new', 'Kata sandi baru', 'new-password')}
        <div class="gmeter" id="pf-meter" hidden><i></i><small></small></div>
        ${pwwrap('pf-new2', 'Ulangi kata sandi baru', 'new-password')}
        <p class="gerr" id="pf-err" hidden></p>
        <p class="gok" id="pf-ok" hidden></p>
        <div class="acts"><button data-prof="cancel">Batal</button><button class="pri" id="pf-save" data-prof="save">Simpan</button></div>
      </div>`;
    const newInput = $<HTMLInputElement>('#pf-new');
    newInput.addEventListener('input', () => {
      const s = pwStrength(newInput.value);
      const meter = $('#pf-meter');
      meter.hidden = s === 0;
      const bar = meter.querySelector('i') as HTMLElement;
      bar.style.width = (s === 0 ? 0 : s * 33.4) + '%';
      bar.style.background = s === 1 ? 'var(--terra)' : s === 2 ? 'var(--gold)' : 'var(--sage-deep)';
      (meter.querySelector('small') as HTMLElement).textContent = ['', 'Lemah', 'Sedang', 'Kuat'][s];
    });
  }

  /* ---------- aksi ---------- */

  function submitCorp(): void {
    const v = $<HTMLInputElement>('#pf-name').value;
    const r = d.rename(v);
    if (r.ok) {
      showOk(r.msg);                       // 'Nama disimpan.' — padanan toast legacy
      d.onRenamed();                       // baris popover + HUD mengikuti state
    } else showErr(r.msg);
  }

  async function submitDname(): Promise<void> {
    const raw = $<HTMLInputElement>('#pf-name').value;
    const v = raw.trim();
    if (!v) { showErr('Isi nama tampilan dulu.'); return; }
    if (v.length > DISPLAY_NAME_MAX) { showErr('Nama tampilan maksimal ' + DISPLAY_NAME_MAX + ' karakter.'); return; }
    setBusy(true);
    try {
      const user = await d.api.updateProfile(v);   // sesi/user ditulis klien backend pada sukses NYATA
      showOk('Nama tampilan disimpan.');
      d.onAccount(user);
    } catch (e) {
      showErr(errText(e));                         // eksak server / jaringan — tanpa sukses palsu
    } finally { setBusy(false); }
  }

  async function submitPass(): Promise<void> {
    const cur = $<HTMLInputElement>('#pf-cur').value;
    const nw = $<HTMLInputElement>('#pf-new').value;
    const nw2 = $<HTMLInputElement>('#pf-new2').value;
    if (!cur || !nw || !nw2) { showErr('Lengkapi semua kolom dulu.'); return; }
    if (nw !== nw2) { showErr('Kata sandi baru dan ulanginya tidak sama.'); return; }
    if (nw.length < PW_MIN) { showErr('Kata sandi baru minimal ' + PW_MIN + ' karakter.'); return; }
    setBusy(true);
    try {
      await d.api.changePassword(cur, nw);        // sukses = server mencabut SEMUA sesi + klien menghapus sesi lokal
      d.beforeGateReload();                       // flush live → disk + prefs tamu dibersihkan
      d.reload();                                 // jujur kembali ke gerbang (login dengan sandi baru)
    } catch (e) {
      showErr(errText(e));                         // 'Password saat ini salah' / lemah — modal tetap terbuka
      setBusy(false);
    }
  }

  /* ---------- wiring ---------- */

  root.addEventListener('click', ev => {
    if (ev.target === root) { close(); return; }              // kulit latar = tanpa aksi
    const t = (ev.target as HTMLElement).closest('[data-prof]') as HTMLElement | null;
    if (!t || busy) return;
    const a = t.dataset.prof!;
    if (a === 'close' || a === 'cancel') { close(); return; }
    if (a === 'show') {
      const input = $<HTMLInputElement>('#' + t.dataset.pw!);
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      t.setAttribute('aria-label', show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi');
      return;
    }
    if (a === 'save' && kind === 'corp') submitCorp();
    else if (a === 'save' && kind === 'dname') void submitDname();
    else if (a === 'save' && kind === 'pass') void submitPass();
  });
  root.addEventListener('keydown', ev => { if (ev.key === 'Escape' && !busy) close(); });

  return {
    root,
    open(k) {
      if (kind) return true;                     // modal sudah terbuka
      if (k !== 'corp' && !d.account()) return false;   // tamu: aksi akun jujur no-op
      kind = k;
      if (k === 'corp') openCorp();
      else if (k === 'dname') openDname(d.account()!);
      else openPass(d.account()!);
      root.hidden = false;
      document.body.append(root);
      const first = root.querySelector<HTMLInputElement>('#pf-name, #pf-cur');
      first?.focus();
      return true;
    },
    isOpen: () => !root.hidden,
  };
}
