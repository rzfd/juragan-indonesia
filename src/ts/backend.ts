// Klien API backend Juragan Indonesia (server/). Murni fetch, tanpa dependensi UI.
// Kontrak lengkap: docs/BACKEND.md. Modul ini sengaja TIDAK diimpor oleh ts-bundle legacy (src/ts/index.ts).

export interface BackendUser {
  id: string;
  username: string;
  email: string;
  displayName: string;
  emailVerified: boolean;
  createdAt: string;
}

export interface BackendSession {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  tokenType: 'Bearer';
}

export interface StoredAuth {
  user: BackendUser;
  session: BackendSession;
  /** epoch ms saat access token kedaluwarsa */
  accessExpiresAt: number;
}

export interface CloudSave<T = unknown> {
  slot: string;
  version: number;
  gameVersion: number | null;
  data: T;
  updatedAt: string;
}

export type PutSaveResult<T = unknown> =
  | { ok: true; slot: string; version: number; updatedAt: string }
  | { ok: false; conflict: true; current: CloudSave<T> | null };

/** Entri peringkat (kontrak GET /api/leaderboard — fase 6 subsistem 4).
 *  `worth` dihitung SERVER dari save VER 3 yang diunggah pemain. Isi save dikirim
 *  klien, jadi peringkat ini SEMENTARA (belum anti-curang); server mengirim provisional: true. */
export interface LeaderboardEntry {
  rank: number;
  name: string;
  username: string;
  level: number;
  worth: number;
  updatedAt?: string;
  /** true bila baris ini milik pemanggil. */
  mine?: boolean;
}

export interface LeaderboardData {
  /** Selalu true: nilai dihitung server dari save unggahan klien, belum anti-curang. */
  provisional?: boolean;
  /** Jumlah akun yang diranking (punya save VER 3 di slot 'main'). */
  total: number;
  /** 20 teratas (padanan limit cloud legacy). */
  entries: LeaderboardEntry[];
  /** Baris kamu — selalu dibawa walau di luar 20 teratas; null bila
   *  save akunmu belum pernah diunggah (tidak diranking, jujur). */
  me: LeaderboardEntry | null;
}

export class BackendError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'BackendError';
    this.status = status;
    this.code = code;
  }
}

export interface AuthStorage {
  load(): StoredAuth | null;
  save(auth: StoredAuth | null): void;
}

/** Penyimpanan default: localStorage bila "ingat saya", sessionStorage bila tidak. */
export function browserAuthStorage(key = 'juragan-auth'): AuthStorage & { setRemember(remember: boolean): void } {
  let remember = true;
  const read = (s: Storage | undefined): StoredAuth | null => {
    try {
      const raw = s?.getItem(key);
      return raw ? (JSON.parse(raw) as StoredAuth) : null;
    } catch {
      return null;
    }
  };
  const ls = (): Storage | undefined => (typeof localStorage !== 'undefined' ? localStorage : undefined);
  const ss = (): Storage | undefined => (typeof sessionStorage !== 'undefined' ? sessionStorage : undefined);
  return {
    setRemember(r: boolean) { remember = r; },
    load() { return read(ls()) ?? read(ss()); },
    save(auth) {
      try {
        ls()?.removeItem(key);
        ss()?.removeItem(key);
        if (auth) (remember ? ls() : ss())?.setItem(key, JSON.stringify(auth));
      } catch {
        /* penyimpanan penuh/diblokir: sesi tetap hidup di memori */
      }
    },
  };
}

interface Options {
  /** Mis. '' (origin sama, disarankan) atau 'https://api.contoh.com' */
  baseUrl: string;
  storage?: AuthStorage;
  fetchImpl?: typeof fetch;
  now?: () => number;
}

export function createBackend(opts: Options) {
  const base = opts.baseUrl.replace(/\/$/, '');
  const storage = opts.storage ?? browserAuthStorage();
  const doFetch = opts.fetchImpl ?? ((input: RequestInfo | URL, init?: RequestInit) => fetch(input, init));
  const now = opts.now ?? (() => Date.now());
  let auth: StoredAuth | null = storage.load();
  let refreshing: Promise<StoredAuth | null> | null = null;

  function setAuth(user: BackendUser, session: BackendSession): StoredAuth {
    auth = { user, session, accessExpiresAt: now() + session.expiresIn * 1000 };
    storage.save(auth);
    return auth;
  }

  function clearAuth(): void {
    auth = null;
    storage.save(null);
  }

  async function raw(method: string, path: string, body?: unknown, token?: string): Promise<{ status: number; json: any }> {
    const headers: Record<string, string> = {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = `Bearer ${token}`;
    let res: Response;
    try {
      res = await doFetch(base + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    } catch {
      throw new BackendError(0, 'network', 'Tidak bisa terhubung ke server');
    }
    const text = await res.text();
    let json: any = null;
    if (text) {
      try { json = JSON.parse(text); } catch { json = null; }
    }
    // Kontrak docs/BACKEND.md: semua respons API JSON (204 boleh kosong).
    // Body non-JSON (mis. halaman HTML dari proxy salah sambung) = kontrak
    // dilanggar → galat jujur, bukan TypeError saat pembaca membaca
    // r.json.user (pola uji browser: server statis menjawab index.html
    // untuk /api/* — harus jadi banner "server tak terjangkau", bukan crash).
    if (text && json === null) throw new BackendError(res.status, 'invalid_response', 'Respons server bukan JSON yang sah.');
    return { status: res.status, json };
  }

  function fail(status: number, json: any): never {
    throw new BackendError(status, json?.error ?? 'unknown', json?.message ?? `Permintaan gagal (${status})`);
  }

  async function refresh(): Promise<StoredAuth | null> {
    if (refreshing) return refreshing;
    refreshing = (async () => {
      const current = auth ?? storage.load();
      if (!current) return null;
      const r = await raw('POST', '/api/auth/refresh', { refreshToken: current.session.refreshToken });
      if (r.status === 200) return setAuth(r.json.user, r.json.session);
      if (r.json?.error === 'refresh_rotated') {
        // Tab lain sudah merotasi: ambil token terbaru dari penyimpanan bersama.
        const latest = storage.load();
        if (latest && latest.session.refreshToken !== current.session.refreshToken) {
          auth = latest;
          return latest;
        }
      }
      if (r.status === 401) {
        clearAuth();
        return null;
      }
      fail(r.status, r.json);
    })();
    try {
      return await refreshing;
    } finally {
      refreshing = null;
    }
  }

  /** Request terautentikasi; refresh otomatis bila access token habis.
   *  HANYA 401 tingkat-autentikasi (unauthorized/token_invalid — kontrak
   *  server/src/app.js 100-109) yang memicu refresh & ulangi. 401 BISNIS
   *  (mis. invalid_credentials dari POST /api/me/password — token tetap
   *  valid, "Password saat ini salah" server 468) diteruskan apa adanya:
   *  pesan eksak server sampai ke pemain DAN sesi TIDAK dibersihkan gara2
   *  salah ketik sandi lama. */
  async function authed(method: string, path: string, body?: unknown): Promise<{ status: number; json: any }> {
    let current = auth;
    if (!current) throw new BackendError(401, 'unauthorized', 'Butuh login');
    if (current.accessExpiresAt - now() < 30_000) {
      current = await refresh();
      if (!current) throw new BackendError(401, 'unauthorized', 'Sesi berakhir, silakan login lagi');
    }
    let r = await raw(method, path, body, current.session.accessToken);
    const authLevel401 = r.status === 401 && (r.json?.error === 'unauthorized' || r.json?.error === 'token_invalid');
    if (authLevel401) {
      current = await refresh();
      if (!current) throw new BackendError(401, 'unauthorized', 'Sesi berakhir, silakan login lagi');
      r = await raw(method, path, body, current.session.accessToken);
    }
    return r;
  }

  return {
    get auth(): StoredAuth | null { return auth; },
    get user(): BackendUser | null { return auth?.user ?? null; },

    async health(): Promise<{ ok: boolean; mailMode: string; requireEmailVerification: boolean }> {
      const r = await raw('GET', '/api/health');
      if (r.status !== 200) fail(r.status, r.json);
      return r.json;
    },

    /** Hasil needsVerification=true berarti cek email dulu; tidak ada sesi sampai dikonfirmasi. */
    async register(input: { username: string; email: string; password: string; acceptTerms: boolean; remember?: boolean }) {
      const r = await raw('POST', '/api/auth/register', input);
      if (r.status !== 201) fail(r.status, r.json);
      if (r.json.session) setAuth(r.json.user, r.json.session);
      return { user: r.json.user as BackendUser, needsVerification: !!r.json.needsVerification };
    },

    async login(login: string, password: string, remember = true): Promise<BackendUser> {
      const r = await raw('POST', '/api/auth/login', { login, password, remember });
      if (r.status !== 200) fail(r.status, r.json);
      return setAuth(r.json.user, r.json.session).user;
    },

    /** Pulihkan sesi saat game dibuka. null = harus login lagi / main sebagai tamu. */
    async restore(): Promise<BackendUser | null> {
      if (!auth) return null;
      try {
        const r = await authed('GET', '/api/me');
        if (r.status !== 200) return null;
        auth = { ...auth!, user: r.json.user };
        storage.save(auth);
        return r.json.user;
      } catch (err) {
        if (err instanceof BackendError && err.code === 'network') return auth?.user ?? null;
        return null;
      }
    },

    async logout(allDevices = false): Promise<void> {
      const current = auth;
      clearAuth();
      if (current) await raw('POST', '/api/auth/logout', { refreshToken: current.session.refreshToken, allDevices }).catch(() => {});
    },

    async verifyEmail(token: string): Promise<BackendUser> {
      const r = await raw('POST', '/api/auth/verify-email', { token });
      if (r.status !== 200) fail(r.status, r.json);
      return r.json.user;
    },

    async resendVerification(email: string): Promise<void> {
      const r = await raw('POST', '/api/auth/resend-verification', { email });
      if (r.status !== 202) fail(r.status, r.json);
    },

    async forgotPassword(email: string): Promise<void> {
      const r = await raw('POST', '/api/auth/forgot-password', { email });
      if (r.status !== 202) fail(r.status, r.json);
    },

    async resetPassword(token: string, password: string): Promise<void> {
      const r = await raw('POST', '/api/auth/reset-password', { token, password });
      if (r.status !== 200) fail(r.status, r.json);
    },

    async updateProfile(displayName: string): Promise<BackendUser> {
      const r = await authed('PATCH', '/api/me', { displayName });
      if (r.status !== 200) fail(r.status, r.json);
      auth = { ...auth!, user: r.json.user };
      storage.save(auth);
      return r.json.user;
    },

    async changePassword(currentPassword: string, newPassword: string): Promise<void> {
      const r = await authed('POST', '/api/me/password', { currentPassword, newPassword });
      if (r.status !== 200) fail(r.status, r.json);
      clearAuth();
    },

    async listSaves(): Promise<Array<Omit<CloudSave, 'data'> & { sizeBytes: number }>> {
      const r = await authed('GET', '/api/saves');
      if (r.status !== 200) fail(r.status, r.json);
      return r.json.saves;
    },

    /** null = belum ada save di slot itu. */
    async getSave<T = unknown>(slot = 'main'): Promise<CloudSave<T> | null> {
      const r = await authed('GET', `/api/saves/${encodeURIComponent(slot)}`);
      if (r.status === 404) return null;
      if (r.status !== 200) fail(r.status, r.json);
      return r.json;
    },

    /**
     * Simpan atomik. baseVersion = versi cloud terakhir yang diketahui (0 untuk save pertama/migrasi tamu).
     * Konflik dikembalikan sebagai nilai, bukan exception, agar UI bisa menawarkan pilihan ke pemain.
     */
    async putSave<T = unknown>(data: T, baseVersion: number, slot = 'main'): Promise<PutSaveResult<T>> {
      const r = await authed('PUT', `/api/saves/${encodeURIComponent(slot)}`, { data, baseVersion });
      if (r.status === 200) return { ok: true, ...r.json };
      if (r.status === 409) return { ok: false, conflict: true, current: r.json.current };
      fail(r.status, r.json);
    },

    async saveHistory(slot = 'main'): Promise<Array<{ version: number; gameVersion: number | null; sizeBytes: number; savedAt: string }>> {
      const r = await authed('GET', `/api/saves/${encodeURIComponent(slot)}/history`);
      if (r.status !== 200) fail(r.status, r.json);
      return r.json.history;
    },

    async getSaveVersion<T = unknown>(version: number, slot = 'main'): Promise<{ version: number; data: T; savedAt: string } | null> {
      const r = await authed('GET', `/api/saves/${encodeURIComponent(slot)}/history/${version}`);
      if (r.status === 404) return null;
      if (r.status !== 200) fail(r.status, r.json);
      return r.json;
    },

    /**
     * Peringkat pemain (fase 6 subsistem 4): dihitung server dari save
     * VER 3 yang diunggah pemain. SEMENTARA: isi save dikirim klien,
     * jadi belum anti-curang (spec: label provisional).
     * Butuh login; gagal jaringan/kontrak → BackendError, tidak pernah
     * daftar karangan.
     */
    async leaderboard(): Promise<LeaderboardData> {
      const r = await authed('GET', '/api/leaderboard');
      if (r.status !== 200) fail(r.status, r.json);
      return r.json;
    },
  };
}

export type Backend = ReturnType<typeof createBackend>;
