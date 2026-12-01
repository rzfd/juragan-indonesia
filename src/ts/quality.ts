// Fase 8 — monitor kualitas adaptif MURNI (tanpa DOM/Pixi): keputusan
// level kualitas dari frame-time NYATA yang diberi makan lapisan
// aplikasi (ticker main.ts, satu frame = satu feed).
//
// Prinsip (spec §Performance and QA "adaptive low-end quality" +
// §Architecture "adaptive quality"; ROADMAP fase 8):
// - MURNI & DETERMINISTIK: seluruh keputusan = fungsi urutan feed() —
//   diuji node dengan rangkaian sintetis (tests/quality.test.js Q1–Q7);
//   tidak ada timer nyata/Date.now di sini.
// - ANGGARAN WAKTU, BUKAN ANGKA KARANGAN: level diturunkan dari rata-rata
//   frame terhadap anggaran 60/30 fps (16,7/33,3 ms) — ambang eksplisit
//   Q_SLOW1_MS=40 (≈25 fps) dan Q_SLOW0_MS=66 (≈15 fps), dipublikasikan
//   sebagai konstanta. Kalibrasi perangkat nyata tetap jujur tercatat di
//   docs/PERFORMANCE-REPORT.md (headless hanya membuktikan MEKANISMENYA,
//   bukan angka perangkat — KNOWN-ISSUES #28).
// - HISTERESIS: turun hanya setelah kondisi bertahan Q_SUSTAIN_DOWN_MS,
//   naik satu level per Q_SUSTAIN_UP_MS — tidak flap per frame.
// - PENERAPAN (lapisan aplikasi, main.ts): level → skala densitas AMBIENT
//   dunia (ActorSys.q — traffic/resident SAJA; pelanggan/kurir adalah
//   representasi sim dan TIDAK pernah disembunyikan). Di bawah otomasi
//   uji (navigator.webdriver) monitor tetap MENGUKUR + melapor lewat hook
//   __W3.perf() tetapi TIDAK menerapkan otomatis — lingkungan uji tetap
//   deterministik (penyimpangan terdokumentasi, bukan tipuan).
// Modul ini TIDAK masuk ts-bundle legacy (dijaga tests/quality.test.js E1).

/** Jumlah level kualitas: 0 = rendah, 1 = sedang, 2 = penuh. */
export const Q_LEVELS = 3;

/** Skala densitas AMBIENT per level (index = level): spawn traffic/
 *  resident dikalikan 1/faktor — pelanggan & kurir tidak tersentuh. */
export const Q_DENSITY = [0.3, 0.6, 1] as const;

/** Rata-rata frame > nilai ini (ms) → target level 1 (≈25 fps). */
export const Q_SLOW1_MS = 40;
/** Rata-rata frame > nilai ini (ms) → target level 0 (≈15 fps). */
export const Q_SLOW0_MS = 66;
/** Kondisi harus bertahan sekian ini (ms) sebelum level turun. */
export const Q_SUSTAIN_DOWN_MS = 3000;
/** Kondisi sehat harus bertahan sekian ini (ms) sebelum naik satu level. */
export const Q_SUSTAIN_UP_MS = 6000;
/** Ukuran ring sampel frame (frame terakhir untuk rata-rata berjalan). */
export const Q_WINDOW = 64;
/** Frame yang lebih lama dari ini (tab kembali dari sembunyi dsb.) dijepit
 *  supaya satu lonjakan tidak langsung memutus level (ticker legacy juga
 *  menjepit dt 100 ms untuk sim — nilai ini lebih longgar untuk ukuran). */
export const Q_CLAMP_MS = 250;

export interface QualityMonitor {
  /** Satu frame dengan durasi ms (deltaMS nyata ticker). */
  feed(ms: number): void;
  /** Rata-rata berjalan ring (ms). */
  avg(): number;
  /** Level keputusan monitor 0..2 (murni dari urutan feed). */
  level(): number;
  /** Ring sampel terakhir (ms, dibulatkan 0,1 — untuk hook uji/laporan). */
  snapshot(): number[];
  /** Berapa kali transisi level sudah terjadi (diagnostik). */
  transitions(): number;
}

/** Target level dari rata-rata frame — murni, tanpa keadaan. */
export function qTargetOf(avgMs: number): number {
  if (avgMs > Q_SLOW0_MS) return 0;
  if (avgMs > Q_SLOW1_MS) return 1;
  return 2;
}

/**
 * Monitor kualitas: ring frame-time → keputusan level dengan histeresis.
 * Semua keadaan dari urutan feed() saja — deterministik penuh (diuji Q6).
 */
export function createQualityMonitor(): QualityMonitor {
  const ring: number[] = [];
  let sum = 0;
  let lvl = 2;
  let downAcc = 0;      // akumulator "kondisi lambat bertahan"
  let upAcc = 0;        // akumulator "kondisi sehat bertahan"
  let transitions = 0;

  return {
    feed(ms) {
      const m = Math.max(0, Math.min(Q_CLAMP_MS, ms));
      ring.push(m);
      sum += m;
      if (ring.length > Q_WINDOW) sum -= ring.shift() as number;
      const avg = sum / ring.length;
      const target = qTargetOf(avg);
      if (target < lvl) { downAcc += m; upAcc = 0; }
      else if (target > lvl) { upAcc += m; downAcc = 0; }
      else { downAcc = 0; upAcc = 0; }
      // turun: langsung ke target (kelewat lambat = turun setingkat
      // berikutnya juga boleh — keputusan satu kali per kondisi bertahan)
      if (target < lvl && downAcc >= Q_SUSTAIN_DOWN_MS) {
        lvl = target;
        downAcc = 0;
        transitions++;
      } else if (target > lvl && upAcc >= Q_SUSTAIN_UP_MS) {
        lvl += 1;      // naik SATU level per ketahanan (gradual)
        upAcc = 0;
        transitions++;
      }
    },
    avg() { return ring.length ? sum / ring.length : 0; },
    level() { return lvl; },
    snapshot() { return ring.slice(-Q_WINDOW).map(x => Math.round(x * 10) / 10); },
    transitions() { return transitions; },
  };
}
