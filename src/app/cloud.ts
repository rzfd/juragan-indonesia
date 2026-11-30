// Fase 6 (subsistem 2) — CLOUD SAVE versi-atomik + konflik + migrasi tamu
// di atas backend sendiri (klien src/ts/backend.ts, kontrak docs/BACKEND.md
// §Aturan save). Spec §Cloud persistence + §Application flow.
//
// Kontrak inti (docs/BACKEND.md):
// - PUT /api/saves/:slot {data, baseVersion} → 200 {slot, version, updatedAt}
//   | 409 {error:'conflict', current} — 409 adalah NILAI, bukan exception,
//   supaya UI bisa menawarkan pilihan ke pemain.
// - baseVersion = versi cloud terakhir yang diketahui klien; save pertama /
//   migrasi tamu = 0.
//
// Kejujuran inti ("never fake successful auth/sync" + "Never delete progress
// without explicit action"):
// - TIDAK PERNAH menimpa diam-diam: 409 / versi beda selalu DITAWARKAN ke
//   pemain (pakai cloud / pakai lokal / tanpa aksi). Menimpa cloud dengan
//   lokal hanya lewat pilihan eksplisit; mengganti lokal dengan cloud
//   menyalin dulu lokal lama ke key cadangan (backupAccount).
// - Migrasi tamu = putSave(guestState, 0); save tamu di key dasar TIDAK
//   dihapus setelah migrasi (pemain tamu tetap punya salinannya).
// - Gagal jaringan / respons bukan JSON (guard raw() backend.ts) → status
//   jujur; meta versi TIDAK berubah; tidak pernah memalsukan sukses sinkron.
// - Versi cloud tercatat di key meta SENDIRI (`…:cloudmeta`), BUKAN di dalam
//   save game — save game tetap bentuk legacy VER 3 murni (paritas jalur
//   legacy tetap byte-identik). Meta hilang = putSave berikutnya 409 →
//   ditawarkan jujur, bukan data hilang.
// - cloudAt state TIDAK dicap oleh jalur v3 (legacy men-cap S.cloudAt di
//   memori saat cloudSave — penyimpangan terdokumentasi: v3 memakai meta
//   terpisah sehingga save game tak tersentuh sama sekali).
// - Demo fixture tidak pernah diunggah (guard validSaveJson: hanya VER 3).
//
// Dua mode afterLogin (docs/BACKEND.md §Panduan integrasi):
// - 'boot'  : dunia belum dimuat — keputusan boleh menulis key akun langsung
//   (loadSave membacanya sesudahnya); memuat cloud = tulis + lanjut boot.
// - 'overlay': dunia SEDANG hidup (login dari popover tamu) — dunia tidak
//   pernah diganti diam-diam; memuat cloud selalu butuh reload (pilihan
//   eksplisit), migrasi tamu justru berjalan mulus (state hidup = state
//   yang diunggah, dunia tetap berjalan).
import { BackendError, type Backend, type BackendUser, type CloudSave } from '../ts/backend';
import type { SaveState } from '../ts/types';
import type { PutSaveResult } from '../ts/backend';
import { validSaveJson } from './persist';
import { rp } from '../ts/hud';

/** Key meta versi cloud (peta userId → {v, at}) — di luar save game. */
export const CLOUD_META_KEY = 'juragan-indonesia-v3:cloudmeta';
/** Jeda minimum antara push otomatis (rollover hari) — padanan saran
 *  debounce docs/BACKEND.md (manual tidak dibatasi). */
export const AUTO_PUSH_MS = 30_000;

export interface CloudMeta { v: number; at: number }

export type CloudStatus =
  | { kind: 'off' }                                    // tamu — sinkron mati
  | { kind: 'none' }                                   // akun tanpa save cloud
  | { kind: 'remote'; v: number }                      // cloud ada, belum dimuat (overlay, ditolak sementara)
  | { kind: 'syncing' }
  | { kind: 'synced'; v: number; at: number; from: 'push' | 'load' }
  | { kind: 'conflict'; v: number }                    // versi cloud beda — menunggu keputusan pemain
  | { kind: 'error'; detail: string }
  | { kind: 'offline' };

/** Teks status untuk popover pengaturan (diuji tests/cloud.test.js). */
export function cloudStatusText(s: CloudStatus): { sub: string; pill: string; bad?: boolean } {
  switch (s.kind) {
    case 'off': return { sub: 'masuk akun untuk sinkron cloud', pill: 'Tamu' };
    case 'none': return { sub: 'belum ada simpanan di cloud', pill: 'Kosong' };
    case 'remote': return { sub: 'ada simpanan cloud versi ' + s.v + ' — Muat dari cloud untuk memakainya', pill: 'Tersedia' };
    case 'syncing': return { sub: 'menyinkronkan…', pill: 'Sinkron' };
    case 'synced': return { sub: 'tersinkron · versi ' + s.v + ' · ' + fmtAt(s.at), pill: 'Tersinkron' };
    case 'conflict': return { sub: 'versi cloud ' + s.v + ' berbeda — pilih Simpan/Muat dari cloud', pill: 'Konflik', bad: true };
    case 'error': return { sub: s.detail, pill: 'Galat', bad: true };
    case 'offline': return { sub: 'server tak terjangkau — coba lagi nanti', pill: 'Offline', bad: true };
  }
}

export interface CloudDeps {
  api: Backend;
  /** Akun aktif (null = tamu → seluruh operasi jujur mati). */
  accountId(): string | null;
  /** Save tamu mentah di key dasar (sumber migrasi; validasi di sini). */
  guestRaw(): string | null;
  /** Save lokal akun mentah (key akun). */
  accountRaw(): string | null;
  /** Tulis save mentah ke key akun. */
  writeAccount(raw: string): boolean;
  /** Salin save lokal akun yang akan digantikan ke key cadangan. */
  backupAccount(raw: string): boolean;
  /** Status berubah (popover pengaturan disegarkan pemanggil). */
  onStatus(s: CloudStatus): void;
  /** Muat ulang halaman (setelah pull/migrasi-muat di dunia hidup). */
  reload(): void;
  now?(): number;
}

export interface CloudEngine {
  status(): CloudStatus;
  /** Versi cloud terakhir yang diketahui untuk akun aktif (null = belum). */
  meta(): CloudMeta | null;
  /** Keputusan setelah identitas akun diketahui (boot / overlay).
   *  Return tookOver=true bila progres tamu kini menjadi progres akun
   *  (migrasi sukses) — pemanggil memindahkan key simpan aktif. */
  afterLogin(user: BackendUser, mode: 'boot' | 'overlay'): Promise<{ tookOver: boolean }>;
  push(kind: 'manual' | 'auto'): Promise<CloudStatus>;
  pull(): Promise<CloudStatus>;
}

/* ---------- meta versi (localStorage, di luar save game) ---------- */

function loadMeta(uid: string): CloudMeta | null {
  try {
    const map = JSON.parse(localStorage.getItem(CLOUD_META_KEY) || '{}') as Record<string, CloudMeta>;
    const m = map && map[uid];
    return m && typeof m.v === 'number' && typeof m.at === 'number' ? m : null;
  } catch { return null; }
}

function saveMeta(uid: string, m: CloudMeta): void {
  try {
    const map = (JSON.parse(localStorage.getItem(CLOUD_META_KEY) || '{}') || {}) as Record<string, CloudMeta>;
    map[uid] = m;
    localStorage.setItem(CLOUD_META_KEY, JSON.stringify(map));
  } catch { /* meta tak tersimpan → putSave berikutnya 409 → ditawarkan jujur */ }
}

/* ---------- util ---------- */

const fmtAt = (at: number): string => {
  try {
    return new Date(at).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  } catch { return new Date(at).toISOString().slice(0, 16).replace('T', ' '); }
};

/** Ringkasan save untuk modal (nilai asli, bukan karangan). */
function summaryOf(st: Partial<SaveState>): { day: string; lvl: string; cash: string } {
  return {
    day: String(st.day ?? '?'),
    lvl: String(st.lvl ?? '?'),
    cash: rp(typeof st.cash === 'number' ? st.cash : 0),
  };
}

/** Galat → status jujur (pesan eksak server / jaringan dipisah). */
function errStatus(e: unknown): CloudStatus {
  if (e instanceof BackendError && e.code === 'network') return { kind: 'offline' };
  if (e instanceof BackendError) return { kind: 'error', detail: e.message };
  return { kind: 'error', detail: 'Terjadi kesalahan tak terduga. Coba lagi.' };
}

export function createCloud(deps: CloudDeps, slot = 'main'): CloudEngine {
  const now = (): number => (deps.now ? deps.now() : Date.now());
  let cur: CloudStatus = { kind: 'off' };
  let lastAutoAt = 0;

  function setStatus(s: CloudStatus): void {
    cur = s;
    deps.onStatus(s);
  }

  /* ---------- modal (padanan struktur .ov/.dlg showModal game.js 636) ---------- */

  let modalResolve: ((v: 'cloud' | 'local' | null) => void) | null = null;
  const ov = document.createElement('div');
  ov.className = 'ov';
  ov.id = 'cloudov';
  ov.hidden = true;

  function openModal(html: string, label: string): Promise<'cloud' | 'local' | null> {
    ov.innerHTML = `<div class="dlg" role="dialog" aria-modal="true" aria-label="${label}">${html}</div>`;
    ov.hidden = false;
    document.body.append(ov);
    const first = ov.querySelector<HTMLButtonElement>('.acts .pri, .acts button');
    first?.focus();
    return new Promise(resolve => { modalResolve = resolve; });
  }

  function settleModal(v: 'cloud' | 'local' | null): void {
    ov.hidden = true;
    ov.innerHTML = '';
    const r = modalResolve;
    modalResolve = null;
    if (r) r(v);
  }

  ov.addEventListener('click', ev => {
    if (ev.target === ov) { settleModal(null); return; }    // kulit latar = tanpa aksi
    const t = (ev.target as HTMLElement).closest('[data-cloud]') as HTMLElement | null;
    if (!t) return;
    const v = t.dataset.cloud!;
    if (v === 'migrate') settleModal('local');
    else if (v === 'myes') settleModal('cloud');
    else if (v === 'cloud' || v === 'local') settleModal(v);
    else settleModal(null);                                  // cancel/mno/lainnya = tanpa aksi
  });
  // Escape = tanpa aksi (padanan kulit latar; tidak pernah memilih otomatis).
  ov.addEventListener('keydown', ev => { if (ev.key === 'Escape') settleModal(null); });

  /** Tawaran migrasi tamu (docs/BACKEND.md: "Pindahkan progres tamu?"). */
  function offerMigration(sum: { day: string; lvl: string; cash: string }, username: string): Promise<boolean> {
    const p = openModal(`
        <div class="hd"><h2>Pindahkan progres tamu?</h2><button class="ib" data-cloud="cancel" aria-label="Tutup">✕</button></div>
        <p>Progres tamu di perangkat ini: <b>Hari ${sum.day} · Lv ${sum.lvl} · kas ${sum.cash}</b>.</p>
        <p class="small mut">Dipindahkan sebagai simpanan pertama akun <b>${username}</b> ke cloud. Progres tamu tetap tersimpan di perangkat ini (tidak dihapus).</p>
        <div class="acts"><button class="pri" data-cloud="migrate">Pindahkan ke akun</button><button data-cloud="cancel">Nanti</button></div>`,
      'Pindahkan progres tamu');
    return (async () => (await p) === 'local')();
  }

  /** Modal banding dua simpanan — tiga hasil: cloud / lokal / tanpa aksi. */
  function offerCompare(o: {
    title: string;
    cloud: { v: number; at: number; sum: { day: string; lvl: string; cash: string } };
    local: { sum: { day: string; lvl: string; cash: string } };
    localLabel?: string; cloudLabel?: string; localBtn?: string; cloudBtn?: string; extra?: string;
  }): Promise<'cloud' | 'local' | null> {
    return openModal(`
        <div class="hd"><h2>${o.title}</h2><button class="ib" data-cloud="cancel" aria-label="Tutup">✕</button></div>
        <div class="prow"><span class="grow"><b>${o.cloudLabel || 'Simpanan cloud'}</b><br>Hari ${o.cloud.sum.day} · Lv ${o.cloud.sum.lvl} · kas ${o.cloud.sum.cash}
          <small class="mut nw">versi ${o.cloud.v} · ${fmtAt(o.cloud.at)}</small></span></div>
        <div class="prow"><span class="grow"><b>${o.localLabel || 'Simpanan di browser ini'}</b><br>Hari ${o.local.sum.day} · Lv ${o.local.sum.lvl} · kas ${o.local.sum.cash}</span></div>
        ${o.extra ? `<p class="small mut">${o.extra}</p>` : ''}
        <div class="acts"><button data-cloud="local">${o.localBtn || 'Pakai yang di browser ini'}</button>
          <button class="pri" data-cloud="cloud">${o.cloudBtn || 'Pakai simpanan cloud'}</button></div>`,
      o.title);
  }

  /** Konfirmasi muat cloud sederhana (tidak ada lokal akun yang digantikan). */
  function offerLoadCloud(sum: { day: string; lvl: string; cash: string }, v: number): Promise<boolean> {
    const p = openModal(`
        <div class="hd"><h2>Muat simpanan cloud?</h2><button class="ib" data-cloud="cancel" aria-label="Tutup">✕</button></div>
        <p>Ada simpanan akun di cloud: <b>Hari ${sum.day} · Lv ${sum.lvl} · kas ${sum.cash}</b> (versi ${v}).</p>
        <p class="small mut">Halaman dimuat ulang untuk memuatnya.</p>
        <div class="acts"><button class="pri" data-cloud="myes">Muat sekarang</button><button data-cloud="mno">Nanti</button></div>`,
      'Muat simpanan cloud');
    return (async () => { const r = await p; return r === 'cloud'; })();
  }

  /* ---------- inti ---------- */

  function cloudMetaOf(cloud: CloudSave<SaveState>): CloudMeta {
    return { v: cloud.version, at: Date.parse(cloud.updatedAt) || now() };
  }

  /** Tulis data cloud ke key akun + meta + status (boot; tanpa modal). */
  function loadCloudDirect(cloud: CloudSave<SaveState>, uid: string): boolean {
    const raw = JSON.stringify(cloud.data);
    if (!validSaveJson(raw)) {
      setStatus({ kind: 'error', detail: 'Save cloud tidak kompatibel (butuh VER 3) — tidak dimuat.' });
      return false;
    }
    deps.writeAccount(raw);
    saveMeta(uid, cloudMetaOf(cloud));
    const m = cloudMetaOf(cloud);
    setStatus({ kind: 'synced', v: m.v, at: m.at, from: 'load' });
    return true;
  }

  /** Muat data cloud di dunia HIDUP: tulis + reload (pilihan eksplisit). */
  function loadCloudViaReload(cloud: CloudSave<SaveState>, uid: string): void {
    if (!loadCloudDirect(cloud, uid)) return;
    deps.reload();
  }

  /** Unggah raw (sudah tervalidasi) dengan baseVersion; 409 ditawarkan. */
  async function doPush(raw: string, base: number, uid: string): Promise<boolean> {
    const data = JSON.parse(raw) as SaveState;
    setStatus({ kind: 'syncing' });
    let r: PutSaveResult<SaveState>;
    try {
      r = await deps.api.putSave<SaveState>(data, base, slot);
    } catch (e) {
      setStatus(errStatus(e));
      return false;
    }
    if (!r.ok && r.current === null) {
      // Kontrak server: 409 current=null hanya bila slot KOSONG tapi base>0
      // (save cloud terhapus di luar sesi) — tidak ada yang bisa tertimpa:
      // kirim ulang sebagai buat-baru (base 0), jujur dan aman.
      try { r = await deps.api.putSave<SaveState>(data, 0, slot); }
      catch (e) { setStatus(errStatus(e)); return false; }
    }
    if (!r.ok) {
      const curSave = r.current;
      const pick = await offerCompare({
        title: 'Simpanan cloud berubah',
        cloud: curSave
          ? { v: curSave.version, at: Date.parse(curSave.updatedAt) || now(), sum: summaryOf((curSave.data ?? {}) as Partial<SaveState>) }
          : { v: base, at: now(), sum: { day: '?', lvl: '?', cash: rp(0) } },
        local: { sum: summaryOf(data) },
        extra: 'Save di server berbeda dari versi yang kamu punya. Pilih salah satu — tidak ada yang dihapus diam-diam.',
      });
      if (pick === 'local' && curSave) {
        try {
          const r2 = await deps.api.putSave<SaveState>(data, curSave.version, slot);
          if (r2.ok) {
            const at = Date.parse(r2.updatedAt) || now();
            saveMeta(uid, { v: r2.version, at });
            setStatus({ kind: 'synced', v: r2.version, at, from: 'push' });
            return true;
          }
          setStatus(errStatusFromConflict(r2));
          return false;
        } catch (e) { setStatus(errStatus(e)); return false; }
      }
      if (pick === 'cloud' && curSave) {
        // Never delete progress: salin lokal yang akan digantikan dulu.
        const lr = deps.accountRaw();
        if (lr && validSaveJson(lr)) deps.backupAccount(lr);
        loadCloudViaReload(curSave as CloudSave<SaveState>, uid);
        return false;
      }
      // tanpa aksi: catat konflik menunggu keputusan (auto-push berhenti
      // banting palu; pemain memutuskan lewat popover).
      setStatus({ kind: 'conflict', v: curSave ? curSave.version : base });
      return false;
    }
    const at = Date.parse(r.updatedAt) || now();
    saveMeta(uid, { v: r.version, at });
    setStatus({ kind: 'synced', v: r.version, at, from: 'push' });
    return true;
  }

  function errStatusFromConflict(r: PutSaveResult<SaveState> & { ok: false; conflict: true }): CloudStatus {
    return { kind: 'conflict', v: r.current ? r.current.version : 0 };
  }

  /** Migrasi tamu: unggah raw tamu sebagai versi awal/base tertentu,
   *  lalu jadikan progres akun di perangkat ini. Save tamu TIDAK dihapus. */
  async function migrate(raw: string, base: number, uid: string): Promise<boolean> {
    const ok = await doPush(raw, base, uid);
    if (!ok) return false;
    deps.writeAccount(raw);                    // progres akun = progres tamu (key tamu tetap)
    return true;
  }

  async function fetchCloud(uid: string): Promise<CloudSave<SaveState> | null | 'err'> {
    try {
      return await deps.api.getSave<SaveState>(slot);
    } catch (e) {
      setStatus(errStatus(e));
      return 'err';
    }
  }

  return {
    status: () => cur,
    meta: () => (deps.accountId() ? loadMeta(deps.accountId()!) : null),

    async afterLogin(user, mode) {
      const uid = user.id;
      const cloud = await fetchCloud(uid);
      if (cloud === 'err') return { tookOver: false };

      if (!cloud) {
        // Cloud kosong: tawarkan migrasi tamu bila ada progresnya dan akun
        // belum punya save lokal (docs/BACKEND.md §Panduan integrasi 4).
        const guestRaw = deps.guestRaw();
        const guest = validSaveJson(guestRaw);
        const hasAccountLocal = !!validSaveJson(deps.accountRaw());
        if (guest && guestRaw && !hasAccountLocal) {
          if (await offerMigration(summaryOf(guest), user.username)) {
            const took = await migrate(guestRaw, 0, uid);
            return { tookOver: took };
          }
        }
        setStatus({ kind: 'none' });
        return { tookOver: false };
      }

      const localRaw = deps.accountRaw();
      const local = validSaveJson(localRaw);
      if (!local) {
        // Key akun kosong. Bila ada progres TAMU di perangkat ini, cloud
        // tidak pernah dimuat diam-diam — tawarkan banding (tamu vs cloud)
        // di kedua mode; memilih tamu = migrasi eksplisit.
        const gRaw = deps.guestRaw();
        const guest = validSaveJson(gRaw);
        if (guest) {
          const pick = await offerCompare({
            title: 'Pilih simpanan akun',
            cloud: { v: cloud.version, at: cloudMetaOf(cloud).at, sum: summaryOf((cloud.data ?? {}) as Partial<SaveState>) },
            local: { sum: summaryOf(guest) },
            localLabel: 'Progres tamu di perangkat ini',
            localBtn: 'Pindahkan progres tamu',
            extra: 'Progres tamu diunggah menggantikan simpanan cloud (versi berikutnya). Progres tamu tetap tersimpan di perangkat ini.',
          });
          if (pick === 'local') {
            const took = await migrate(gRaw!, cloud.version, uid);
            return { tookOver: took };
          }
          if (pick === 'cloud') {
            if (mode === 'boot') loadCloudDirect(cloud, uid);   // tulis key akun → boot lanjut dari cloud
            else loadCloudViaReload(cloud, uid);                // dunia hidup: reload atas pilihan eksplisit
            return { tookOver: false };
          }
          setStatus({ kind: 'remote', v: cloud.version });
          return { tookOver: false };
        }
        // Tidak ada lokal TAMAN pun (perangkat baru): muat cloud langsung —
        // tidak ada yang digantikan, bukan "menimpa diam-diam".
        if (mode === 'boot') {
          loadCloudDirect(cloud, uid);
          return { tookOver: false };
        }
        if (await offerLoadCloud(summaryOf((cloud.data ?? {}) as Partial<SaveState>), cloud.version)) {
          loadCloudViaReload(cloud, uid);
          return { tookOver: false };
        }
        setStatus({ kind: 'remote', v: cloud.version });
        return { tookOver: false };
      }

      // Lokal ada + cloud ada: sinkron bila versi sama; selisih = tawarkan
      // (padanan modal "Ada simpanan cloud yang lebih baru" v2.js 237).
      const meta = loadMeta(uid);
      if (meta && meta.v === cloud.version) {
        setStatus({ kind: 'synced', v: meta.v, at: meta.at, from: 'load' });
        return { tookOver: false };
      }
      const pick = await offerCompare({
        title: 'Ada simpanan cloud yang lebih baru',
        cloud: { v: cloud.version, at: cloudMetaOf(cloud).at, sum: summaryOf((cloud.data ?? {}) as Partial<SaveState>) },
        local: { sum: summaryOf(local) },
        extra: 'Simpanan lokal yang digantikan disalin dulu ke key cadangan (tidak dihapus).',
      });
      if (pick === 'cloud') {
        if (localRaw) deps.backupAccount(localRaw);      // never delete progress
        if (mode === 'boot') loadCloudDirect(cloud, uid);
        else loadCloudViaReload(cloud, uid);
        return { tookOver: false };
      }
      if (pick === 'local' && localRaw) {
        await doPush(localRaw, cloud.version, uid);      // menimpa cloud = pilihan eksplisit
        return { tookOver: false };
      }
      setStatus({ kind: 'conflict', v: cloud.version }); // tanpa aksi — lokal tetap aman
      return { tookOver: false };
    },

    async push(kind) {
      const uid = deps.accountId();
      if (!uid) { setStatus({ kind: 'off' }); return cur; }
      if (kind === 'auto') {
        const t = now();
        if (t - lastAutoAt < AUTO_PUSH_MS) return cur;   // throttle
        if (cur.kind === 'conflict') return cur;         // menunggu keputusan pemain
        lastAutoAt = t;
      }
      const raw = deps.accountRaw();
      const st = validSaveJson(raw);
      if (!raw || !st) {
        setStatus({ kind: 'error', detail: 'Belum ada progres lokal akun untuk diunggah (mode demo tidak tersimpan).' });
        return cur;
      }
      const meta = loadMeta(uid);
      await doPush(raw, meta ? meta.v : 0, uid);
      return cur;
    },

    async pull() {
      const uid = deps.accountId();
      if (!uid) { setStatus({ kind: 'off' }); return cur; }
      const cloud = await fetchCloud(uid);
      if (cloud === 'err') return cur;
      if (!cloud) { setStatus({ kind: 'none' }); return cur; }
      const localRaw = deps.accountRaw();
      const local = validSaveJson(localRaw);
      if (!local) {
        // Tidak ada lokal akun: muat langsung (tidak ada yang digantikan).
        loadCloudViaReload(cloud, uid);
        return cur;
      }
      const pick = await offerCompare({
        title: 'Muat dari cloud?',
        cloud: { v: cloud.version, at: cloudMetaOf(cloud).at, sum: summaryOf((cloud.data ?? {}) as Partial<SaveState>) },
        local: { sum: summaryOf(local) },
        extra: 'Progres lokal yang digantikan disalin dulu ke key cadangan (tidak dihapus).',
      });
      if (pick === 'cloud') {
        deps.backupAccount(localRaw!);
        loadCloudViaReload(cloud, uid);
      } else if (pick === 'local') {
        await doPush(localRaw!, cloud.version, uid);     // tetap di browser + unggah
      }
      // tanpa aksi → tidak ada yang berubah
      return cur;
    },
  };
}
