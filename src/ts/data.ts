// Fondasi v3 — data katalog game. NILAI HARUS IDENTIK dengan tabel yang
// dulu berada di src/game.js (pindahan fase 1). Regresi:
// tests/fixtures/catalog-v3.json disnapshot dari build pra-migrasi dan
// dibandingkan lewat-lewat di tests/save.test.js; angka balancing
// (tests/balance.test.js) juga harus tetap sama persis.
// Sumber nilai asli: commit 471abd0 src/game.js baris 15-71.

import type { BizId, BizTypeDef, CityId, CityDef, DemandCategory, MenuItemDef, RegionId, RegionDef } from './types';

/** 11 tipe bisnis (shop = pelayanan pelanggan; ternak/pabrik/farm = produksi). */
export const T: Record<BizId, BizTypeDef> = {
  resto: { n: 'Restoran Ayam Goreng', sh: 'Resto Ayam', cat: 'Kuliner', kind: 'shop', cost: 60e6, base: 22, cap: 14, ref: 22000, unit: 'porsi', hours: [10, 22], slots: 4, roles: ['Koki', 'Pelayan', 'Kasir'], opex: 350e3, cogs: 0 },
  kopi: { n: 'Warung Kopi', sh: 'Warung Kopi', cat: 'Kuliner', kind: 'shop', cost: 35e6, base: 20, cap: 10, ref: 18000, unit: 'gelas', hours: [7, 22], slots: 3, roles: ['Koki', 'Pelayan', 'Kasir'], opex: 200e3, cogs: .35 },
  mini: { n: 'Minimarket', sh: 'Minimarket', cat: 'Retail', kind: 'shop', cost: 80e6, base: 30, cap: 18, ref: 45000, unit: 'transaksi', hours: [7, 22], slots: 3, roles: ['Kasir', 'Pelayan'], opex: 500e3, cogs: .76 },
  karaoke: { n: 'Game Center', sh: 'Game Center', cat: 'Hiburan', kind: 'shop', cost: 120e6, base: 2.2, cap: 3, ref: 85000, unit: 'jam room', hours: [14, 24], slots: 3, roles: ['Pelayan', 'Kasir'], opex: 600e3, cogs: .2 },
  ternak: { n: 'Peternakan Ayam', sh: 'Peternakan Ayam', cat: 'Produksi', kind: 'ternak', cost: 70e6, hours: [5, 21], slots: 3, roles: ['Peternak', 'Operator'], opex: 300e3 },
  pabrik: { n: 'Pabrik Olahan', sh: 'Pabrik', cat: 'Produksi', kind: 'pabrik', cost: 150e6, hours: [6, 22], slots: 4, roles: ['Operator'], opex: 700e3 },
  kios: { n: 'Kios Kelontong', sh: 'Kios', cat: 'Retail', kind: 'shop', cost: 20e6, base: 14, cap: 8, ref: 25000, unit: 'transaksi', hours: [6, 22], slots: 1, roles: ['Kasir', 'Pelayan'], opex: 80e3, cogs: .72 },
  warung: { n: 'Warung Nasi', sh: 'Warung Nasi', cat: 'Kuliner', kind: 'shop', cost: 30e6, base: 18, cap: 9, ref: 15000, unit: 'porsi', hours: [6, 21], slots: 2, roles: ['Koki', 'Pelayan', 'Kasir'], opex: 150e3, cogs: .42 },
  sapi: { n: 'Peternakan Sapi', sh: 'Sapi Perah', cat: 'Produksi', kind: 'farm', cost: 110e6, hours: [5, 19], slots: 3, roles: ['Peternak', 'Operator'], opex: 400e3 },
  gerobak: { n: 'Gerobak Tahu Bulat', sh: 'Tahu Bulat', cat: 'Kuliner', kind: 'shop', cost: 12e6, base: 16, cap: 9, ref: 10000, unit: 'porsi', hours: [9, 21], slots: 1, roles: ['Koki', 'Kasir', 'Pelayan'], opex: 60e3, cogs: .4 },
  bianglala: { n: 'Bianglala', sh: 'Bianglala', cat: 'Hiburan', kind: 'shop', cost: 200e6, base: 22, cap: 28, ref: 25000, unit: 'tiket', hours: [15, 24], slots: 3, roles: ['Pelayan', 'Kasir', 'Operator'], opex: 900e3, cogs: .08 }
};

/** Kurva permintaan per jam (24 slot, indeks 0-23), per kategori shop. */
export const CURVE: Record<DemandCategory, number[]> = {
  Kuliner: [0, 0, 0, 0, 0, 0, 0, .12, .2, .18, .15, .35, .55, .45, .2, .15, .2, .35, .5, .5, .35, .2, .08, 0],
  Retail: [0, 0, 0, 0, 0, 0, 0, .18, .25, .25, .22, .25, .3, .28, .25, .25, .3, .4, .45, .42, .35, .25, .12, 0],
  Hiburan: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, .3, .3, .4, .5, .6, .9, 1, 1, .9, .7]
};

/** Item menu/layanan per bisnis shop (kunci pertama = bawaan, c: 0). */
export const MENU: Partial<Record<BizId, MenuItemDef[]>> = {
  resto: [{ id: 'ori', n: 'Ayam Goreng Original', d: 1, p: 1, c: 0 }, { id: 'geprek', n: 'Ayam Geprek Sambal', d: 1.08, p: 1, c: 3e6 }, { id: 'paket', n: 'Paket Nasi + Es Teh', d: 1.04, p: 1.12, c: 5e6 }, { id: 'madu', n: 'Ayam Bakar Madu', d: 1.1, p: 1.08, c: 8e6, req: 1 }, { id: 'keluarga', n: 'Paket Keluarga', d: 1.06, p: 1.15, c: 12e6, req: 2 }],
  kopi: [{ id: 'tubruk', n: 'Kopi Tubruk', d: 1, p: 1, c: 0 }, { id: 'susu', n: 'Es Kopi Susu Gula Aren', d: 1.12, p: 1, c: 3e6 }, { id: 'roti', n: 'Roti Bakar', d: 1.05, p: 1.08, c: 4e6 }, { id: 'manual', n: 'Manual Brew', d: 1.03, p: 1.15, c: 7e6, req: 2 }],
  mini: [{ id: 'sembako', n: 'Sembako', d: 1, p: 1, c: 0 }, { id: 'snack', n: 'Rak Snack dan Minuman', d: 1.08, p: 1, c: 6e6 }, { id: 'frozen', n: 'Freezer Frozen Food', d: 1.05, p: 1.06, c: 9e6 }, { id: 'tagihan', n: 'Pojok Bayar Tagihan', d: 1.1, p: 1, c: 12e6, req: 1 }],
  kios: [{ id: 'dasar', n: 'Kebutuhan Harian', d: 1, p: 1, c: 0 }, { id: 'pulsa', n: 'Pulsa dan Token', d: 1.1, p: 1, c: 2e6 }, { id: 'es', n: 'Kulkas Minuman', d: 1.06, p: 1.05, c: 3e6 }],
  warung: [{ id: 'nasi', n: 'Nasi Rames', d: 1, p: 1, c: 0 }, { id: 'soto', n: 'Soto Ayam', d: 1.08, p: 1.05, c: 3e6 }, { id: 'paket', n: 'Paket Makan Siang', d: 1.05, p: 1.12, c: 5e6, req: 1 }],
  gerobak: [{ id: 'ori', n: 'Tahu Bulat Original', d: 1, p: 1, c: 0 }, { id: 'pedas', n: 'Bumbu Balado', d: 1.08, p: 1, c: 1e6 }, { id: 'jumbo', n: 'Tahu Jumbo', d: 1, p: 1.15, c: 2e6 }],
  bianglala: [{ id: 'std', n: 'Tiket Reguler', d: 1, p: 1, c: 0 }, { id: 'malam', n: 'Lampu Malam', d: 1.12, p: 1, c: 15e6 }, { id: 'vip', n: 'Kabin VIP', d: 1, p: 1.2, c: 25e6, req: 2 }],
  karaoke: [{ id: 'std', n: 'Arcade Standar', d: 1, p: 1, c: 0 }, { id: 'vip', n: 'Rumah Hantu', d: 1.05, p: 1.25, c: 20e6 }, { id: 'snackbar', n: 'Snack Bar', d: 1.05, p: 1.05, c: 6e6 }, { id: 'ultah', n: 'Paket Ulang Tahun', d: 1.12, p: 1, c: 10e6, req: 2 }]
};

/** Wilayah + level pembuka. */
export const REG: Record<RegionId, RegionDef> = {
  jabar: { n: 'Jawa Barat', lv: 1, bb: [352, 325, 545, 420] },
  jateng: { n: 'Jawa Tengah', lv: 6, bb: [515, 325, 700, 425] },
  jatim: { n: 'Jawa Timur', lv: 12, bb: [680, 330, 885, 430] },
  bali: { n: 'Bali', lv: 30, bb: [860, 365, 955, 430] },
  sumatera: { n: 'Sumatera', lv: 40, bb: [25, 50, 365, 345] }
};

/** Kota + wilayah + posisi peta + daya beli/kompetisi/rent. */
export const CITY: Record<CityId, CityDef> = {
  sukamaju: { n: 'Kota Sukamaju', r: 'jabar', x: 388, y: 364, beli: 4, komp: 4, rent: 1.1 },
  gladong: { n: 'Kota Gladong', r: 'jabar', x: 440, y: 347, beli: 5, komp: 5, rent: 1.4 },
  bogor: { n: 'Kota Bogor', r: 'jabar', x: 414, y: 392, beli: 4, komp: 3, rent: 1.2 },
  bandung: { n: 'Kota Bandung', r: 'jabar', x: 468, y: 395, beli: 5, komp: 4, rent: 1.3 },
  cirebon: { n: 'Kota Cirebon', r: 'jabar', x: 508, y: 353, beli: 3, komp: 2, rent: .9 },
  tegal: { n: 'Kota Tegal', r: 'jateng', x: 548, y: 352, beli: 3, komp: 2, rent: .8 },
  purwokerto: { n: 'Purwokerto', r: 'jateng', x: 566, y: 388, beli: 2, komp: 1, rent: .7 },
  semarang: { n: 'Kota Semarang', r: 'jateng', x: 607, y: 347, beli: 4, komp: 3, rent: 1 },
  solo: { n: 'Kota Solo', r: 'jateng', x: 636, y: 392, beli: 3, komp: 3, rent: .9 },
  madiun: { n: 'Kota Madiun', r: 'jatim', x: 700, y: 378, beli: 2, komp: 1, rent: .7 },
  kediri: { n: 'Kota Kediri', r: 'jatim', x: 724, y: 400, beli: 3, komp: 2, rent: .8 },
  surabaya: { n: 'Kota Surabaya', r: 'jatim', x: 770, y: 356, beli: 5, komp: 5, rent: 1.3 },
  malang: { n: 'Kota Malang', r: 'jatim', x: 772, y: 405, beli: 4, komp: 3, rent: 1 },
  singaraja: { n: 'Singaraja', r: 'bali', x: 895, y: 384, beli: 3, komp: 2, rent: .9 },
  denpasar: { n: 'Kota Denpasar', r: 'bali', x: 910, y: 410, beli: 5, komp: 4, rent: 1.4 },
  medan: { n: 'Kota Medan', r: 'sumatera', x: 95, y: 100, beli: 4, komp: 4, rent: 1.1 },
  pekanbaru: { n: 'Pekanbaru', r: 'sumatera', x: 190, y: 170, beli: 3, komp: 2, rent: .85 },
  padang: { n: 'Kota Padang', r: 'sumatera', x: 140, y: 225, beli: 3, komp: 3, rent: .9 },
  palembang: { n: 'Palembang', r: 'sumatera', x: 285, y: 290, beli: 4, komp: 3, rent: 1 }
};
