"""Render pegunungan latar 3D (gunung api + punggungan berlapis) dengan Blender.

Medan = grid yang ditinggikan dengan noise ter-seed (deterministik), diwarnai
per-verteks menurut ketinggian/kemiringan (hutan -> batu -> salju) dan dikabutkan
menurut jarak, lalu dirender Cycles dari depan (kamera ortografik) dengan langit
transparan. Hasil: assets/sprites3d/backdrop/gunung.webp, disalin
tools/build_atlas.py ke publicDir v3 dan dipasang createBackdrop (cityStage.ts)
menggantikan gunung vektor. Juga awan gumpal 3D (awan1..3 -> atlas).
Jalankan: python tools/blender/render_backdrop.py [gunung] [awan]
"""
import bpy, math, os
from mathutils import Vector, noise
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'assets', 'sprites3d', 'backdrop')
TMP = os.path.join(ROOT, 'build', 'blender-tmp')
W_UNITS, H_UNITS = 15.4, 3.4          # 1 unit = 100 px dunia (lebar pemandangan 1540)
RES_X = 2560
VX = 0.2                               # gunung api: x dunia 470 -> (470+320)/1540 = 0.513 lebar
NX, NY = 640, 360
X0, X1, Y0, Y1 = -9.0, 9.0, 0.0, 16.0


def fbm(x, y, oct=5, seed=0.0):
    v, a, f = 0.0, 0.5, 1.0
    for _ in range(oct):
        v += a * noise.noise(Vector((x * f + seed, y * f - seed, seed * 0.37)))
        a *= 0.5
        f *= 2.03
    return v


def ridged(x, y, seed):
    v, a, f = 0.0, 0.55, 1.0
    for _ in range(5):
        n = 1.0 - abs(noise.noise(Vector((x * f + seed, y * f + seed * 1.7, seed))))
        v += a * n * n
        a *= 0.5
        f *= 2.1
    return v


def height(x, y):
    # perbukitan dekat (y kecil) -> punggungan menengah -> pegunungan jauh
    t = y / Y1
    near = 0.22 + 0.2 * fbm(x * 0.5, y * 0.5, 4, 3.1)
    mid = 0.95 * ridged(x * 0.33, y * 0.33, 11.0) * smooth(0.14, 0.42, t) * (1 - 0.8 * smooth(0.5, 0.78, t))
    side = 0.45 + 0.55 * smooth(1.2, 5.0, abs(x - VX))            # lembah di depan gunung api
    mid *= side
    far = 2.6 * ridged(x * 0.3 + 4, y * 0.22, 23.0) ** 1.5 * smooth(0.62, 0.9, t)
    far *= 0.5 + 0.5 * smooth(2.0, 6.5, abs(x - VX))               # gunung api tidak tertutup
    h = near * (1 - smooth(0.1, 0.4, t)) + mid + far
    # gunung api: kerucut cekung berkawah di y ~ 9
    r = math.hypot((x - VX) * 0.92, (y - 9.2) * 1.1)
    cone = 2.45 * max(0.0, 1 - r / 4.0) ** 1.9
    cone += 0.05 * fbm(x * 2.2, y * 2.2, 3, 7.0) * smooth(0.0, 1.5, cone)
    if r < 0.42:
        cone = min(cone, 1.82 + 0.5 * (r / 0.42) ** 2 * 0.28)      # kawah
    return max(h, cone), cone


def smooth(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def mix(a, b, t):
    return tuple(a[k] + (b[k] - a[k]) * t for k in range(3))


def lin(c):
    return ((c + 0.055) / 1.055) ** 2.4 if c > 0.04045 else c / 12.92


def col(hx):
    return tuple(lin(int(hx[k:k + 2], 16) / 255) for k in (0, 2, 4))


FOREST, FOREST2, GRASS = col('3f8f4a'), col('2f7a45'), col('7fc266')
ROCK, ROCK2, SNOW, ASH = col('8a8f96'), col('6f7480'), col('f6fafc'), col('7d7078')
HAZE = col('9dbfe0')


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    verts, hs = [], []
    for j in range(NY):
        y = Y0 + (Y1 - Y0) * j / (NY - 1)
        for i in range(NX):
            x = X0 + (X1 - X0) * i / (NX - 1)
            h, cone = height(x, y)
            verts.append((x, y, h))
            hs.append((h, cone))
    faces = [(j * NX + i, j * NX + i + 1, (j + 1) * NX + i + 1, (j + 1) * NX + i) for j in range(NY - 1) for i in range(NX - 1)]
    me = bpy.data.meshes.new('terrain')
    me.from_pydata(verts, [], faces)
    me.update()
    for p in me.polygons:
        p.use_smooth = True
    ca = me.color_attributes.new('c', 'FLOAT_COLOR', 'POINT')
    for k, v in enumerate(me.vertices):
        x, y, h = v.co
        hh, cone = hs[k]
        slope = 1 - v.normal.z
        n = fbm(x * 3.0, y * 3.0, 3, 5.0)
        c = mix(FOREST, FOREST2, smooth(-0.2, 0.3, n))
        c = mix(GRASS, c, smooth(0.15, 0.5, h + n * 0.2))                    # kaki bukit berumput
        rock = smooth(1.15, 1.75, h + n * 0.35) + smooth(0.45, 0.7, slope) * 0.6
        c = mix(c, mix(ROCK, ROCK2, smooth(-0.2, 0.3, n)), min(1.0, rock))
        if cone > 0.6 and cone >= hh - 1e-6:                                 # lereng gunung api: abu vulkanik + alur
            streak = 0.5 + 0.5 * math.sin(math.atan2(y - 9.2, x - VX) * 26 + n * 3)
            c = mix(c, mix(ASH, ROCK, streak * 0.5), smooth(0.9, 1.7, cone))
        snow = smooth(1.55, 1.95, h + n * 0.3 - slope * 0.4) * (0.0 if cone >= hh - 1e-6 and cone > 0.6 else 1.0)
        snow = max(snow, smooth(1.95, 2.2, cone + n * 0.25) * 0.85)
        c = mix(c, SNOW, snow)
        haze = smooth(2.0, 15.0, y) * 0.55
        c = mix(c, HAZE, haze)
        ca.data[k].color = (*c, 1.0)
    o = bpy.data.objects.new('terrain', me)
    s.collection.objects.link(o)
    m = bpy.data.materials.new('t')
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    at = nt.nodes.new('ShaderNodeAttribute')
    at.attribute_name = 'c'
    nt.links.new(at.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.95
    me.materials.append(m)
    # asap kawah
    sm = bpy.data.materials.new('smoke')
    sm.use_nodes = True
    sb = sm.node_tree.nodes['Principled BSDF']
    sb.inputs['Base Color'].default_value = (1, 1, 1, 1)
    sb.inputs['Emission Color'].default_value = (1, 1, 1, 1)
    sb.inputs['Emission Strength'].default_value = 0.35
    sb.inputs['Alpha'].default_value = 0.8
    import bmesh
    for k, (dx, dz, r) in enumerate(((0.05, 0.12, 0.16), (0.22, 0.26, 0.2), (0.45, 0.36, 0.17), (0.66, 0.42, 0.12))):
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=3, radius=r)
        bmesh.ops.scale(bm, vec=(1.5, 1, 0.7), verts=bm.verts)
        pm = bpy.data.meshes.new('puff')
        bm.to_mesh(pm); bm.free()
        for p in pm.polygons:
            p.use_smooth = True
        pm.materials.append(sm)
        po = bpy.data.objects.new('puff', pm)
        po.location = (VX + dx, 9.2, 2.1 + dz)
        s.collection.objects.link(po)
    return s


def render():
    s = build()
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.samples = 48
    s.cycles.use_denoising = True
    s.render.film_transparent = True
    s.view_settings.view_transform = 'Standard'
    w = bpy.data.worlds.new('w')
    w.use_nodes = True
    bg = w.node_tree.nodes['Background']
    bg.inputs[0].default_value = (0.75, 0.86, 1.0, 1)
    bg.inputs[1].default_value = 0.9
    s.world = w
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
    sun.data.energy = 3.0
    sun.data.angle = math.radians(6)
    sun.data.color = (1.0, 0.95, 0.85)
    sun.rotation_euler = Vector((-0.8, -0.55, 0.75)).normalized().to_track_quat('Z', 'Y').to_euler()   # dari kiri-depan
    s.collection.objects.link(sun)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    cam.data.type = 'ORTHO'
    cam.data.ortho_scale = W_UNITS
    cam.data.clip_end = 200
    pitch = math.radians(2)                                 # sedikit menunduk: lapisan depan tidak menutup yang jauh
    cam.rotation_euler = (math.pi / 2 - pitch, 0, 0)
    # tepi bawah bingkai = kaki bukit terdekat
    cz = H_UNITS / 2 * math.cos(pitch) + 0.02
    cam.location = (0, -30 * math.cos(pitch), cz + 30 * math.sin(pitch))
    s.collection.objects.link(cam)
    s.camera = cam
    s.render.resolution_x = RES_X
    s.render.resolution_y = round(RES_X * H_UNITS / W_UNITS)
    os.makedirs(TMP, exist_ok=True)
    os.makedirs(OUT, exist_ok=True)
    tmp = os.path.join(TMP, 'gunung.png')
    s.render.filepath = tmp
    bpy.ops.render.render(write_still=True)
    im = Image.open(tmp).convert('RGBA')
    bb = im.getbbox()
    im = im.crop((0, bb[1], im.width, im.height))
    im.save(os.path.join(OUT, 'gunung.webp'), quality=90, method=6)
    im.save(os.path.join(TMP, 'gunung-crop.png'))
    print('gunung', im.size, 'bbox', bb)




def render_clouds():
    """Awan gumpal 3D (bola-bola halus) dilihat dari depan -> assets/sprites3d/awan1..3.png (masuk atlas)."""
    import bmesh
    defs = {
        'awan1': [(0, 0, 0.5), (0.55, 0.05, 0.42), (-0.6, -0.02, 0.4), (0.2, 0.3, 0.42), (-0.25, 0.22, 0.36), (1.0, -0.05, 0.28), (-1.05, -0.08, 0.26)],
        'awan2': [(0, 0, 0.42), (0.5, 0.1, 0.5), (1.05, 0.0, 0.36), (-0.5, -0.02, 0.32), (0.75, 0.32, 0.3), (1.5, -0.06, 0.24)],
        'awan3': [(0, 0, 0.36), (0.42, 0.06, 0.3), (-0.42, 0.0, 0.28), (0.1, 0.2, 0.26)],
    }
    for key, balls in defs.items():
        bpy.ops.wm.read_factory_settings(use_empty=True)
        s = bpy.context.scene
        m = bpy.data.materials.new('cloud')
        m.use_nodes = True
        b = m.node_tree.nodes['Principled BSDF']
        b.inputs['Base Color'].default_value = (0.97, 0.97, 0.98, 1)
        b.inputs['Roughness'].default_value = 1.0
        b.inputs['Subsurface Weight'].default_value = 0.6
        b.inputs['Emission Color'].default_value = (1, 1, 1, 1)
        b.inputs['Emission Strength'].default_value = 0.0
        for (x, z, r) in balls:
            bm = bmesh.new()
            bmesh.ops.create_icosphere(bm, subdivisions=4, radius=r)
            bmesh.ops.scale(bm, vec=(1.0, 0.8, 0.82), verts=bm.verts)
            me = bpy.data.meshes.new('b')
            bm.to_mesh(me); bm.free()
            for p in me.polygons:
                p.use_smooth = True
            me.materials.append(m)
            o = bpy.data.objects.new('b', me)
            o.location = (x, (hash((x, z)) % 7) * 0.03, z)
            s.collection.objects.link(o)
        # dasar awan rata: potong di bawah z = -0.12 dengan kotak pemotong tak perlu; cukup kamera + bbox
        s.render.engine = 'CYCLES'
        s.cycles.device = 'CPU'
        s.cycles.samples = 64
        s.cycles.use_denoising = True
        s.render.film_transparent = True
        s.view_settings.view_transform = 'Standard'
        w = bpy.data.worlds.new('w')
        w.use_nodes = True
        w.node_tree.nodes['Background'].inputs[0].default_value = (0.8, 0.9, 1.0, 1)
        w.node_tree.nodes['Background'].inputs[1].default_value = 0.75
        s.world = w
        sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
        sun.data.energy = 1.5
        sun.data.angle = math.radians(20)
        sun.rotation_euler = Vector((-0.5, -0.35, 1.0)).normalized().to_track_quat('Z', 'Y').to_euler()
        s.collection.objects.link(sun)
        cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
        cam.data.type = 'ORTHO'
        cam.data.ortho_scale = 4.4
        cam.rotation_euler = (math.pi / 2, 0, 0)
        cam.location = (0.2, -20, 0.15)
        s.collection.objects.link(cam)
        s.camera = cam
        s.render.resolution_x, s.render.resolution_y = 660, 300
        tmp = os.path.join(TMP, key + '.png')
        s.render.filepath = tmp
        bpy.ops.render.render(write_still=True)
        im = Image.open(tmp).convert('RGBA')
        im = im.crop(im.getbbox())
        im.save(os.path.join(ROOT, 'assets', 'sprites3d', key + '.png'), optimize=True)
        print(key, im.size)


if __name__ == '__main__':
    import sys
    if 'awan' in sys.argv or len(sys.argv) < 2:
        render_clouds()
    if 'gunung' in sys.argv or len(sys.argv) < 2:
        render()
