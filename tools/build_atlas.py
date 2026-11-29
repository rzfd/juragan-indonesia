"""Rakit atlas tekstur PixiJS (fase 2) dari sprite yang SAMA dengan
tools/build_assets.py — crop bbox + resize lebar yang identik (tanpa upscale),
lalu disusun jadi SATU tekstur build/atlas-v3/atlas.png + atlas.json
(format spritesheet Pixi v8). Jalankan: python3 tools/build_atlas.py
Output disalin Vite lewat publicDir (lihat vite.config.ts) ke dist-v3/.
"""
from PIL import Image
import json, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SP = os.path.join(ROOT, 'assets/sprites/')
PX = os.path.join(ROOT, 'assets/raw/patch_v02/')
PK = os.path.join(ROOT, 'assets/raw/pack/')
OUT = os.path.join(ROOT, 'build/atlas-v3/')

def fit(im, w):
    """Identik dengan tools/build_assets.py: crop ke bbox, kecilkan ke lebar maks.
    Tidak pernah upscale (klaim HD palsu dilarang spec)."""
    im = im.crop(im.getbbox())
    return im.resize((w, round(im.height * w / im.width)), Image.LANCZOS) if im.width > w else im

L = lambda p: Image.open(p).convert('RGBA')

# Kunci & sumber = peta `spr` build_assets.py + render HD (ternak/kopi/warung).
spr = {'resto': 'restoran', 'mini': 'minimarket', 'karaoke': 'arcade', 'sapi': 'peternakan',
       'pabrik': 'pabrik', 'gudang': 'gudang', 'kos': 'hotel', 'lahan': 'pertanian',
       'gerobak': 'gerobak', 'bianglala': 'bianglala', 'kios': 'kios',
       'truck': 'truk', 'angkot': 'angkot', 'motor': 'motor',
       'koki': 'koki', 'bos': 'bos', 'staf': 'staf', 'opbiru': 'opbiru',
       'ophijau': 'ophijau', 'petani': 'petani', 'kurir': 'kurir',
       'pohon1': 'pohon1', 'pohon2': 'pohon2', 'pohon3': 'pohon3',
       'kelapa': 'kelapa', 'lampu': 'lampu', 'payung': 'payung'}
imgs = {}
for k, n in spr.items():
    imgs[k] = fit(L(SP + n + '.png'), 140 if k in ('pohon1', 'pohon2', 'pohon3', 'kelapa', 'lampu', 'payung') else 300)
imgs['ternak'] = fit(L(PX + 'buildings/peternakan_ayam_hd.png'), 420)
imgs['kopi'] = fit(L(PK + 'individual_hd/warung_varian_01_original.png'), 420)
imgs['warung'] = fit(L(PK + 'individual_hd/warung_varian_02_original.png'), 420)

# Shelf packing: urut tinggi desc, baris setinggi sprite tertinggi + padding.
PAD = 2
TARGET_W = 1024
order = sorted(imgs.items(), key=lambda kv: -kv[1].height)
x = y = row_h = 0
frames = {}
for k, im in order:
    if x + im.width + PAD > TARGET_W:
        y += row_h + PAD; x = row_h = 0
    frames[k] = (x, y, im.width, im.height)
    x += im.width + PAD
    row_h = max(row_h, im.height)
W, H = TARGET_W, y + row_h

atlas = Image.new('RGBA', (W, H), (0, 0, 0, 0))
for k, im in imgs.items():
    atlas.paste(im, frames[k][:2])

data = {'frames': {k: {'frame': {'x': f[0], 'y': f[1], 'w': f[2], 'h': f[3]},
                       'rotated': False, 'trimmed': False,
                       'spriteSourceSize': {'x': 0, 'y': 0, 'w': f[2], 'h': f[3]},
                       'sourceSize': {'w': f[2], 'h': f[3]}} for k, f in frames.items()},
        'meta': {'app': 'juragan tools/build_atlas.py', 'image': 'atlas.png',
                 'format': 'RGBA8888', 'size': {'w': W, 'h': H}, 'scale': '1'}}
os.makedirs(OUT, exist_ok=True)
atlas.save(OUT + 'atlas.png')
open(OUT + 'atlas.json', 'w').write(json.dumps(data, separators=(',', ':')))
print(f'atlas {W}x{H} · {len(frames)} frame · {os.path.getsize(OUT + "atlas.png") // 1024} KB')
