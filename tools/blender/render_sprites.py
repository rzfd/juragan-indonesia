"""Render sprite 3D untuk Juragan Indonesia v3 dengan Blender (modul `bpy`).

Semua bangunan, pohon, lampu dan kendaraan dimodelkan PROSEDURAL di sini
(tanpa aset pihak ketiga, tanpa merek nyata) lalu dirender Cycles (CPU)
dengan kamera ortografik dimetrik 2:1 — sama dengan proyeksi petak game
(petak 100x50 px). Hasil: assets/sprites3d/<kunci>.png, dipakai
tools/build_atlas.py untuk atlas v3. Jalur legacy (assets/sprites/) tidak
disentuh.

Jalankan:  python tools/blender/render_sprites.py [kunci ...]
(butuh `pip install bpy pillow`; tanpa argumen = render semua)
"""
import bpy, bmesh, math, os, sys
from mathutils import Matrix, Vector
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'assets', 'sprites3d')
TMP = os.path.join(ROOT, 'build', 'blender-tmp')
PXU = 300 / math.sqrt(2)          # piksel render per unit (1 unit = sisi petak; petak = 300 px lebar)
BSCALE = 1.2
SAMPLES = int(os.environ.get('SPR_SAMPLES', '96'))

# ------------------------------------------------------------------ dasar
def lin(c):
    return ((c + 0.055) / 1.055) ** 2.4 if c > 0.04045 else c / 12.92

def rgb(hx):
    hx = hx.lstrip('#')
    return tuple(lin(int(hx[k:k + 2], 16) / 255) for k in (0, 2, 4)) + (1,)

_mats = {}
NIGHT = False          # lintasan malam: hanya kaca & benda berpendar yang dirender, sisanya holdout (alfa 0)

def _night_mat(hx, rough, emit):
    lit = rough <= 0.1 or emit > 0
    key = ('N', hx if emit > 0 else '', lit)
    if key in _mats:
        return _mats[key]
    m = bpy.data.materials.new('night')
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.remove(nt.nodes['Principled BSDF'])
    out = nt.nodes['Material Output']
    if not lit:
        h = nt.nodes.new('ShaderNodeHoldout')
        nt.links.new(h.outputs[0], out.inputs['Surface'])
    else:
        e = nt.nodes.new('ShaderNodeEmission')
        e.inputs['Strength'].default_value = 1.0
        if emit > 0:
            e.inputs['Color'].default_value = rgb(hx)
        else:                       # kaca: sebagian jendela menyala hangat, sebagian gelap (noise posisi dunia)
            geo = nt.nodes.new('ShaderNodeNewGeometry')
            nz = nt.nodes.new('ShaderNodeTexNoise')
            nz.inputs['Scale'].default_value = 7.0
            gt = nt.nodes.new('ShaderNodeMath')
            gt.operation = 'GREATER_THAN'
            gt.inputs[1].default_value = 0.44
            mix = nt.nodes.new('ShaderNodeMix')
            mix.data_type = 'RGBA'
            mix.inputs[6].default_value = (0.03, 0.05, 0.11, 1)
            mix.inputs[7].default_value = rgb('ffd27a')
            nt.links.new(geo.outputs['Position'], nz.inputs['Vector'])
            nt.links.new(nz.outputs[0], gt.inputs[0])
            nt.links.new(gt.outputs[0], mix.inputs[0])
            nt.links.new(mix.outputs[2], e.inputs['Color'])
        nt.links.new(e.outputs[0], out.inputs['Surface'])
    _mats[key] = m
    return m

def M(hx, rough=0.78, metal=0.0, emit=0.0, kind='', hx2=None, scale=20.0):
    """Material Principled; kind: 'bands' (genteng/seng), 'brick' (paving/bata)."""
    if NIGHT:
        return _night_mat(hx, rough, emit)
    key = (hx, rough, metal, emit, kind, hx2, scale)
    if key in _mats:
        return _mats[key]
    m = bpy.data.materials.new(hx + kind)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = rgb(hx)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emit:
        b.inputs['Emission Color'].default_value = rgb(hx)
        b.inputs['Emission Strength'].default_value = emit
    if kind:
        tc = nt.nodes.new('ShaderNodeTexCoord')
        mix = nt.nodes.new('ShaderNodeMix')
        mix.data_type = 'RGBA'
        mix.inputs[6].default_value = rgb(hx)
        mix.inputs[7].default_value = rgb(hx2 or hx)
        if kind == 'brick':
            t = nt.nodes.new('ShaderNodeTexBrick')
            t.inputs['Scale'].default_value = scale
            t.inputs['Color1'].default_value = (0, 0, 0, 1)
            t.inputs['Color2'].default_value = (0.35, 0.35, 0.35, 1)
            t.inputs['Mortar'].default_value = (1, 1, 1, 1)
            t.inputs['Mortar Size'].default_value = 0.035
            nt.links.new(tc.outputs['Object'], t.inputs['Vector'])
            nt.links.new(t.outputs['Color'], mix.inputs[0])
        else:
            t = nt.nodes.new('ShaderNodeTexWave')
            t.wave_type = 'BANDS'
            t.bands_direction = {'bands': 'Z', 'bandsx': 'X', 'bandsy': 'Y'}[kind]
            t.inputs['Scale'].default_value = scale
            nt.links.new(tc.outputs['Object'], t.inputs['Vector'])
            nt.links.new(t.outputs[1], mix.inputs[0])
        nt.links.new(mix.outputs[2], b.inputs['Base Color'])
    _mats[key] = m
    return m

def _link(me, m, bevel=0.0, smooth=False):
    o = bpy.data.objects.new(me.name, me)
    bpy.context.scene.collection.objects.link(o)
    if m:
        me.materials.append(m)
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    if bevel:
        md = o.modifiers.new('b', 'BEVEL')
        md.width = bevel
        md.segments = 2
        md.limit_method = 'ANGLE'
    return o

def box(cx, cy, z0, sx, sy, sz, m, bevel=0.012, rz=0.0):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=bm.verts)
    me = bpy.data.meshes.new('box')
    bm.to_mesh(me); bm.free()
    o = _link(me, m, bevel)
    o.location = (cx, cy, z0 + sz / 2)
    o.rotation_euler = (0, 0, rz)
    return o

def cyl(cx, cy, z0, r, h, m, r2=None, seg=24, axis='z', bevel=0.0, smooth=True):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h)
    me = bpy.data.meshes.new('cyl')
    bm.to_mesh(me); bm.free()
    o = _link(me, m, bevel)
    if smooth:
        for p in me.polygons:
            p.use_smooth = len(p.vertices) == 4
    if axis == 'z':
        o.location = (cx, cy, z0 + h / 2)
    elif axis == 'x':
        o.rotation_euler = (0, math.pi / 2, 0); o.location = (cx, cy, z0)
    else:
        o.rotation_euler = (math.pi / 2, 0, 0); o.location = (cx, cy, z0)
    return o

def ball(cx, cy, cz, r, m, sq=(1, 1, 1), sub=3):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r)
    bmesh.ops.scale(bm, vec=sq, verts=bm.verts)
    me = bpy.data.meshes.new('ball')
    bm.to_mesh(me); bm.free()
    o = _link(me, m, smooth=True)
    o.location = (cx, cy, cz)
    return o

def solid(verts, faces, m, bevel=0.0, smooth=False):
    me = bpy.data.meshes.new('solid')
    me.from_pydata(verts, [], faces)
    me.update()
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    return _link(me, m, bevel, smooth)

def slab(p, t, m, bevel=0.006):
    """Lempeng tebal t dari 4 titik (urut keliling), menebal ke arah normal-bawah."""
    p = [Vector(q) for q in p]
    n = (p[1] - p[0]).cross(p[3] - p[0]).normalized()
    if n.z > 0:
        n = -n
    q = [v + n * t for v in p]
    vs = [tuple(v) for v in p + q]
    return solid(vs, [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], m, bevel)

def plate(size, m, h=0.03, r=0.07, cx=0.0, cy=0.0, sy=None, z0=0.0):
    """Alas persegi bersudut bulat."""
    sx, sy = size / 2, (sy or size) / 2
    pts = []
    for (qx, qy, a0) in ((sx - r, sy - r, 0), (-sx + r, sy - r, 90), (-sx + r, -sy + r, 180), (sx - r, -sy + r, 270)):
        for k in range(7):
            a = math.radians(a0 + k * 15)
            pts.append((cx + qx + math.cos(a) * r, cy + qy + math.sin(a) * r))
    n = len(pts)
    vs = [(x, y, z0) for x, y in pts] + [(x, y, z0 + h) for x, y in pts]
    fs = [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))] + [(k, (k + 1) % n, n + (k + 1) % n, n + k) for k in range(n)]
    return solid(vs, fs, m)

def gable(cx, cy, z0, sx, sy, h, wall, roof, axis='x', over=0.05, t=0.03):
    """Atap pelana: segitiga dinding + dua lempeng atap berjuntai."""
    if axis == 'x':   # bubungan sejajar X
        a, b = sx / 2, sy / 2
        solid([(cx - a, cy - b, z0), (cx + a, cy - b, z0), (cx + a, cy + b, z0), (cx - a, cy + b, z0), (cx - a, cy, z0 + h), (cx + a, cy, z0 + h)],
              [(0, 1, 5, 4), (2, 3, 4, 5), (0, 4, 3), (1, 2, 5), (0, 3, 2, 1)], wall)
        k = h / b
        for s in (-1, 1):
            slab([(cx - a - over, cy, z0 + h + t), (cx + a + over, cy, z0 + h + t),
                  (cx + a + over, cy + s * (b + over), z0 - k * over + t), (cx - a - over, cy + s * (b + over), z0 - k * over + t)], t, roof)
        box(cx, cy, z0 + h + t - 0.012, sx + 2 * over, 0.04, 0.035, roof, 0.008)
    else:
        a, b = sx / 2, sy / 2
        solid([(cx - a, cy - b, z0), (cx + a, cy - b, z0), (cx + a, cy + b, z0), (cx - a, cy + b, z0), (cx, cy - b, z0 + h), (cx, cy + b, z0 + h)],
              [(0, 4, 5, 3), (1, 2, 5, 4), (0, 1, 4), (2, 3, 5), (0, 3, 2, 1)], wall)
        k = h / a
        for s in (-1, 1):
            slab([(cx, cy - b - over, z0 + h + t), (cx, cy + b + over, z0 + h + t),
                  (cx + s * (a + over), cy + b + over, z0 - k * over + t), (cx + s * (a + over), cy - b - over, z0 - k * over + t)], t, roof)
        box(cx, cy, z0 + h + t - 0.012, 0.04, sy + 2 * over, 0.035, roof, 0.008)

def hip(cx, cy, z0, sx, sy, h, roof, over=0.06, ridge=0.35):
    """Atap limas/perisai: alas berjuntai, bubungan pendek sejajar sisi panjang."""
    a, b = sx / 2 + over, sy / 2 + over
    if sx >= sy:
        r = sx / 2 * ridge
        top = [(cx - r, cy, z0 + h), (cx + r, cy, z0 + h)]
        vs = [(cx - a, cy - b, z0), (cx + a, cy - b, z0), (cx + a, cy + b, z0), (cx - a, cy + b, z0)] + top
        fs = [(0, 1, 5, 4), (2, 3, 4, 5), (0, 4, 3), (1, 2, 5), (0, 3, 2, 1)]
    else:
        r = sy / 2 * ridge
        top = [(cx, cy - r, z0 + h), (cx, cy + r, z0 + h)]
        vs = [(cx - a, cy - b, z0), (cx + a, cy - b, z0), (cx + a, cy + b, z0), (cx - a, cy + b, z0)] + top
        fs = [(0, 1, 4), (1, 2, 5, 4), (2, 3, 5), (3, 0, 4, 5), (0, 3, 2, 1)]
    solid(vs, fs, roof, bevel=0.01)
    box(cx, cy, z0 - 0.025, sx + 2 * over, sy + 2 * over, 0.03, M('f4ead6'), 0.008)   # lisplang

def on(face, plane, u, z, w, h, m, d=0.02, bevel=0.006, out=None):
    """Kotak tipis menempel di muka '-y' (kiri-depan) atau '+x' (kanan-depan)."""
    out = d / 2 if out is None else out
    if face == '-y':
        return box(u, plane - out + d / 2 - d / 2, z, w, d, h, m, bevel) if False else box(u, plane - out, z, w, d, h, m, bevel)
    return box(plane + out, u, z, d, w, h, m, bevel)

GLASS = lambda: M('8fd0f0', rough=0.08)
FRAME = lambda: M('fbf7ee')

def window(face, plane, u, z, w, h, frame=None, glass=None, sill=True):
    on(face, plane, u, z - 0.012, w + 0.03, h + 0.024, frame or FRAME(), d=0.02)
    on(face, plane, u, z, w, h, glass or GLASS(), d=0.03)
    on(face, plane, u, z, 0.012, h, frame or FRAME(), d=0.036)
    if sill:
        on(face, plane, u, z - 0.03, w + 0.06, 0.02, frame or FRAME(), d=0.05)

def door(face, plane, u, z, w, h, m=None, frame=None):
    on(face, plane, u, z, w + 0.03, h + 0.015, frame or FRAME(), d=0.02)
    on(face, plane, u, z, w, h, m or M('7a4b2a'), d=0.03)
    kx = u + w * 0.3
    if face == '-y':
        ball(kx, plane - 0.035, z + h * 0.48, 0.012, M('f2c94c', rough=0.3, metal=0.8), sub=2)
    else:
        ball(plane + 0.035, kx, z + h * 0.48, 0.012, M('f2c94c', rough=0.3, metal=0.8), sub=2)

def awning(face, plane, u, z, w, d, drop, c1, c2, n=6, poles=False, z_ground=0.03):
    """Tenda miring bergaris; z = tepi atas di dinding."""
    dw = w / n
    for k in range(n):
        a, b = u - w / 2 + k * dw, u - w / 2 + (k + 1) * dw
        m = M(c1 if k % 2 == 0 else c2, rough=0.85)
        if face == '-y':
            slab([(a, plane, z), (b, plane, z), (b, plane - d, z - drop), (a, plane - d, z - drop)], 0.014, m, 0.0)
            box((a + b) / 2, plane - d, z - drop - 0.045, dw, 0.014, 0.045, m, 0.0)
        else:
            slab([(plane, a, z), (plane, b, z), (plane + d, b, z - drop), (plane + d, a, z - drop)], 0.014, m, 0.0)
            box(plane + d, (a + b) / 2, z - drop - 0.045, 0.014, dw, 0.045, m, 0.0)
    if poles:
        pm = M('e9e4d8', rough=0.5)
        for s in (-1, 1):
            if face == '-y':
                cyl(u + s * (w / 2 - 0.02), plane - d + 0.02, z_ground, 0.012, z - drop - z_ground, pm, seg=10)
            else:
                cyl(plane + d - 0.02, u + s * (w / 2 - 0.02), z_ground, 0.012, z - drop - z_ground, pm, seg=10)

def text(s, face, plane, u, z, size, m, depth=0.012, out=0.012):
    cu = bpy.data.curves.new('t', 'FONT')
    cu.body = s
    cu.size = size
    cu.align_x = 'CENTER'
    cu.align_y = 'CENTER'
    cu.extrude = depth
    cu.materials.append(m)
    o = bpy.data.objects.new('t', cu)
    bpy.context.scene.collection.objects.link(o)
    if face == '-y':
        o.rotation_euler = (math.pi / 2, 0, 0); o.location = (u, plane - out, z)
    elif face == '+x':
        o.rotation_euler = (math.pi / 2, 0, math.pi / 2); o.location = (plane + out, u, z)
    else:                                    # 'up' menghadap kamera di atap: tegak, menyerong
        o.rotation_euler = (math.pi / 2, 0, math.pi / 4); o.location = (plane, u, z)
    return o

def sign(face, plane, u, z, w, h, label, bg, fg='ffffff', size=None, d=0.03):
    on(face, plane, u, z, w + 0.03, h + 0.03, M('fbf7ee'), d=d)
    on(face, plane, u, z + 0.015, w, h, M(bg, rough=0.6), d=d + 0.012)
    text(label, face, plane, u, z + 0.015 + h / 2, size or h * 0.62, M(fg, rough=0.5, emit=0.25), out=d / 2 + 0.014)

def bush(x, y, z=0.03, r=0.06, c='4faa45'):
    ball(x, y, z + r * 0.7, r, M(c, rough=0.9), sq=(1, 1, 0.8), sub=2)
    ball(x + r * 0.7, y + r * 0.3, z + r * 0.55, r * 0.75, M('3f9440', rough=0.9), sq=(1, 1, 0.8), sub=2)

def flowers(x, y, z=0.03, c='e5533d'):
    bush(x, y, z, 0.045)
    for k in range(5):
        a = k * 2.4
        ball(x + math.cos(a) * 0.035, y + math.sin(a) * 0.035, z + 0.07 + (k % 2) * 0.012, 0.014, M(c if k % 2 else 'f7d046', rough=0.6), sub=1)

def planter(x, y, z=0.03, w=0.16, along='x', c='e5533d'):
    sx, sy = (w, 0.06) if along == 'x' else (0.06, w)
    box(x, y, z, sx, sy, 0.05, M('b8734a'), 0.008)
    for k in range(3):
        o = (k - 1) * w * 0.3
        px, py = (x + o, y) if along == 'x' else (x, y + o)
        ball(px, py, z + 0.07, 0.035, M('4faa45', rough=0.9), sub=2)
        ball(px, py, z + 0.1, 0.014, M(c if k != 1 else 'f7d046'), sub=1)

def tree(x, y, z=0.03, s=1.0, c='4faa45', c2='3a8f3f'):
    cyl(x, y, z, 0.022 * s, 0.16 * s, M('7a5230', rough=0.9), r2=0.016 * s, seg=10)
    ball(x, y, z + 0.24 * s, 0.11 * s, M(c, rough=0.9), sub=2)
    ball(x + 0.06 * s, y - 0.03 * s, z + 0.2 * s, 0.075 * s, M(c2, rough=0.9), sub=2)
    ball(x - 0.05 * s, y + 0.04 * s, z + 0.3 * s, 0.07 * s, M('5cb84f', rough=0.9), sub=2)

def table(x, y, z=0.03, s=1.0, top='c98b52', stools=True, parasol=None):
    cyl(x, y, z, 0.012 * s, 0.07 * s, M('6b4a2e'), seg=8)
    cyl(x, y, z + 0.07 * s, 0.055 * s, 0.014 * s, M(top), seg=16)
    if stools:
        for k in range(3):
            a = k * 2.1 + 0.5
            cyl(x + math.cos(a) * 0.085 * s, y + math.sin(a) * 0.085 * s, z, 0.022 * s, 0.045 * s, M('e9a44a'), seg=10)
    if parasol:
        cyl(x, y, z + 0.08 * s, 0.006, 0.2 * s, M('e9e4d8'), seg=8)
        for k in range(8):
            a0, a1 = k * math.pi / 4, (k + 1) * math.pi / 4
            r, zt = 0.14 * s, z + 0.3 * s
            solid([(x, y, zt), (x + math.cos(a0) * r, y + math.sin(a0) * r, zt - 0.06 * s), (x + math.cos(a1) * r, y + math.sin(a1) * r, zt - 0.06 * s),
                   (x, y, zt - 0.012), (x + math.cos(a0) * r, y + math.sin(a0) * r, zt - 0.072 * s), (x + math.cos(a1) * r, y + math.sin(a1) * r, zt - 0.072 * s)],
                  [(0, 1, 2), (5, 4, 3), (1, 4, 5, 2), (0, 3, 4, 1), (0, 2, 5, 3)], M(parasol[k % 2], rough=0.85))

def crate(x, y, z=0.03, s=0.07, c='c98b52', rz=0.0):
    box(x, y, z, s, s, s * 0.8, M(c, kind='bands', hx2='a8703d', scale=60), 0.006, rz)

def fence(x0, y0, x1, y1, z=0.03, h=0.08, c='f4ead6', n=None):
    L = math.hypot(x1 - x0, y1 - y0)
    n = n or max(2, int(L / 0.11))
    rz = math.atan2(y1 - y0, x1 - x0)
    m = M(c)
    for k in range(n + 1):
        t = k / n
        box(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z, 0.018, 0.018, h, m, 0.004)
    for hz in (0.35, 0.8):
        box((x0 + x1) / 2, (y0 + y1) / 2, z + h * hz, L, 0.01, 0.014, m, 0.0, rz)

def ac_unit(x, y, z):
    box(x, y, z, 0.1, 0.07, 0.06, M('dfe5e8', rough=0.5), 0.008)
    cyl(x, y, z + 0.06, 0.028, 0.006, M('8b979d'), seg=12)

PAVE = lambda: M('e2d8c2', kind='brick', hx2='cfc4ab', scale=26, rough=0.9)
def yard(m=None, size=0.96, grass=True):
    if grass:
        plate(size, M('7cc257', rough=0.95), h=0.022, r=0.09)
        plate(size - 0.07, m or PAVE(), h=0.032, r=0.07)
    else:
        plate(size, m or PAVE(), h=0.03, r=0.08)

# ------------------------------------------------------------- bangunan
def b_gerobak():
    yard(size=0.8)
    wood, red = M('b8773f', kind='bandsx', hx2='a56833', scale=40), M('e5533d')
    cx, cy = -0.02, 0.04
    box(cx, cy, 0.11, 0.36, 0.2, 0.15, wood, 0.01)                        # badan
    box(cx, cy, 0.25, 0.4, 0.24, 0.02, M('8a5a30'), 0.006)                  # meja
    box(cx - 0.02, cy + 0.02, 0.27, 0.3, 0.16, 0.13, M('bfe6f5', rough=0.05), 0.006)   # etalase kaca
    for ox in (-0.17, 0.13):
        box(cx + ox, cy + 0.02, 0.27, 0.012, 0.17, 0.14, M('fbf7ee'), 0.0)
    for k, c in enumerate(('f2b632', 'e8833a', 'f7e6b0')):                  # dagangan
        ball(cx - 0.1 + k * 0.08, cy + 0.02, 0.3, 0.03, M(c), sq=(1, 1, 0.6), sub=2)
    for s in (-1, 1):                                                       # roda
        cyl(cx - 0.08, cy + s * 0.115, 0.1, 0.07, 0.022, M('3a3a3a'), axis='y', seg=20)
        cyl(cx - 0.08, cy + s * 0.128, 0.1, 0.03, 0.01, M('d9d2c2'), axis='y', seg=12)
    box(cx + 0.14, cy, 0.03, 0.02, 0.16, 0.09, M('6b4a2e'), 0.004)          # kaki depan
    for s in (-1, 1):                                                       # gagang dorong
        cyl(cx + 0.24, cy + s * 0.09, 0.23, 0.008, 0.14, M('6b4a2e'), axis='x', seg=8)
        cyl(cx + s * 0.18 - 0.02, cy - 0.1, 0.27, 0.008, 0.22, M('e9e4d8'), seg=8)
        cyl(cx + s * 0.18 - 0.02, cy + 0.1, 0.27, 0.008, 0.22, M('e9e4d8'), seg=8)
    for k in range(6):                                                      # atap tenda bergaris
        a = cx - 0.24 + k * 0.08
        box(a + 0.04, cy, 0.49, 0.08, 0.3, 0.018, M('e5533d' if k % 2 == 0 else 'fbf7ee', rough=0.85), 0.0)
        box(a + 0.04, cy - 0.15, 0.455, 0.08, 0.012, 0.04, M('e5533d' if k % 2 == 0 else 'fbf7ee', rough=0.85), 0.0)
    sign('-y', cy - 0.105, cx, 0.13, 0.26, 0.07, 'TAHU', 'e5533d', size=0.055, d=0.012)
    cyl(cx + 0.1, cy - 0.02, 0.27, 0.04, 0.05, M('c9d1d6', rough=0.3, metal=0.9), seg=16)   # panci
    ball(cx + 0.1, cy - 0.02, 0.35, 0.03, M('ffffff', rough=1), sq=(1, 1, 1.4), sub=2)       # uap
    table(0.22, -0.26, stools=True)
    cyl(-0.3, -0.26, 0.03, 0.03, 0.06, M('3d8bd4'), seg=12)                 # ember
    bush(-0.33, 0.3); bush(0.33, 0.3, r=0.05)

def b_kios():
    yard(size=0.86)
    cx, cy, sx, sy, h = -0.03, 0.05, 0.46, 0.4, 0.4
    box(cx, cy, 0.03, sx, sy, h, M('fff1d6'), 0.012)
    box(cx, cy, 0.03, sx + 0.01, sy + 0.01, 0.07, M('3d8bd4'), 0.008)       # plin biru
    fy, fx = cy - sy / 2, cx + sx / 2
    on('-y', fy, cx, 0.2, 0.34, 0.17, M('4a3a2e'), d=0.02)                  # bukaan loket
    on('-y', fy, cx, 0.18, 0.4, 0.025, M('c98b52'), d=0.1)                  # meja loket
    for k, c in enumerate(('e5533d', 'f2b632', '45a35a', '3d8bd4')):        # botol dagangan
        cyl(cx - 0.13 + k * 0.085, fy - 0.03, 0.205, 0.016, 0.06, M(c, rough=0.3), seg=10)
    for k, c in enumerate(('f7d046', 'e8833a', 'e5533d')):                  # renceng gantung
        on('-y', fy, cx - 0.1 + k * 0.1, 0.29, 0.05, 0.07, M(c), d=0.03)
    window('+x', fx, cy, 0.19, 0.16, 0.15)
    awning('-y', fy, cx, 0.44, 0.5, 0.16, 0.07, '3d8bd4', 'fbf7ee', n=6)
    box(cx, cy, 0.03 + h, sx + 0.06, sy + 0.06, 0.035, M('3d8bd4'), 0.01)   # atap datar
    on('-y', fy - 0.03, cx, 0.5, 0.36, 0.1, M('fbf7ee'), d=0.02)
    sign('-y', fy - 0.03, cx, 0.5, 0.33, 0.085, 'KIOS', 'f2b632', fg='5a3b12', size=0.07, d=0.02)
    crate(0.3, -0.3); crate(0.31, -0.2, c='d9a060', rz=0.3); crate(0.3, -0.25, z=0.086, s=0.055)
    cyl(-0.33, -0.3, 0.03, 0.035, 0.09, M('3d8bd4', rough=0.4), seg=14)     # galon
    ball(-0.33, -0.3, 0.13, 0.03, M('bfe6f5', rough=0.1), sub=2)
    planter(0.33, 0.12, along='y'); bush(-0.34, 0.33)

def _house(cx, cy, sx, sy, h, wall, roof, roof2, rh=0.2):
    box(cx, cy, 0.03, sx, sy, h, M(wall), 0.012)
    box(cx, cy, 0.03, sx + 0.012, sy + 0.012, 0.06, M('c9b79a'), 0.006)
    gable(cx, cy, 0.03 + h, sx, sy, rh, M(wall), M(roof, kind='bands', hx2=roof2, scale=55, rough=0.8), axis='y', over=0.06)

def b_warung():
    yard()
    cx, cy, sx, sy, h = -0.1, 0.1, 0.56, 0.5, 0.34
    _house(cx, cy, sx, sy, h, 'fbe7c2', 'd9623b', 'b84a2c', rh=0.22)
    fy, fx = cy - sy / 2, cx + sx / 2
    door('-y', fy, cx - 0.14, 0.03, 0.11, 0.22)
    on('-y', fy, cx + 0.1, 0.15, 0.26, 0.15, M('4a3a2e'), d=0.02)           # jendela saji
    on('-y', fy, cx + 0.1, 0.13, 0.3, 0.022, M('c98b52'), d=0.09)
    for k, c in enumerate(('f2b632', 'e5533d', '45a35a')):                  # toples
        cyl(cx + 0.02 + k * 0.08, fy - 0.03, 0.152, 0.022, 0.05, M(c, rough=0.25), seg=12)
    awning('-y', fy, cx, 0.36, 0.58, 0.2, 0.08, 'e5533d', 'fbf7ee', n=8, poles=True)
    window('+x', fx, cy - 0.08, 0.14, 0.13, 0.15)
    window('+x', fx, cy + 0.12, 0.14, 0.13, 0.15)
    awning('+x', fx, cy, 0.34, 0.44, 0.1, 0.05, 'e5533d', 'fbf7ee', n=6)
    sign('-y', fy - 0.21, cx, 0.36, 0.34, 0.1, 'WARUNG', 'fbf7ee', fg='d94a3c', size=0.075, d=0.02)
    table(0.27, -0.3); table(-0.02, -0.34, s=0.9)
    table(0.33, 0.0, s=0.9, stools=False); cyl(0.33, 0.09, 0.03, 0.02, 0.045, M('e9a44a'), seg=10)
    planter(-0.36, -0.34, w=0.14); bush(0.36, 0.36); bush(-0.4, 0.38, r=0.05)
    cyl(cx - 0.12, cy + 0.05, 0.03 + h + 0.1, 0.03, 0.2, M('b8734a'), seg=10)   # cerobong dapur

def b_kopi():
    yard()
    cx, cy, sx, sy, h = -0.1, 0.1, 0.56, 0.5, 0.4
    box(cx, cy, 0.03, sx, sy, h, M('7a5235', kind='bands', hx2='6b4529', scale=30), 0.012)
    box(cx, cy, 0.03, sx + 0.012, sy + 0.012, 0.07, M('4a3324'), 0.006)
    fy, fx = cy - sy / 2, cx + sx / 2
    door('-y', fy, cx - 0.16, 0.03, 0.11, 0.24, m=M('3f6b4a'))
    window('-y', fy, cx + 0.08, 0.14, 0.26, 0.18, frame=M('f4ead6'), glass=M('f7dc8a', rough=0.15, emit=0.5))
    window('+x', fx, cy, 0.14, 0.3, 0.18, frame=M('f4ead6'), glass=M('f7dc8a', rough=0.15, emit=0.5))
    awning('-y', fy, cx, 0.41, 0.58, 0.18, 0.07, '2f7d4f', 'f4ead6', n=8)
    awning('+x', fx, cy, 0.41, 0.46, 0.12, 0.05, '2f7d4f', 'f4ead6', n=6)
    box(cx, cy, 0.03 + h, sx + 0.07, sy + 0.07, 0.04, M('4a3324'), 0.01)
    box(cx, cy, 0.07 + h, sx - 0.04, sy - 0.04, 0.02, M('8a6a4a'), 0.006)
    # papan nama atap + cangkir besar
    on('-y', fy - 0.02, cx, 0.03 + h + 0.04, 0.34, 0.12, M('f4ead6'), d=0.03)
    text('KOPI', '-y', fy - 0.02, cx, 0.03 + h + 0.1, 0.085, M('4a3324'), out=0.03)
    kx, ky, kz = cx + 0.12, cy + 0.08, 0.09 + h
    cyl(kx, ky, kz, 0.07, 0.1, M('fbf7ee', rough=0.3), r2=0.085, seg=20)
    cyl(kx, ky, kz + 0.092, 0.075, 0.01, M('5a3320', rough=0.3), seg=20)
    cyl(kx + 0.095, ky, kz + 0.05, 0.03, 0.016, M('fbf7ee', rough=0.3), axis='y', seg=14)
    for k in range(3):
        ball(kx - 0.02 + k * 0.02, ky, kz + 0.15 + k * 0.035, 0.022 - k * 0.004, M('ffffff', rough=1), sub=2)
    table(0.25, -0.3, parasol=('2f7d4f', 'f4ead6')); table(-0.05, -0.35, s=0.9)
    table(0.34, 0.05, s=0.85)
    planter(-0.37, -0.34, w=0.14, c='f7d046'); tree(-0.38, 0.38, s=0.9); bush(0.37, 0.37)
    # lampu gantung teras
    for k in range(4):
        ball(cx - 0.21 + k * 0.14, fy - 0.17, 0.3, 0.014, M('ffe08a', emit=3.0), sub=1)

def b_resto():
    yard()
    cx, cy, sx, sy = -0.08, 0.08, 0.6, 0.54
    h1, h2 = 0.34, 0.3
    box(cx, cy, 0.03, sx, sy, h1, M('fbe9cf'), 0.012)
    box(cx, cy, 0.03, sx + 0.012, sy + 0.012, 0.07, M('a84a32'), 0.006)
    fy, fx = cy - sy / 2, cx + sx / 2
    door('-y', fy, cx, 0.03, 0.14, 0.24, m=M('8a3324'))
    window('-y', fy, cx - 0.19, 0.12, 0.13, 0.16); window('-y', fy, cx + 0.19, 0.12, 0.13, 0.16)
    window('+x', fx, cy - 0.13, 0.12, 0.15, 0.16); window('+x', fx, cy + 0.13, 0.12, 0.15, 0.16)
    # kanopi lantai 1 + balkon
    box(cx + 0.02, cy - 0.02, 0.03 + h1, sx + 0.14, sy + 0.14, 0.03, M('c9523a', kind='bandsx', hx2='a84030', scale=45), 0.008)
    z2 = 0.06 + h1
    s2x, s2y = sx - 0.12, sy - 0.12
    c2x, c2y = cx - 0.03, cy + 0.03
    box(c2x, c2y, z2, s2x, s2y, h2, M('fff3de'), 0.012)
    f2y, f2x = c2y - s2y / 2, c2x + s2x / 2
    window('-y', f2y, c2x - 0.12, z2 + 0.08, 0.12, 0.15); window('-y', f2y, c2x + 0.12, z2 + 0.08, 0.12, 0.15)
    window('+x', f2x, c2y - 0.11, z2 + 0.08, 0.12, 0.15); window('+x', f2x, c2y + 0.11, z2 + 0.08, 0.12, 0.15)
    rail = M('8a3324')
    for k in range(9):
        box(cx - 0.3 + k * 0.08, fy - 0.05, z2, 0.014, 0.014, 0.07, rail, 0.0)
        box(fx + 0.05, cy - 0.26 + k * 0.07, z2, 0.014, 0.014, 0.07, rail, 0.0)
    box(cx + 0.02, fy - 0.05, z2 + 0.07, sx + 0.1, 0.02, 0.014, rail, 0.0)
    box(fx + 0.05, cy - 0.01, z2 + 0.07, 0.02, sy + 0.08, 0.014, rail, 0.0)
    hip(c2x, c2y, z2 + h2 + 0.03, s2x, s2y, 0.2, M('d9623b', kind='bands', hx2='b84a2c', scale=55), over=0.08, ridge=0.3)
    sign('-y', fy - 0.08, cx, 0.03 + h1 + 0.03, 0.3, 0.09, 'RESTO', '8a3324', fg='ffe9a8', size=0.07, d=0.02)
    for s in (-1, 1):                                                       # lampion
        cyl(cx + s * 0.12, fy - 0.07, 0.25, 0.022, 0.05, M('e5533d', emit=1.2), seg=12)
    table(0.3, -0.33, parasol=('e5533d', 'fbf7ee')); table(0.0, -0.37, s=0.85)
    table(0.38, 0.0, s=0.85)
    planter(-0.34, -0.36, w=0.16); planter(0.38, 0.3, along='y', c='f7d046')
    tree(-0.4, 0.4, s=0.95)

def b_mini():
    yard()
    cx, cy, sx, sy, h = -0.07, 0.09, 0.66, 0.56, 0.36
    box(cx, cy, 0.03, sx, sy, h, M('f7f4ec'), 0.012)
    fy, fx = cy - sy / 2, cx + sx / 2
    # etalase kaca besar
    on('-y', fy, cx, 0.07, 0.56, 0.2, M('fbf7ee'), d=0.016)
    for k in range(4):
        on('-y', fy, cx - 0.21 + k * 0.14, 0.08, 0.125, 0.18, GLASS() if k != 1 else M('a8dcf5', rough=0.05), d=0.024)
    for k, c in enumerate(('e5533d', 'f2b632', '45a35a', '3d8bd4', 'e8833a', '9b5bd0')):   # rak terlihat
        on('-y', fy, cx - 0.25 + k * 0.045 + (0.19 if k > 2 else 0), 0.1, 0.035, 0.06, M(c), d=0.03)
    on('+x', fx, cy, 0.07, 0.42, 0.2, M('fbf7ee'), d=0.016)
    for k in range(3):
        on('+x', fx, cy - 0.14 + k * 0.14, 0.08, 0.125, 0.18, GLASS(), d=0.024)
    # pita warna (hijau-jingga generik, bukan merek nyata)
    box(cx, cy, 0.03 + h - 0.1, sx + 0.02, sy + 0.02, 0.035, M('2f9d6f'), 0.004)
    box(cx, cy, 0.03 + h - 0.065, sx + 0.02, sy + 0.02, 0.018, M('f29b32'), 0.004)
    box(cx + 0.04, cy - 0.04, 0.03 + h - 0.13, sx + 0.12, sy + 0.12, 0.022, M('2f9d6f'), 0.006)     # kanopi
    box(cx, cy, 0.03 + h, sx + 0.03, sy + 0.03, 0.04, M('e6e1d5'), 0.008)
    on('-y', fy - 0.02, cx, 0.03 + h + 0.0, 0.5, 0.13, M('2f9d6f'), d=0.035)
    text('MINI MARKET', '-y', fy - 0.02, cx, 0.03 + h + 0.065, 0.062, M('ffffff', emit=0.3), out=0.035)
    ac_unit(cx - 0.15, cy + 0.12, 0.07 + h); ac_unit(cx + 0.02, cy + 0.12, 0.07 + h)
    box(cx + 0.2, cy + 0.1, 0.07 + h, 0.12, 0.12, 0.08, M('c9d1d6', rough=0.4), 0.008)
    for k in range(4):                                                      # tiang pembatas
        cyl(-0.3 + k * 0.2, -0.4, 0.03, 0.015, 0.06, M('f2b632'), seg=10)
    box(0.36, -0.2, 0.03, 0.08, 0.16, 0.11, M('e5533d'), 0.01)              # kotak es
    box(0.36, -0.2, 0.14, 0.085, 0.165, 0.012, M('fbf7ee'), 0.004)
    for k in range(3):                                                      # troli
        box(0.36, 0.05 + k * 0.05, 0.05, 0.06, 0.04, 0.05, M('c9d1d6', rough=0.3, metal=0.7), 0.004)
    planter(-0.38, -0.36, w=0.12); bush(0.39, 0.4); bush(-0.42, 0.4, r=0.05)

def b_karaoke():
    yard(M('d8cfe6', kind='brick', hx2='c4b8d8', scale=26, rough=0.9))
    cx, cy, sx, sy, h = -0.07, 0.08, 0.62, 0.56, 0.52
    box(cx, cy, 0.03, sx, sy, h, M('7a4fc0'), 0.014)
    box(cx, cy, 0.03, sx + 0.012, sy + 0.012, 0.07, M('4a2f85'), 0.006)
    fy, fx = cy - sy / 2, cx + sx / 2
    on('-y', fy, cx, 0.03, 0.2, 0.24, M('ffd75e', emit=0.6), d=0.02)        # pintu ganda
    on('-y', fy, cx - 0.05, 0.04, 0.085, 0.21, M('3a2466', rough=0.2), d=0.03)
    on('-y', fy, cx + 0.05, 0.04, 0.085, 0.21, M('3a2466', rough=0.2), d=0.03)
    box(cx + 0.0, fy - 0.08, 0.3, 0.3, 0.16, 0.03, M('ff5fa2', emit=0.5), 0.008)   # marquee
    for k in range(6):
        ball(cx - 0.125 + k * 0.05, fy - 0.165, 0.315, 0.012, M('fff3a8', emit=4), sub=1)
    for s in (-1, 1):                                                       # poster menyala
        on('-y', fy, cx + s * 0.21, 0.1, 0.1, 0.16, M('fbf7ee'), d=0.016)
        on('-y', fy, cx + s * 0.21, 0.11, 0.08, 0.14, M('ff8a3d' if s < 0 else '35c2e0', emit=0.7), d=0.022)
    for k in range(3):                                                      # jendela neon sisi kanan
        on('+x', fx, cy - 0.17 + k * 0.17, 0.12, 0.11, 0.2, M(('ff5fa2', '35c2e0', 'ffd75e')[k], emit=0.9), d=0.02)
        on('+x', fx, cy - 0.17 + k * 0.17, 0.1, 0.13, 0.014, M('3a2466'), d=0.03)
    box(cx, cy, 0.03 + h - 0.12, sx + 0.016, sy + 0.016, 0.02, M('ff5fa2', emit=1.2), 0.0)   # strip neon
    box(cx, cy, 0.03 + h, sx + 0.04, sy + 0.04, 0.04, M('4a2f85'), 0.01)
    on('-y', fy - 0.02, cx, 0.03 + h + 0.01, 0.5, 0.15, M('2a1a4f'), d=0.04)
    text('GAME CENTER', '-y', fy - 0.02, cx, 0.03 + h + 0.085, 0.06, M('ffe45e', emit=2.2), out=0.04)
    # bintang & not di atap
    sx_, sy_, sz_ = cx + 0.18, cy + 0.14, 0.03 + h + 0.2
    cyl(sx_, sy_, 0.07 + h, 0.01, 0.12, M('e9e4d8'), seg=8)
    pts = []
    for k in range(10):
        r = 0.1 if k % 2 == 0 else 0.042
        a = math.pi / 2 + k * math.pi / 5
        pts.append((math.cos(a) * r, math.sin(a) * r))
    d = 1 / math.sqrt(2)
    vs = [(sx_ + px * d - 0.012, sy_ + px * d + 0.012, sz_ + pz) for px, pz in pts] + [(sx_ + px * d + 0.012, sy_ + px * d - 0.012, sz_ + pz) for px, pz in pts]
    solid(vs, [tuple(range(10)), tuple(range(19, 9, -1))] + [(k, (k + 1) % 10, 10 + (k + 1) % 10, 10 + k) for k in range(10)], M('ffd75e', emit=1.5))
    for k, c in enumerate(('ff5fa2', '35c2e0')):
        cyl(0.3 + k * 0.08, -0.36, 0.03, 0.012, 0.16, M('e9e4d8'), seg=8)
        ball(0.3 + k * 0.08, -0.36, 0.2, 0.025, M(c, emit=2), sub=2)
    planter(-0.36, -0.37, w=0.14, c='ff5fa2'); bush(0.4, 0.4); bush(-0.42, 0.4, r=0.05)

def _rod(p, q, r, m):
    v = q - p
    o = cyl(0, 0, 0, r, v.length, m, seg=8)
    o.location = (p + q) / 2
    o.rotation_euler = v.to_track_quat('Z', 'Y').to_euler()

def _gondola(p, col, up=Vector((0, 0, 1))):
    """Gondola menggantung dari titik p (titik gantung = puncak batang)."""
    g = p - up * 0.085
    box(g.x, g.y, g.z - 0.045, 0.1, 0.085, 0.07, M(col, rough=0.5), 0.012, rz=math.pi / 4)
    box(g.x, g.y, g.z + 0.04, 0.115, 0.1, 0.022, M('fbf7ee'), 0.01, rz=math.pi / 4)
    _rod(p, g + up * 0.06, 0.005, M('fbf7ee', rough=0.5))
    box(g.x, g.y, g.z + 0.0, 0.092, 0.078, 0.028, M('bfe6f5', rough=0.1), 0.0, rz=math.pi / 4)

BG_COLS = ('e5533d', 'f2b632', '3d8bd4', '45a35a', 'e8833a', '9b5bd0')

def b_bianglala(part=0):
    """part 0 = utuh (ikon/katalog) · 1 = dasar tanpa roda & kaki depan · 2 = kaki depan + poros
    · 3 = roda saja, dibangun TEGAK LURUS arah pandang kamera (lingkaran sejati; game
    memutarnya lalu memipihkannya 0,866 seperti proyeksi roda tegak)."""
    hub = Vector((0.0, 0.08, 0.86)) if part != 3 else Vector((0, 0, 0))
    R = 0.6
    d = 1 / math.sqrt(2)
    ax = Vector((d, -d, 0)); rt = Vector((d, d, 0)); up = Vector((0, 0, 1)) if part != 3 else UPV
    red, white = M('e5533d', rough=0.5), M('fbf7ee', rough=0.5)
    def P(a, r, off=0.0):
        return hub + rt * (math.cos(a) * r) + up * (math.sin(a) * r) + ax * off
    n = 12
    if part in (0, 3):
        offs = (-0.045, 0.045) if part == 0 else (0.0,)
        for off in offs:
            for k in range(48):
                a0, a1 = k * math.tau / 48, (k + 1) * math.tau / 48
                _rod(P(a0, R, off), P(a1, R, off), 0.013, red)
                _rod(P(a0, R * 0.62, off), P(a1, R * 0.62, off), 0.007, white)
            for k in range(n):
                _rod(P(k * math.tau / n, 0.03, off), P(k * math.tau / n, R, off), 0.007, white)
        if part == 3:
            for k in range(n):                                                  # lampu pelek (menyala malam)
                q = P(k * math.tau / n + math.tau / 24, R)
                ball(q.x, q.y, q.z, 0.02, M('fff0b0', emit=2.0), sub=2)
            return
    if part == 0:
        for k in range(n):
            a = k * math.tau / n + 0.26
            _rod(P(a, R, -0.045), P(a, R, 0.045), 0.008, white)
            _gondola(P(a, R), BG_COLS[k % 6])
    if part in (0, 2):
        cyl(hub.x, hub.y, hub.z, 0.06, 0.16, M('f2b632', rough=0.4), axis='y', seg=20).rotation_euler = (math.pi / 2, 0, math.pi / 4)
    for off in (-0.1, 0.1):                   # penyangga A: belakang (dasar) & depan (lapisan atas roda)
        if (off < 0 and part not in (0, 1)) or (off > 0 and part not in (0, 2)):
            continue
        top = hub + ax * off
        for s_ in (-1, 1):
            foot = Vector((hub.x, hub.y, 0.03)) + rt * (s_ * 0.3) + ax * off * 1.6
            _rod(foot, top, 0.022, M('3d8bd4', rough=0.5))
    if part == 2:
        return
    yard(M('e8dcc0', kind='brick', hx2='d6c8a8', scale=26, rough=0.9))
    for s_ in (-1, 1):
        f = Vector((hub.x, hub.y, 0.03)) + rt * (s_ * 0.3)
        box(f.x, f.y, 0.03, 0.14, 0.3, 0.03, M('8b979d'), 0.006, rz=math.pi / 4)
    bx, by = 0.3, -0.3                        # loket tiket
    box(bx, by, 0.03, 0.17, 0.17, 0.2, M('fbf7ee'), 0.01)
    on('-y', by - 0.085, bx, 0.12, 0.11, 0.07, M('4a3a2e'), d=0.016)
    for k in range(4):
        box(bx - 0.075 + k * 0.05, by, 0.23, 0.05, 0.21, 0.02, M('e5533d' if k % 2 == 0 else 'fbf7ee'), 0.0)
    text('TIKET', '-y', by - 0.085, bx, 0.07, 0.035, M('d94a3c'), out=0.012)
    fence(-0.42, -0.42, 0.12, -0.42); fence(-0.42, -0.42, -0.42, 0.1)
    for k, c in enumerate(('e5533d', 'f2b632', '3d8bd4')):
        cyl(-0.3 + k * 0.035, -0.3, 0.03, 0.003, 0.2 + k * 0.03, M('ffffff'), seg=6)
        ball(-0.3 + k * 0.035, -0.3, 0.26 + k * 0.03, 0.035, M(c, rough=0.3), sq=(1, 1, 1.2), sub=2)
    bush(0.42, 0.4); bush(-0.42, 0.42, r=0.05)

def b_kos():
    yard()
    cx, cy, sx, sy = -0.08, 0.09, 0.62, 0.52
    fl = 0.26
    walls = ('fde9c9', 'f6dfb8', 'fde9c9')
    fy, fx = cy - sy / 2, cx + sx / 2
    for f in range(3):
        z = 0.03 + f * fl
        box(cx, cy, z, sx, sy, fl, M(walls[f]), 0.01)
        box(cx + 0.03, cy - 0.03, z + fl - 0.02, sx + 0.1, sy + 0.1, 0.022, M('2f9d8f'), 0.006)     # pelat lantai/selasar
        for k in range(3):
            u = cx - 0.2 + k * 0.2
            if f == 0 and k == 1:
                door('-y', fy, u, z, 0.1, 0.19, m=M('2f6f8f'))
            else:
                door('-y', fy, u - 0.045, z, 0.06, 0.17, m=M('8a5a30'))
                window('-y', fy, u + 0.045, z + 0.08, 0.07, 0.09, sill=False)
        for k in range(2):
            window('+x', fx, cy - 0.12 + k * 0.24, z + 0.08, 0.13, 0.11)
        if f > 0:                                                           # pagar selasar
            for k in range(10):
                box(cx - 0.3 + k * 0.073, fy - 0.07, z, 0.01, 0.01, 0.07, M('fbf7ee'), 0.0)
            box(cx + 0.03, fy - 0.07, z + 0.07, sx + 0.08, 0.016, 0.012, M('fbf7ee'), 0.0)
            box(fx + 0.07, cy - 0.03, z + 0.07, 0.016, sy + 0.08, 0.012, M('fbf7ee'), 0.0)
            for k in range(8):
                box(fx + 0.07, cy - 0.27 + k * 0.072, z, 0.01, 0.01, 0.07, M('fbf7ee'), 0.0)
    zt = 0.03 + 3 * fl
    hip(cx, cy, zt + 0.03, sx, sy, 0.17, M('2f9d8f', kind='bands', hx2='24857a', scale=55), over=0.08, ridge=0.45)
    sign('-y', fy - 0.08, cx, 0.03 + fl + 0.0, 0.26, 0.075, 'HOTEL', '2f6f8f', size=0.058, d=0.02)
    # jemuran & tandon air
    cyl(cx + 0.36, cy + 0.2, 0.03, 0.01, 0.2, M('8b979d'), seg=8); cyl(cx + 0.36, cy - 0.05, 0.03, 0.01, 0.2, M('8b979d'), seg=8)
    for k, c in enumerate(('e5533d', 'fbf7ee', '3d8bd4', 'f2b632')):
        box(cx + 0.36, cy - 0.01 + k * 0.055, 0.14, 0.008, 0.04, 0.07, M(c, rough=0.9), 0.0)
    cyl(cx - 0.36, cy + 0.26, 0.03, 0.012, 0.3, M('8b979d'), seg=8)
    cyl(cx - 0.36, cy + 0.26, 0.33, 0.06, 0.1, M('f29b32', rough=0.4), seg=16)
    # motor parkir
    for k in range(2):
        box(0.05 + k * 0.12, -0.38, 0.05, 0.03, 0.12, 0.05, M(('e5533d', '3d8bd4')[k], rough=0.4), 0.01)
        for s in (-1, 1):
            cyl(0.05 + k * 0.12, -0.38 + s * 0.055, 0.055, 0.025, 0.014, M('2a2a2a'), axis='x', seg=12)
    planter(-0.36, -0.37, w=0.14, c='f7d046'); tree(0.4, 0.4, s=0.9)

def b_gudang():
    yard(M('d6d2c6', kind='brick', hx2='c4c0b2', scale=14, rough=0.9), grass=False)
    cx, cy, sx, sy, h = -0.06, 0.08, 0.7, 0.6, 0.34
    box(cx, cy, 0.03, sx, sy, h, M('e9eef0', kind='bandsx', hx2='d3dbdf', scale=70, rough=0.6), 0.008)
    box(cx, cy, 0.03, sx + 0.012, sy + 0.012, 0.08, M('3d6f9d'), 0.006)
    fy, fx = cy - sy / 2, cx + sx / 2
    # atap lengkung (barrel) dari lempeng
    n = 10
    roofm = M('5a8fc0', kind='bandsy', hx2='4a7dad', scale=70, rough=0.5, metal=0.3)
    prev = None
    for k in range(n + 1):
        a = math.pi * k / n
        p = (cx + math.cos(a) * (sx / 2 + 0.04), 0.03 + h + math.sin(a) * 0.2)
        if prev:
            slab([(prev[0], cy - sy / 2 - 0.04, prev[1]), (p[0], cy - sy / 2 - 0.04, p[1]), (p[0], cy + sy / 2 + 0.04, p[1]), (prev[0], cy + sy / 2 + 0.04, prev[1])], 0.02, roofm, 0.0)
        prev = p
    arc = [(cx + math.cos(math.pi * k / n) * sx / 2, 0.03 + h + math.sin(math.pi * k / n) * 0.19) for k in range(n + 1)]
    for yy in (fy, cy + sy / 2):
        vs = [(x, yy, z) for x, z in arc] + [(x, yy + (0.01 if yy > cy else -0.01) * 0 + 0.0, z) for x, z in arc]
        solid([(x, yy, z) for x, z in arc] + [(cx, yy, 0.03 + h)], [(k, k + 1, n + 1) for k in range(n)], M('e9eef0'))
    # pintu gulung besar + pintu orang
    on('-y', fy, cx - 0.06, 0.03, 0.34, 0.27, M('3d6f9d'), d=0.016)
    on('-y', fy, cx - 0.06, 0.03, 0.31, 0.25, M('c9d1d6', kind='bands', hx2='aab4ba', scale=90, rough=0.4, metal=0.5), d=0.024)
    door('-y', fy, cx + 0.24, 0.03, 0.08, 0.18, m=M('3d6f9d'))
    for k in range(3):
        window('+x', fx, cy - 0.18 + k * 0.18, 0.22, 0.1, 0.07, sill=False)
    on('+x', fx, cy, 0.03, 0.2, 0.05, M('8b979d'), d=0.12)                  # dok muat
    sign('-y', fy - 0.0, cx - 0.06, 0.03 + h + 0.03, 0.24, 0.075, 'GUDANG', '3d6f9d', size=0.055, d=0.02)
    # palet & peti, drum, forklift
    for k, (x, y) in enumerate(((0.32, -0.32), (0.39, -0.2), (0.3, -0.18))):
        box(x, y, 0.03, 0.1, 0.1, 0.014, M('b8894f'), 0.0)
        crate(x, y, z=0.044, s=0.085, c=('c98b52', 'd9a060', 'b8773f')[k], rz=k * 0.2)
    crate(0.32, -0.32, z=0.112, s=0.07, c='d9a060', rz=0.4)
    for k in range(3):
        cyl(-0.38 + k * 0.07, -0.38, 0.03, 0.03, 0.085, M(('3d8bd4', 'e5533d', '3d8bd4')[k], rough=0.4, metal=0.3), seg=14)
    fx_, fy_ = 0.08, -0.38
    box(fx_, fy_, 0.05, 0.13, 0.08, 0.06, M('f2b632', rough=0.5), 0.012)
    box(fx_ - 0.03, fy_, 0.11, 0.06, 0.075, 0.07, M('3a3a3a'), 0.008)
    box(fx_ + 0.075, fy_, 0.04, 0.012, 0.07, 0.17, M('3a3a3a'), 0.0)
    box(fx_ + 0.12, fy_, 0.045, 0.08, 0.06, 0.008, M('8b979d'), 0.0)
    for s in (-1, 1):
        for q in (-0.04, 0.04):
            cyl(fx_ + q, fy_ + s * 0.04, 0.05, 0.022, 0.016, M('2a2a2a'), axis='y', seg=12)

def b_pabrik():
    yard(M('d6d2c6', kind='brick', hx2='c4c0b2', scale=14, rough=0.9), grass=False)
    cx, cy, sx, sy, h = -0.05, 0.02, 0.66, 0.5, 0.36
    box(cx, cy, 0.03, sx, sy, h, M('f1e6d4'), 0.01)
    box(cx, cy, 0.03, sx + 0.012, sy + 0.012, 0.09, M('c26a3f', kind='brick', hx2='a8552f', scale=40), 0.006)
    fy, fx = cy - sy / 2, cx + sx / 2
    # atap gergaji (3 gigi)
    roofm = M('5f86b5', kind='bandsy', hx2='4f76a5', scale=70, rough=0.5, metal=0.3)
    w = sx / 3
    for k in range(3):
        x0 = cx - sx / 2 + k * w
        z0 = 0.03 + h
        solid([(x0, cy - sy / 2, z0), (x0 + w, cy - sy / 2, z0), (x0 + w, cy + sy / 2, z0), (x0, cy + sy / 2, z0), (x0 + w, cy - sy / 2, z0 + 0.14), (x0 + w, cy + sy / 2, z0 + 0.14)],
              [(0, 1, 4), (3, 5, 2), (1, 2, 5, 4), (0, 3, 2, 1)], M('f1e6d4'))
        slab([(x0 - 0.01, cy - sy / 2 - 0.03, z0 + 0.005), (x0 + w, cy - sy / 2 - 0.03, z0 + 0.155), (x0 + w, cy + sy / 2 + 0.03, z0 + 0.155), (x0 - 0.01, cy + sy / 2 + 0.03, z0 + 0.005)], 0.02, roofm, 0.0)
        box(x0 + w + 0.001, cy, z0 + 0.03, 0.01, sy - 0.08, 0.09, M('a8dcf5', rough=0.08, emit=0.15), 0.0)
    on('-y', fy, cx - 0.14, 0.03, 0.2, 0.22, M('5f86b5'), d=0.016)
    on('-y', fy, cx - 0.14, 0.03, 0.18, 0.2, M('c9d1d6', kind='bands', hx2='aab4ba', scale=90, rough=0.4, metal=0.5), d=0.024)
    window('-y', fy, cx + 0.1, 0.2, 0.1, 0.1, sill=False); window('-y', fy, cx + 0.24, 0.2, 0.1, 0.1, sill=False)
    for k in range(3):
        window('+x', fx, cy - 0.15 + k * 0.15, 0.2, 0.09, 0.1, sill=False)
    sign('-y', fy, cx + 0.17, 0.05, 0.22, 0.07, 'PABRIK', 'c26a3f', size=0.05, d=0.016)
    # cerobong belang merah-putih (asap ditambahkan game di puncaknya)
    for (px, py, hh, r) in ((cx - 0.2, cy + 0.34, 0.95, 0.055), (cx + 0.0, cy + 0.36, 0.75, 0.045)):
        cyl(px, py, 0.03, r * 1.5, 0.1, M('8b979d'), seg=16)
        nb = 6
        for k in range(nb):
            cyl(px, py, 0.13 + k * (hh - 0.1) / nb, r * (1.25 - 0.25 * k / nb), (hh - 0.1) / nb + 0.002, M('e5533d' if k % 2 == 0 else 'fbf7ee', rough=0.6), r2=r * (1.25 - 0.25 * (k + 1) / nb), seg=18)
        cyl(px, py, 0.03 + hh, r * 1.08, 0.02, M('4a4a4a'), seg=18)
    # tangki & pipa
    tm = M('d5dde2', rough=0.3, metal=0.7)
    for (px, py) in ((cx + 0.3, cy + 0.36), (cx + 0.43, cy + 0.2)):
        cyl(px, py, 0.03, 0.075, 0.3, tm, seg=20)
        ball(px, py, 0.33, 0.075, tm, sq=(1, 1, 0.45), sub=3)
        cyl(px, py, 0.14, 0.078, 0.014, M('3d8bd4'), seg=20)
    cyl(cx + 0.36, cy + 0.28, 0.24, 0.014, 0.2, M('f2b632', rough=0.4), axis='x', seg=10).rotation_euler = (0, math.pi / 2, -math.pi / 4 - 0.35)
    crate(0.33, -0.34); crate(0.4, -0.25, c='d9a060'); crate(0.36, -0.3, z=0.086, s=0.06)
    for k in range(2):
        cyl(-0.38 + k * 0.07, -0.34, 0.03, 0.03, 0.085, M('45a35a', rough=0.4, metal=0.3), seg=14)
    bush(-0.42, 0.42, r=0.05)

def _soil(cx, cy, sx, sy, z=0.022):
    box(cx, cy, z, sx, sy, 0.016, M('8f623c', rough=1), 0.006)

def b_lahan():
    plate(1.0, M('86c95c', rough=0.95), h=0.025, r=0.1)
    _soil(-0.03, -0.03, 0.74, 0.74)
    crops = ('5fb84a', '7fcf52', '4fa843')
    for r in range(7):                                                      # bedengan + tanaman
        y = -0.36 + r * 0.105
        box(-0.03, y, 0.036, 0.72, 0.06, 0.02, M('7a5230', rough=1), 0.008)
        for k in range(11):
            x = -0.36 + k * 0.066
            if x > 0.14 and y > 0.12:
                continue
            hh = 0.035 + ((k * 7 + r * 3) % 5) * 0.006
            ball(x, y, 0.06 + hh * 0.5, 0.026, M(crops[(k + r) % 3], rough=0.9), sq=(1, 1, 1.5), sub=1)
            if r in (1, 4) and k % 2 == 0:
                ball(x, y, 0.1, 0.012, M('e5533d' if r == 1 else 'f2b632'), sub=1)
    # gubuk bambu beratap rumbia
    hx, hy = 0.3, 0.3
    for sx_ in (-0.07, 0.07):
        for sy_ in (-0.07, 0.07):
            cyl(hx + sx_, hy + sy_, 0.03, 0.01, 0.2, M('c9a45c'), seg=8)
    box(hx, hy, 0.1, 0.17, 0.17, 0.014, M('c9a45c'), 0.004)
    hip(hx, hy, 0.24, 0.17, 0.17, 0.1, M('b8894f', kind='bands', hx2='9a7040', scale=80), over=0.05, ridge=0.1)
    # orang-orangan sawah
    px, py = -0.22, 0.12
    cyl(px, py, 0.04, 0.008, 0.2, M('7a5230'), seg=8)
    box(px, py, 0.17, 0.16, 0.012, 0.012, M('7a5230'), 0.0, rz=math.pi / 4)
    box(px, py, 0.12, 0.07, 0.03, 0.07, M('e5533d', rough=0.9), 0.008, rz=math.pi / 4)
    ball(px, py, 0.245, 0.028, M('f1d9a8'), sub=2)
    cyl(px, py, 0.262, 0.05, 0.03, M('d9a441'), r2=0.004, seg=14)
    fence(-0.46, -0.46, 0.46, -0.46, c='c9a45c', h=0.07); fence(0.46, -0.46, 0.46, 0.14, c='c9a45c', h=0.07)
    box(0.36, -0.36, 0.03, 0.07, 0.05, 0.04, M('c98b52'), 0.006)            # keranjang panen
    for k in range(3):
        ball(0.345 + k * 0.016, -0.36, 0.075, 0.014, M('e5533d'), sub=1)
    cyl(-0.4, 0.38, 0.03, 0.035, 0.07, M('3d8bd4', rough=0.4), seg=12)      # tong air
    tree(0.4, -0.02, s=0.75)

def b_ternak():
    plate(1.0, M('86c95c', rough=0.95), h=0.025, r=0.1)
    cx, cy, sx, sy, h = -0.14, 0.14, 0.5, 0.42, 0.2
    box(cx, cy, 0.025, sx, sy, h, M('f7ecd6', kind='bandsx', hx2='e8dabd', scale=50), 0.01)
    gable(cx, cy, 0.025 + h, sx, sy, 0.16, M('f7ecd6'), M('c9523a', kind='bands', hx2='a84030', scale=60), axis='x', over=0.06)
    fy, fx = cy - sy / 2, cx + sx / 2
    door('-y', fy, cx - 0.1, 0.025, 0.1, 0.15, m=M('8a5a30'))
    for k in range(2):
        on('-y', fy, cx + 0.07 + k * 0.12, 0.1, 0.09, 0.07, M('4a3a2e'), d=0.016)   # jendela kawat
        on('-y', fy, cx + 0.07 + k * 0.12, 0.1, 0.008, 0.07, M('fbf7ee'), d=0.022)
    on('+x', fx, cy, 0.03, 0.09, 0.07, M('4a3a2e'), d=0.016)                 # pintu ayam
    slab([(fx, cy - 0.05, 0.05), (fx, cy + 0.05, 0.05), (fx + 0.12, cy + 0.05, 0.026), (fx + 0.12, cy - 0.05, 0.026)], 0.008, M('c9a45c'), 0.0)
    # kandang umbaran berpagar + ayam
    _soil(0.14, -0.2, 0.6, 0.4, z=0.02)
    fence(-0.18, -0.42, 0.44, -0.42, c='f4ead6', h=0.07); fence(0.44, -0.42, 0.44, 0.02, c='f4ead6', h=0.07)
    fence(-0.18, -0.42, -0.18, -0.08, c='f4ead6', h=0.07)
    hens = ((0.0, -0.3, 0), (0.12, -0.2, 1), (0.25, -0.33, 0), (0.33, -0.15, 2), (0.05, -0.12, 1), (0.2, -0.05, 0), (-0.08, -0.22, 2))
    for (x, y, c) in hens:
        col = ('fbf7ee', 'c98b52', 'f2d9a0')[c]
        ball(x, y, 0.062, 0.028, M(col, rough=0.9), sq=(1.25, 1, 1), sub=2)
        ball(x + 0.028, y - 0.005, 0.09, 0.016, M(col, rough=0.9), sub=2)
        ball(x + 0.032, y - 0.005, 0.107, 0.007, M('e5533d'), sub=1)
        cyl(x + 0.046, y - 0.005, 0.088, 0.005, 0.014, M('f29b32'), r2=0.001, axis='x', seg=6)
    box(0.3, -0.26, 0.036, 0.1, 0.04, 0.025, M('c9d1d6', rough=0.4), 0.004)       # tempat pakan
    # silo pakan
    sxx, syy = 0.33, 0.3
    for a in range(3):
        cyl(sxx + math.cos(a * 2.1) * 0.06, syy + math.sin(a * 2.1) * 0.06, 0.025, 0.008, 0.16, M('8b979d'), seg=6)
    cyl(sxx, syy, 0.14, 0.02, 0.07, M('d5dde2', rough=0.3, metal=0.6), r2=0.08, seg=18)
    cyl(sxx, syy, 0.21, 0.08, 0.2, M('d5dde2', rough=0.3, metal=0.6), seg=18)
    cyl(sxx, syy, 0.41, 0.085, 0.06, M('c9523a', rough=0.5), r2=0.01, seg=18)
    box(0.36, -0.02 + 0.08, 0.025, 0.07, 0.07, 0.05, M('e8c56a', kind='bands', hx2='d1ab4f', scale=80), 0.01)   # jerami
    bush(-0.42, -0.36); tree(-0.42, 0.44, s=0.7)

def b_sapi():
    plate(1.0, M('86c95c', rough=0.95), h=0.025, r=0.1)
    cx, cy, sx, sy, h = -0.15, 0.15, 0.48, 0.44, 0.26
    red = M('c8442f', kind='bandsx', hx2='b03a27', scale=45)
    box(cx, cy, 0.025, sx, sy, h, red, 0.01)
    fy, fx = cy - sy / 2, cx + sx / 2
    # atap gambrel (mansard) sejajar X
    a, b, z0 = sx / 2, sy / 2, 0.025 + h
    pr = [(-b - 0.04, -0.02), (-b * 0.55, 0.13), (0, 0.2), (b * 0.55, 0.13), (b + 0.04, -0.02)]
    solid([(cx - a, cy + py, z0 + max(0, pz)) for py, pz in pr[1:4]] + [(cx - a, cy - b, z0), (cx - a, cy + b, z0)] +
          [(cx + a, cy + py, z0 + max(0, pz)) for py, pz in pr[1:4]] + [(cx + a, cy - b, z0), (cx + a, cy + b, z0)],
          [(3, 0, 1, 2, 4), (9, 7, 6, 5, 8), (3, 8, 5, 0), (0, 5, 6, 1), (1, 6, 7, 2), (2, 7, 9, 4), (3, 4, 9, 8)], red)
    rm = M('6b5a4f', kind='bands', hx2='5a4a40', scale=60, rough=0.7)
    for k in range(4):
        (y0, q0), (y1, q1) = pr[k], pr[k + 1]
        slab([(cx - a - 0.05, cy + y0, z0 + q0 + 0.02), (cx + a + 0.05, cy + y0, z0 + q0 + 0.02), (cx + a + 0.05, cy + y1, z0 + q1 + 0.02), (cx - a - 0.05, cy + y1, z0 + q1 + 0.02)], 0.022, rm, 0.0)
    wt = M('fbf7ee')
    on('+x', fx, cy, 0.025, 0.2, 0.2, wt, d=0.016)                           # pintu lumbung silang
    on('+x', fx, cy, 0.035, 0.17, 0.18, M('a83a28'), d=0.024)
    for s in (-1, 1):
        o = on('+x', fx, cy, 0.115, 0.012, 0.23, wt, d=0.03)
        o.rotation_euler = (s * 0.75, 0, 0)
    on('+x', fx, cy, z0 + 0.04, 0.08, 0.07, wt, d=0.016); on('+x', fx, cy, z0 + 0.05, 0.06, 0.05, M('4a3a2e'), d=0.024)
    window('-y', fy, cx - 0.1, 0.12, 0.09, 0.09, sill=False); window('-y', fy, cx + 0.1, 0.12, 0.09, 0.09, sill=False)
    # padang berpagar + sapi
    fence(-0.2, -0.44, 0.45, -0.44, c='f4ead6', h=0.085); fence(0.45, -0.44, 0.45, 0.42, c='f4ead6', h=0.085)
    fence(-0.2, -0.44, -0.2, -0.1, c='f4ead6', h=0.085)
    def cow(x, y, rz, spot='2f2f2f'):
        d = Vector((math.cos(rz), math.sin(rz), 0))
        body = box(x, y, 0.07, 0.15, 0.07, 0.075, M('fbf7ee', rough=0.9), 0.02, rz)
        hp = Vector((x, y, 0)) + d * 0.095
        box(hp.x, hp.y, 0.105, 0.065, 0.055, 0.055, M('fbf7ee', rough=0.9), 0.016, rz)
        mp = hp + d * 0.035
        box(mp.x, mp.y, 0.105, 0.025, 0.045, 0.03, M('f2b0a8', rough=0.8), 0.008, rz)
        for (ox, oy, r) in ((0.03, 0.02, 0.03), (-0.04, -0.015, 0.035)):
            sp = Vector((x, y, 0)) + d * ox + Vector((-d.y, d.x, 0)) * oy
            ball(sp.x, sp.y, 0.135, r, M(spot, rough=0.9), sq=(1.2, 0.9, 0.35), sub=2)
        for ox in (-0.05, 0.05):
            for oy in (-0.022, 0.022):
                lp = Vector((x, y, 0)) + d * ox + Vector((-d.y, d.x, 0)) * oy
                cyl(lp.x, lp.y, 0.025, 0.011, 0.05, M('fbf7ee'), seg=8)
        for oy in (-0.022, 0.022):
            ep = hp + Vector((-d.y, d.x, 0)) * oy
            ball(ep.x, ep.y, 0.165, 0.011, M('4a3a2e'), sub=1)
    cow(0.12, -0.28, -0.4); cow(0.3, -0.1, 2.2, spot='8a5a30'); cow(0.3, 0.22, -1.2)
    for k in range(2):                                                      # jerami gulung
        cyl(-0.05 + k * 0.1, -0.12, 0.07, 0.045, 0.07, M('e8c56a', kind='bandsy', hx2='d1ab4f', scale=90), axis='x', seg=16)
    box(0.36, -0.36, 0.025, 0.12, 0.05, 0.04, M('8b979d'), 0.006)            # bak minum
    box(0.36, -0.36, 0.06, 0.1, 0.035, 0.008, M('7fc4e8', rough=0.05), 0.0)
    bush(-0.44, -0.4); tree(-0.44, 0.45, s=0.7)

# ------------------------------------------------- lingkungan (rumah warga, NPC)
def _car(x, y, c, rz=0.0):
    box(x, y, 0.05, 0.2, 0.1, 0.05, M(c, rough=0.3), 0.02, rz)
    box(x - 0.01 * math.cos(rz), y - 0.01 * math.sin(rz), 0.095, 0.11, 0.09, 0.04, M('5fb6dc', rough=0.08), 0.014, rz)
    d, n = Vector((math.cos(rz), math.sin(rz), 0)), Vector((-math.sin(rz), math.cos(rz), 0))
    for a in (-0.06, 0.06):
        for b in (-0.05, 0.05):
            q = Vector((x, y, 0)) + d * a + n * b
            o = cyl(q.x, q.y, 0.052, 0.022, 0.014, M('2a2a2a'), axis='y', seg=10)
            o.rotation_euler = (math.pi / 2, 0, rz)

def h_rumah1():
    """Rumah kampung satu lantai, atap pelana genteng, teras kecil."""
    yard(M('d9d0b8', kind='brick', hx2='c9bfa4', scale=22, rough=0.9), size=0.92)
    cx, cy, sx, sy, h = -0.08, 0.1, 0.5, 0.46, 0.28
    _house(cx, cy, sx, sy, h, 'fdf3dc', 'c9523a', 'a84030', rh=0.2)
    fy, fx = cy - sy / 2, cx + sx / 2
    door('-y', fy, cx - 0.1, 0.03, 0.09, 0.2, m=M('6b8f5a'))
    window('-y', fy, cx + 0.1, 0.12, 0.13, 0.12)
    window('+x', fx, cy - 0.1, 0.12, 0.11, 0.12); window('+x', fx, cy + 0.1, 0.12, 0.11, 0.12)
    box(cx, fy - 0.07, 0.03, sx, 0.14, 0.02, M('c9b79a'), 0.004)                 # teras
    for sgn in (-1, 1):
        cyl(cx + sgn * 0.22, fy - 0.12, 0.05, 0.012, 0.22, M('fbf7ee'), seg=8)
    slab([(cx - 0.27, fy, 0.3), (cx + 0.27, fy, 0.3), (cx + 0.27, fy - 0.15, 0.26), (cx - 0.27, fy - 0.15, 0.26)], 0.018, M('c9523a', kind='bandsx', hx2='a84030', scale=55), 0.0)
    fence(-0.42, -0.42, 0.1, -0.42, h=0.06); fence(0.3, -0.42, 0.42, -0.42, h=0.06, n=1); fence(0.42, -0.42, 0.42, 0.42, h=0.06)
    planter(0.2, -0.3, w=0.14); tree(0.3, 0.3, s=0.9); bush(-0.36, -0.3, r=0.05)
    for k, c in enumerate(('fbf7ee', '3d8bd4', 'e5533d')):                        # jemuran
        box(0.3, -0.05 + k * 0.06, 0.12, 0.008, 0.045, 0.07, M(c, rough=0.9), 0.0)
    cyl(0.3, -0.1, 0.03, 0.008, 0.17, M('8b979d'), seg=6); cyl(0.3, 0.12, 0.03, 0.008, 0.17, M('8b979d'), seg=6)

def h_rumah2():
    """Rumah dua lantai modern, atap limas biru, carport + mobil."""
    yard(M('ddd6c6', kind='brick', hx2='cdc5b3', scale=22, rough=0.9), size=0.92)
    cx, cy, sx, sy = -0.1, 0.1, 0.46, 0.46
    box(cx, cy, 0.03, sx, sy, 0.28, M('f4f1ea'), 0.012)
    box(cx - 0.03, cy + 0.03, 0.31, sx - 0.06, sy - 0.06, 0.24, M('e6edf2'), 0.012)
    fy, fx = cy - sy / 2, cx + sx / 2
    door('-y', fy, cx - 0.12, 0.03, 0.09, 0.2, m=M('34507a'))
    window('-y', fy, cx + 0.08, 0.1, 0.16, 0.14)
    window('+x', fx, cy, 0.1, 0.2, 0.14)
    f2y, f2x = cy + 0.03 - (sy - 0.06) / 2, cx - 0.03 + (sx - 0.06) / 2
    window('-y', f2y, cx - 0.03, 0.38, 0.2, 0.12); window('+x', f2x, cy + 0.03, 0.38, 0.18, 0.12)
    box(cx + 0.02, cy - 0.02, 0.3, sx + 0.06, sy + 0.06, 0.02, M('34507a'), 0.004)   # balkon/lis
    hip(cx - 0.03, cy + 0.03, 0.57, sx - 0.06, sy - 0.06, 0.16, M('3d6f9d', kind='bands', hx2='345f88', scale=55), over=0.07, ridge=0.25)
    box(0.3, 0.12, 0.26, 0.24, 0.34, 0.02, M('34507a'), 0.006)                    # carport
    for q in (-0.03, 0.27):
        cyl(0.4, q, 0.03, 0.01, 0.23, M('8b979d'), seg=8)
    _car(0.3, 0.12, 'e5533d', rz=math.pi / 2)
    fence(-0.42, -0.42, 0.42, -0.42, h=0.06, c='34507a'); planter(-0.3, -0.33, w=0.14, c='f7d046')
    bush(0.2, -0.32); tree(-0.38, 0.38, s=0.8)

def h_rumah3():
    """Rumah joglo: atap limas bertingkat, pendopo bertiang."""
    yard(M('d9d0b8', kind='brick', hx2='c9bfa4', scale=22, rough=0.9), size=0.92)
    cx, cy, sx, sy, h = -0.06, 0.08, 0.5, 0.5, 0.22
    box(cx, cy + 0.06, 0.03, sx, sy - 0.14, h, M('e9d2a8'), 0.01)
    box(cx, cy, 0.03, sx + 0.1, sy + 0.1, 0.03, M('b8a888'), 0.006)               # batur
    fy = cy + 0.06 - (sy - 0.14) / 2
    door('-y', fy, cx, 0.06, 0.1, 0.17, m=M('6b4a2e'))
    window('-y', fy, cx - 0.16, 0.12, 0.08, 0.1, frame=M('6b4a2e')); window('-y', fy, cx + 0.16, 0.12, 0.08, 0.1, frame=M('6b4a2e'))
    window('+x', cx + sx / 2, cy + 0.06, 0.12, 0.14, 0.1, frame=M('6b4a2e'))
    for sgn in (-1, 1):                                                         # tiang pendopo
        for q in (-0.26, -0.12):
            cyl(cx + sgn * 0.22, cy + q, 0.06, 0.014, 0.2, M('6b4a2e'), seg=8)
    rm = M('a8553a', kind='bands', hx2='8f4530', scale=60)
    hip(cx, cy, 0.28, sx + 0.08, sy + 0.08, 0.1, rm, over=0.06, ridge=0.5)        # atap bawah landai
    hip(cx, cy, 0.37, sx * 0.5, sy * 0.5, 0.2, rm, over=0.02, ridge=0.25)         # atap atas curam
    for k in range(3):                                                          # pot bunga
        cyl(-0.32 + k * 0.1, -0.36, 0.03, 0.025, 0.04, M('b8734a'), seg=10)
        ball(-0.32 + k * 0.1, -0.36, 0.09, 0.03, M('4faa45'), sub=2)
    tree(0.36, -0.3, s=0.85, c='5cb84f'); tree(0.38, 0.36, s=0.8); bush(-0.4, 0.36)
    cyl(0.2, -0.36, 0.03, 0.03, 0.05, M('8b979d'), seg=12)                       # sumur
    cyl(0.2, -0.36, 0.08, 0.026, 0.004, M('7fc4e8', rough=0.05), seg=12)

def h_ruko():
    """Deret ruko dua lantai (tiga unit, warna berbeda)."""
    yard(size=0.92)
    cols = ('f6d8b0', 'cfe3d6', 'f3c9c0')
    aw = (('e8833a', 'fbf7ee'), ('2f9d6f', 'fbf7ee'), ('3d8bd4', 'fbf7ee'))
    cy, sy = 0.1, 0.42
    fy = cy - sy / 2
    for k in range(3):
        cx = -0.3 + k * 0.24
        box(cx, cy, 0.03, 0.235, sy, 0.5, M(cols[k]), 0.01)
        on('-y', fy, cx, 0.03, 0.17, 0.19, M('8b979d', kind='bands', hx2='727d83', scale=90, rough=0.5), d=0.016) if k == 1 else on('-y', fy, cx, 0.03, 0.17, 0.19, GLASS(), d=0.016)
        awning('-y', fy, cx, 0.27, 0.22, 0.1, 0.04, aw[k][0], aw[k][1], n=4)
        window('-y', fy, cx - 0.05, 0.34, 0.07, 0.1, sill=False); window('-y', fy, cx + 0.05, 0.34, 0.07, 0.1, sill=False)
        box(cx, cy, 0.53, 0.24, sy + 0.02, 0.03, M('f4ead6'), 0.006)
        ac_unit(cx, cy + 0.05, 0.56) if k != 1 else cyl(cx, cy + 0.06, 0.56, 0.05, 0.08, M('f29b32', rough=0.4), seg=14)
    for k in range(2):
        window('+x', 0.058, cy - 0.1 + k * 0.2, 0.34, 0.1, 0.1, sill=False)
    on('+x', 0.058, cy, 0.08, 0.3, 0.14, M('e9a44a'), d=0.012)                   # mural/poster sisi
    for k in range(3):
        box(-0.36 + k * 0.1, -0.3, 0.05, 0.03, 0.11, 0.05, M(('e5533d', '3d8bd4', '2a2a2a')[k], rough=0.4), 0.01)
        for sgn in (-1, 1):
            cyl(-0.36 + k * 0.1, -0.3 + sgn * 0.05, 0.053, 0.023, 0.012, M('2a2a2a'), axis='x', seg=10)
    planter(0.22, -0.3, w=0.14); crate(0.36, -0.1); bush(0.38, 0.36); tree(0.36, 0.1, s=0.75)

def h_taman():
    """Taman kecil: air mancur, bangku, jalan setapak, lampu taman."""
    plate(0.96, M('86c95c', rough=0.95), h=0.025, r=0.1)
    box(0, 0, 0.022, 0.9, 0.12, 0.012, PAVE(), 0.0); box(0, 0, 0.022, 0.12, 0.9, 0.012, PAVE(), 0.0)
    cyl(0, 0, 0.025, 0.2, 0.012, PAVE(), seg=28)
    cyl(0, 0, 0.03, 0.15, 0.05, M('d9d2c2'), seg=28)
    cyl(0, 0, 0.076, 0.135, 0.006, M('7fc4e8', rough=0.05), seg=28)
    cyl(0, 0, 0.07, 0.025, 0.1, M('d9d2c2'), seg=12)
    cyl(0, 0, 0.17, 0.06, 0.015, M('d9d2c2'), seg=18)
    for k in range(6):
        a = k * math.tau / 6
        ball(math.cos(a) * 0.045, math.sin(a) * 0.045, 0.2 - 0.0, 0.014, M('d6f0fb', rough=0.05), sq=(1, 1, 2.2), sub=1)
    ball(0, 0, 0.23, 0.018, M('d6f0fb', rough=0.05), sq=(1, 1, 2.5), sub=1)
    for (x, y, rz) in ((0.28, -0.12, 0), (-0.28, 0.12, 0), (0.12, 0.28, math.pi / 2), (-0.12, -0.28, math.pi / 2)):   # bangku
        box(x, y, 0.06, 0.14, 0.04, 0.012, M('b8773f'), 0.004, rz)
        d = Vector((math.cos(rz), math.sin(rz), 0))
        for sgn in (-1, 1):
            box(x + d.x * sgn * 0.055, y + d.y * sgn * 0.055, 0.025, 0.014, 0.03, 0.04, M('4a4a4a'), 0.0, rz)
    tree(0.33, 0.33, s=1.1); tree(-0.33, -0.33, s=1.0, c='5cb84f'); tree(-0.34, 0.33, s=0.9, c='67c257')
    flowers(0.3, -0.33); flowers(0.38, -0.25, c='ff7ab0'); flowers(0.22, -0.38, c='f7d046'); bush(-0.2, 0.38)
    for (x, y) in ((0.14, -0.14), (-0.14, 0.14)):                               # lampu taman
        cyl(x, y, 0.03, 0.008, 0.18, M('3a4a44'), seg=8)
        ball(x, y, 0.225, 0.022, M('fff0b0', emit=2.5), sub=2)

# ------------------------------------------------------------- jembatan
_flat = {}
def MF(hx):
    """Material tanpa bayangan (emisi murni): warna sRGB persis sama dengan jalan yang digambar game."""
    if NIGHT:
        return _night_mat(hx, 1.0, 0)
    if hx in _flat:
        return _flat[hx]
    m = bpy.data.materials.new('flat' + hx)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.remove(nt.nodes['Principled BSDF'])
    e = nt.nodes.new('ShaderNodeEmission')
    e.inputs['Color'].default_value = rgb(hx)
    e.inputs['Strength'].default_value = 1.0
    nt.links.new(e.outputs[0], nt.nodes['Material Output'].inputs['Surface'])
    _flat[hx] = m
    return m

BR_Y1, BR_Y0, BR_Z = 1.64, -1.8, 0.15     # ujung utara (v=7,36), ujung selatan (v=10,8), tinggi dek

def b_jembatan(part=0):
    """Jembatan batu melengkung di atas sungai (jalan i=4). part 0 = badan + pagar jauh,
    part 1 = HANYA pagar & lampu sisi dekat (dilapis di atas kendaraan oleh game)."""
    stone, stone2, cap = M('d9d0bb', kind='brick', hx2='c7bda6', scale=30, rough=0.9), M('b3a385', kind='brick', hx2='a39376', scale=26, rough=0.9), M('ebe5d6')
    L = BR_Y1 - BR_Y0
    cy = (BR_Y1 + BR_Y0) / 2
    def parapet(x):
        box(x, cy, BR_Z, 0.06, L - 0.5, 0.085, stone, 0.006)
        box(x, cy, BR_Z + 0.085, 0.085, L - 0.46, 0.018, cap, 0.004)
        n = 7
        for k in range(n + 1):
            y = BR_Y0 + 0.25 + (L - 0.5) * k / n
            box(x, y, BR_Z, 0.085, 0.085, 0.125, stone, 0.008)
            if k in (1, n - 1):                                               # lampu jembatan
                cyl(x, y, BR_Z + 0.125, 0.01, 0.22, M('3a4a44', rough=0.5), seg=8)
                ball(x, y, BR_Z + 0.37, 0.03, M('fff0b0', emit=3.0), sub=2)
    if part == 1:
        parapet(0.47)
        return
    parapet(-0.47)
    # balok sisi di bawah dek (kedua sisi) + pangkal jembatan di tepi sungai
    piers = (-0.85, 0.35)
    for x0 in (-0.47, 0.47):
        box(x0, cy, 0.06, 0.06, L - 0.5, BR_Z - 0.06, stone2, 0.006)
    for ya in (BR_Y0 + 0.42, BR_Y1 - 0.3):
        box(0, ya, -0.02, 1.0, 0.3, BR_Z, stone2, 0.01)
    for y in piers:                                                           # pilar + pemecah arus
        box(0, y, -0.02, 1.0, 0.2, BR_Z, stone2, 0.01)
        solid([(0.5, y - 0.1, -0.02), (0.5, y + 0.1, -0.02), (0.62, y, -0.02), (0.5, y - 0.1, 0.07), (0.5, y + 0.1, 0.07), (0.62, y, 0.07)],
              [(0, 2, 1), (3, 4, 5), (0, 3, 5, 2), (1, 2, 5, 4), (0, 1, 4, 3)], stone)
    box(0, cy, BR_Z - 0.05, 1.0, L - 0.5, 0.05, stone, 0.004)                   # pelat dek
    # permukaan jalan TANPA bayangan supaya menyatu dengan jalan game: trotoar, kerb, aspal, marka
    def strip(hw, hx, dz):
        y0, y1 = BR_Y0 + 0.25, BR_Y1 - 0.25
        solid([(-hw, y0, BR_Z + dz), (hw, y0, BR_Z + dz), (hw, y1, BR_Z + dz), (-hw, y1, BR_Z + dz)], [(0, 1, 2, 3)], MF(hx))
        for (ya, yb) in ((BR_Y0, y0), (BR_Y1, y1)):                            # landaian ke jalan
            solid([(-hw, ya, dz), (hw, ya, dz), (hw, yb, BR_Z + dz), (-hw, yb, BR_Z + dz)], [(0, 1, 2, 3)], MF(hx))
    strip(0.5, 'ebe5d6', 0.001); strip(0.36, 'cfc7b6', 0.002); strip(0.33, 'aab1b7', 0.003)
    y = BR_Y0 + 0.3
    while y < BR_Y1 - 0.4:
        solid([(-0.012, y, BR_Z + 0.004), (0.012, y, BR_Z + 0.004), (0.012, y + 0.18, BR_Z + 0.004), (-0.012, y + 0.18, BR_Z + 0.004)], [(0, 1, 2, 3)], MF('fffdf3'))
        y += 0.32

# ------------------------------------------------------- alam & properti
def p_pohon1():
    cyl(0, 0, 0, 0.05, 0.32, M('7a5230', rough=0.9), r2=0.035, seg=12)
    for (x, y, z, r, c) in ((0, 0, 0.55, 0.26, '4faa45'), (0.16, -0.1, 0.45, 0.18, '3f9440'), (-0.14, 0.1, 0.48, 0.18, '45a04a'),
                            (0.05, -0.05, 0.75, 0.17, '67c257'), (-0.1, -0.14, 0.42, 0.15, '3a8f3f'), (0.12, 0.12, 0.6, 0.16, '5cb84f')):
        ball(x, y, z, r, M(c, rough=0.92), sub=3)

def p_pohon2():
    cyl(0, 0, 0, 0.04, 0.26, M('6b4a2e', rough=0.9), r2=0.03, seg=12)
    for k, (z, r, c) in enumerate(((0.2, 0.26, '2f8a3c'), (0.38, 0.21, '3a9a45'), (0.55, 0.15, '4faa45'), (0.7, 0.09, '67c257'))):
        cyl(0, 0, z, r, 0.24, M(c, rough=0.92), r2=0.02, seg=16)

def p_pohon3():
    cyl(0, 0, 0, 0.045, 0.3, M('8a5a30', rough=0.9), r2=0.03, seg=12)
    ball(0, 0, 0.5, 0.27, M('7fc257', rough=0.92), sq=(1, 1, 0.85), sub=3)
    ball(0.12, -0.08, 0.62, 0.17, M('95d166', rough=0.92), sub=3)
    ball(-0.14, 0.06, 0.42, 0.17, M('5cb84f', rough=0.92), sub=3)
    for k in range(7):                                                      # bunga/buah
        a = k * 0.9
        ball(math.cos(a) * 0.2 * (0.6 + k % 3 * 0.2), -abs(math.sin(a)) * 0.2 - 0.02, 0.45 + (k % 4) * 0.07, 0.025, M('f29b32' if k % 2 else 'ff7a59'), sub=1)

def p_kelapa():
    seg, p = 9, Vector((0, 0, 0))
    for k in range(seg):                                                    # batang melengkung
        q = p + Vector((0.018 + k * 0.004, -0.008, 0.095))
        o = cyl(0, 0, 0, 0.034 - k * 0.0015, (q - p).length + 0.01, M('a8845a' if k % 2 else '967248', rough=0.9), seg=10)
        o.location = (p + q) / 2
        o.rotation_euler = (q - p).to_track_quat('Z', 'Y').to_euler()
        p = q
    for k in range(9):                                                      # pelepah
        a = k * math.tau / 9 + 0.2
        d = Vector((math.cos(a), math.sin(a), 0))
        s = Vector((-d.y, d.x, 0))
        pts = [p + d * (t * 0.36) + Vector((0, 0, 0.06 * math.sin(t * 2.3) - 0.2 * t * t)) for t in (0, 0.33, 0.66, 1)]
        wd = (0.03, 0.06, 0.05, 0.008)
        for j in range(3):
            slab([tuple(pts[j] - s * wd[j]), tuple(pts[j] + s * wd[j]), tuple(pts[j + 1] + s * wd[j + 1]), tuple(pts[j + 1] - s * wd[j + 1])], 0.008,
                 M('3f9d45' if k % 2 else '56b84f', rough=0.85), 0.0)
    for k in range(3):
        ball(p.x + math.cos(k * 2.1) * 0.035, p.y + math.sin(k * 2.1) * 0.035, p.z - 0.04, 0.032, M('6b4a2e'), sub=2)

def p_lampu():
    cyl(0, 0, 0, 0.03, 0.04, M('3a4a44'), seg=12)
    cyl(0, 0, 0.04, 0.012, 0.52, M('3a4a44', rough=0.5), seg=10)
    box(0.05, -0.05, 0.54, 0.14, 0.012, 0.012, M('3a4a44'), 0.0, rz=-math.pi / 4)
    box(0.1, -0.1, 0.5, 0.07, 0.045, 0.03, M('3a4a44'), 0.008, rz=-math.pi / 4)
    box(0.1, -0.1, 0.49, 0.055, 0.035, 0.012, M('fff0b0', emit=4), 0.0, rz=-math.pi / 4)

# ------------------------------------------------------------- kendaraan
def _wheel(x, y, r=0.05, w=0.03):
    cyl(x, y, r, r, w, M('2a2a2a', rough=0.8), axis='y', seg=18)
    cyl(x, y + (0.006 if y > 0 else -0.006), r, r * 0.5, w, M('c9d1d6', rough=0.3, metal=0.7), axis='y', seg=12)

def _car_body(L, Wd, h1, h2, col, roofc, cab0, cab1, slant=0.05):
    """Badan mobil: bak bawah membulat + kabin trapesium (kaca miring)."""
    box(0, 0, 0.045, L, Wd, h1, col, 0.035)
    a, b, z0, z1 = cab0, cab1, 0.045 + h1 - 0.01, 0.045 + h1 + h2
    w0, w1 = Wd / 2 - 0.004, Wd / 2 - 0.022
    vs = [(a, -w0, z0), (b, -w0, z0), (b, w0, z0), (a, w0, z0),
          (a + slant * 0.5, -w1, z1), (b - slant, -w1, z1), (b - slant, w1, z1), (a + slant * 0.5, w1, z1)]
    solid(vs, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7), (3, 2, 1, 0)], roofc, bevel=0.012)
    gl = M('4a9cc8', rough=0.05)
    e = 0.003
    solid([(b + e, -w0 + 0.02, z0 + 0.012), (b + e, w0 - 0.02, z0 + 0.012), (b - slant + e, w1 - 0.012, z1 - 0.014), (b - slant + e, -w1 + 0.012, z1 - 0.014)], [(0, 1, 2, 3)], gl)
    r0, r1 = a - e, a + slant * 0.5 - e                                          # kaca belakang + lampu rem
    solid([(r0, -w0 + 0.03, z0 + 0.02), (r0, w0 - 0.03, z0 + 0.02), (r1, w1 - 0.02, z1 - 0.02), (r1, -w1 + 0.02, z1 - 0.02)], [(0, 1, 2, 3)], gl)
    for sg in (-1, 1):
        box(-L / 2 - 0.002, sg * (Wd / 2 - 0.035), 0.1, 0.006, 0.03, 0.03, M('d93a2e', emit=1.2), 0.0)
    return z0, z1, w0, w1, gl

def _side_glass(x0, x1, z0, z1, w0, w1, gl, n):
    dw = (x1 - x0) / n
    for k in range(n):
        a, b = x0 + k * dw + 0.008, x0 + (k + 1) * dw - 0.008
        for sg in (-1, 1):                                                      # kedua sisi (sisi +y terlihat di tampak belakang)
            solid([(a, sg * (w0 + 0.003), z0 + 0.014), (b, sg * (w0 + 0.003), z0 + 0.014), (b, sg * (w1 + 0.003), z1 - 0.016), (a, sg * (w1 + 0.003), z1 - 0.016)], [(0, 1, 2, 3)], gl)

def _lights(x, w, z):
    for sgn in (-1, 1):
        ball(x, sgn * w, z, 0.02, M('fff3c4', emit=2.5), sq=(0.4, 1, 0.8), sub=2)

def v_angkot(col='2fa866', strip='f2b632'):
    g = M(col, rough=0.3)
    z0, z1, w0, w1, gl = _car_body(0.52, 0.23, 0.115, 0.125, g, M('f4f1e6', rough=0.35), -0.25, 0.2, slant=0.07)
    _side_glass(-0.22, 0.12, z0, z1, w0, w1, gl, 3)
    box(0.0, -0.117, 0.105, 0.5, 0.006, 0.022, M(strip), 0.0)
    box(0.0, 0.117, 0.105, 0.5, 0.006, 0.022, M(strip), 0.0)
    box(-0.02, -0.118, 0.06, 0.1, 0.004, 0.09, M('1f7a48', rough=0.5), 0.0)      # pintu samping terbuka
    _lights(0.262, 0.08, 0.1)
    box(0.265, 0, 0.05, 0.02, 0.21, 0.03, M('3a3a3a'), 0.006)
    box(0.262, 0, 0.1, 0.006, 0.09, 0.03, M('2a2a2a'), 0.0)
    box(-0.03, 0, z1, 0.22, 0.09, 0.03, M('f2b632'), 0.008)                      # papan trayek
    for sgn in (-1, 1):
        _wheel(0.16, sgn * 0.105); _wheel(-0.16, sgn * 0.105)

def v_truck(cabc='f29b32', boxc='f7f4ec', boxc2='e2ddd0'):
    box(0.0, 0, 0.065, 0.62, 0.2, 0.03, M('3a3a3a'), 0.006)
    cab = M(cabc, rough=0.3)
    box(0.235, 0, 0.075, 0.17, 0.23, 0.11, cab, 0.03)
    a, b, z0, z1, w0, w1 = 0.15, 0.32, 0.175, 0.29, 0.111, 0.1
    solid([(a, -w0, z0), (b, -w0, z0), (b, w0, z0), (a, w0, z0), (a, -w1, z1), (b - 0.04, -w1, z1), (b - 0.04, w1, z1), (a, w1, z1)],
          [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7), (3, 2, 1, 0)], cab, bevel=0.012)
    gl = M('4a9cc8', rough=0.05)
    solid([(b + 0.003, -w0 + 0.02, z0 + 0.012), (b + 0.003, w0 - 0.02, z0 + 0.012), (b - 0.037, w1 - 0.012, z1 - 0.014), (b - 0.037, -w1 + 0.012, z1 - 0.014)], [(0, 1, 2, 3)], gl)
    solid([(a + 0.03, -w0 - 0.003, z0 + 0.014), (b - 0.03, -w0 - 0.003, z0 + 0.014), (b - 0.06, -w1 - 0.003, z1 - 0.016), (a + 0.03, -w1 - 0.003, z1 - 0.016)], [(0, 1, 2, 3)], gl)
    box(-0.1, 0, 0.095, 0.43, 0.24, 0.26, M(boxc, kind='bandsx', hx2=boxc2, scale=60, rough=0.5), 0.014)
    box(-0.1, -0.122, 0.2, 0.34, 0.004, 0.06, M('2f9d6f'), 0.0)
    box(-0.1, -0.122, 0.17, 0.34, 0.004, 0.018, M('f29b32'), 0.0)
    box(-0.1, 0.122, 0.2, 0.34, 0.004, 0.06, M('2f9d6f'), 0.0)
    box(-0.1, 0.122, 0.17, 0.34, 0.004, 0.018, M('f29b32'), 0.0)
    box(-0.317, 0, 0.11, 0.004, 0.2, 0.22, M('e4dfd2'), 0.0)                      # pintu boks belakang
    box(-0.32, 0, 0.11, 0.004, 0.008, 0.22, M('8b979d'), 0.0)
    for sg in (-1, 1):
        box(-0.312, sg * 0.1, 0.07, 0.006, 0.03, 0.02, M('d93a2e', emit=1.2), 0.0)
    _lights(0.322, 0.085, 0.11)
    box(0.33, 0, 0.06, 0.02, 0.22, 0.03, M('c9d1d6', rough=0.4), 0.006)
    for sgn in (-1, 1):
        _wheel(0.23, sgn * 0.105, r=0.055); _wheel(-0.12, sgn * 0.105, r=0.055); _wheel(-0.24, sgn * 0.105, r=0.055)

def _rider(shirt, helm, x=-0.03):
    box(x, 0, 0.13, 0.06, 0.065, 0.1, M(shirt, rough=0.8), 0.022)
    ball(x + 0.01, 0, 0.268, 0.036, M(helm, rough=0.3), sub=3)
    box(x + 0.036, 0, 0.258, 0.012, 0.046, 0.024, M('2a2a2a', rough=0.1), 0.004)
    for sgn in (-1, 1):
        box(x + 0.065, sgn * 0.036, 0.185, 0.09, 0.017, 0.017, M(shirt, rough=0.8), 0.006)
        box(x + 0.03, sgn * 0.032, 0.07, 0.03, 0.022, 0.075, M('3a4a5a'), 0.008)

def _bike(col):
    for x in (-0.11, 0.11):
        cyl(x, 0, 0.045, 0.045, 0.024, M('2a2a2a'), axis='y', seg=18)
        cyl(x, 0, 0.045, 0.02, 0.028, M('c9d1d6', metal=0.7, rough=0.3), axis='y', seg=10)
    c = M(col, rough=0.3)
    box(-0.02, 0, 0.05, 0.2, 0.055, 0.06, c, 0.022)
    box(-0.06, 0, 0.11, 0.14, 0.048, 0.022, M('2a2a2a'), 0.01)
    box(0.085, 0, 0.06, 0.03, 0.065, 0.1, c, 0.014)
    box(0.11, 0, 0.085, 0.06, 0.03, 0.012, c, 0.004)
    cyl(0.1, 0, 0.165, 0.007, 0.13, M('3a3a3a'), axis='y', seg=8)
    ball(0.117, 0, 0.14, 0.018, M('fff3c4', emit=2.5), sub=2)

def v_motor(bike='e5533d', shirt='3d8bd4', helm='f2b632'):
    _bike(bike); _rider(shirt, helm)

def v_kurir():
    _bike('2f9d6f'); _rider('2f9d6f', '2f9d6f')
    box(-0.125, 0, 0.115, 0.09, 0.09, 0.09, M('2f9d6f', rough=0.5), 0.012)       # boks antar
    box(-0.125, -0.046, 0.14, 0.06, 0.003, 0.04, M('fbf7ee'), 0.0)
    box(-0.125, 0, 0.205, 0.094, 0.094, 0.01, M('f2b632'), 0.004)

def _person(shirt, pants, hair, skin='f1c9a0', extra=None, step=0):
    st = step * 0.032                                                            # langkah: kaki & lengan berayun berlawanan
    for sgn in (-1, 1):                                                         # kaki + sepatu
        box(sgn * st, sgn * 0.018, 0.012 + abs(st) * (0.25 if sgn < 0 else 0), 0.028, 0.026, 0.085, M(pants, rough=0.85), 0.01)
        box(0.006 + sgn * st * 1.3, sgn * 0.018, abs(st) * (0.25 if sgn < 0 else 0), 0.04, 0.028, 0.016, M('3a3a3a'), 0.006)
    box(0, 0, 0.095, 0.05, 0.075, 0.095, M(shirt, rough=0.85), 0.02)            # badan
    for sgn in (-1, 1):                                                         # lengan
        box(0.004 - sgn * st * 0.8, sgn * 0.047, 0.1, 0.024, 0.022, 0.08, M(shirt, rough=0.85), 0.009)
        ball(0.004 - sgn * st * 1.2, sgn * 0.047, 0.095, 0.013, M(skin, rough=0.7), sub=2)
    cyl(0, 0, 0.185, 0.014, 0.014, M(skin, rough=0.7), seg=10)
    ball(0, 0, 0.235, 0.043, M(skin, rough=0.7), sub=3)                         # kepala
    ball(-0.006, 0, 0.247, 0.044, M(hair, rough=0.6), sq=(1, 1.02, 0.9), sub=3)  # rambut
    for sgn in (-1, 1):
        ball(0.04, sgn * 0.016, 0.235, 0.006, M('2a2a2a'), sub=1)
    if extra:
        extra()

def c_staf(step=0):
    def bag():
        box(0.02, 0.052, 0.07, 0.04, 0.02, 0.05, M('f2b632'), 0.008)
    _person('e5533d', '34507a', '3a2a20', extra=bag, step=step)

def c_bos(step=0):
    def tie():
        box(0.026, 0, 0.12, 0.004, 0.014, 0.06, M('d94a3c'), 0.0)
        box(0.026, 0, 0.165, 0.004, 0.03, 0.02, M('fbf7ee'), 0.0)
    _person('34507a', '2a2f3a', '2a2a2a', extra=tie, step=step)

def c_payung(step=0):
    def umb():
        cyl(0.02, -0.04, 0.11, 0.005, 0.25, M('3a3a3a'), seg=8)
        for k in range(8):
            a0, a1 = k * math.pi / 4, (k + 1) * math.pi / 4
            r, zt, x, y = 0.15, 0.4, 0.02, -0.04
            solid([(x, y, zt), (x + math.cos(a0) * r, y + math.sin(a0) * r, zt - 0.06), (x + math.cos(a1) * r, y + math.sin(a1) * r, zt - 0.06)],
                  [(0, 1, 2)], M('3d8bd4' if k % 2 else 'f7f4ec', rough=0.8))
    _person('45a35a', '34507a', '3a2a20', extra=umb, step=step)

def _shrink(k):
    bpy.context.view_layer.update()
    sc = Matrix.Scale(k, 4)
    for o in list(bpy.context.scene.collection.objects):
        if o.type == 'MESH':
            o.matrix_world = sc @ o.matrix_world

def c_ibu(step=0):
    """Ibu berhijab membawa tas belanja."""
    def x():
        ball(-0.002, 0, 0.238, 0.049, M('f3c6d6', rough=0.8), sq=(1, 1.04, 1.02), sub=3)      # hijab menutup kepala
        ball(0.03, 0, 0.23, 0.031, M('f1c9a0', rough=0.7), sq=(0.7, 0.95, 1.0), sub=3)        # wajah
        for sg in (-1, 1):
            ball(0.051, sg * 0.013, 0.235, 0.005, M('2a2a2a'), sub=1)
        box(-0.002, 0, 0.165, 0.06, 0.088, 0.045, M('f3c6d6', rough=0.8), 0.016)               # juntai hijab
        box(0.0, 0, 0.06, 0.056, 0.082, 0.05, M('7a5a9a', rough=0.85), 0.014)                  # rok panjang
        box(0.02, -0.058, 0.05, 0.04, 0.016, 0.05, M('45a35a'), 0.006)                         # tas belanja
    _person('8e6bb0', '7a5a9a', 'f3c6d6', extra=x, step=step * 0.6)

def c_tani(step=0):
    """Petani bercaping memanggul cangkul."""
    def x():
        cyl(0, 0, 0.262, 0.075, 0.04, M('d9a441', rough=0.8), r2=0.006, seg=18)                # caping
        o = cyl(0, 0.05, 0.2, 0.006, 0.26, M('7a5230'), seg=6)                                 # gagang cangkul
        o.rotation_euler = (0.5, 0, 0)
        box(0.0, 0.11, 0.3, 0.05, 0.012, 0.035, M('8b979d', metal=0.5, rough=0.4), 0.004)
    _person('9a7a4a', '4a4a3a', '2a2a2a', skin='d9a878', extra=x, step=step)

def c_anak(step=0):
    """Anak SD berseragam putih-merah, bertopi & beransel."""
    def x():
        box(-0.034, 0, 0.1, 0.03, 0.06, 0.075, M('3d8bd4'), 0.012)                             # ransel
        ball(0, 0, 0.262, 0.04, M('c8342c', rough=0.6), sq=(1, 1, 0.5), sub=3)                 # topi
        box(0.03, 0, 0.255, 0.035, 0.05, 0.008, M('c8342c'), 0.003)
    _person('fbf7ee', 'c8342c', '2a2a2a', extra=x, step=step)
    _shrink(0.78)

def c_batik(step=0):
    """Pegawai berbaju batik."""
    def x():
        box(0, 0, 0.097, 0.052, 0.077, 0.09, M('8a4b22', kind='brick', hx2='e0b060', scale=95, rough=0.8), 0.02)
    _person('8a4b22', '2a2f3a', '2a2a2a', extra=x, step=step)

def p_payung():
    table(0, 0, z=0, s=1.9, parasol=('e5533d', 'fbf7ee'))

def _hull(L, Wd, h, col, trim):
    """Lambung perahu: haluan & buritan meruncing, dipotong di garis air (z=0)."""
    xs = (-L / 2, -L * 0.32, L * 0.25, L / 2)
    ws = (Wd * 0.25, Wd / 2, Wd / 2, 0.012)
    vs = []
    for x, w in zip(xs, ws):
        vs += [(x, -w * 0.6, 0.0), (x, w * 0.6, 0.0), (x, -w, h), (x, w, h)]
    fs = [(0, 1, 3, 2), (13, 12, 14, 15)]
    for k in range(3):
        o = k * 4
        fs += [(o, o + 4, o + 5, o + 1), (o + 2, o + 3, o + 7, o + 6), (o, o + 2, o + 6, o + 4), (o + 1, o + 5, o + 7, o + 3)]
    solid(vs, fs, col, bevel=0.006)
    for x, w in zip(xs[1:3], ws[1:3]):                                           # bangku
        box(x, 0, h - 0.02, 0.03, w * 1.8, 0.012, trim, 0.0)
    box(0, 0, h - 0.004, L * 0.9, 0.012, 0.012, trim, 0.0)

def w_perahu():
    """Perahu layar nelayan (jukung) bercadik."""
    _hull(0.5, 0.13, 0.07, M('c9794b', rough=0.6), M('7a4a2a'))
    box(-0.02, 0, 0.066, 0.3, 0.1, 0.006, M('e2c08a'), 0.0)
    for sgn in (-1, 1):                                                         # cadik
        cyl(0.0, sgn * 0.16, 0.02, 0.012, 0.42, M('e2c08a'), axis='x', seg=8)
        for x in (-0.1, 0.1):
            cyl(x, sgn * 0.08, 0.06, 0.006, 0.17, M('7a4a2a'), axis='y', seg=6)
    cyl(0.03, 0, 0.06, 0.008, 0.42, M('7a4a2a'), seg=8)                          # tiang
    solid([(0.035, 0, 0.46), (0.035, 0, 0.12), (-0.2, 0, 0.12), (0.035, 0.006, 0.46), (0.035, 0.006, 0.12), (-0.2, 0.006, 0.12)],
          [(0, 1, 2), (5, 4, 3), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)], M('fff7e6', rough=0.9))
    solid([(0.045, 0, 0.4), (0.045, 0, 0.14), (0.2, 0, 0.14), (0.045, 0.006, 0.4), (0.045, 0.006, 0.14), (0.2, 0.006, 0.14)],
          [(0, 1, 2), (5, 4, 3), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)], M('e5533d', rough=0.9))
    box(-0.12, 0, 0.07, 0.03, 0.04, 0.07, M('3d8bd4', rough=0.8), 0.01)          # nelayan
    ball(-0.12, 0, 0.165, 0.022, M('f1c9a0'), sub=2)
    cyl(-0.12, 0, 0.175, 0.045, 0.025, M('d9a441'), r2=0.004, seg=14)            # caping

def w_perahu2():
    """Perahu motor beratap (angkutan sungai)."""
    _hull(0.5, 0.15, 0.075, M('4f8fbf', rough=0.5), M('f4ead6'))
    box(0.0, 0, 0.074, 0.42, 0.13, 0.008, M('f4ead6'), 0.0)
    for x in (-0.14, 0.1):
        for sgn in (-1, 1):
            cyl(x, sgn * 0.055, 0.08, 0.006, 0.1, M('f4ead6'), seg=6)
    box(-0.02, 0, 0.18, 0.3, 0.14, 0.014, M('e5533d', rough=0.7), 0.004)         # atap
    for k in range(3):
        box(-0.12 + k * 0.09, 0, 0.082, 0.03, 0.1, 0.03, M(('f2b632', '45a35a', 'e8833a')[k]), 0.006)   # muatan
    box(-0.23, 0, 0.07, 0.04, 0.04, 0.05, M('3a3a3a'), 0.008)                    # mesin tempel

def a_balon():
    """Balon udara bergaris merah-putih dengan keranjang."""
    n = 12
    for k in range(n):                                                          # kelopak balon (irisan bola memanjang)
        a0, a1 = k * math.tau / n, (k + 1) * math.tau / n
        vs, fs = [], []
        rings = 9
        for r in range(rings + 1):
            t = r / rings
            ph = math.pi * (0.04 + 0.96 * t)
            rad = math.sin(ph) * 0.42 * (1.0 if t < 0.55 else 1.0 - 0.35 * ((t - 0.55) / 0.45) ** 1.5)
            z = 0.75 + math.cos(ph) * 0.48
            vs += [(math.cos(a0) * rad, math.sin(a0) * rad, z), (math.cos(a1) * rad, math.sin(a1) * rad, z)]
        for r in range(rings):
            fs.append((2 * r, 2 * r + 1, 2 * r + 3, 2 * r + 2))
        solid(vs, fs, M('e5533d' if k % 2 == 0 else 'fbf7ee', rough=0.6), smooth=True)
    cyl(0, 0, 0.26, 0.12, 0.03, M('f2b632'), seg=16)
    box(0, 0, 0.02, 0.13, 0.13, 0.1, M('b8773f', kind='bands', hx2='9a6230', scale=90), 0.012)   # keranjang
    for sx_ in (-0.055, 0.055):
        for sy_ in (-0.055, 0.055):
            cyl(sx_, sy_, 0.12, 0.004, 0.15, M('6b4a2e'), seg=6)
    ball(0, 0, 0.15, 0.03, M('f1c9a0'), sub=2)                                   # penumpang

def a_bebek():
    """Bebek putih berenang (badan terpotong garis air)."""
    w = M('fbf7ee', rough=0.8)
    ball(0, 0, 0.02, 0.07, w, sq=(1.35, 0.9, 0.7), sub=3)
    ball(-0.085, 0, 0.05, 0.03, w, sq=(1.2, 0.8, 0.8), sub=2)                      # ekor
    cyl(0.06, 0, 0.04, 0.022, 0.07, w, seg=10)
    ball(0.068, 0, 0.125, 0.036, w, sub=3)
    box(0.108, 0, 0.108, 0.04, 0.03, 0.014, M('f29b32'), 0.005)                  # paruh
    for sg in (-1, 1):
        ball(0.09, sg * 0.022, 0.135, 0.006, M('2a2a2a'), sub=1)

def d_hias(tier=3):
    """Hiasan level (data nyata): tier 3 = umbul-umbul merah-putih di dua sisi depan kavling;
    tier 5 = tambah bintang emas di sudut depan + balon di kedua ujung."""
    c = 0.47
    poles = [Vector((-c, -c, 0.03)), Vector((c, -c, 0.03)), Vector((c, c, 0.03))]
    H = 0.36
    for p in poles:
        cyl(p.x, p.y, p.z, 0.009, H, M('fbf7ee', rough=0.5), seg=8)
        ball(p.x, p.y, p.z + H + 0.012, 0.016, M('f2c94c', rough=0.3, metal=0.6), sub=2)
    n = 11
    for a, b in ((poles[0], poles[1]), (poles[1], poles[2])):
        prev = None
        for k in range(n + 1):
            t = k / n
            q = a + (b - a) * t + Vector((0, 0, H - 0.07 * math.sin(math.pi * t)))
            if prev is not None:
                _rod(prev, q, 0.003, M('fbf7ee'))
                m = (prev + q) / 2
                dv = (q - prev)
                col = M('e5533d' if k % 2 else 'fbf7ee', rough=0.8)
                solid([tuple(prev), tuple(q), (m.x, m.y, m.z - 0.07)], [(0, 1, 2)], col)
            prev = q
    if tier >= 5:
        f = poles[1]
        cyl(f.x, f.y, f.z + H, 0.007, 0.12, M('fbf7ee'), seg=8)
        pts = []
        for k in range(10):
            r = 0.075 if k % 2 == 0 else 0.032
            a = math.pi / 2 + k * math.pi / 5
            pts.append((math.cos(a) * r, math.sin(a) * r))
        d = 1 / math.sqrt(2)
        zc = f.z + H + 0.17
        vs = [(f.x + px * d - 0.01, f.y + px * d + 0.01, zc + pz) for px, pz in pts] + [(f.x + px * d + 0.01, f.y + px * d - 0.01, zc + pz) for px, pz in pts]
        solid(vs, [tuple(range(10)), tuple(range(19, 9, -1))] + [(k, (k + 1) % 10, 10 + (k + 1) % 10, 10 + k) for k in range(10)], M('ffd23f', rough=0.3, metal=0.4, emit=0.6))
        for p, cols, sg in ((poles[0], ('e5533d', 'f2b632', '3d8bd4'), 1), (poles[2], ('45a35a', 'e5533d', 'f2b632'), -1)):
            for k0, cc in enumerate(cols):
                k = 1 + sg * (k0 + 0.6)          # condong ke dalam kavling supaya tidak terpotong bingkai
                ball(p.x + (k - 1) * 0.035, p.y, p.z + H + 0.09 + (k0 % 2) * 0.04, 0.032, M(cc, rough=0.25), sq=(1, 1, 1.2), sub=2)
                _rod(Vector((p.x, p.y, p.z + H)), Vector((p.x + (k - 1) * 0.035, p.y, p.z + H + 0.06 + (k0 % 2) * 0.04)), 0.002, M('ffffff'))

MODELS = {
    # kunci atlas: (fungsi, lebar tampil di game [px dunia] atau None = potong bbox)
    'gerobak': (b_gerobak, 122), 'kios': (b_kios, 122), 'warung': (b_warung, 122), 'kopi': (b_kopi, 122),
    'resto': (b_resto, 122), 'mini': (b_mini, 122), 'karaoke': (b_karaoke, 150), 'bianglala': (b_bianglala, 130),
    'kos': (b_kos, 122), 'gudang': (b_gudang, 130), 'pabrik': (b_pabrik, 122), 'lahan': (b_lahan, 150),
    'ternak': (b_ternak, 140), 'sapi': (b_sapi, 140),
    'rumah1': (h_rumah1, 122), 'rumah2': (h_rumah2, 122), 'rumah3': (h_rumah3, 122), 'ruko': (h_ruko, 122), 'taman': (h_taman, 122),
    # jembatan: (fungsi, lebar tampil, skala model, px dunia di bawah titik asal yang ikut dibingkai)
    'jembatan': (lambda: b_jembatan(0), 260, 1.0, 82), 'jembatan_depan': (lambda: b_jembatan(1), 260, 1.0, 82),
    # bianglala berputar: dasar & kaki depan (bingkai sama dengan 'bianglala'), roda tampak muka, gondola lepas
    'bianglala_dasar': (lambda: b_bianglala(1), 130), 'bianglala_depan': (lambda: b_bianglala(2), 130),
    'roda': (lambda: b_bianglala(3), None),
    'gondola1': (lambda: _gondola(Vector((0, 0, 0)), 'e5533d'), None), 'gondola2': (lambda: _gondola(Vector((0, 0, 0)), 'f2b632'), None),
    'gondola3': (lambda: _gondola(Vector((0, 0, 0)), '3d8bd4'), None),
    'hias3': (lambda: d_hias(3), 122), 'hias5': (lambda: d_hias(5), 122),
    'pohon1': (p_pohon1, None), 'pohon2': (p_pohon2, None), 'pohon3': (p_pohon3, None), 'kelapa': (p_kelapa, None),
    'lampu': (p_lampu, None), 'payung': (p_payung, None),
    'angkot': (v_angkot, None), 'truck': (v_truck, None), 'motor': (v_motor, None), 'kurir': (v_kurir, None),
    # aktor dunia 3D (potret UI tetap memakai ilustrasi asli berkunci sama tanpa akhiran)
    'perahu': (w_perahu, None), 'perahu2': (w_perahu2, None), 'balon': (a_balon, None), 'bebek': (a_bebek, None),
    'staf3d': (c_staf, None), 'bos3d': (c_bos, None), 'payung3d': (c_payung, None),
    # bingkai langkah (a = kaki kanan maju, b = kaki kiri maju); berdiri = tanpa akhiran
    # variasi warga & kendaraan (dipilih game dari id aktor): _v1.._v3
    **{f'staf3d_v{n}{sf}': ((lambda f=f, st=st: f(st)), None)
       for n, f in ((1, c_ibu), (2, c_tani), (3, c_anak)) for sf, st in (('', 0), ('_a', 1), ('_b', -1))},
    **{f'bos3d_v1{sf}': ((lambda st=st: c_batik(st)), None) for sf, st in (('', 0), ('_a', 1), ('_b', -1))},
    'angkot_v1': (lambda: v_angkot('2f7fd0', 'fbf7ee'), None), 'truck_v1': (lambda: v_truck('d9483b', 'fbe9b0', 'efd893'), None),
    'motor_v1': (lambda: v_motor('3a3f4a', 'f2c94c', 'fbf7ee'), None),
    'staf3d_a': (lambda: c_staf(1), None), 'staf3d_b': (lambda: c_staf(-1), None),
    'bos3d_a': (lambda: c_bos(1), None), 'bos3d_b': (lambda: c_bos(-1), None),
    'payung3d_a': (lambda: c_payung(1), None), 'payung3d_b': (lambda: c_payung(-1), None),
}

# tampak belakang (akhiran _n): model yang sama diputar 180 derajat, dipakai saat aktor bergerak menjauhi kamera
for _k in [k for k in list(MODELS) if k.split('_')[0] in ('angkot', 'truck', 'motor', 'kurir', 'staf3d', 'bos3d', 'payung3d') and not k.endswith('_n')]:
    MODELS[_k + '_n'] = MODELS[_k]

PAD_ASPECT = {'lampu': 2.6, 'pohon2': 1.4, 'kelapa': 1.0}
FIXED_BOX = {'staf3d': (40, 64), 'bos3d': (40, 64), 'payung3d': (70, 84)}   # (lebar, tinggi) kanvas tetap, jangkar bawah-tengah

# ---------------------------------------------------------------- render
def setup():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.samples = SAMPLES
    s.cycles.use_adaptive_sampling = True
    s.cycles.adaptive_threshold = 0.02
    try:
        s.cycles.use_denoising = True
    except Exception:
        pass
    s.cycles.max_bounces = 6
    s.render.film_transparent = True
    s.render.image_settings.file_format = 'PNG'
    s.render.image_settings.color_mode = 'RGBA'
    s.view_settings.view_transform = 'Standard'
    try:
        s.view_settings.look = 'None'
    except Exception:
        pass
    w = bpy.data.worlds.new('w')
    w.use_nodes = True
    bg = w.node_tree.nodes['Background']
    bg.inputs[0].default_value = (0.78, 0.88, 1.0, 1)
    bg.inputs[1].default_value = 0.75
    s.world = w
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
    sun.data.energy = 2.9
    sun.data.angle = math.radians(9)
    sun.data.color = (1.0, 0.95, 0.86)
    d = Vector((0.5, -1.0, 1.35)).normalized()           # arah MENUJU matahari: kiri-depan-atas
    sun.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    s.collection.objects.link(sun)
    fill = bpy.data.objects.new('fill', bpy.data.lights.new('fill', 'SUN'))
    fill.data.energy = 0.7
    fill.data.angle = math.radians(40)
    fill.data.color = (0.85, 0.92, 1.0)
    fill.rotation_euler = Vector((1.0, -0.2, 0.6)).normalized().to_track_quat('Z', 'Y').to_euler()
    s.collection.objects.link(fill)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    cam.data.type = 'ORTHO'
    cam.data.clip_end = 100
    cam.rotation_euler = (math.radians(60), 0, math.radians(45))
    s.collection.objects.link(cam)
    s.camera = cam
    return s, cam

FWD = Vector((-math.cos(math.radians(30)) / math.sqrt(2), math.cos(math.radians(30)) / math.sqrt(2), -0.5))
UPV = Vector((-0.5 / math.sqrt(2), 0.5 / math.sqrt(2), math.cos(math.radians(30))))

def render(key, icon=False, night=False):
    """icon=True: render besar (512 px) model yang sama untuk ikon PWA -> assets/sprites3d/icon/."""
    fn, disp = MODELS[key][:2]
    scale = MODELS[key][2] if len(MODELS[key]) > 2 else BSCALE
    below = MODELS[key][3] if len(MODELS[key]) > 3 else 31 + 8 / 3
    global NIGHT
    NIGHT = night
    _mats.clear()
    _flat.clear()
    s, cam = setup()
    fn()
    if key.endswith('_n'):
        bpy.context.view_layer.update()
        rot = Matrix.Rotation(math.pi, 4, 'Z')
        for o in list(s.collection.objects):
            if o.type in ('MESH', 'FONT'):
                o.matrix_world = rot @ o.matrix_world
    if disp:                       # skala bangunan: alas sedikit melebihi petak (konvensi sprite lama, lebar 122)
        bpy.context.view_layer.update()
        sc = Matrix.Scale(scale, 4)
        for o in list(s.collection.objects):
            if o.type in ('MESH', 'FONT'):
                o.matrix_world = sc @ o.matrix_world
    if disp:                       # bangunan: bingkai tetap = lebar tampil, sudut depan petak 6 px di atas tepi bawah
        W, H = disp * 3, 840 if key.startswith('bianglala') else 600
        up_px = H / 2 - below * 3
    else:                          # properti: bingkai longgar, dipotong bbox setelah render
        W, H = 420, 520
        up_px = H / 2 - 150
        if key == 'roda':
            W, H, up_px = 320, 320, 0
    s.render.resolution_x, s.render.resolution_y = W, H
    if icon:
        s.render.resolution_percentage = 200
        s.cycles.samples = SAMPLES * 2
    cam.data.ortho_scale = max(W, H) / PXU
    cam.location = UPV * (up_px / PXU) - FWD * 30
    os.makedirs(TMP, exist_ok=True)
    os.makedirs(OUT, exist_ok=True)
    tmp = os.path.join(TMP, key + '.png')
    s.render.filepath = tmp
    bpy.ops.render.render(write_still=True)
    im = Image.open(tmp).convert('RGBA')
    bb = im.getbbox()
    if night:                      # jendela menyala: setengah resolusi, jangkar bawah-tengah sama dengan sprite siang
        NIGHT = False
        if not bb:
            print(f'malam {key}: kosong'); return
        im = im.crop((0, max(0, bb[1] - 4), W, H))
        im = im.resize((W // 2, max(1, im.height // 2)), Image.LANCZOS)
        im.save(os.path.join(OUT, key + '_malam.png'), optimize=True)
        print(f'malam {key}: {im.size}')
        return
    if icon:
        os.makedirs(os.path.join(OUT, 'icon'), exist_ok=True)
        im.crop(bb).save(os.path.join(OUT, 'icon', key + '.png'), optimize=True)
        print(f'ikon {key}: {im.crop(bb).size}')
        return
    if disp:
        if bb[0] <= 0 or bb[2] >= W or bb[3] >= H:
            print(f'  PERINGATAN {key}: model menyentuh tepi bingkai {bb} dari {W}x{H}')
        im = im.crop((0, max(0, bb[1] - 4), W, H))      # potong atas saja: jangkar bawah-tengah tetap
    else:
        im = im.crop(bb)
        fb = FIXED_BOX.get(key.split('_')[0])
        if fb:                                 # kanvas tetap dari bingkai tak terpotong: titik asal model = bawah-tengah
            full = Image.open(tmp).convert('RGBA')
            ox, oy = W // 2, round(H / 2 + up_px)
            im = full.crop((ox - fb[0] // 2, oy + 4 - fb[1], ox - fb[0] // 2 + fb[0], oy + 4))
        ratio = PAD_ASPECT.get(key)            # tinggi/lebar minimum; lebar ditambah ruang kosong simetris
        if ratio and im.height / im.width > ratio:
            nw = round(im.height / ratio)
            c = Image.new('RGBA', (nw, im.height), (0, 0, 0, 0))
            c.paste(im, ((nw - im.width) // 2, 0))
            im = c
    im.save(os.path.join(OUT, key + '.png'), optimize=True)
    print(f'{key}: {im.size[0]}x{im.size[1]}')

if __name__ == '__main__':
    if '--night' in sys.argv:
        for k in [a for a in sys.argv[1:] if a in MODELS] or [k for k, v in MODELS.items() if v[1] and not k.startswith('jembatan') and k not in ('lahan', 'taman')]:
            render(k, night=True)
        sys.exit(0)
    if '--icon' in sys.argv:
        render('warung', icon=True)
        sys.exit(0)
    keys = [a for a in sys.argv[1:] if a in MODELS] or list(MODELS)
    for k in keys:
        render(k)
