"""Build the original courier motor and compact pickup with Blender 4.3+."""

from math import pi
from pathlib import Path
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_models import MODEL_DIR, anchor, box, export, finish, join_meshes, material, mesh_object, oval, reset, xyz


def profile(name, left, right, outline, mat):
    """Extrude a side silhouette whose outline is written as (z, y)."""
    area = sum(y1 * z2 - y2 * z1 for (z1, y1), (z2, y2) in zip(outline, outline[1:] + outline[:1]))
    if area < 0:
        outline = outline[::-1]
    count = len(outline)
    vertices = [(x, y, z) for x in (left, right) for z, y in outline]
    faces = [tuple(reversed(range(count))), tuple(range(count, 2 * count))]
    for index in range(count):
        next_index = (index + 1) % count
        faces.append((index, next_index, next_index + count, index + count))
    return mesh_object(name, vertices, faces, mat)


def bar(name, start, end, radius, mat, sides=8):
    first, second = Vector(xyz(start)), Vector(xyz(end))
    axis = second - first
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=sides, radius=radius, depth=axis.length, location=(first + second) / 2
    )
    bpy.context.object.rotation_euler = axis.to_track_quat("Z", "Y").to_euler()
    return finish(name, mat, 0)


def wheel(name, point, radius, width, rubber, metal):
    x, y, z = point
    bpy.ops.mesh.primitive_torus_add(
        major_segments=20,
        minor_segments=8,
        location=xyz(point),
        rotation=(0, pi / 2, 0),
        major_radius=radius - width / 2,
        minor_radius=width / 2,
    )
    finish(name + " tire", rubber, 0)
    bar(name + " rim", (x - width * .46, y, z), (x + width * .46, y, z), radius - width * .49, metal, 16)
    bar(name + " hub", (x - width * .55, y, z), (x + width * .55, y, z), radius * .22, rubber, 10)


def windscreen(name, front, rear, mat):
    # Each section is a horizontal line across X, with two z-samples for thickness.
    fw, fy, fz = front
    rw, ry, rz = rear
    corners = [(-fw, fy, fz), (fw, fy, fz), (rw, ry, rz), (-rw, ry, rz)]
    back = [(x, y, z - .012) for x, y, z in corners]
    faces = [(0, 1, 2, 3), (7, 6, 5, 4), (1, 0, 4, 5), (2, 1, 5, 6), (3, 2, 6, 7), (0, 3, 7, 4)]
    return mesh_object(name, corners + back, faces, mat)


def motor_courier():
    reset()
    sage = material("Sage powder coat", "78968A")
    slate = material("Slate trim and rubber", "434947")
    cream = material("Porcelain and lamps", "F1E4C9")
    silver = material("Brushed aluminium", "949E9B", .36)
    rust = material("Terracotta cargo", "B97760")
    red = material("Tail lamp", "A85246")
    navy = material("Indigo jacket and visor", "4F6575")
    skin = material("Warm brown skin", "B88368")

    for label, z in (("Front", .415), ("Rear", -.406)):
        wheel(label, (0, .134, z), .134, .071, slate, silver)
        anchor(label + "Axle", (0, .134, z))
    for side in (-1, 1):
        x = side * .06
        bar("Front fork", (x, .134, .415), (x, .482, .275), .024, silver)
        bar("Rear swing arm", (x, .134, -.406), (x, .255, -.16), .022, slate)
        bar("Rear shock", (x, .152, -.400), (x, .338, -.295), .023, silver)
        box("Foot step", (side * .116, .235, .03), (.11, .027, .23), slate, .009)
    profile("Underbone side fairing", -.108, .108, [(-.454,.243), (-.387,.331), (-.298,.355),
        (-.168,.408), (-.058,.396), (.008,.289), (.221,.305), (.263,.418), (.322,.44),
        (.333,.342), (.252,.252), (.075,.205), (-.23,.198)], sage)
    profile("Coated front fender", -.071, .071, [(.313,.216), (.335,.266), (.402,.288), (.451,.281),
        (.531,.234), (.524,.221), (.449,.257), (.405,.267), (.353,.249)], sage)
    profile("Contoured two-up seat", -.102, .102, [(-.385,.358), (-.39,.399), (-.299,.425),
        (-.165,.414), (-.039,.393), (-.035,.359)], slate)
    box("Headlamp body", (0, .457, .321), (.205, .121, .098), sage, .03)
    box("Headlamp lens", (0, .465, .374), (.145, .062, .022), cream, .017)
    for side in (-1, 1):
        box("Running light", (side * .086, .423, .369), (.033, .027, .024), cream, .008)
    bar("Handlebar tube", (-.164,.489,.265), (.164,.489,.265), .014, silver)
    for side in (-1, 1):
        bar("Handlebar grip", (side * .128,.49,.265), (side * .179,.49,.265), .019, slate)
        bar("Mirror stalk", (side * .14,.49,.27), (side * .195,.555,.295), .008, silver)
        oval("Rearview mirror", (side * .197,.565,.285), (.066,.038,.024), slate)
    box("Rear number plate", (0, .262, -.495), (.107,.058,.016), slate, .005)
    box("Tail lamp lens", (0, .329, -.471), (.135,.048,.024), red, .007)
    box("Cargo rack", (0,.376,-.414), (.29,.021,.265), silver, .008)
    box("Courier box", (0,.487,-.411), (.289,.205,.245), rust, .018)
    box("Courier box lid", (0,.583,-.411), (.3,.026,.253), cream, .009)
    for side in (-1, 1):
        box("Reflective box stripe", (side*.146,.489,-.412), (.009,.043,.173), cream, .004)
    anchor("Cargo", (0,.597,-.411))

    # Seated rider, with hands on both grips and boots on the footrests.
    oval("Rider hips", (0, .471, -.163), (.238, .145, .196), navy)
    oval("Courier overshirt", (0, .607, -.073), (.235, .31, .181), sage)
    oval("Rider head", (0, .803, -.007), (.154, .172, .156), skin)
    oval("Open-face helmet shell", (0, .847, -.024), (.198, .166, .197), rust)
    oval("Helmet visor", (0, .832, .067), (.166, .055, .046), navy)
    for side in (-1, 1):
        x = side * .103
        bar("Rider thigh", (x,.465,-.151), (side*.132,.34,.025), .046, navy)
        bar("Rider calf", (side*.132,.34,.025), (side*.124,.249,-.043), .034, navy)
        box("Rider shoe", (side*.124,.233,-.007), (.076,.05,.113), slate, .016)
        bar("Upper sleeve", (x,.66,-.057), (side*.153,.571,.054), .037, sage)
        bar("Forearm", (side*.153,.571,.054), (side*.164,.493,.227), .025, sage)
        oval("Handlebar hand", (side*.164,.493,.26), (.052,.047,.061), skin)
    join_meshes("Courier motor and rider")
    export("motor-courier.glb")


def delivery_pickup():
    reset()
    blue = material("Dusty blue bodywork", "7B9BAB")
    cream = material("Ivory upper cab and reflector", "E9DFC8")
    glass = material("Tinted cab glazing", "516B75", .27)
    slate = material("Rubber and bumper trim", "444C4B")
    silver = material("Steel wheel and mirror", "A4ADAA", .38)
    red = material("Brake lamps", "AC574A")
    straw = material("Turmeric crate", "C7A366")
    sage = material("Sage crate", "81947C")

    for axle, z in (("Front", .565), ("Rear", -.55)):
        for side, suffix in ((-1, "Left"), (1, "Right")):
            point = (side*.352,.17,z)
            wheel(axle + " " + suffix, point, .17, .127, slate, silver)
            anchor(axle + suffix + "Axle", point)

    box("Underframe", (0,.24,.0), (.596,.158,1.54), slate, .026)
    box("Drop-side pickup lower bed", (0,.337,-.37), (.731,.149,.856), blue, .027)
    box("Pickup bed deck", (0,.428,-.336), (.64,.037,.858), slate, .011)
    box("Tailgate", (0,.492,-.777), (.721,.173,.054), blue, .018)
    box("Tailgate pull", (0,.526,-.807), (.143,.023,.014), silver, .007)
    box("Tail bumper", (0,.246,-.84), (.762,.079,.07), slate, .023)
    box("Cabover lower chassis", (0,.424,.45), (.741,.272,.694), blue, .036)
    for side in (-1, 1):
        x = side * .352
        box("Rolled bed side", (x,.508,-.356), (.054,.198,.862), blue, .016)
        box("Bed side rail", (x,.61,-.354), (.064,.046,.857), cream, .014)
        box("Rear combined lamp", (side*.289,.365,-.809), (.097,.062,.02), red, .012)
        box("Fuel tank step", (x,.251,.105), (.133,.071,.118), silver, .013)
        box("Arch skirt", (x,.355,-.544), (.046,.085,.39), blue, .016)
        box("Cab's lower body seam", (side*.373,.392,.468), (.013,.019,.55), cream, .004)
        box("Cab entry handle", (side*.376,.555,.286), (.022,.037,.094), slate, .008)
        bar("Mirror support", (side*.36,.592,.641), (side*.441,.607,.656), .012, silver)
        box("Door mirror", (side*.451,.633,.655), (.067,.092,.035), slate, .015)
    profile("Rounded enamel cab", -.351, .351, [(.102,.527), (.116,.855), (.153,.894), (.557,.899),
        (.641,.86), (.704,.737), (.766,.617), (.777,.52)], cream)
    profile("Driver side glazing", -.358, -.350, [(.181,.602), (.181,.819), (.543,.819),
        (.61,.777), (.685,.625), (.634,.602)], glass)
    profile("Passenger side glazing", .350, .358, [(.181,.602), (.181,.819), (.543,.819),
        (.61,.777), (.685,.625), (.634,.602)], glass)
    for side in (-1, 1):
        box("Glazing pillar", (side*.361,.718,.238), (.014,.21,.032), cream, .004)
    windscreen("Front windshield", (.309,.627,.774), (.295,.825,.672), glass)
    for x in (-.14, .12):
        bar("Windscreen wiper", (x-.062,.646,.771), (x+.072,.662,.763), .008, slate, 6)
    box("Rear cab window", (0,.73,.113), (.503,.167,.023), glass, .024)
    box("Short bumper", (0,.293,.833), (.757,.085,.061), slate, .026)
    box("Radiator grille", (0,.448,.806), (.375,.099,.031), slate, .013)
    for row in range(3):
        box("Horizontal grille brightwork", (0,.426+row*.019,.826), (.32,.008,.01), silver, .003)
    for side in (-1, 1):
        box("Headlight glass", (side*.286,.464,.803), (.126,.085,.033), cream, .017)
        box("Marker lens", (side*.293,.390,.803), (.09,.03,.026), straw, .008)
    box("Plate recess", (0,.354,.816), (.154,.044,.024), blue, .008)
    box("Rear plate", (0,.336,-.827), (.148,.057,.016), slate, .007)

    for x, z, mat in [(-.15,-.43,straw), (.15,-.43,sage), (-.13,-.67,sage)]:
        box("Produce crate", (x,.542,z), (.261,.207,.202), mat, .012)
        for row in (-1, 1):
            box("Crate reinforcement rail", (x,.54 + row*.058,z-.103), (.258,.025,.012), cream, .003)
        box("Crate top strap", (x,.65,z), (.028,.009,.204), cream, .002)
    anchor("Cargo", (0,.432,-.417))

    join_meshes("Compact delivery pickup")
    export("delivery-pickup.glb")


if __name__ == "__main__":
    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    motor_courier()
    delivery_pickup()
