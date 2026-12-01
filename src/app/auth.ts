// Fase 6 (subsistem 1) — GERBANG AKUN v3: login / daftar / tamu di atas
// backend sendiri (klien src/ts/backend.ts, kontrak API docs/BACKEND.md).
// Padanan spec §Application flow and authentication: "Loading → restore
// session or login/register/guest → load save → world". UI murni overlay
// DOM; dunia Pixi belum berjalan di belakangnya saat gerbang boot.
//
// Kejujuran autentikasi ("never fake successful auth"):
// - Boot: main.ts memanggil api.restore() DULU (sesi tersimpan → langsung
//   ke dunia, gerbang tak muncul). Gerbang hanya tampil tanpa sesi.
// - Server tak terjangkau: health() gagal → banner jujur + tombol tamu
//   tetap hidup; mencoba masuk/daftar menampilkan galat jaringan ASLI —
//   tidak ada jalan pintas "sukses".
// - Respons bukan JSON (mis. proxy menyajikan HTML) → galat kontrak jujur
//   (guard raw() di backend.ts), bukan crash.
// - Gagal validasi → pesan eksak server (kontrak: selalu teks Indonesia)
//   atau penjaga klien; penyimpanan sesi hanya diisi pada sukses NYATA
//   (setAuth dijalankan klien backend, bukan UI ini).
// - Ingat saya (remember): true → localStorage (sesi 30 hari), false →
//   sessionStorage (12 jam, hilang saat browser ditutup) — aturan durasi
//   ada di server; klien hanya memilih wadah (browserAuthStorage).
// - Tautan email ?verify= / ?reset= (docs/BACKEND.md §Tautan email)
//   diproses saat gerbang terbuka lalu param dibersihkan dari URL.
//
// Mode overlay (overlay:true): gerbang dibuka DI ATAS dunia yang sudah
// hidup (dari popover pengaturan pemain tamu) → tombol tutup "Lanjut
// sebagai tamu" + jeda dunia ditangani pemanggil (main.ts).
// Sinkronisasi save cloud + migrasi tamu = fase 6 subsistem 2
// (src/app/cloud.ts) — dipicu SETELAH gerbang selesai, bukan di sini.
import { LOGO_MARK_SVG } from './brand';
import {
  BackendError,
  type AuthStorage,
  type Backend,
  type BackendUser,
} from '../ts/backend';

export type GateResult =
  | { mode: 'guest' }
  | { mode: 'user'; user: BackendUser };

export interface GateDeps {
  /** Klien backend (createBackend) — disuntik agar bisa diuji node. */
  api: Backend;
  /** Penyimpanan sesi (browserAuthStorage) — setRemember dipanggil sebelum login/daftar. */
  storage: AuthStorage & { setRemember(remember: boolean): void };
  /** true = dibuka di atas dunia hidup: tampilkan tombol tutup tamu. */
  overlay?: boolean;
  /** Atlas untuk ilustrasi strip kota (frame sprite eksisting — tanpa aset baru). */
  atlas?: Record<string, { x: number; y: number; w: number; h: number }>;
  atlasW?: number;
  atlasH?: number;
}

const esc = (s: string): string => s.replace(/[&<>"]/g, ch =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch] as string));

/** Sprite ilustrasi gerbang — bangunan ikonik dari atlas yang sama dengan dunia. */
const GATE_SPRITES = ['gerobak', 'warung', 'kopi', 'resto', 'bianglala'];

function sprHTML(d: GateDeps, key: string, w: number): string {
  const f = d.atlas?.[key];
  if (!f || !d.atlasW || !d.atlasH) return '';
  const s = w / f.w;
  return `<span class="gspr" style="width:${w}px;height:${Math.round(f.h * s)}px;
    background-image:url(atlas.png);background-position:${(-f.x * s).toFixed(1)}px ${(-f.y * s).toFixed(1)}px;
    background-size:${(d.atlasW * s).toFixed(1)}px ${(d.atlasH * s).toFixed(1)}px"></span>`;
}

/** Kekuatan kata sandi (petunjuk klien; server tetap sumber kebenaran). */
export function pwStrength(pw: string): 0 | 1 | 2 | 3 {
  if (!pw) return 0;
  let s = 0;
  if (pw.length >= 8) s++;
  if (pw.length >= 12) s++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  return s <= 1 ? 1 : s <= 3 ? 2 : 3;
}
const STRENGTH_LABEL = ['', 'Lemah', 'Sedang', 'Kuat'];

export function createGate(deps: GateDeps): {
  root: HTMLElement;
  /** Buka gerbang; selesai saat pemain memilih tamu / berhasil masuk. */
  open(): Promise<GateResult>;
} {
  let resolveGate: ((r: GateResult) => void) | null = null;
  let opened = false;
  let resetToken = '';

  const root = document.createElement('div');
  root.className = 'gateov';
  root.id = 'gate';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-label', 'Masuk ke Juragan Indonesia');

  root.innerHTML = `
    <div class="gcard">
      <button class="ib gclose" id="g-close" type="button" ${deps.overlay ? '' : 'hidden'} aria-label="Lanjut sebagai tamu">✕</button>
      <div class="glogo" aria-hidden="true">
        <span class="gmark">${LOGO_MARK_SVG}</span>
        <div><b>JURAGAN</b><span>INDONESIA</span><small>Dunia bisnis yang hidup</small></div>
      </div>
      <div class="gcity" aria-hidden="true">${GATE_SPRITES.map(k => sprHTML(deps, k, k === 'bianglala' ? 74 : 56)).join('')}</div>
      <p class="gnote" id="g-note" hidden></p>

      <form class="gview" id="g-login" novalidate>
        <h2>Masuk</h2>
        <label class="gfield">Email atau nama pengguna
          <input id="g-login-id" autocomplete="username" spellcheck="false"></label>
        <label class="gfield">Kata sandi
          <span class="gpwwrap"><input id="g-login-pw" type="password" autocomplete="current-password">
          <button class="gshow" type="button" data-showpw="g-login-pw" aria-label="Tampilkan kata sandi">👁</button></span></label>
        <label class="gchk"><input type="checkbox" id="g-remember" checked> Ingat saya di perangkat ini</label>
        <p class="gerr" id="g-login-err" hidden></p>
        <button class="pri gbtn" id="g-do-login" type="submit">Masuk</button>
        <div class="glinks">
          <button class="glink" type="button" id="g-to-forgot">Lupa kata sandi?</button>
          <button class="glink" type="button" id="g-to-reg">Buat akun baru</button>
        </div>
        <button class="gbtn ghost" type="button" id="g-guest">${deps.overlay ? 'Lanjut sebagai tamu' : 'Masuk sebagai tamu'}</button>
      </form>

      <form class="gview" id="g-reg" hidden novalidate>
        <h2>Buat akun</h2>
        <label class="gfield">Nama pengguna<small>3–24 karakter: huruf, angka, garis bawah</small>
          <input id="g-reg-name" autocomplete="username" spellcheck="false"></label>
        <label class="gfield">Email
          <input id="g-reg-email" type="email" autocomplete="email" spellcheck="false"></label>
        <label class="gfield">Kata sandi
          <span class="gpwwrap"><input id="g-reg-pw" type="password" autocomplete="new-password">
          <button class="gshow" type="button" data-showpw="g-reg-pw" aria-label="Tampilkan kata sandi">👁</button></span></label>
        <div class="gmeter" id="g-meter" hidden><i></i><small id="g-meter-lbl"></small></div>
        <label class="gfield">Ulangi kata sandi
          <input id="g-reg-pw2" type="password" autocomplete="new-password"></label>
        <label class="gchk"><input type="checkbox" id="g-terms"> Saya setuju dengan <b>Ketentuan Layanan</b> &amp; <b>Kebijakan Privasi</b></label>
        <p class="gerr" id="g-reg-err" hidden></p>
        <button class="pri gbtn" id="g-do-reg" type="submit">Daftar</button>
        <div class="glinks"><button class="glink" type="button" id="g-to-login">Sudah punya akun? Masuk</button></div>
      </form>

      <div class="gview" id="g-verify" hidden>
        <h2>Cek email kamu</h2>
        <p class="gmut">Kami mengirim tautan verifikasi. Klik tautan itu untuk mengaktifkan akun, lalu masuk dari sini.</p>
        <label class="gfield">Email akun
          <input id="g-verify-email" type="email" spellcheck="false"></label>
        <p class="gerr" id="g-verify-err" hidden></p>
        <button class="gbtn" type="button" id="g-resend">Kirim ulang tautan verifikasi</button>
        <div class="glinks"><button class="glink" type="button" id="g-verify-back">Sudah verifikasi? Masuk</button></div>
      </div>

      <form class="gview" id="g-forgot" hidden novalidate>
        <h2>Atur ulang kata sandi</h2>
        <p class="gmut">Masukkan email akun — kami kirim tautan untuk mengganti kata sandi.</p>
        <label class="gfield">Email
          <input id="g-forgot-email" type="email" autocomplete="email" spellcheck="false"></label>
        <p class="gerr" id="g-forgot-err" hidden></p>
        <p class="gok" id="g-forgot-ok" hidden></p>
        <button class="pri gbtn" id="g-do-forgot" type="submit">Kirim tautan reset</button>
        <div class="glinks"><button class="glink" type="button" id="g-forgot-back">Kembali masuk</button></div>
      </form>

      <form class="gview" id="g-reset" hidden novalidate>
        <h2>Kata sandi baru</h2>
        <p class="gmut">Atur kata sandi baru untuk akun kamu.</p>
        <label class="gfield">Kata sandi baru
          <span class="gpwwrap"><input id="g-reset-pw" type="password" autocomplete="new-password">
          <button class="gshow" type="button" data-showpw="g-reset-pw" aria-label="Tampilkan kata sandi">👁</button></span></label>
        <div class="gmeter" id="g-meter2" hidden><i></i><small></small></div>
        <label class="gfield">Ulangi kata sandi baru
          <input id="g-reset-pw2" type="password" autocomplete="new-password"></label>
        <p class="gerr" id="g-reset-err" hidden></p>
        <button class="pri gbtn" id="g-do-reset" type="submit">Simpan kata sandi</button>
        <div class="glinks"><button class="glink" type="button" id="g-reset-back">Kembali masuk</button></div>
      </form>

      <div class="ghealth" id="g-health" hidden>
        <span>⚠ <b>Server tidak terjangkau.</b> Kamu tetap bisa <b>main sebagai tamu</b>; masuk/daftar butuh server.</span>
        <button type="button" id="g-health-retry">Coba lagi</button>
      </div>
      <p class="gfoot">${deps.overlay
        ? 'Masuk dari sini tidak mengganggu dunia yang sedang berjalan. Progres tamu bisa dipindahkan ke akunmu.'
        : 'Progres tamu tersimpan di perangkat ini. Akun menyimpan progres ke cloud (versi atomik) dan memungkinkan bermain lintas perangkat.'}</p>
    </div>`;

  const $ = <T extends HTMLElement>(id: string): T => root.querySelector('#' + id) as T;
  const views = ['g-login', 'g-reg', 'g-verify', 'g-forgot', 'g-reset'].map(id => $(id));
  const note = $('g-note');

  function showView(id: string): void {
    for (const v of views) v.hidden = v.id !== id;
    clearErrs();
    note.hidden = true;
    const first = (document.getElementById(id) as HTMLElement)
      .querySelector<HTMLInputElement>('input:not([type=checkbox])');
    first?.focus();
  }

  function clearErrs(): void {
    root.querySelectorAll<HTMLElement>('.gerr,.gok').forEach(el => { el.hidden = true; });
  }

  function showErr(id: string, msg: string): void {
    const el = $(id);
    el.textContent = msg;
    el.hidden = false;
  }

  function showNote(msg: string, cls: 'gn' | 'rd' | 'mut'): void {
    note.textContent = msg;
    note.className = 'gnote ' + cls;
    note.hidden = false;
  }

  /** Teks galat jujur: pesan eksak server (kontrak: Indonesia), galat
   *  jaringan dipisahkan supaya jalur tamu jelas, dan tak pernah
   *  "berhasil" palsu — UI ini tidak pernah menulis sesi sendiri. */
  function errText(e: unknown): string {
    if (e instanceof BackendError) {
      if (e.code === 'network') return 'Tidak bisa terhubung ke server. Periksa koneksi — atau main sebagai tamu dulu.';
      return e.message;
    }
    return 'Terjadi kesalahan tak terduga. Coba lagi.';
  }

  function setBusy(btn: HTMLButtonElement, on: boolean): void {
    btn.disabled = on;
    if (on) { btn.dataset.label = btn.textContent || ''; btn.textContent = 'Memuat…'; }
    else if (btn.dataset.label) btn.textContent = btn.dataset.label;
  }

  /* ---------- health jujur ---------- */
  async function pingHealth(): Promise<void> {
    let ok = false;
    try {
      const h = await deps.api.health();
      ok = !!h && h.ok === true;
    } catch { ok = false; }
    $('g-health').hidden = ok;              // banner hanya saat terbukti tak terjangkau
  }

  /* ---------- tautan email (?verify= / ?reset=) ---------- */
  async function handleUrlTokens(): Promise<void> {
    let verifyTok: string | null = null;
    let resetTok: string | null = null;
    try {
      const q = new URLSearchParams(window.location.search);
      verifyTok = q.get('verify');
      resetTok = q.get('reset');
      if ((verifyTok || resetTok) && window.history?.replaceState) {
        window.history.replaceState(null, '', window.location.pathname);
      }
    } catch { /* lingkungan tanpa URL bisa ditulis — abaikan param */ }
    if (verifyTok) {
      showNote('Memverifikasi tautan…', 'mut');
      try {
        await deps.api.verifyEmail(verifyTok);
        showNote('Email terverifikasi — silakan masuk.', 'gn');
      } catch (e) {
        showNote(errText(e), 'rd');
      }
    } else if (resetTok) {
      resetToken = resetTok;
      showView('g-reset');
      showNote('Atur kata sandi baru untuk akun kamu (tautan reset valid).', 'mut');
    }
  }

  /* ---------- aksi ---------- */

  async function submitLogin(): Promise<void> {
    const id = $<HTMLInputElement>('g-login-id').value.trim();
    const pw = $<HTMLInputElement>('g-login-pw').value;
    clearErrs();
    if (!id || !pw) { showErr('g-login-err', 'Isi email/nama pengguna dan kata sandi dulu.'); return; }
    const remember = ($('g-remember') as HTMLInputElement).checked;
    deps.storage.setRemember(remember);
    const btn = $<HTMLButtonElement>('g-do-login');
    setBusy(btn, true);
    try {
      const user = await deps.api.login(id, pw, remember);
      finish({ mode: 'user', user });      // sesi ditulis klien backend (sukses NYATA)
    } catch (e) {
      showErr('g-login-err', errText(e));
      if (e instanceof BackendError && e.code === 'email_not_verified') {
        // arahkan ke tampilan verifikasi; email diketahui bila pemain memakai email
        if (id.includes('@')) ($('g-verify-email') as HTMLInputElement).value = id;
        showView('g-verify');
        showErr('g-verify-err', errText(e));
      }
    } finally { setBusy(btn, false); }
  }

  async function submitRegister(): Promise<void> {
    const username = $<HTMLInputElement>('g-reg-name').value.trim();
    const email = $<HTMLInputElement>('g-reg-email').value.trim();
    const pw = ($('g-reg-pw') as HTMLInputElement).value;
    const pw2 = ($('g-reg-pw2') as HTMLInputElement).value;
    clearErrs();
    if (!username || !email || !pw || !pw2) { showErr('g-reg-err', 'Lengkapi semua kolom dulu.'); return; }
    if (pw !== pw2) { showErr('g-reg-err', 'Kata sandi dan ulanginya tidak sama.'); return; }
    if (!($('g-terms') as HTMLInputElement).checked) { showErr('g-reg-err', 'Centang persetujuan Ketentuan Layanan & Kebijakan Privasi dulu.'); return; }
    const remember = ($('g-remember') as HTMLInputElement).checked;
    deps.storage.setRemember(remember);
    const btn = $<HTMLButtonElement>('g-do-reg');
    setBusy(btn, true);
    try {
      const r = await deps.api.register({ username, email, password: pw, acceptTerms: true, remember });
      if (r.needsVerification) {
        ($('g-verify-email') as HTMLInputElement).value = email;
        showView('g-verify');
        showNote('Akun dibuat — cek email kamu untuk tautan verifikasi.', 'gn');
      } else {
        finish({ mode: 'user', user: r.user });   // verifikasi tak wajib → sesi langsung
      }
    } catch (e) {
      showErr('g-reg-err', errText(e));
    } finally { setBusy(btn, false); }
  }

  async function submitForgot(): Promise<void> {
    const email = $<HTMLInputElement>('g-forgot-email').value.trim();
    clearErrs();
    if (!email) { showErr('g-forgot-err', 'Isi email akun kamu dulu.'); return; }
    const btn = $<HTMLButtonElement>('g-do-forgot');
    setBusy(btn, true);
    try {
      await deps.api.forgotPassword(email);
      const ok = $('g-forgot-ok');               // selalu 202 — tidak membocorkan keberadaan akun
      ok.textContent = 'Jika email terdaftar, tautan reset sudah dikirim. Cek kotak masuk (dan folder spam) kamu.';
      ok.hidden = false;
    } catch (e) {
      showErr('g-forgot-err', errText(e));
    } finally { setBusy(btn, false); }
  }

  async function submitReset(): Promise<void> {
    const pw = ($('g-reset-pw') as HTMLInputElement).value;
    const pw2 = ($('g-reset-pw2') as HTMLInputElement).value;
    clearErrs();
    if (!pw || !pw2) { showErr('g-reset-err', 'Isi kata sandi baru dan ulanginya dulu.'); return; }
    if (pw !== pw2) { showErr('g-reset-err', 'Kata sandi dan ulanginya tidak sama.'); return; }
    const btn = $<HTMLButtonElement>('g-do-reset');
    setBusy(btn, true);
    try {
      await deps.api.resetPassword(resetToken, pw);
      showView('g-login');
      showNote('Kata sandi diganti — silakan masuk dengan kata sandi baru.', 'gn');
    } catch (e) {
      showErr('g-reset-err', errText(e));
    } finally { setBusy(btn, false); }
  }

  async function submitResend(): Promise<void> {
    const email = $<HTMLInputElement>('g-verify-email').value.trim();
    clearErrs();
    if (!email) { showErr('g-verify-err', 'Isi email akun kamu dulu.'); return; }
    const btn = $<HTMLButtonElement>('g-resend');
    setBusy(btn, true);
    try {
      await deps.api.resendVerification(email);
      showNote('Tautan verifikasi dikirim ulang bila akun belum terverifikasi.', 'gn');
    } catch (e) {
      showErr('g-verify-err', errText(e));
    } finally { setBusy(btn, false); }
  }

  /* ---------- penyelesaian ---------- */

  function finish(r: GateResult): void {
    document.removeEventListener('keydown', onKey);
    root.remove();
    resolveGate?.(r);
    resolveGate = null;
  }

  function onKey(ev: KeyboardEvent): void {
    if (ev.key === 'Escape' && deps.overlay) finish({ mode: 'guest' });
  }

  /* ---------- wiring ---------- */

  $('g-login').addEventListener('submit', ev => { ev.preventDefault(); void submitLogin(); });
  $('g-reg').addEventListener('submit', ev => { ev.preventDefault(); void submitRegister(); });
  $('g-forgot').addEventListener('submit', ev => { ev.preventDefault(); void submitForgot(); });
  $('g-reset').addEventListener('submit', ev => { ev.preventDefault(); void submitReset(); });
  $('g-resend').addEventListener('click', () => void submitResend());

  $('g-guest').addEventListener('click', () => finish({ mode: 'guest' }));
  $('g-close').addEventListener('click', () => finish({ mode: 'guest' }));
  $('g-to-reg').addEventListener('click', () => showView('g-reg'));
  $('g-to-login').addEventListener('click', () => showView('g-login'));
  $('g-verify-back').addEventListener('click', () => showView('g-login'));
  $('g-forgot-back').addEventListener('click', () => showView('g-login'));
  $('g-reset-back').addEventListener('click', () => showView('g-login'));
  $('g-to-forgot').addEventListener('click', () => showView('g-forgot'));
  $('g-health-retry').addEventListener('click', () => { void pingHealth(); });

  // tampil/sembunyi kata sandi (satu wire untuk semua kolom)
  root.querySelectorAll<HTMLElement>('[data-showpw]').forEach(b =>
    b.addEventListener('click', () => {
      const input = $(b.dataset.showpw!) as HTMLInputElement;
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      b.setAttribute('aria-label', show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi');
    }));

  // meter kekuatan (petunjuk; server tetap yang memutuskan)
  const wireMeter = (inputId: string, meterId: string): void => {
    const input = $(inputId) as HTMLInputElement;
    const meter = $(meterId);
    input.addEventListener('input', () => {
      const s = pwStrength(input.value);
      meter.hidden = s === 0;
      const bar = meter.querySelector('i') as HTMLElement;
      bar.style.width = (s === 0 ? 0 : s * 33.4) + '%';
      bar.style.background = s === 1 ? 'var(--terra)' : s === 2 ? 'var(--gold)' : 'var(--sage-deep)';
      (meter.querySelector('small') as HTMLElement).textContent = STRENGTH_LABEL[s];
    });
  };
  wireMeter('g-reg-pw', 'g-meter');
  wireMeter('g-reset-pw', 'g-meter2');

  return {
    root,
    open() {
      if (opened) throw new Error('Gerbang sudah dibuka.');
      opened = true;
      document.body.append(root);
      document.addEventListener('keydown', onKey);
      void pingHealth();
      return (async () => {
        await handleUrlTokens();
        return new Promise<GateResult>(resolve => { resolveGate = resolve; });
      })();
    },
  };
}
