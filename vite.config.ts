// Pipeline Vite untuk aplikasi v3 (fase 2: renderer dunia PixiJS).
// Berdampingan dengan build legacy: output ke dist-v3/ (BUKAN dist/),
// dist/index.html tetap milik tools/build.py sampai paritas penuh.
// publicDir = atlas hasil tools/build_atlas.py (dibangun ulang tiap
// `npm run dev`/`build:vite` — sprite yang sama dengan pack legacy).
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  root: 'src/app',
  base: './',
  publicDir: resolve(__dirname, 'build/atlas-v3'),
  build: {
    outDir: '../../dist-v3',
    emptyOutDir: true,
    target: 'es2020',
  },
  server: { port: 5173 },
});
