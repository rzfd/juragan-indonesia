// Rakit modul TypeScript (src/ts) -> build/ts-bundle.js (IIFE global `JDATA`)
// untuk disisipkan tools/build.py ke dist/index.html pada penanda /*@@DATA@@*/.
// Jalankan: node tools/build_ts.mjs  (bagian dari `npm run build`).
// Modul yang sama juga dipakai pipeline Vite (fase berikutnya) — satu sumber.
import { build } from 'esbuild';

await build({
  entryPoints: ['src/ts/index.ts'],
  bundle: true,
  format: 'iife',
  globalName: 'JDATA',
  target: 'es2020',
  charset: 'utf8',
  outfile: 'build/ts-bundle.js',
  logLevel: 'info',
});
console.log('build/ts-bundle.js siap (IIFE global JDATA)');
