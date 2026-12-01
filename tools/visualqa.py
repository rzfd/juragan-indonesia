#!/usr/bin/env python3
"""QA visual fase 9 — perbandingan kuantitatif screenshot vs referensi pemilik.

Referensi resmi: docs/design/references/master-gameplay.png (konsep, 1536x864).
Alat ini TIDAK mengklaim "identik"; ia mengukur dan melaporkan angka yang bisa
diverifikasi siapa pun: sebaran keluarga warna palet resmi v3, dominasi dunia
di tengah layar, dan lapisan UI di tepi. Pembandingan visual subjektif
(keindahan, gaya) tetap milik pemilik repo — screenshot aslinya tersimpan di
build/world-v3-final-*.png untuk dilihat manusia.

Pemakaian: .venv/bin/python tools/visualqa.py [gambar ...]
Default: docs/design/references/master-gameplay.png + build/world-v3-final-1280x720.png
"""
from __future__ import annotations

import sys
from collections import Counter

from PIL import Image

# Palet resmi v3 (spec §Product and visual direction).
PALETTE = {
    'cream':      (0xF7, 0xF4, 0xEE),
    'surface':    (0xFD, 0xFB, 0xF7),
    'sage':       (0x8D, 0xA8, 0x8A),
    'dusty-blue': (0xA6, 0xB9, 0xCC),
    'terracotta': (0xD4, 0x9B, 0x92),
    'gold':       (0xDC, 0xC3, 0x97),
    'text':       (0x34, 0x3A, 0x36),
}


def dist(a, b):
    return max(abs(a[0] - b[0]), abs(a[1] - b[1]), abs(a[2] - b[2]))


def classify(px):
    """Keluarga warna terdekat (jarak Chebyshev, ambang longgar)."""
    best, bestd = None, 999
    for name, ref in PALETTE.items():
        d = dist(px, ref)
        if d < bestd:
            best, bestd = name, d
    return best if bestd <= 48 else 'lainnya'


def stats(path):
    im = Image.open(path).convert('RGB')
    w, h = im.size
    px = im.load()
    step = 2  # sampling: cukup untuk statistik, cepat di gambar besar
    fam = Counter()
    total = 0
    for y in range(0, h, step):
        for x in range(0, w, step):
            fam[classify(px[x, y])] += 1
            total += 1

    def region(x0, y0, x1, y1):
        c = Counter()
        t = 0
        for y in range(y0, y1, step):
            for x in range(x0, x1, step):
                c[classify(px[x, y])] += 1
                t += 1
        return c, t

    # Tengah layar (area dunia, jauh dari HUD/rail/bbar) — dunia harus
    # dominan, bukan lapisan UI (spec: world is interactive and primary).
    cx0, cy0, cx1, cy1 = int(w * .30), int(h * .34), int(w * .70), int(h * .80)
    ccount, ctotal = region(cx0, cy0, cx1, cy1)
    non_ui = ctotal - ccount['cream'] - ccount['surface']
    # Strip atas (HUD) — chrome krem khas cangkang.
    hcount, htotal = region(0, 0, w, int(h * .12))
    # Warna dominan mentah (quantize 6 bit per kanal) — nuansa umum.
    dom = Counter()
    for y in range(0, h, step):
        for x in range(0, w, step):
            r, g, b = px[x, y]
            dom[(r >> 2, g >> 2, b >> 2)] += 1
    dom8 = [('#%02x%02x%02x' % ((c[0] << 2) | 2, (c[1] << 2) | 2, (c[2] << 2) | 2),
             round(n * 100 / total, 1)) for c, n in dom.most_common(8)]
    return {
        'path': path, 'w': w, 'h': h,
        'fam': {k: round(v * 100 / total, 1) for k, v in sorted(fam.items(), key=lambda kv: -kv[1])},
        'center_non_ui_pct': round(non_ui * 100 / ctotal, 1),
        'hud_cream_pct': round((hcount['cream'] + hcount['surface']) * 100 / htotal, 1),
        'dom8': dom8,
    }


def main(argv):
    paths = argv[1:] or ['docs/design/references/master-gameplay.png',
                         'build/world-v3-final-1280x720.png']
    rows = []
    for p in paths:
        try:
            rows.append(stats(p))
        except FileNotFoundError:
            print('LEWATI (tidak ada):', p)
    if not rows:
        print('tidak ada gambar terbaca'); return 1

    for r in rows:
        print('=' * 74)
        print('%s  (%dx%d)' % (r['path'], r['w'], r['h']))
        print('  keluarga palet (% area): ' + ' · '.join('%s %s%%' % kv for kv in r['fam'].items()))
        print('  tengah layar NON-ui : %s%%  (dunia harus dominan — spec "world is primary")' % r['center_non_ui_pct'])
        print('  strip atas krem/ui  : %s%%  (HUD chrome mengambang)' % r['hud_cream_pct'])
        print('  8 warna dominan    : ' + ' · '.join('%s %s%%' % d for d in r['dom8']))
    print('=' * 74)
    print('catatan: angka = pengukuran piksel terprogram; perbandingan tata letak')
    print('         dilakukan suite browser (geometri DOM W126) — bukan klaim mata.')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv))
