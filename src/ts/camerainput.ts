// Fase 8 subsistem 2 — logika MURNI input kamera (spec §Camera and
// world: "Drag, pointer-centered wheel zoom, WASD/arrows, double-click
// focus, reset, inertia, bounds; touch drag/pinch/tap/double tap").
// Dua bagian yang bisa diuji deterministik TANPA DOM/Pixi dipisah ke
// sini supaya rantai node tetap menguji perilakunya:
// - WASD/panah → vektor arah + langkah geser per frame (kecepatan
//   terpublikasi, bukan angka karangan — jarak dunia/detik);
// - deteksi klik-ganda / ketuk-ganda = dua klik DALAM jendela waktu
//   DAN radius layar (padanan dblclick native, tapi berlaku seragam
//   untuk mouse maupun sentuh lewat event 'clicked' pixi-viewport).
// Lapisan aplikasi (src/app/world/camera.ts) memakai ini di atas
// plugin pixi-viewport drag/pinch/decelerate. TIDAK diimpor entry
// legacy src/ts/index.ts (dijaga tests/camerainput.test.js E1).

/** Kecepatan geser kamera dari tombol: px dunia per detik @ zoom 1.
 *  Padanan seret mouse ≈ kecepatan gerak pointer; konstanta
 *  terpublikasi, bukan hasil kalibrasi perangkat. */
export const KEY_PAN_SPEED = 420;

/** Jendela waktu klik-ganda (ms) — konvensi umum UI (dblclick browser
 *  bawaan juga ±350–500 ms). */
export const DBL_MS = 350;

/** Radius layar (px) agar klik kedua dianggap klik-ganda atas titik
 *  yang sama — cukup longgar untuk ketukan jari. */
export const DBL_DIST = 26;

/** Kunci WASD + panah yang dikenali (huruf kecil ev.key). */
export interface KeyState {
  w?: boolean; a?: boolean; s?: boolean; d?: boolean;
  up?: boolean; left?: boolean; down?: boolean; right?: boolean;
}

/** Peta ev.key (lowercase) → field KeyState. */
export const KEY_OF: Record<string, keyof KeyState> = {
  w: 'w', a: 'a', s: 's', d: 'd',
  arrowup: 'up', arrowleft: 'left', arrowdown: 'down', arrowright: 'right',
};

/** Vektor arah dari tombol yang ditahan (y negatif = utara/kamera naik).
 *  WASD dan panah setara; kombinasi diagonal dinormalisasi maksimum 1
 *  per sumbu (w+s saling meniadakan, bukan menambah). */
export function keyVec(k: KeyState): { x: number; y: number } {
  let x = 0;
  let y = 0;
  if (k.w || k.up) y -= 1;
  if (k.s || k.down) y += 1;
  if (k.a || k.left) x -= 1;
  if (k.d || k.right) x += 1;
  return { x, y };
}

/** Pusat kamera baru setelah dt detik menahan tombol (dt detik, bukan
 *  frame): kamera bergerak konstan × dt — dt=0 → diam (moved=false,
 *  meski tombol ditekan). Clamp batas dunia tetap urusan plugin clamp
 *  pixi-viewport. */
export function keyPanStep(
  cx: number, cy: number, k: KeyState, dt: number,
): { x: number; y: number; moved: boolean } {
  const v = keyVec(k);
  const moved = dt > 0 && (v.x !== 0 || v.y !== 0);
  return { x: cx + v.x * KEY_PAN_SPEED * dt, y: cy + v.y * KEY_PAN_SPEED * dt, moved };
}

/** Tanda ketukan terakhir (waktu + posisi LAYAR). */
export interface TapMark { t: number; x: number; y: number }

/**
 * Uji klik kedua: klik-ganda bila (a) ada tanda sebelumnya, (b) jarak
 * waktu ≤ win, (c) jarak layar ≤ DBL_DIST. Tanda SELALU diganti yang
 * baru (klik ketiga = pasangan baru dari klik kedua, seperti dblclick
 * browser: 1+2 ganda, 2+3 ganda lagi).
 * Pemanggil menyuntik `now` (performance.now) supaya murni-testabel.
 * `win` opsional (default DBL_MS) = satu-satunya tuas penyimpangan:
 * LINGKUNGAN UJI headless terbukti tersendat 400–1000 ms per macro-task
 * (dblclick Playwright NYATA menghasilkan jarak 508–795 ms — diukur),
 * sehingga pasangan < 350 ms tidak bisa direproduksi dari input nyata;
 * wiring browser diuji dengan jendela yang diperlebar via tuas ini
 * (`__W3.debug.setDblMs`), KONSTANTA produksi 350 ms tetap diuji node
 * (tests/camerainput.test.js K1/D2). Pemain nyata memakai default.
 */
export function dblTapHit(
  mark: TapMark | null, now: number, x: number, y: number, win: number = DBL_MS,
): { dbl: boolean; mark: TapMark } {
  const next: TapMark = { t: now, x, y };
  const dbl = !!mark
    && now - mark.t <= win
    && Math.hypot(x - mark.x, y - mark.y) <= DBL_DIST;
  return { dbl, mark: next };
}
