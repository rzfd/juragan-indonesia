"""Build the original Juragan Indonesia GLB models with Blender 4.3+."""

from math import acos, atan2, cos, hypot, pi, radians, sin
from pathlib import Path

import bpy
from mathutils import Vector

MODEL_DIR = Path(__file__).resolve().parents[1] / "assets" / "models"


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def color_channel(byte):
    value = byte / 255
    if value <= 0.04045:
        return value / 12.92
    return ((value + 0.055) / 1.055) ** 2.4


def material(name, hex_color, roughness=0.75):
    color = tuple(color_channel(int(hex_color[i : i + 2], 16)) for i in (0, 2, 4))
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    surface = mat.node_tree.nodes["Principled BSDF"]
    surface.inputs["Base Color"].default_value = mat.diffuse_color
    surface.inputs["Roughness"].default_value = roughness
    return mat


def select(obj):
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj


def xyz(point):
    """Describe art in the same coordinates used by the game."""
    x, y, z = point
    return (x, -z, y)


def finish(name, mat, bevel):
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(mat)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        modifier = obj.modifiers.new("Soft edges", "BEVEL")
        modifier.width = bevel
        modifier.segments = 1
        modifier.harden_normals = True
        bpy.ops.object.modifier_apply(modifier=modifier.name)
        normals = obj.modifiers.new("Corner normals", "WEIGHTED_NORMAL")
        bpy.ops.object.modifier_apply(modifier=normals.name)
    return obj


def box(name, at, size, mat, bevel=0.013, tilt=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=xyz(at))
    obj = bpy.context.object
    obj.scale = (size[0], size[2], size[1])
    obj.rotation_euler.y = radians(tilt)
    return finish(name, mat, bevel)


def oval(name, at, size, mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, location=xyz(at))
    obj = bpy.context.object
    obj.scale = (size[0] / 2, size[2] / 2, size[1] / 2)
    for poly in obj.data.polygons:
        poly.use_smooth = True
    return finish(name, mat, 0)


def cylinder(name, at, radius, height, mat, sides=10):
    bpy.ops.mesh.primitive_cylinder_add(vertices=sides, radius=radius, depth=height, location=xyz(at))
    return finish(name, mat, 0)


def mesh_object(name, points, faces, mat):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([xyz(point) for point in points], [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    mesh.materials.append(mat)
    return obj


def anchor(name, point):
    obj = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = xyz(point)


def join_meshes(name):
    meshes = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]
    select(meshes[0])
    for obj in meshes[1:]:
        obj.select_set(True)
    bpy.ops.object.join()
    obj = bpy.context.object
    obj.name = name
    bpy.context.scene.cursor.location = (0, 0, 0)
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    return obj


def export(filename):
    bpy.ops.export_scene.gltf(
        filepath=str(MODEL_DIR / filename),
        export_format="GLB",
        export_texcoords=False,
        export_animations=True,
        export_animation_mode="NLA_TRACKS",
        export_frame_range=False,
    )


def build_warung():
    reset()
    cream = material("Limewash", "F2E6D2")
    sand = material("Sand terrazzo", "DCC397")
    sage = material("Sage timber", "8DA88A")
    dark = material("Forest trim", "485A4D")
    teak = material("Oiled teak", "9C7658")
    clay = material("Terracotta", "C48775")
    rust = material("Tile shadow", "A86B58")
    blue = material("Dusty blue enamel", "A6B9CC")
    leaf = material("Banana leaf", "6F946B")
    yellow = material("Turmeric packaging", "D9AE61")

    box("Raised terrazzo slab", (0, .04, 0), (2.80, .08, 2.66), sand)
    box("Threshold", (0, .025, 1.39), (1.18, .05, .22), sand)
    box("Back limewashed masonry", (0, 1.02, -1.26), (2.76, 1.88, .12), cream)
    gable = [(-1.38, 1.94), (1.38, 1.94), (1.38, 2.015), (0, 2.595), (-1.38, 2.015)]
    gable_points = [(x, y, z) for z in (-1.315, -1.205) for x, y in gable]
    gable_faces = [(4, 3, 2, 1, 0), (5, 6, 7, 8, 9)]
    for index in range(5):
        next_index = (index + 1) % 5
        gable_faces.append((index, next_index, next_index + 5, index + 5))
    mesh_object("Back limewashed gable", gable_points, gable_faces, cream)

    for side in (-1, 1):
        box("Side wall", (side * 1.31, 1.02, -.16), (.12, 1.88, 2.15), cream)
        box("Side wall skirting", (side * 1.24, .16, -.15), (.03, .16, 2.16), sage)
        box("Front post", (side * 1.25, 1.03, 1.15), (.18, 1.90, .19), sage)
        box("Front lower panel", (side * .97, .43, 1.15), (.46, .70, .13), sage)
        for slat in range(4):
            box("Front panel groove", (side * (.79 + slat * .10), .43, 1.221), (.021, .57, .026), dark, .006)
    box("Front lintel", (0, 1.97, 1.17), (2.76, .17, .20), sage)
    box("Back wall skirting", (0, .16, -1.187), (2.45, .16, .025), sage)

    # Overlapping roof tiles evoke a low, street-front genteng roof.
    for side in (-1, 1):
        box("Roof backing", (side * .76, 2.207, -.06), (1.66, .12, 2.79), rust, .023, side * 24)
        for row in range(6):
            x = .16 + row * .244
            y = 2.68 - x * .445
            for column in range(11):
                z = -1.29 + column * .241
                mat = rust if (row * 7 + column * 3) % 13 < 3 else clay
                box("Overlapping genteng tile", (side * x, y, z), (.256, .056, .239), mat, 0, side * 24)
    for column in range(11):
        box("Ridge cap", (0, 2.69, -1.29 + column * .241), (.25, .10, .249), clay, .032)
    box("Lower awning beam", (0, 1.895, 1.71), (2.87, .065, .06), dark, .012)
    for stripe in range(10):
        color = sage if stripe % 2 else cream
        x = (stripe - 4.5) * .284
        awning = box("Striped awning", (x, 1.96, 1.45), (.286, .036, .60), color, .009)
        awning.rotation_euler.x = radians(12)
        box("Awning valance", (x, 1.85, 1.74), (.286, .105, .027), color, .012)
    box("Blank painted signboard", (0, 2.32, 1.34), (1.39, .30, .064), dark, .042)

    # Shelves on the left, point of sale on the right, clear aisle in between.
    for side in (-1, 1):
        box("Shelf end panel", (-.70 + side * .49, .92, -.92), (.047, 1.65, .36), teak)
    for level in range(4):
        y = .23 + level * .39
        box("Teak shelving", (-.70, y, -.92), (1.03, .048, .38), teak)
        for item in range(6):
            x = -1.10 + item * .155
            mat = (cream, blue, clay, yellow, sage)[(item + 2 * level) % 5]
            if (item + level) % 3 == 0:
                cylinder("Bottled drink", (x, y + .125, -.86), .047, .194, mat)
                cylinder("Bottle cap", (x, y + .229, -.86), .029, .028, dark)
            else:
                box("Packaged goods", (x, y + .126, -.86), (.105, .195, .16), mat, .018)
                box("Packaging label", (x, y + .149, -.775), (.061, .047, .008), cream, .004)

    box("Cashier counter body", (.79, .51, .18), (.84, .86, .48), sage)
    box("Cashier counter kick plate", (.79, .17, .429), (.78, .12, .025), dark)
    for slat in range(8):
        box("Counter wood slat", (.46 + slat * .093, .54, .43), (.062, .57, .04), teak)
    box("Counter top", (.79, .969, .18), (.91, .075, .54), cream, .034)
    box("Register stand", (.95, 1.035, .06), (.22, .075, .16), dark, .021)
    box("Register screen", (.95, 1.115, .052), (.19, .12, .038), blue, .018)
    box("Order tray", (.54, 1.02, .28), (.21, .027, .16), clay)
    for x in (1.12, .98):
        cylinder("Storage jar", (x, .24, -1.05), .061, .22, clay)
        cylinder("Storage jar lid", (x, .358, -1.05), .07, .028, cream)

    for x in (-1.18, 1.19):
        cylinder("Glazed planter", (x, .22, 1.54), .176, .28, clay)
        cylinder("Rim and soil", (x, .374, 1.54), .193, .031, teak)
        for i in range(5):
            angle = i * pi * .4
            dx, dz = cos(angle), sin(angle)
            stem = oval("Cluster of foliage", (x + dx * .09, .49 + .03 * (i % 3), 1.54 + dz * .09), (.10, .25, .08), leaf)
            stem.rotation_euler = (dz * .48, dx * .48, 0)

    join_meshes("Warung architecture")
    anchor("Doorway", (0, .08, 1.29))
    anchor("Shelf", (-.70, .08, -.60))
    anchor("Cashier", (.79, .08, -.30))
    anchor("Sign", (0, 2.32, 1.378))
    export("warung.glb")


def build_staff():
    reset()
    canvas = material("Cotton top", "DFCFAB")
    apron = material("Sage apron", "799778")
    accent = material("Apron trim", "5F7961")
    denim = material("Indigo trousers", "697D8D")
    skin = material("Warm brown skin", "BD8464", .9)
    hair = material("Espresso hair", "3D312C", .9)
    shoe = material("Canvas footwear", "474C49")
    eye = material("Dark eyes", "352924")

    bones = {
        "hips": ((0, .71, 0), (0, .86, 0), None),
        "spine": ((0, .86, 0), (0, 1.19, 0), "hips"),
        "head": ((0, 1.20, 0), (0, 1.48, 0), "spine"),
    }
    for side, sign in (("L", -1), ("R", 1)):
        x = sign * .105
        arm = sign * .211
        bones["thigh." + side] = ((x, .73, 0), (x, .42, 0), "hips")
        bones["shin." + side] = ((x, .42, 0), (x, .11, 0), "thigh." + side)
        bones["foot." + side] = ((x, .11, 0), (x, .055, .14), "shin." + side)
        bones["upper_arm." + side] = ((arm, 1.17, 0), (arm + sign * .03, .945, 0), "spine")
        bones["forearm." + side] = ((arm + sign * .03, .945, 0), (arm + sign * .034, .75, 0), "upper_arm." + side)

    def weight(obj, bone):
        group = obj.vertex_groups.new(name=bone)
        group.add([vertex.index for vertex in obj.data.vertices], 1, "REPLACE")

    weight(oval("Pelvis", (0, .755, 0), (.325, .23, .228), denim), "hips")
    weight(oval("Tailored shirt", (0, 1.001, 0), (.423, .425, .249), canvas), "spine")
    weight(box("Apron bib and apron skirt", (0, .955, .117), (.285, .39, .051), apron, .025), "spine")
    weight(box("Apron pocket", (.022, .87, .147), (.17, .093, .021), accent), "spine")
    weight(box("Waist tie", (0, .92, .01), (.338, .033, .23), accent), "spine")
    for x in (-.081, .081):
        weight(box("Apron strap", (x, 1.143, .091), (.035, .15, .047), apron), "spine")
    weight(cylinder("Neck", (0, 1.229, 0), .064, .132, skin), "head")
    weight(oval("Face", (0, 1.353, .024), (.263, .281, .244), skin), "head")
    weight(oval("Cropped hair", (0, 1.444, -.006), (.278, .164, .248), hair), "head")
    weight(oval("Hair sweep", (-.051, 1.444, .075), (.163, .112, .134), hair), "head")
    weight(oval("Nose", (0, 1.337, .14), (.042, .047, .051), skin), "head")
    for x in (-.058, .058):
        weight(oval("Eye", (x, 1.389, .137), (.022, .021, .018), eye), "head")
        weight(box("Eyebrow", (x, 1.415, .133), (.037, .01, .012), hair, .004), "head")
    for x in (-.126, .126):
        weight(oval("Ear", (x, 1.35, .011), (.046, .072, .053), skin), "head")
    weight(oval("Mouth", (0, 1.292, .13), (.051, .011, .014), hair), "head")

    for side, sign in (("L", -1), ("R", 1)):
        x = sign * .105
        arm = sign * .22
        weight(oval("Trouser thigh", (x, .574, 0), (.168, .374, .182), denim), "thigh." + side)
        weight(oval("Tapered trouser shin", (x, .25, 0), (.145, .37, .142), denim), "shin." + side)
        weight(box("Shoe", (x, .066, .044), (.147, .123, .233), shoe, .041), "foot." + side)
        weight(box("Sole", (x, .016, .044), (.149, .031, .229), canvas, .012), "foot." + side)
        weight(oval("Puffed sleeve", (arm, 1.09, 0), (.145, .24, .144), canvas), "upper_arm." + side)
        weight(oval("Upper arm", (arm + sign * .013, 1.006, 0), (.108, .19, .103), skin), "upper_arm." + side)
        weight(oval("Forearm", (arm + sign * .023, .852, 0), (.091, .177, .091), skin), "forearm." + side)
        weight(oval("Hand", (arm + sign * .034, .759, .013), (.096, .115, .081), skin), "forearm." + side)

    staff = join_meshes("Warung staff skinned mesh")
    bpy.ops.object.armature_add()
    rig = bpy.context.object
    rig.name = "Warung staff skeleton"
    bpy.ops.object.mode_set(mode="EDIT")
    rig.data.edit_bones.remove(rig.data.edit_bones[0])
    for name, (head, tail, parent) in bones.items():
        bone = rig.data.edit_bones.new(name)
        bone.head, bone.tail = xyz(head), xyz(tail)
        bone.align_roll(Vector((0, -1, 0)))
        if parent:
            bone.parent = rig.data.edit_bones[parent]
    bpy.ops.object.mode_set(mode="OBJECT")
    modifier = staff.modifiers.new("Staff skeleton", "ARMATURE")
    modifier.object = rig
    animate(rig)
    export("warung-staff.glb")


def gait(progress, stride, lift, hip_offset):
    """Solve two equal leg segments for one flat-footed stance and swing."""
    if progress < .5:
        forward = stride * (.5 - 2 * progress)
        height = 0
    else:
        swing = (progress - .5) * 2
        forward = -.5 * stride * cos(pi * swing)
        height = lift * sin(pi * swing)
    down = .62 + hip_offset - height
    bend = acos(min(1, hypot(down, forward) / .62))
    thigh = atan2(forward, down) + bend
    shin = -2 * bend
    return thigh, shin, -thigh - shin


def animate(rig):
    bpy.context.scene.render.fps = 24
    rig.animation_data_create()
    clips = {"Idle": 48, "Walk": 24, "Run": 16, "Work": 48, "Carry": 28, "Sit": 48}
    for name, duration in clips.items():
        action = bpy.data.actions.new(name)
        rig.animation_data.action = action
        for frame in range(0, duration + 1, 2):
            phase = 2 * pi * frame / duration
            swing = sin(phase)
            angles = {}
            bob = 0
            if name in ("Walk", "Run", "Carry"):
                stride, lift, hip_drop = {
                    "Walk": (.32, .11, -.038),
                    "Run": (.63, .22, -.106),
                    "Carry": (.24, .08, -.034),
                }[name]
                bob = hip_drop - .015 * cos(2 * phase)
                for side, offset in (("L", 0), ("R", .5)):
                    progress = (frame / duration + offset) % 1
                    thigh, shin, foot = gait(progress, stride, lift, bob)
                    angles["thigh." + side] = thigh
                    angles["shin." + side] = shin
                    angles["foot." + side] = foot
                    arm_swing = cos(phase + 2 * pi * offset)
                    angles["upper_arm." + side] = .48 if name == "Carry" else -.82 * stride * arm_swing
                    angles["forearm." + side] = .96 if name == "Carry" else .14
                angles["spine"] = .12 if name == "Run" else .035
            elif name == "Sit":
                bob = -.29
                for side in ("L", "R"):
                    angles["thigh." + side] = 1.49
                    angles["shin." + side] = -1.52
                    angles["upper_arm." + side] = .28
                    angles["forearm." + side] = .49
                angles["head"] = .06 * swing
            elif name == "Work":
                angles["spine"] = .07 + .04 * swing
                angles["head"] = .14 + .09 * swing
                angles["upper_arm.L"] = .46 + .13 * swing
                angles["upper_arm.R"] = .52 - .19 * swing
                angles["forearm.L"] = .73 - .17 * swing
                angles["forearm.R"] = .86 + .21 * swing
            else:
                bob = .007 * (1 - cos(phase))
                angles["spine"] = .018 * swing
                angles["head"] = .035 * swing
            hips = rig.pose.bones["hips"]
            hips.location = (0, bob, 0)
            hips.keyframe_insert(data_path="location", frame=frame, group=hips.name)
            for bone in rig.pose.bones:
                bone.rotation_mode = "XYZ"
                bone.rotation_euler = (angles.get(bone.name, 0), 0, 0)
                bone.keyframe_insert(data_path="rotation_euler", frame=frame, group=bone.name)
        rig.animation_data.action = None
        track = rig.animation_data.nla_tracks.new()
        track.name = name
        track.strips.new(name, 0, action)
        track.mute = True
    bpy.context.scene.frame_set(0)


if __name__ == "__main__":
    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    build_warung()
    build_staff()
