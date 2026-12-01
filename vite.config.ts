// Pipeline Vite untuk aplikasi v3 (fase 2: renderer dunia PixiJS).
// Berdampingan dengan build legacy: output ke dist-v3/ (BUKAN dist/),
// dist/index.html tetap milik tools/build.py sampai paritas penuh.
// publicDir = atlas hasil tools/build_atlas.py (dibangun ulang tiap
// `npm run dev`/`build:vite` — sprite yang sama dengan pack legacy).
import { existsSync } from 'node:fs';
import { promises as fsp } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

/** FASE 8 SUBSISTEM 3 — PWA: salin statis app shell ke dist-v3.
 *  - src/app/pwa/ (sw.js + manifest.webmanifest, source ter-commit,
 *    vanilla tanpa build step) → akar dist-v3;
 *  - build/pwa-icons/ (hasil tools/build_pwa.py — ikon dari sprite
 *    asli game) → dist-v3/icons/ (dipakai manifest + favicon).
 *  Build-only (apply 'build'): dev TIDAK mendaftarkan service worker
 *  (main.ts hanya saat import.meta.env.PROD) — cache basi tidak pernah
 *  mengganggu pengembangan; jalan produksi = `npm run build:vite`.
 *  Ikon hilang (build_pwa.py belum dijalankan) → galat jelas, bukan
 *  dist-v3 setengah jadi yang diam-diam "lulus". */
function pwaStatic(): Plugin {
  const dist = resolve(__dirname, 'dist-v3');
  const pwaDir = resolve(__dirname, 'src/app/pwa');
  const iconDir = resolve(__dirname, 'build/pwa-icons');
  return {
    name: 'pwa-static',
    apply: 'build',
    async closeBundle() {
      if (!existsSync(resolve(iconDir, 'icon-192.png'))) {
        throw new Error('build/pwa-icons belum ada — jalankan: python3 tools/build_pwa.py (otomatis via npm run build:vite)');
      }
      await fsp.cp(pwaDir, dist, { recursive: true });
      await fsp.cp(iconDir, resolve(dist, 'icons'), { recursive: true });
      console.log('pwa-static: sw.js + manifest.webmanifest + icons/ -> dist-v3');
    },
  };
}

export default defineConfig({
  root: 'src/app',
  base: './',
  publicDir: resolve(__dirname, 'build/atlas-v3'),
  plugins: [pwaStatic()],
  build: {
    outDir: '../../dist-v3',
    emptyOutDir: true,
    target: 'es2020',
  },
  server: { port: 5173 },
});
