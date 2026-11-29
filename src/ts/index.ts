// Fondasi v3 — titik masuk modul TypeScript.
// Dua jalur konsumsi:
// 1) build legacy: tools/build_ts.mjs (esbuild) merakit file ini jadi
//    build/ts-bundle.js (IIFE global `JDATA`), disisipkan tools/build.py
//    ke dist/index.html di penanda /*@@DATA@@*/.
// 2) pipeline Vite (fase berikutnya): src/app/main.ts mengimpor dari sini.
import type { BizId, CityId, DemandCategory, RegionId } from './types';
import { CITY, CURVE, MENU, REG, T } from './data';
export * from './types';
export * from './data';

/** Batas riset Pengembangan Menu (RES.menu.max di src/game.js). */
const MENU_RESEARCH_MAX = 3;

/**
 * Validasi invarian katalog. Mengembalikan daftar pelanggaran (kosong = sehat).
 * Dipakai entry Vite (src/app/main.ts) sebagai bukti pipeline hidup;
 * jalur legacy tidak membayarnya (diuji lewat tests/save.test.js +
 * angka balancing yang harus tetap identik).
 */
export function validateCatalog(): string[] {
  const errs: string[] = [];
  const push = (m: string) => errs.push(m);

  const bizIds = Object.keys(T) as BizId[];
  if (bizIds.length !== 11) push('T harus 11 tipe bisnis, dapat ' + bizIds.length);
  for (const id of bizIds) {
    const t = T[id];
    if (!(t.cost > 0)) push('T[' + id + '].cost harus > 0');
    if (!(t.slots >= 1)) push('T[' + id + '].slots harus >= 1');
    if (!(t.opex > 0)) push('T[' + id + '].opex harus > 0');
    if (!(t.hours[0] >= 0 && t.hours[1] > t.hours[0] && t.hours[1] <= 24)) push('T[' + id + '].hours tidak valid: [' + t.hours.join(',') + ']');
    if (t.roles.length < 1) push('T[' + id + '].roles kosong');
    if (t.kind === 'shop' && (t.base === undefined || t.cap === undefined || t.ref === undefined || !t.unit)) push('T[' + id + '] shop tanpa base/cap/ref/unit');
  }

  for (const cat of Object.keys(CURVE) as DemandCategory[]) {
    const a = CURVE[cat];
    if (a.length !== 24) push('CURVE[' + cat + '] harus 24 slot, dapat ' + a.length);
    else if (a.some(w => !(w >= 0))) push('CURVE[' + cat + '] punya bobot negatif');
  }

  for (const id of Object.keys(MENU) as BizId[]) {
    const t = T[id];
    const items = MENU[id];
    if (!t || t.kind !== 'shop') { push('MENU[' + id + '] bukan bisnis shop'); continue; }
    if (!items || items.length === 0) { push('MENU[' + id + '] kosong'); continue; }
    if (items[0].c !== 0) push('MENU[' + id + '][0] harus item bawaan (c: 0)');
    const ids = new Set<string>();
    for (const m of items) {
      if (ids.has(m.id)) push('MENU[' + id + '] id duplikat: ' + m.id);
      ids.add(m.id);
      if (m.c < 0) push('MENU[' + id + '] ' + m.id + ' biaya negatif');
      if (m.req !== undefined && (m.req < 1 || m.req > MENU_RESEARCH_MAX)) push('MENU[' + id + '] ' + m.id + ' req riset di luar 1..' + MENU_RESEARCH_MAX);
      if (!(m.d > 0 && m.p > 0)) push('MENU[' + id + '] ' + m.id + ' pengali d/p harus > 0');
    }
  }

  const regIds = Object.keys(REG) as RegionId[];
  if (regIds.length !== 5) push('REG harus 5 wilayah, dapat ' + regIds.length);
  let prevLv = 0;
  for (const id of regIds) {
    const r = REG[id];
    if (r.lv < prevLv) push('REG[' + id + '].lv tidak menaik (' + r.lv + ' setelah ' + prevLv + ')');
    prevLv = r.lv;
    if (r.bb.length !== 4) push('REG[' + id + '].bb harus [x1,y1,x2,y2]');
  }

  const cityIds = Object.keys(CITY) as CityId[];
  if (cityIds.length !== 19) push('CITY harus 19 kota, dapat ' + cityIds.length);
  for (const id of cityIds) {
    const c = CITY[id];
    if (!REG[c.r]) push('CITY[' + id + '] merujuk wilayah tidak ada: ' + c.r);
    if (!(c.beli >= 1 && c.beli <= 5)) push('CITY[' + id + '].beli di luar 1..5');
    if (!(c.komp >= 1 && c.komp <= 5)) push('CITY[' + id + '].komp di luar 1..5');
    if (!(c.rent > 0)) push('CITY[' + id + '].rent harus > 0');
  }

  return errs;
}
