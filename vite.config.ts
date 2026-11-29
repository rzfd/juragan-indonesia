// Pipeline Vite untuk aplikasi v3 (fase berikutnya: React/PixiJS).
// Berdampingan dengan build legacy: output ke dist-v3/ (BUKAN dist/),
// dist/index.html tetap milik tools/build.py sampai paritas penuh.
import { defineConfig } from 'vite';

export default defineConfig({
  root: 'src/app',
  base: './',
  build: {
    outDir: '../../dist-v3',
    emptyOutDir: true,
    target: 'es2020',
  },
  server: { port: 5173 },
});
