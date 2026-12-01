#!/usr/bin/env python3
"""Fase 8 subsistem 3 — ikon PWA v3 dari sprite ASLI game (assets/sprites/
warung.png 220x186, sprite yang sama dengan atlas dunia v3). JUJUR:
- penskalaan NEAREST saat MEMBESAR (estetika pixel-art game apa adanya)
  dan LANCZOS saat MENGKECILKAN (keterbacaan favicon — penghalusan,
  BUKAN penambahan detail; tidak ada klaim "HD baru");
- latar warna palet resmi v3 (cream #F7F4EE / sage #8DA88A — spec
  §Product and visual direction);
- maskable = latar full-bleed sage + sprite zona-aman ~52%.

Output: build/pwa-icons/ (direktori artefak, seperti build/atlas-v3 —
di-copy ke dist-v3/icons oleh plugin vite `pwa-static`). Dijalankan
otomatis oleh `npm run build:vite` / `npm run dev`.
"""
from PIL import Image
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# Sejak 2026-12-02: ikon memakai render 3D warung (model yang sama dengan dunia v3,
# dirender besar oleh tools/blender/render_sprites.py --icon) bila berkasnya ada;
# kalau tidak, kembali ke sprite lama. Aturan skala jujur di bawah tetap berlaku.
SRC3D = os.path.join(ROOT, 'assets', 'sprites3d', 'icon', 'warung.png')
SRC = SRC3D if os.path.exists(SRC3D) else os.path.join(ROOT, 'assets', 'sprites', 'warung.png')
OUT = os.path.join(ROOT, 'build', 'pwa-icons')

CREAM = (247, 244, 238, 255)   # #F7F4EE — spec
SAGE = (141, 168, 138, 255)    # #8DA88A — spec


def load_sprite():
    if not os.path.exists(SRC):
        sys.exit('sprite sumber tidak ada: %s' % SRC)
    im = Image.open(SRC).convert('RGBA')
    return im.crop(im.getbbox())  # rapikan bantalan transparan


def scale(sprite, box):
    """Skala proporsional ke kotak `box` px — NEAREST membesar, LANCZOS
    mengecilkan (keterbacaan; tanpa klaim detail baru)."""
    w, h = sprite.size
    tw = box
    th = round(h * box / w)
    if th > box:
        th = box
        tw = round(w * box / h)
    mode = Image.NEAREST if box >= max(w, h) else Image.LANCZOS
    return sprite.resize((tw, th), mode)


def compose(sprite, size, bg, box):
    c = Image.new('RGBA', (size, size), bg)
    s = scale(sprite, round(size * box))
    c.alpha_composite(s, ((size - s.width) // 2, (size - s.height) // 2))
    return c


def main():
    sprite = load_sprite()
    os.makedirs(OUT, exist_ok=True)
    # (nama, ukuran, latar, porsi sprite dalam kanvas)
    jobs = [
        ('icon-32.png', 32, CREAM, .80),              # favicon
        ('icon-180.png', 180, CREAM, .74),            # apple-touch (opak)
        ('icon-192.png', 192, CREAM, .72),            # manifest purpose=any
        ('icon-512.png', 512, CREAM, .72),            # manifest purpose=any
        ('icon-512-maskable.png', 512, SAGE, .52),    # manifest purpose=maskable
    ]
    for name, size, bg, box in jobs:
        im = compose(sprite, size, bg, box)
        im.save(os.path.join(OUT, name))
        print('pwa-icon %s (%dx%d, latar #%02X%02X%02X)' % (
            name, size, size, bg[0], bg[1], bg[2]))
    print('pwa-icons selesai -> %s (dari sprite %s %dx%d)' % (
        OUT, os.path.relpath(SRC, ROOT), sprite.width, sprite.height))


if __name__ == '__main__':
    main()
