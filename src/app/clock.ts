// Fase 4 — jam dunia v3: hari/jam game maju lewat delta-time dari SATU
// ticker animasi (bukan timer terpisah) supaya jeda tab tidak melompatkan
// waktu. Kadens identik konvensi legacy loop() (game.js baris 880) dan
// label pengaturannya (vSet: "Kecepatan waktu (1 jam game per detik)"):
// pada 1x, satu jam game per detik nyata; 2x/4x mengalikan; 0x = jeda.
// Jam bersifat diskrit (hanya maju satu jam penuh saat akumulator ≥1)
// agar permintaan (CURVE per jam), cuaca (window rs..re) dan tint kota
// selalu dievaluasi pada jam bulat — sama seperti simHour() legacy.
// Jam game menyandung ekonomi riil (kas/pendapatan) di fase 5; fase 4
// menggerakkan dunia (cuaca/pencahayaan/permintaan aktor) secara jujur.

export interface WorldClock {
  readonly day: number;
  readonly hour: number;
  /** Kecepatan aktif (1/2/4); 0 dipakai internal saat jeda. */
  readonly speed: number;
  readonly paused: boolean;
  /** Majukan dt detik nyata. Return 'day' | 'hour' | null (null = diam). */
  tick(dt: number): 'day' | 'hour' | null;
  /** Set kecepatan 1/2/4 (otomatis jalankan) atau 0 (jeda). */
  setSpeed(v: 0 | 1 | 2 | 4): void;
  /** Jeda/jalankan (tombol pause) — ingat kecepatan terakhir. */
  togglePause(): void;
  /** Geser jam (hook uji/debug) — reset akumulator, hari tidak berubah. */
  setHour(h: number): void;
  /** Gesar hari (hook uji/debug) — jam & akumulator tidak berubah. */
  setDay(d: number): void;
}

export function createClock(day0: number, hour0: number, speed0: 1 | 2 | 4 = 1): WorldClock {
  let day = day0, hour = hour0, acc = 0, speed: number = speed0, paused = false;

  const api: WorldClock = {
    get day() { return day; },
    get hour() { return hour; },
    get speed() { return speed; },
    get paused() { return paused; },
    tick(dt) {
      if (paused || speed <= 0) return null;
      acc += dt * speed;
      let ev: 'day' | 'hour' | null = null;
      // jepit agar jeda tab panjang tidak melompatkan hari berganda tak terkendali
      while (acc >= 1) {
        acc -= 1;
        hour++;
        ev = 'hour';
        if (hour >= 24) { hour = 0; day++; ev = 'day'; }
      }
      return ev;
    },
    setSpeed(v) {
      if (v === 0) { paused = true; return; }
      speed = v;
      paused = false;
    },
    togglePause() { paused = !paused; },
    setHour(h) { hour = ((Math.round(h) % 24) + 24) % 24; acc = 0; },
    setDay(d) { day = Math.max(0, Math.round(d)); },
  };
  return api;
}
