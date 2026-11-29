// Fondasi v3 — skema save & tipe state `S`.
// HARUS tetap kompatibel dengan save lama: `VER` 3, key localStorage
// `juragan-indonesia-v3` ( + ':<accountId>' bila login). Jangan ubah
// nama/semantik field tanpa jalur migrasi di runtime game (migrate()).
// Pembanding otoritatif: newGame()/migrate()/mkStaff()/addBiz()/newDay()/bs()
// di src/game.js — tipe di bawah mendeskripsikan bentuk yang dihasilkan fungsi itu.

export const SAVE_VERSION = 3 as const;
export const SAVE_KEY_BASE = 'juragan-indonesia-v3';
/** Key save untuk akun: `${SAVE_KEY_BASE}:${account.id}`. */
export const accountSaveKey = (accountId: string): string => `${SAVE_KEY_BASE}:${accountId}`;

/* ---------- ID kunci katalog ---------- */
export type RegionId = 'jabar' | 'jateng' | 'jatim' | 'bali' | 'sumatera';
export type BizId =
  | 'resto' | 'kopi' | 'mini' | 'karaoke' | 'ternak' | 'pabrik'
  | 'kios' | 'warung' | 'sapi' | 'gerobak' | 'bianglala';
export type CityId =
  | 'sukamaju' | 'gladong' | 'bogor' | 'bandung' | 'cirebon' | 'tegal'
  | 'purwokerto' | 'semarang' | 'solo' | 'madiun' | 'kediri' | 'surabaya'
  | 'malang' | 'singaraja' | 'denpasar' | 'medan' | 'pekanbaru' | 'padang'
  | 'palembang';
export type RoleId = 'Koki' | 'Pelayan' | 'Kasir' | 'Operator' | 'Peternak' | 'Manajer';
export type Category = 'Kuliner' | 'Retail' | 'Hiburan' | 'Produksi';
/** Kategori dengan kurva permintaan per jam (CURVE). Produksi tidak punya kurva. */
export type DemandCategory = Exclude<Category, 'Produksi'>;
export type BizKind = 'shop' | 'ternak' | 'pabrik' | 'farm';

/* ---------- Definisi katalog (nilai di src/ts/data.ts) ---------- */
export interface BizTypeDef {
  n: string;              // nama panjang
  sh: string;             // nama pendek (bizName)
  cat: Category;
  kind: BizKind;
  cost: number;           // harga bangun awal (dikali CITY.rent)
  hours: [number, number]; // jam operasional standar [buka, tutup]
  slots: number;          // slot karyawan
  roles: RoleId[];        // peran yang cocok (bonus efisiensi)
  opex: number;           // biaya operasional per hari (dikali lvl^0.7 & rent)
  base?: number;          // permintaan dasar (shop)
  cap?: number;           // kapasitas pelayanan per jam (shop)
  ref?: number;           // harga referensi per unit (shop)
  unit?: string;          // satuan (shop)
  cogs?: number;          // biaya bahan sebagai fraksi omzet (shop)
}

export interface MenuItemDef {
  id: string; n: string;
  d: number;             // pengali permintaan
  p: number;             // pengali harga
  c: number;              // biaya buka item (capex); 0 = bawaan
  req?: number;           // butuh riset Pengembangan Menu Lv req (maks 3)
}

export interface RegionDef { n: string; lv: number; bb: [number, number, number, number] }
export interface CityDef {
  n: string; r: RegionId; x: number; y: number;
  beli: number;           // daya beli (pengali permintaan)
  komp: number;           // kompetisi dasar (1..5)
  rent: number;           // pengali biaya/rent
}

/* ---------- Entitas state `S` ---------- */
export interface Staff {
  id: string; name: string; g: 'm' | 'f'; role: RoleId; lvl: number;
  spd: number; qual: number; svc: number; // 0..100
  stam: number;           // stamina 0..100
  sal: number;              // gaji harian
  biz: string | null;     // id bisnis penugasan
  sk: number; hc: number; hs: number; // indeks sprite (kulit/rambut/baju)
}

export interface BizTile { i: number; j: number }

export interface Biz {
  id: string; type: BizId; city: CityId; lvl: number;
  price: number;          // pengali harga jual (0.5..2 via slider)
  rep: number;            // reputasi 5..100
  stock: number; target: number; // porsi (khusus resto)
  hours: [number, number]; // jadwal operasional efektif
  promo: number;          // sisa jam promosi
  menu: string[];          // id item menu yang dibuka
  recipe: 'auto' | 'ag' | 'ng'; // resep pabrik
  paused: boolean; auto: boolean; short: boolean;
  inv: number;              // total investasi (jual = 50%)
  no: number;              // nomor cabang dalam kota
  tile: BizTile | null;   // petak kota isometrik
  flip?: boolean;          // arah hadap (mode rotasi)
  cur?: 'ag' | 'ng';      // resep pabrik yang terakhir dipakai
}

export interface Vehicle { id: string; type: 'motor' | 'pickup' | 'truk'; cond: number }
/** Tipe kendaraan armada (kunci katalog V game.js 29). */
export type VehicleId = Vehicle['type'];
export interface Asset {
  id: string; type: 'kos' | 'gudang' | 'lahan' | 'goreng' | 'inkubator' | 'freezer';
  lvl: number; city: CityId; inv: number; occ?: number; ha?: number;
  tile?: BizTile | null;  // petak kota isometrik (diisi ensureTiles() untuk kos/gudang/lahan)
  flip?: boolean;         // arah hadap (mode rotasi v2.js 215 — opsional, muncul setelah rotasi)
}
export interface ActiveResearch { id: string; left: number; tot: number }
export interface EconState { daging: number; bumbu: number; beli: number; infl: number }
export interface EconHistoryEntry { d: number; daging: number; bumbu: number; beli: number; infl: number }
export interface FxEntry { k: string; n: string; left: number }
export interface NewsItem { d: number; h: number; t: string; k?: 'good' | 'bad' | 'or' | ''; r?: number }
export interface DayStats {
  rev: number; cost: number; cust: number; lost: number; cap: number;
  made: number; out: number; sup: number; ag?: number; ng?: number;
}
export interface DayLog {
  day: number; inc: number; exp: number; capex: number; cust: number;
  cat: Record<string, number>; ecat: Record<string, number>;
  biz: Record<string, DayStats>;
  moved: number; train: number; promo: number; serv: number;
  claimed: Record<string, number>;
}
export interface Settings {
  toast: boolean; autoBumbu: boolean; sellSurplus: boolean; reserve: number;
  mute: boolean; vol: { amb: number; mus: number; sfx: number };
}
export interface TutorialState { step: number; skip?: boolean }
export interface Franchise { id: string; city: CityId; day: number; base: number; last?: number }
export interface Rival { n: string; lv: number; w: number }

/** `S` utuh di memori, setelah migrate() menormalkan field lama. */
export interface SaveState {
  v: number; uid: number;           // versi schema + penghitung id (nid)
  day: number; hour: number;
  lvl: number; xp: number;
  cash: number; gems: number; energy: number; rp: number;
  speed: number; run: boolean;
  name: string;
  biz: Biz[]; staff: Staff[]; cands: Staff[];
  inv: { daging: number; bumbu: number; ag: number };
  fleet: Vehicle[]; assets: Asset[]; debt: number;
  res: Record<string, number>;       // level riset (ops, auto, eff, rantai, mkt, menu, fr)
  active: ActiveResearch | null;
  econ: EconState; eh: EconHistoryEntry[];
  fx: FxEntry[]; komp: Record<string, number>; routeOpt: number;
  news: NewsItem[]; claimed: Record<string, number>;
  cnt: { cust: number };
  hist: DayLog[]; today: DayLog | null;
  total: { inc: number; exp: number; capex: number };
  fr: Franchise[]; rivals: Rival[];
  set: Settings;
  saved: { d: number; h: number } | null;
  seed: number; wseed: number;         // RNG LCG simulasi & cuaca
  tut: TutorialState;
  lastTs: number;                       // timestamp simpan terakhir (offline)
  localAt?: number; cloudAt?: number;
}

/**
 * Bentuk `S` di localStorage/cloud: field yang dikenormalkan `migrate()`
 * (`set`, `tut`, `seed`, `wseed`, `speed`, dan sub-field `set.vol`/`set.mute`)
 * boleh absen atau parsial — save lama harus tetap termuat.
 */
export type SaveStateOnDisk = Omit<SaveState, 'set' | 'tut' | 'seed' | 'wseed' | 'speed'> & {
  set?: Partial<Settings>;
  tut?: TutorialState;
  seed?: number;
  wseed?: number;
  speed?: number;
};
