// Entry Vite fase 1: bukti pipeline hidup — muat katalog dari src/ts,
// jalankan validasi invarian, tampilkan ringkasan. Belum game (fase 2+).
import { CITY, CURVE, MENU, REG, SAVE_KEY_BASE, SAVE_VERSION, T, validateCatalog } from '../ts/index';

const report = document.getElementById('report');
if (!report) throw new Error('#report tidak ditemukan');
const errs = validateCatalog();
const rows: [string, string][] = [
  ['Versi save', `v${SAVE_VERSION} · localStorage "${SAVE_KEY_BASE}"`],
  ['Tipe bisnis (T)', String(Object.keys(T).length)],
  ['Kurva permintaan (CURVE)', `${Object.keys(CURVE).length} kategori × 24 jam`],
  ['Menu/layanan (MENU)', `${Object.keys(MENU).length} bisnis shop`],
  ['Wilayah (REG)', String(Object.keys(REG).length)],
  ['Kota (CITY)', String(Object.keys(CITY).length)],
  ['Validasi katalog', errs.length === 0 ? 'SEHAT' : `${errs.length} pelanggaran`],
];
report.innerHTML =
  rows.map(([k, v]) => `<div class="row"><span>${k}</span><b>${v}</b></div>`).join('') +
  (errs.length === 0
    ? '<div class="row"><span>Status</span><b class="ok">Fondasi v3 siap</b></div>'
    : errs.slice(0, 10).map(e => `<div class="row"><span class="bad">${e}</span></div>`).join(''));
