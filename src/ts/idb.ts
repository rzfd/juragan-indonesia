// Fase 8 subsistem 3 — PERSISTENSI IndexedDB v3 (spec §Architecture
// "IndexedDB + cloud untuk persistensi"; baris FEATURE-PARITY "PWA,
// IndexedDB"). PERAN: CERMIN PEMULIHAN (recovery mirror), BUKAN
// pengganti — localStorage TETAP penyimpanan kanonis save (kompatibilitas
// key `juragan-indonesia-v3` VER 3 dijaga; jalur legacy tidak tersentuh).
// Alur satu arah:
//   simpan  → localStorage dulu (kanonis) → cermin JSON yang sama ke
//             IndexedDB (fire-and-forget, coalescing latest-wins);
//   boot    → localStorage di key aktif KOSONG → salinan IndexedDB
//             dipulihkan (ditulis balik ke localStorage) sebelum
//             loadSave — pemain tidak kehilatan progres saat
//             localStorage dikosongkan/diblokir kuota pihak browser.
// KEBIJAKAN JUJUR (menjaga janji never-delete-progress):
// - Pemulihan HANYA saat key aktif BENAR-BENAR kosong. Save yang ADA
//   (sehat MAUPUN versi asing v≠3) TIDAK PERNAH ditimpa dari IndexedDB
//   (paritas aturan loadSave fase 6: versi asing ditolak tanpa timpa).
// - Demo fixture (origin 'fixture') TIDAK PERNAH dicerminkan (kebijakan
//   persist fase 5: fixture tidak pernah menimpa save pemain — berlaku
//   juga ke cermin).
// - Cermin tetap DITAWARKAN saat penulisan localStorage GAGAL (kuota/
//   mode privat): IndexedDB berkuota jauh lebih besar, jadi progres
//   tetap awet + bisa dipulihkan di boot berikutnya.
// - Semua jalur fail-soft: ctor tak ada (jsdom/node) → diam jujur;
//   open/tx gagal → null/false, TIDAK PERNAH melempar — persistensi
//   tidak pernah mematikan halaman (pola fail-soft audio.ts).
// MODUL MURNI: tanpa import lain, ctor dibaca PER PANGGILAN dari
// globalThis (padanan pola ctxCtor audio.ts — legacy membaca window
// per panggilan) supaya test node deterministik lewat ctor suntikan;
// tiap operasi = open→transaksi→close (modul TANPA keadaan, kecuali
// penulis cermin yang menyimpan antrean coalescing miliknya).

/** Nama DB + store — publik untuk uji (konstanta kontrak, bukan rahasia). */
export const IDB_NAME = 'juragan-indonesia-v3';
export const IDB_VERSION = 1;
export const IDB_STORE = 'saves';

/** Struktur IndexedDB yang dipakai modul — cukup untuk IndexedDB
 *  sungguhan (assignable struktural, lib DOM) DAN mock test node. */
export interface IdbRequestLike<T = unknown> {
  onsuccess: ((ev: unknown) => void) | null;
  onerror: ((ev: unknown) => void) | null;
  onupgradeneeded?: ((ev: unknown) => void) | null;
  result: T;
}
export interface IdbObjectStoreLike {
  get(key: string): IdbRequestLike<unknown>;
  put(value: string, key: string): IdbRequestLike<unknown>;
}
export interface IdbTransactionLike {
  objectStore(name: string): IdbObjectStoreLike;
  oncomplete: ((ev: unknown) => void) | null;
  onerror: ((ev: unknown) => void) | null;
  onabort: ((ev: unknown) => void) | null;
}
export interface IdbDatabaseLike {
  transaction(store: string, mode: 'readonly' | 'readwrite'): IdbTransactionLike;
  close(): void;
  objectStoreNames: { contains(name: string): boolean };
  createObjectStore(name: string): IdbObjectStoreLike;
}
export interface IdbFactoryLike {
  open(name: string, version?: number): IdbRequestLike<IdbDatabaseLike>;
}

/** Baca ctor IndexedDB PER PANGGILAN (pola ctxCtor audio.ts): null bila
 *  tak ada (node/jsdom lama) → semua operasi jujur no-op. */
export function defaultIdbCtor(): IdbFactoryLike | null {
  try {
    const g = globalThis as unknown as { indexedDB?: IdbFactoryLike };
    return g.indexedDB ?? null;
  } catch { return null; }
}

/** Buka DB + pastikan store ada (onupgradeneeded → createObjectStore).
 *  Resolve null bila ctor tak ada / open gagal — tidak pernah lempar. */
export function openIdb(ctor: () => IdbFactoryLike | null = defaultIdbCtor): Promise<IdbDatabaseLike | null> {
  return new Promise(resolve => {
    let factory: IdbFactoryLike | null = null;
    try { factory = ctor(); } catch { factory = null; }
    if (!factory) { resolve(null); return; }
    let req: IdbRequestLike<IdbDatabaseLike>;
    try { req = factory.open(IDB_NAME, IDB_VERSION); }
    catch { resolve(null); return; }
    let settled = false;
    const done = (db: IdbDatabaseLike | null): void => {
      if (settled) return;
      settled = true;
      resolve(db);
    };
    req.onsuccess = () => { done(req.result); };
    req.onerror = () => { done(null); };
    req.onupgradeneeded = () => {
      try {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
      } catch { /* upgrade gagal → biarkan error/abort yang melaporkan */ }
    };
  });
}

/** Baca salinan save mentah (JSON string) dari IndexedDB; null bila
 *  tak ada / gagal — pemanggil memvalidasi isi (validSaveJson). */
export async function idbReadSave(key: string, ctor: () => IdbFactoryLike | null = defaultIdbCtor): Promise<string | null> {
  const db = await openIdb(ctor);
  if (!db) return null;
  return new Promise<string | null>(resolve => {
    let tx: IdbTransactionLike;
    try { tx = db.transaction(IDB_STORE, 'readonly'); } catch { db.close(); resolve(null); return; }
    let req: IdbRequestLike<unknown>;
    try { req = tx.objectStore(IDB_STORE).get(key); } catch { db.close(); resolve(null); return; }
    let settled = false;
    const done = (v: string | null): void => {
      if (settled) return;
      settled = true;
      try { db.close(); } catch { /* ignore */ }
      resolve(v);
    };
    req.onsuccess = () => { done(typeof req.result === 'string' ? req.result : null); };
    req.onerror = () => { done(null); };
    tx.onabort = () => { done(null); };
  });
}

/** Tulis salinan save mentah ke IndexedDB; true hanya bila transaksi
 *  selesai — false bila ctor tak ada / open / put gagal (fail-soft). */
export async function idbWriteSave(key: string, raw: string, ctor: () => IdbFactoryLike | null = defaultIdbCtor): Promise<boolean> {
  const db = await openIdb(ctor);
  if (!db) return false;
  return new Promise<boolean>(resolve => {
    let tx: IdbTransactionLike;
    try { tx = db.transaction(IDB_STORE, 'readwrite'); } catch { db.close(); resolve(false); return; }
    let req: IdbRequestLike<unknown>;
    try { req = tx.objectStore(IDB_STORE).put(raw, key); } catch { db.close(); resolve(false); return; }
    let settled = false;
    const done = (ok: boolean): void => {
      if (settled) return;
      settled = true;
      try { db.close(); } catch { /* ignore */ }
      resolve(ok);
    };
    tx.oncomplete = () => { done(true); };
    tx.onerror = () => { done(false); };
    tx.onabort = () => { done(false); };
    req.onerror = () => { done(false); };
  });
}

export interface IdbMirrorState {
  /** Salinan mentah terakhir yang menunggu ditulis (null = antrean kosong). */
  pending: boolean;
  /** Sedang menulis? */
  busy: boolean;
  /** Penulisan selesai (berhasil maupun gagal — lihat errors). */
  writes: number;
  /** Penulisan yang gagal (fail-soft — cermin tidak pernah melempar). */
  errors: number;
}

export interface IdbMirror {
  /** Tawarkan salinan (fire-and-forget, coalescing latest-wins: bila
   *  penulisan sebelumnya masih berjalan, hanya yang TERBARU antre). */
  offer(key: string, raw: string): void;
  state(): IdbMirrorState;
}

/**
 * Penulis cermin coalescing untuk persister: satu penulisan berjalan
 * pada satu waktu, salinan TERBARU selalu menang (save berikutnya tidak
 * pernah menunggu save yang lebih tua). Fail-soft penuh: kegagalan
 * hanya menaikkan `errors`, tidak pernah melempar ke pemanggil.
 */
export function createIdbMirror(ctor: () => IdbFactoryLike | null = defaultIdbCtor): IdbMirror {
  let pending: { key: string; raw: string } | null = null;
  let busy = false;
  let writes = 0;
  let errors = 0;
  const pump = (): void => {
    if (busy || !pending) return;
    busy = true;
    const p = pending;
    pending = null;
    void idbWriteSave(p.key, p.raw, ctor)
      .then(ok => { if (ok) writes++; else errors++; })
      .finally(() => { busy = false; pump(); });
  };
  return {
    offer(key: string, raw: string): void {
      pending = { key, raw };
      pump();
    },
    state(): IdbMirrorState { return { pending: pending !== null, busy, writes, errors }; },
  };
}
