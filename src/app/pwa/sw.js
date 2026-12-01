/* Juragan Indonesia v3 — service worker app shell (fase 8 subsistem 3).
 * Vanilla JS, TANPA build step: disalin apa adanya ke akar dist-v3 oleh
 * plugin vite `pwa-static` (vite.config.ts). Terdaftar main.ts HANYA
 * pada build produksi + http(s) (registerServiceWorker) — dev tanpa SW.
 *
 * KEBIJAKAN CACHE (jujur, sederhana, tidak pernah membohongi jaringan):
 * - Navigasi (index.html): NETWORK-FIRST — pemain selalu mendapat versi
 *   terbaru saat online; cache hanya jaringan-amannya saat offline.
 * - Aset same-origin (JS/CSS ber-hash, atlas.json/png, ikon, manifest):
 *   STALE-WHILE-REVALIDATE — layan dari cache, segarkan di belakang.
 *   Nama file hash berubah bersama isi; file bernama tetap (atlas)
 *   otomatis mengejar versi baru lewat revalidate.
 * - /api/* dan non-GET dan lintas-origin: SELALU jaringan — auth, cloud
 *   save, dan leaderboard tidak pernah dilayani dari cache (meng-cache
 *   respons auth/sinkron = bug kebenaran, bukan optimasi).
 * - sw.js sendiri tidak dihalangi: browser yang memeriksa pembaruan.
 * - Cache lama (nama versi berbeda) dihapus saat activate; cache
 *   bercabang per versi supaya aset basi tak pernah tercampur.
 */
const CACHE = 'ji-v3-shell-1';
const PRECACHE = ['./', './index.html', './atlas.json', './atlas.png', './gunung.webp', './manifest.webmanifest'];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    // add = fetch+put satu per satu (Promise.allSettled): satu file gagal
    // tidak membatalkan precache sisanya — honest partial, bukan semua-atau-tidak-sama-sekali.
    await Promise.allSettled(PRECACHE.map((u) => c.add(u)));
  })().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;                    // non-GET: jaringan selalu
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;          // lintas origin: jangan sentuh
  if (url.pathname.startsWith('/api/')) return;        // API backend: SELALU jaringan
  if (url.pathname.endsWith('/sw.js')) return;         // SW sendiri: biarkan browser perbarui
  if (req.mode === 'navigate' || req.destination === 'document') {
    e.respondWith(networkFirst(req));
    return;
  }
  e.respondWith(staleWhileRevalidate(req));
});

async function networkFirst(req) {
  try {
    const fresh = await fetch(req);
    if (fresh && fresh.ok) {
      const c = await caches.open(CACHE);
      c.put(req, fresh.clone()).catch(() => { /* cache adalah best-effort */ });
    }
    return fresh;
  } catch (offline) {
    const hit = await caches.match(req, { ignoreSearch: true }) || await caches.match('./index.html');
    if (hit) return hit;
    return new Response('Juragan Indonesia: app shell belum tersedia offline.', {
      status: 503, headers: { 'content-type': 'text/plain; charset=utf-8' },
    });
  }
}

async function staleWhileRevalidate(req) {
  const c = await caches.open(CACHE);
  const hit = await c.match(req, { ignoreSearch: true });
  const refresh = fetch(req).then((fresh) => {
    if (fresh && fresh.ok) c.put(req, fresh.clone()).catch(() => { /* best-effort */ });
    return fresh;
  }).catch(() => null);
  if (hit) { void refresh; return hit; }               // layan cache, segarkan belakang
  const fresh = await refresh;                         // miss: tunggu jaringan
  if (fresh) return fresh;
  return new Response('offline', { status: 503 });
}
