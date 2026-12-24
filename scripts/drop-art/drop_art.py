# DROP DEFENSE sprites (D-ART v2): gatecrashers and sound-gear weapons, rendered in Blender.
# Usage: python3 scripts/drop-art/drop_art.py <out_dir> [samples] [only_name]
# Needs the bpy module (pip install bpy). Writes <name>.png with a transparent background;
# scripts/drop-art/pack.py adds the outline and writes the game's .webp files.
import sys, math, os, bpy
from mathutils import Vector

OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/drop-art'
SAMPLES = int(sys.argv[2]) if len(sys.argv) > 2 else 48
ONLY = sys.argv[3] if len(sys.argv) > 3 else None
os.makedirs(OUT, exist_ok=True)


# ---------------------------------------------------------------- scene helpers
_mats = {}
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _mats.clear()
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.samples = SAMPLES
    s.cycles.use_denoising = True
    s.render.film_transparent = True
    s.render.resolution_x = s.render.resolution_y = 512
    s.render.image_settings.file_format = 'PNG'
    s.render.image_settings.color_mode = 'RGBA'
    s.view_settings.view_transform = 'AgX'
    s.view_settings.look = 'AgX - Punchy'
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (0.05, 0.035, 0.07, 1)
    w.node_tree.nodes['Background'].inputs[1].default_value = 0.6
    return s


def mat(name, color, rough=0.45, metal=0.0, emit=0.0, coat=0.0, emit_color=None):
    key = (name, color, rough, metal, emit, coat)
    if key in _mats: return _mats[key]
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if coat: b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = 0.05
    if emit:
        b.inputs['Emission Color'].default_value = (*(emit_color or color), 1)
        b.inputs['Emission Strength'].default_value = emit
    _mats[key] = m
    return m


def put(o, m, smooth=True, bevel=0.0, seg=3):
    if m: o.data.materials.clear(); o.data.materials.append(m)
    if smooth and o.type == 'MESH':
        for p in o.data.polygons: p.use_smooth = True
    if bevel:
        md = o.modifiers.new('bev', 'BEVEL'); md.width = bevel; md.segments = seg; md.limit_method = 'ANGLE'
    return o


def sphere(loc, r, m, scale=(1, 1, 1), seg=32):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, radius=r, location=loc)
    o = bpy.context.object; o.scale = scale; return put(o, m)


def cyl(loc, r, depth, m, rot=(0, 0, 0), verts=40, bevel=0.0, smooth=True, r2=None):
    if r2 is None:
        bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=loc, rotation=rot)
    else:
        bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r, radius2=r2, depth=depth, location=loc, rotation=rot)
    o = bpy.context.object
    put(o, m, smooth=smooth, bevel=bevel)
    if smooth and o.type == 'MESH':
        o.data.shade_auto_smooth() if hasattr(o.data, 'shade_auto_smooth') else None
    return o


def cube(loc, size, m, rot=(0, 0, 0), bevel=0.02):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.object; o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    return put(o, m, smooth=False, bevel=bevel)


def torus(loc, R, r, m, rot=(0, 0, 0), scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, location=loc, rotation=rot, major_segments=48, minor_segments=16)
    o = bpy.context.object; o.scale = scale; return put(o, m)


def tube(points, r, m, name='tube', closed=False):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(points) - 1)
    for bp, pt in zip(sp.bezier_points, points):
        bp.co = pt; bp.handle_left_type = bp.handle_right_type = 'AUTO'
    sp.use_cyclic_u = closed
    cu.bevel_depth = r; cu.bevel_resolution = 4; cu.resolution_u = 16; cu.use_fill_caps = True
    o = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(o)
    o.data.materials.append(m); return o


def limb(a, b, r, m, r2=None):
    """Cylinder between two points (arms, legs, barrels)."""
    a, b = Vector(a), Vector(b); d = b - a
    o = cyl((a + b) / 2, r, d.length, m, r2=r2, verts=24)
    o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = d.to_track_quat('Z', 'Y')
    return o


def group(objs, loc=(0, 0, 0), rot_z=0.0, scale=1.0):
    e = bpy.data.objects.new('grp', None); bpy.context.collection.objects.link(e)
    for o in objs:
        if o.parent is None: o.parent = e
    e.location = loc; e.rotation_euler = (0, 0, rot_z); e.scale = (scale,) * 3
    return e


def stage(kind):
    """Camera and club lighting shared by every sprite, so they all match on the floor."""
    s = bpy.context.scene
    # Towers grow up to 1.34x at level 3, so they get a wider frame at a higher resolution.
    s.render.resolution_x = s.render.resolution_y = 768 if kind == 'tower' else 512
    cam = bpy.data.cameras.new('cam'); cam.type = 'ORTHO'; cam.ortho_scale = 6.7 if kind == 'tower' else 3.4
    co = bpy.data.objects.new('cam', cam); s.collection.objects.link(co); s.camera = co
    elev = math.radians(33 if kind == 'enemy' else 44); dist = 20; az = math.radians(-90)
    target = Vector((0, 0, 2.1 if kind == 'tower' else 1.25))
    co.location = target + Vector((math.cos(az) * math.cos(elev) * dist, math.sin(az) * math.cos(elev) * dist, math.sin(elev) * dist))
    co.rotation_euler = (target - co.location).to_track_quat('-Z', 'Y').to_euler()

    def light(name, kind_, loc, energy, color, size=2.0):
        L = bpy.data.lights.new(name, kind_); L.energy = energy; L.color = color
        if kind_ == 'AREA': L.size = size
        o = bpy.data.objects.new(name, L); s.collection.objects.link(o); o.location = loc
        o.rotation_euler = (Vector((0, 0, 1)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    light('key', 'AREA', (-4, -6, 8), 900, (1.0, 0.92, 0.85), 4)
    light('fill', 'AREA', (6, -4, 3), 220, (0.45, 0.85, 1.0), 3)
    light('rimL', 'AREA', (-5, 5, 4), 650, (1.0, 0.3, 0.7), 2)
    light('rimR', 'AREA', (5, 5, 4), 500, (0.25, 0.9, 1.0), 2)
    # No shadow catcher: the game draws its own contact shadow under each sprite, and the
    # Cycles one left a dirty box and a cast blob that fought every floor (art review P0).


def render(name, kind):
    stage(kind)
    bpy.context.scene.render.filepath = os.path.join(OUT, name + '.png')
    bpy.ops.render.render(write_still=True)
    print('wrote', name)


# ---------------------------------------------------------------- palette
SKIN = [(0.93, 0.68, 0.52), (0.62, 0.4, 0.27), (0.98, 0.78, 0.64), (0.42, 0.26, 0.17)]
BLACK = (0.012, 0.012, 0.016)
CHROME = dict(color=(0.92, 0.92, 0.95), rough=0.08, metal=1.0)
GUNMETAL = dict(color=(0.09, 0.095, 0.11), rough=0.32, metal=1.0)
BRASS = dict(color=(0.95, 0.62, 0.22), rough=0.18, metal=1.0)


def M(name, **kw):
    color = kw.pop('color'); return mat(name, color, **kw)


# ---------------------------------------------------------------- characters
def body(skin, shirt, pants, shoes, h=1.0, wide=1.0, stride=0.0, lean=0.0, arms=None, torso_mat=None, legs=True):
    """Chibi body: big head, short torso. Returns (objects, head_center, hand positions)."""
    sk = mat('skin%d' % SKIN.index(skin), skin, 0.5)
    sh = torso_mat or mat('shirt', shirt, 0.6) if torso_mat or shirt else sk
    pa = mat('pants', pants, 0.7); sho = mat('shoes', shoes, 0.35)
    objs = []
    hip = 0.55 * h
    if legs:
        for side in (-1, 1):
            fx = side * 0.16 * wide; fy = side * stride
            objs.append(limb((fx, fy * 0.6, hip), (fx, fy, 0.12), 0.12 * wide, pa))
            objs.append(sphere((fx, fy - 0.06, 0.08), 0.14, sho, scale=(1, 1.5, 0.7)))
    torso = sphere((0, lean * 0.3, hip + 0.32 * h), 0.36 * wide, sh, scale=(1, 0.8, 1.25 * h))
    objs.append(torso)
    neck = hip + 0.72 * h
    head = Vector((0, lean, neck + 0.48))
    objs.append(sphere(head, 0.52, sk, scale=(1, 0.95, 0.98)))
    # ears
    for side in (-1, 1): objs.append(sphere(head + Vector((side * 0.5, 0.04, -0.02)), 0.1, sk, scale=(0.6, 1, 1.2)))
    shoulders = [Vector((side * 0.36 * wide, lean * 0.3, hip + 0.62 * h)) for side in (-1, 1)]
    hands = arms or [Vector((-0.6 * wide, -0.15, hip + 0.2)), Vector((0.6 * wide, -0.15, hip + 0.2))]
    for sh_, hd in zip(shoulders, hands):
        objs.append(limb(sh_, hd, 0.1 * wide, sh))
        objs.append(sphere(hd, 0.17, sk, scale=(1, 0.8, 1.1)))
    return objs, head, hands


def brows(f, mood):
    """Thick eyebrows sell the attitude at sprite size (happy, sly, angry, worried)."""
    m = mat('brow', (0.06, 0.035, 0.02), 0.6)
    tilt = dict(happy=0.25, sly=-0.35, angry=-0.5, worried=0.5).get(mood, 0)
    out = []
    for side in (-1, 1):
        c = f + Vector((side * 0.19, -0.02, 0.27 + (0.03 if mood == 'happy' else 0)))
        out.append(cube(c, (0.2, 0.06, 0.055), m, rot=(0, side * tilt, 0), bevel=0.025))
    return out


def face(head, kind='shades', mouth='grin', skin=None, mood=None):
    objs = []
    f = head + Vector((0, -0.47, 0))
    if mood: objs += brows(f, mood)
    if kind == 'shades':
        lens = mat('shades', (0.02, 0.02, 0.03), 0.05, 0.3, coat=1)
        for side in (-1, 1): objs.append(sphere(f + Vector((side * 0.19, 0, 0.06)), 0.15, lens, scale=(1.1, 0.35, 0.75)))
        objs.append(cube(f + Vector((0, 0.01, 0.12)), (0.62, 0.05, 0.05), lens, bevel=0.01))
    elif kind == 'round':
        frame = mat('roundframe', (0.95, 0.6, 0.15), 0.2, 1.0)
        glass = mat('roundglass', (1.0, 0.45, 0.1), 0.05, emit=0.6, emit_color=(1, 0.45, 0.1))
        for side in (-1, 1):
            objs.append(torus(f + Vector((side * 0.18, -0.01, 0.06)), 0.12, 0.022, frame, rot=(math.pi / 2, 0, 0)))
            objs.append(sphere(f + Vector((side * 0.18, 0.02, 0.06)), 0.11, glass, scale=(1, 0.25, 1)))
    elif kind == 'swirl':
        white = mat('eyewhite', (1, 1, 1), 0.3)
        sw = mat('swirl', (0.2, 1.0, 0.4), 0.3, emit=3, emit_color=(0.2, 1.0, 0.4))
        for side in (-1, 1):
            c = f + Vector((side * 0.18, 0, 0.07))
            objs.append(sphere(c, 0.13, white, scale=(1, 0.4, 1)))
            pts = [c + Vector((math.cos(t) * 0.012 * t, -0.06, math.sin(t) * 0.012 * t)) for t in [i * 0.9 for i in range(1, 11)]]
            objs.append(tube(pts, 0.012, sw, 'swirl'))
    elif kind == 'closed':  # blissful, singing
        m = mat('lash', BLACK, 0.4)
        for side in (-1, 1):
            c = f + Vector((side * 0.18, -0.02, 0.08))
            objs.append(tube([c + Vector((-0.09, 0, -0.02)), c + Vector((0, -0.01, 0.04)), c + Vector((0.09, 0, -0.02))], 0.022, m, 'lid'))
    elif kind == 'sleepy':  # half-closed lids
        white = mat('eyewhite', (1, 1, 1), 0.3); black = mat('pupil', BLACK, 0.2); lid = mat('lid', (0.85, 0.55, 0.42), 0.5)
        for side in (-1, 1):
            c = f + Vector((side * 0.18, 0.02, 0.07))
            objs.append(sphere(c, 0.13, white, scale=(1, 0.45, 1.05)))
            objs.append(sphere(c + Vector((0, -0.05, -0.03)), 0.06, black, scale=(1, 0.5, 1)))
            objs.append(sphere(c + Vector((0, -0.01, 0.045)), 0.135, lid, scale=(1.05, 0.5, 0.6)))
    else:  # big cartoon eyes with a highlight
        black = mat('pupil', BLACK, 0.2)
        white = mat('eyewhite', (1, 1, 1), 0.3)
        shine = mat('shine', (1, 1, 1), 0.2, emit=2, emit_color=(1, 1, 1))
        for side in (-1, 1):
            c = f + Vector((side * 0.19, 0.02, 0.08))
            objs.append(sphere(c, 0.15, white, scale=(1, 0.45, 1.25)))
            objs.append(sphere(c + Vector((side * -0.02, -0.06, -0.02)), 0.075, black, scale=(1, 0.5, 1.2)))
            objs.append(sphere(c + Vector((side * -0.04, -0.1, 0.04)), 0.025, shine))
    mouth_m = mat('mouth', (0.35, 0.03, 0.05), 0.4)
    if mouth == 'open':  # big laughing mouth: dark inside, teeth, tongue
        inside = mat('mouthin', (0.22, 0.02, 0.04), 0.5); teeth = mat('teeth', (1, 1, 0.97), 0.3); tongue = mat('tongue', (1.0, 0.35, 0.4), 0.4)
        objs.append(sphere(f + Vector((0, 0.0, -0.2)), 0.17, inside, scale=(1.15, 0.35, 0.75)))
        objs.append(cube(f + Vector((0, -0.05, -0.12)), (0.26, 0.03, 0.05), teeth, bevel=0.02))
        objs.append(sphere(f + Vector((0.02, -0.05, -0.27)), 0.07, tongue, scale=(1.3, 0.5, 0.6)))
    elif mouth == 'grin':
        objs.append(tube([f + Vector((-0.15, 0.02, -0.17)), f + Vector((0, -0.01, -0.24)), f + Vector((0.15, 0.02, -0.17))], 0.035, mouth_m, 'mouth'))
    elif mouth == 'o':
        objs.append(sphere(f + Vector((0, 0, -0.2)), 0.07, mouth_m, scale=(1, 0.4, 1.2)))
    elif mouth == 'smirk':
        objs.append(tube([f + Vector((-0.1, 0.0, -0.2)), f + Vector((0.05, -0.01, -0.21)), f + Vector((0.16, 0.03, -0.13))], 0.03, mouth_m, 'mouth'))
    return objs


def hippie_head(head, hair_col, band_col, eyes='round', afro=False, mood='happy'):
    hair = mat('hair_h', hair_col, 0.85)
    if afro:
        # oversized afro with flowers stuck in it: the silhouette alone says hippie
        objs = [sphere(head + Vector((0, 0.25, 0.35)), 0.85, hair, scale=(1.15, 0.95, 0.95))]
        for k in range(9):
            a = k / 9 * math.tau
            objs.append(sphere(head + Vector((math.cos(a) * 0.85, 0.25 + math.sin(a) * 0.2, 0.35 + math.sin(a) * 0.65)), 0.32, hair))
        cols = [(1.0, 0.85, 0.15), (1.0, 0.35, 0.65), (0.4, 0.85, 1.0)]
        for k, (x, z) in enumerate([(-0.7, 0.75), (0.15, 1.05), (0.75, 0.55), (-0.35, 1.0)]):
            pc = mat('petal%d' % (k % 3), cols[k % 3], 0.5); fc = head + Vector((x, -0.35, z))
            for j in range(5):
                a = j / 5 * math.tau
                objs.append(sphere(fc + Vector((math.cos(a) * 0.1, 0, math.sin(a) * 0.1)), 0.07, pc, scale=(1, 0.5, 1)))
            objs.append(sphere(fc + Vector((0, -0.03, 0)), 0.055, mat('flowercore', (1.0, 0.95, 0.4), 0.4)))
        band = mat('band', band_col, 0.5)
        objs.append(torus(head + Vector((0, 0, 0.3)), 0.53, 0.05, band, scale=(1, 0.97, 0.55)))
        objs += face(head, eyes, 'grin', mood=mood)
        return objs
    objs = [sphere(head + Vector((0, 0.2, 0.16)), 0.56, hair, scale=(1.06, 0.9, 0.92))]
    # long locks falling to the shoulders, leaving the face open
    for i, x in enumerate([-0.5, -0.42, 0.42, 0.5, -0.25, 0.0, 0.25]):
        y = 0.12 if abs(x) > 0.3 else 0.4
        objs.append(limb(head + Vector((x * 0.95, y, 0.2)), head + Vector((x * 1.15, y + 0.05, -0.65)), 0.13, hair, r2=0.06))
    band = mat('band', band_col, 0.5)
    objs.append(torus(head + Vector((0, 0, 0.28)), 0.52, 0.045, band, scale=(1, 0.97, 0.6)))
    petal = mat('petal', (1.0, 0.85, 0.15), 0.5); core = mat('flowercore', (1.0, 0.35, 0.65), 0.4)
    fc = head + Vector((0.38, -0.36, 0.3))
    for k in range(5):
        a = k / 5 * math.tau
        objs.append(sphere(fc + Vector((math.cos(a) * 0.09, -0.03, math.sin(a) * 0.09)), 0.06, petal, scale=(1, 0.5, 1)))
    objs.append(sphere(fc + Vector((0, -0.06, 0)), 0.05, core))
    objs += face(head, eyes, 'grin', mood=mood)
    return objs


def waterparty():
    reset(); skin = SKIN[0]
    objs, head, hands = body(skin, None, (0.05, 0.75, 0.85), (1.0, 0.9, 0.2), wide=1.1,
                             arms=[Vector((-0.55, -0.45, 0.95)), Vector((0.62, -0.3, 0.6))])
    # swim trunks with stripes, inflatable flamingo ring at the waist
    trunks = mat('trunks', (0.05, 0.75, 0.85), 0.5)
    objs.append(cyl((0, 0, 0.52), 0.4, 0.28, trunks))
    pink = mat('flamingo', (1.0, 0.32, 0.6), 0.25, coat=1.0)
    objs.append(torus((0, 0, 0.72), 0.66, 0.23, pink))
    objs.append(tube([(0.6, -0.35, 0.8), (0.95, -0.45, 1.3), (0.85, -0.5, 1.85), (0.66, -0.55, 1.9)], 0.1, pink, 'neck'))
    objs.append(sphere((0.66, -0.56, 1.9), 0.17, pink))
    objs.append(limb((0.52, -0.6, 1.88), (0.36, -0.66, 1.76), 0.07, mat('beak', BLACK, 0.3), r2=0.015))
    fw = mat('eyewhite', (1, 1, 1), 0.3); fp = mat('pupil', BLACK, 0.2)
    objs.append(sphere((0.6, -0.7, 1.96), 0.06, fw)); objs.append(sphere((0.59, -0.75, 1.96), 0.03, fp))
    # snorkel mask on the forehead, shades on the eyes
    objs += face(head, 'shades', 'open', mood='happy')
    burn = mat('sunburn', (1.0, 0.35, 0.3), 0.5)
    objs.append(sphere((0, -0.22, 1.0), 0.24, burn, scale=(1.1, 0.5, 0.8)))
    mask = mat('mask', (1.0, 0.55, 0.0), 0.3, coat=1)
    objs.append(torus(head + Vector((0, 0.02, 0.05)), 0.53, 0.04, mask, scale=(1, 1, 0.35)))
    objs.append(tube([head + Vector((0.45, 0, 0.3)), head + Vector((0.62, 0.05, 0.7)), head + Vector((0.55, 0.05, 0.95))], 0.045, mask, 'snorkel'))
    # neon water blaster
    neon = mat('blaster', (0.3, 1.0, 0.2), 0.3, coat=1)
    tank = mat('tank', (1.0, 0.5, 0.0), 0.2, coat=1)
    hand = hands[0]
    objs.append(cube(hand + Vector((0.05, -0.2, 0.05)), (0.22, 0.5, 0.18), neon, bevel=0.06))
    objs.append(limb(hand + Vector((0.05, -0.4, 0.07)), hand + Vector((0.05, -0.75, 0.1)), 0.05, neon))
    objs.append(cyl(hand + Vector((0.05, -0.15, 0.22)), 0.11, 0.25, tank, rot=(math.pi / 2, 0, 0)))
    water = mat('water', (0.4, 0.85, 1.0), 0.05, emit=1.2, emit_color=(0.4, 0.85, 1))
    for k in range(4): objs.append(sphere(hand + Vector((0.05, -0.85 - k * 0.12, 0.08 - k * 0.04)), 0.045 - k * 0.006, water))
    group(objs, rot_z=math.radians(-25))
    render('waterparty', 'enemy')


def guysong():
    reset(); skin = SKIN[1]
    hoodie = mat('hoodie', (1.0, 0.78, 0.05), 0.65)
    objs, head, hands = body(skin, None, (0.08, 0.08, 0.12), (0.95, 0.95, 0.95), stride=0.28, lean=-0.12,
                             torso_mat=hoodie, arms=[Vector((-0.55, 0.3, 0.75)), Vector((0.5, -0.45, 1.05))])
    objs += face(head, 'closed', 'open', mood='happy')
    # backwards cap
    cap = mat('cap', (0.9, 0.08, 0.2), 0.5)
    objs.append(sphere(head + Vector((0, 0.02, 0.22)), 0.53, cap, scale=(1, 1, 0.6)))
    objs.append(cube(head + Vector((0, 0.55, 0.22)), (0.4, 0.35, 0.04), cap, bevel=0.03))
    # huge studio headphones with glowing cups
    band = mat('hpband', (0.06, 0.06, 0.07), 0.3, 0.6)
    glow = mat('hpglow', (0.1, 1.0, 0.9), 0.2, emit=4, emit_color=(0.1, 1.0, 0.9))
    objs.append(torus(head + Vector((0, 0.0, 0.08)), 0.6, 0.05, band, rot=(0, math.pi / 2, 0), scale=(1, 1, 1)))
    for side in (-1, 1):
        objs.append(cyl(head + Vector((side * 0.58, 0, -0.04)), 0.22, 0.16, band, rot=(0, math.pi / 2, 0)))
        objs.append(cyl(head + Vector((side * 0.67, 0, -0.04)), 0.15, 0.03, glow, rot=(0, math.pi / 2, 0)))
    # phone held up, screen glowing, music notes flying
    p = hands[1]
    micbody = mat('micbody', BLACK, 0.25, 0.6); micgr = mat('micgr', (0.75, 0.75, 0.8), 0.3, 1.0)
    objs.append(limb(p, p + Vector((-0.2, -0.15, 0.35)), 0.06, micbody, r2=0.08))
    objs.append(sphere(p + Vector((-0.24, -0.18, 0.43)), 0.13, micgr))
    note = mat('note', (1.0, 0.3, 0.8), 0.3, emit=3, emit_color=(1, 0.3, 0.8))
    for k, off in enumerate([Vector((0.3, -0.2, 0.55)), Vector((0.55, -0.1, 0.9))]):
        c = p + off; objs.append(sphere(c, 0.07, note, scale=(1.2, 0.6, 0.9)))
        objs.append(limb(c + Vector((0.07, 0, 0)), c + Vector((0.07, 0, 0.25)), 0.018, note))
    # speed streaks
    streak = mat('streak', (1.0, 0.95, 0.5), 0.5, emit=2, emit_color=(1, 0.95, 0.5))
    for k, z in enumerate([0.5, 0.85, 1.2]):
        objs.append(limb((-0.55 - k * 0.05, 0.55, z), (-0.6 - k * 0.05, 1.15, z), 0.02, streak))
    group(objs, rot_z=math.radians(-30))
    render('guysong', 'enemy')


def tentacion():
    reset(); skin = SKIN[2]
    sequin = mat('sequin', (0.85, 0.02, 0.08), 0.18, 0.85, coat=0.6)
    objs, head, hands = body(skin, None, (0.85, 0.02, 0.08), (0.02, 0.02, 0.02), wide=1.25, h=1.1,
                             torso_mat=sequin, legs=False, arms=[Vector((-0.75, -0.25, 1.75)), Vector((0.7, -0.35, 0.75))])
    # long sequin gown
    objs.append(cyl((0, 0, 0.55), 0.62, 1.1, sequin, r2=0.4))
    # big hair, devil horns, gold hoops
    hair = mat('hair_t', (0.05, 0.02, 0.02), 0.5)
    objs.append(sphere(head + Vector((0, 0.3, 0.16)), 0.6, hair, scale=(1.12, 0.85, 1.0)))
    for side in (-1, 1): objs.append(sphere(head + Vector((side * 0.52, 0.2, -0.35)), 0.3, hair, scale=(0.8, 0.9, 1.3)))
    horn = mat('horn', (1.0, 0.05, 0.1), 0.2, emit=2.5, emit_color=(1, 0.05, 0.12))
    for side in (-1, 1):
        objs.append(tube([head + Vector((side * 0.3, 0.05, 0.42)), head + Vector((side * 0.5, 0.02, 0.7)), head + Vector((side * 0.42, 0.0, 0.95))], 0.07, horn, 'horn'))
    gold = M('gold', **BRASS)
    for side in (-1, 1): objs.append(torus(head + Vector((side * 0.5, -0.05, -0.3)), 0.1, 0.02, gold, rot=(math.pi / 2, 0, math.pi / 2)))
    objs += face(head, 'eyes', 'smirk', mood='sly')
    lips = mat('lips', (0.9, 0.0, 0.1), 0.2, coat=1)
    objs.append(sphere(head + Vector((0, -0.48, -0.2)), 0.08, lips, scale=(1.4, 0.5, 0.7)))
    # tray of glowing shots held high
    tray = M('tray', **CHROME)
    t = hands[0] + Vector((0, 0, 0.1))
    objs.append(cyl(t, 0.42, 0.04, tray))
    glass = mat('shotglass', (0.9, 0.95, 1.0), 0.05, 0.0, coat=1)
    liquid = mat('shot', (0.2, 1.0, 0.3), 0.1, emit=4, emit_color=(0.3, 1, 0.2))
    for k in range(5):
        a = k / 5 * math.tau
        c = t + Vector((math.cos(a) * 0.25, math.sin(a) * 0.25, 0.1))
        objs.append(cyl(c, 0.075, 0.16, glass, r2=0.09))
        objs.append(cyl(c + Vector((0, 0, 0.02)), 0.065, 0.1, liquid))
        if k % 2 == 0:
            objs.append(cyl(c + Vector((0, 0, 0.18)), 0.075, 0.16, glass, r2=0.09))
            objs.append(cyl(c + Vector((0, 0, 0.2)), 0.065, 0.1, liquid))
    # gold chain belt and a heart-shaped bag
    objs.append(torus((0, 0, 1.0), 0.5, 0.035, gold, scale=(1, 1, 1)))
    bag = mat('bag', (0.1, 0.02, 0.05), 0.25, coat=1)
    objs.append(sphere(hands[1] + Vector((0.02, -0.05, -0.2)), 0.18, bag, scale=(1.1, 0.6, 0.9)))
    objs.append(tube([hands[1], hands[1] + Vector((0.03, -0.05, -0.08))], 0.015, gold, 'strap'))
    group(objs, rot_z=math.radians(-15))
    render('tentacion', 'enemy')


def hippies():
    reset(); skin = SKIN[0]
    objs, head, hands = body(skin, (0.95, 0.45, 0.1), (0.35, 0.45, 0.75), (0.45, 0.25, 0.1), wide=0.95,
                             arms=[Vector((-0.6, -0.1, 1.15)), Vector((0.55, -0.25, 0.6))])
    # striped poncho
    cols = [(0.95, 0.35, 0.1), (1.0, 0.8, 0.1), (0.2, 0.75, 0.4), (0.85, 0.2, 0.5)]
    for k, c in enumerate(cols):
        objs.append(cyl((0, 0, 1.05 - k * 0.13), 0.42 + k * 0.08, 0.14, mat('poncho%d' % k, c, 0.8), r2=0.4 + k * 0.08))
    objs += hippie_head(head, (0.3, 0.16, 0.07), (0.85, 0.2, 0.5), afro=True)
    # peace sign, raised fingers
    gold = M('gold', **BRASS)
    objs.append(torus((0, -0.42, 0.95), 0.1, 0.02, gold, rot=(math.pi / 2, 0, 0)))
    sk = mat('skin0', skin, 0.5)
    for side in (-1, 1): objs.append(limb(hands[0], hands[0] + Vector((side * 0.06, 0, 0.25)), 0.035, sk))
    # tambourine
    tamb = mat('tamb', (0.85, 0.6, 0.3), 0.5); jingle = M('chrome', **CHROME)
    t = hands[1] + Vector((0.1, -0.1, 0))
    objs.append(torus(t, 0.2, 0.04, tamb, rot=(math.pi / 2.4, 0, 0)))
    for k in range(5):
        a = k / 5 * math.tau
        objs.append(cyl(t + Vector((math.cos(a) * 0.2, -0.04, math.sin(a) * 0.2)), 0.05, 0.02, jingle, rot=(math.pi / 2.4, 0, 0)))
    group(objs, rot_z=math.radians(-20), scale=0.85)
    render('hippies', 'enemy')


def multipasao():
    """Two hippies stacked in one trench coat: it splits in two when it falls."""
    reset(); skin = SKIN[3]
    coat = mat('coat', (0.24, 0.2, 0.08), 0.6)
    tie = [(1.0, 0.2, 0.5), (0.2, 0.8, 1.0), (1.0, 0.85, 0.1)]
    objs = []
    sho = mat('shoes2', (0.1, 0.08, 0.06), 0.4)
    pa = mat('pants2', (0.3, 0.35, 0.65), 0.7)
    for side in (-1, 1):
        objs.append(limb((side * 0.18, 0, 0.6), (side * 0.2, 0, 0.12), 0.12, pa))
        objs.append(sphere((side * 0.2, -0.06, 0.08), 0.14, sho, scale=(1, 1.5, 0.7)))
    # long coat with collar, tie-dye peeking at the chest
    objs.append(cyl((0, 0, 1.2), 0.5, 1.5, coat, r2=0.42))
    for k, c in enumerate(tie):
        objs.append(sphere((0, -0.36, 1.55 - k * 0.22), 0.16, mat('tie%d' % k, c, 0.6), scale=(1.2, 0.5, 0.8)))
    belt = mat('belt', (0.3, 0.2, 0.1), 0.5)
    objs.append(torus((0, 0, 1.05), 0.47, 0.04, belt, scale=(1, 1, 1)))
    for side in (-1, 1):
        objs.append(cube((side * 0.25, -0.38, 1.85), (0.3, 0.06, 0.35), coat, rot=(0.3, 0, side * 0.4), bevel=0.04))
    sk = mat('skin3', skin, 0.5)
    # sleeves with a hand poking out at chest height (the lower hippie peeking)
    for side in (-1, 1):
        objs.append(limb((side * 0.48, 0, 1.75), (side * 0.7, -0.25, 1.1), 0.12, coat))
        objs.append(sphere((side * 0.72, -0.3, 1.05), 0.11, sk))
    peek = Vector((0.12, -0.42, 1.28))
    objs.append(sphere(peek, 0.3, sk, scale=(1, 0.9, 0.95)))
    objs += hippie_head(peek, (0.45, 0.25, 0.1), (1.0, 0.85, 0.1), eyes='eyes', mood='worried')
    # a tiny hand waving out of the coat
    objs.append(sphere((-0.3, -0.5, 1.05), 0.1, sk))
    # top hippie head
    head = Vector((0, 0, 2.4))
    objs.append(sphere(head, 0.52, sk, scale=(1, 0.95, 0.98)))
    objs += hippie_head(head, (0.08, 0.05, 0.04), (0.2, 0.8, 1.0), eyes='swirl', mood='happy')
    # glow-stick necklaces
    for k, c in enumerate([(0.2, 1.0, 0.4), (1.0, 0.2, 0.8), (0.3, 0.7, 1.0)]):
        g = mat('glow%d' % k, c, 0.3, emit=5, emit_color=c)
        objs.append(torus((0, -0.12, 1.78 - k * 0.07), 0.42 + k * 0.03, 0.035, g, rot=(0.45, 0, 0)))
    group(objs, rot_z=math.radians(-20), scale=0.82)
    render('multipasao', 'enemy')


# ---------------------------------------------------------------- towers
def pedestal(accent):
    """Shared armoured base: steel plate, bolts, hazard stripes and a glowing ring in the tower colour."""
    steel = M('steel', color=(0.16, 0.16, 0.19), rough=0.35, metal=1.0)
    dark = mat('pedestal', (0.035, 0.035, 0.045), 0.5, 0.4)
    yellow = mat('hazard', (1.0, 0.72, 0.0), 0.5)
    glow = mat('ring_' + str(accent), accent, 0.3, emit=6, emit_color=accent)
    objs = [cyl((0, 0, 0.12), 1.15, 0.24, dark, verts=8, bevel=0.03, smooth=False)]
    objs.append(cyl((0, 0, 0.27), 1.0, 0.08, steel, verts=8, smooth=False))
    objs.append(torus((0, 0, 0.25), 1.08, 0.025, glow))
    bolt = M('bolt', **CHROME)
    for k in range(8):
        a = k / 8 * math.tau + math.pi / 8
        objs.append(cyl((math.cos(a) * 0.86, math.sin(a) * 0.86, 0.32), 0.05, 0.05, bolt, verts=6))
    for k in range(4):
        a = k / 4 * math.tau + math.pi / 4
        objs.append(cube((math.cos(a) * 1.13, math.sin(a) * 1.13, 0.12), (0.12, 0.3, 0.2), yellow, rot=(0, 0, a), bevel=0.01))
    return objs


BRANCH_GLOW = {'a': (0.85, 1.0, 0.3), 'b': (0.2, 0.9, 1.0)}


def tier(v):
    """'1', '2a', '2b', '3a', '3b' -> (level, branch)."""
    return int(v[0]), v[1:]


def upgrade_base(level, branch):
    """Level 2 adds an armoured outer deck with a branch-coloured light strip; level 3 adds
    four pylons with glowing caps, so an upgraded tower reads as heavier at a glance."""
    if level < 2: return []
    c = BRANCH_GLOW[branch]
    deck = mat('deck2', (0.05, 0.05, 0.06), 0.45, 0.6); strip = mat('strip_' + branch, c, 0.3, emit=7, emit_color=c)
    steel = M('steel', color=(0.16, 0.16, 0.19), rough=0.35, metal=1.0)
    objs = [cyl((0, 0, 0.06), 1.38, 0.12, deck, verts=8, bevel=0.02, smooth=False), torus((0, 0, 0.13), 1.3, 0.03, strip)]
    if level >= 3:
        for k in range(4):
            a = k / 4 * math.tau + math.pi / 4; x, y = math.cos(a) * 1.25, math.sin(a) * 1.25
            objs.append(cube((x, y, 0.45), (0.22, 0.22, 0.8), steel, rot=(0, 0, a), bevel=0.03))
            objs.append(sphere((x, y, 0.92), 0.13, strip))
    return objs


# Each tier is a different machine (owner request: "que cambien más"): it grows, changes its paint
# job and gains a new silhouette. Level 2 a: olive army green, b: midnight blue; level 3 a: gold
# plate, b: pearl white with cyan.
TIER_SCALE = {1: 1.0, 2: 1.16, 3: 1.34}
TIER_PAINT = {'2a': dict(color=(0.13, 0.16, 0.05), rough=0.55, metal=0.3), '2b': dict(color=(0.02, 0.05, 0.13), rough=0.35, metal=0.4),
              '3a': dict(color=(0.95, 0.66, 0.18), rough=0.22, metal=1.0), '3b': dict(color=(0.86, 0.9, 0.95), rough=0.25, metal=0.0)}


def repaint(v, names):
    """Recolour the main body materials of a tower for its tier."""
    paint = TIER_PAINT.get(v)
    if not paint: return
    for m in bpy.data.materials:
        if m.name.split('.')[0] in names:
            b = m.node_tree.nodes['Principled BSDF']
            b.inputs['Base Color'].default_value = (*paint['color'], 1)
            b.inputs['Roughness'].default_value = paint['rough']; b.inputs['Metallic'].default_value = paint['metal']


def treads(width=1.0):
    """Tank tracks on both sides of the base: the SUBWOOFER line turns the cannon into a tank."""
    rub = mat('tread', (0.03, 0.03, 0.03), 0.8); hub = M('chrome', **CHROME)
    objs = []
    for side in (-1, 1):
        x = side * 1.35 * width
        objs.append(cube((x, 0, 0.3), (0.42, 2.5, 0.55), rub, bevel=0.2))
        for k in range(5):
            objs.append(cyl((x + side * 0.22, -0.9 + k * 0.45, 0.3), 0.2, 0.06, hub, rot=(0, math.pi / 2, 0)))
        for k in range(12):
            objs.append(cube((x, -1.15 + k * 0.21, 0.59), (0.44, 0.06, 0.04), mat('cleat', (0.12, 0.12, 0.13), 0.5, 0.6), bevel=0))
    return objs


def art_name(base, v):
    return base if v == '1' else f'{base}-{v}'


def speaker_cone(center, r, normal, m_cone, m_cap, m_ring):
    """Woofer: surround ring, cone and dust cap facing `normal`."""
    n = Vector(normal).normalized(); q = n.to_track_quat('Z', 'Y').to_euler()
    objs = [torus(center, r * 0.92, r * 0.08, m_ring, rot=q)]
    o = cyl(center - n * r * 0.12, r * 0.85, r * 0.3, m_cone, rot=q, r2=r * 0.3); objs.append(o)
    objs.append(sphere(center - n * r * 0.02, r * 0.3, m_cap, scale=(1, 1, 0.5)))
    objs[-1].rotation_euler = q
    return objs


def canon_bafle(v='1'):
    """ALTAVOZ → CAÑÓN BAFLE: a PA cabinet turned into an anti-tank cannon firing from the woofer.
    SUBWOOFER (a) grows a heavier gun, then triple barrels and an ammo box; LINE ARRAY (b) hangs
    line-array boxes over it, then a tall array mast and a rotary multi-barrel."""
    reset(); level, br = tier(v)
    amber = (1.0, 0.55, 0.05)
    objs = pedestal(amber) + upgrade_base(level, br)
    gm = M('gunmetal', **GUNMETAL); chrome = M('chrome', **CHROME); brass = M('brass', **BRASS)
    cab = mat('cabinet', (0.03, 0.03, 0.035), 0.55, 0.0, coat=0.3)
    grille = mat('grille', (0.05, 0.05, 0.06), 0.4, 0.8)
    cone = mat('cone', (0.02, 0.02, 0.02), 0.6); cap = mat('dustcap', (0.15, 0.15, 0.17), 0.3, 0.6)
    vu = mat('vu', amber, 0.3, emit=8, emit_color=amber)
    # turret ring + yoke
    objs.append(cyl((0, 0, 0.42), 0.6, 0.22, gm, bevel=0.02))
    for side in (-1, 1): objs.append(cube((side * 0.72, 0.05, 0.85), (0.14, 0.5, 0.75), gm, bevel=0.03))
    # cabinet, tilted up and toward the camera
    tilt = math.radians(14)
    turret = []
    turret.append(cube((0, 0.15, 1.15), (1.25, 1.0, 1.1), cab, bevel=0.06))
    turret.append(cube((0, -0.37, 1.15), (1.12, 0.04, 0.98), grille, bevel=0.01))
    trim = mat('trim', amber, 0.3, emit=3, emit_color=amber)
    for z in (0.6, 1.7): turret.append(cube((0, -0.36, z), (1.27, 0.03, 0.035), trim, bevel=0))
    for x in (-0.63, 0.63): turret.append(cube((x, -0.36, 1.15), (0.035, 0.03, 1.1), trim, bevel=0))
    for x in (-0.66, 0.66):
        for z in (0.62, 1.68): turret.append(cube((x, -0.36, z), (0.14, 0.14, 0.14), chrome, bevel=0.03))
    turret += speaker_cone(Vector((0, -0.42, 1.08)), 0.46, (0, -1, 0), cone, cap, gm)
    # the barrel comes straight out of the dust cap, with a muzzle brake and cooling rings
    turret.append(limb((0, -0.4, 1.08), (0, -1.75, 1.08), 0.17 if br == 'a' else 0.13, gm))
    for k in range(4): turret.append(cyl((0, -0.75 - k * 0.18, 1.08), 0.17, 0.06, chrome, rot=(math.pi / 2, 0, 0)))
    turret.append(cyl((0, -1.82, 1.08), 0.2, 0.3, gm, rot=(math.pi / 2, 0, 0), bevel=0.02))
    for side in (-1, 1): turret.append(cube((side * 0.2, -1.82, 1.08), (0.05, 0.2, 0.12), gm))
    glow = mat('muzzle', (1.0, 0.7, 0.2), 0.3, emit=10, emit_color=(1, 0.6, 0.15))
    turret.append(cyl((0, -1.98, 1.08), 0.1, 0.02, glow, rot=(math.pi / 2, 0, 0)))
    # tweeter horn on top, VU meter strip and an ammo belt of brass shells
    turret.append(cube((0, 0.0, 1.78), (0.6, 0.45, 0.18), cab, bevel=0.03))
    turret.append(cyl((0, -0.3, 1.78), 0.18, 0.25, chrome, rot=(math.pi / 2, 0, 0), r2=0.06))
    for k in range(7): turret.append(cube((-0.45 + k * 0.15, -0.38, 0.6), (0.1, 0.02, 0.05), vu if k < 5 else mat('vured', (1, 0.05, 0.05), 0.3, emit=8, emit_color=(1, 0.05, 0.05)), bevel=0))
    for k in range(6):
        turret.append(cyl((0.64 + 0.02 * k, 0.3 - k * 0.12, 0.62 + k * 0.03), 0.05, 0.22, brass, rot=(0, math.pi / 2, 0)))
    if br:
        bc = BRANCH_GLOW[br]; bglow = mat('bglow_' + br, bc, 0.3, emit=8, emit_color=bc)
        turret.append(cyl((0, -1.99, 1.08), 0.12, 0.02, bglow, rot=(math.pi / 2, 0, 0)))
    if br == 'a':
        # side armour plates and, at level 3, two extra barrels and a brass ammo box with a belt
        for side in (-1, 1): turret.append(cube((side * 0.7, 0.1, 1.15), (0.08, 1.1, 1.2), gm, bevel=0.03))
        turret.append(cyl((0, -1.9, 1.08), 0.3, 0.42, gm, rot=(math.pi / 2, 0, 0), bevel=0.03))
        for k in range(3): turret.append(cube((0, -1.9 + (k - 1) * 0.13, 1.39), (0.5, 0.06, 0.1), chrome, bevel=0.01))
        turret.append(cube((0, 0.2, 1.88), (0.9, 0.7, 0.3), gm, bevel=0.04))
        if level >= 3:
            for side in (-1, 1):
                turret.append(limb((side * 0.42, -0.4, 0.72), (side * 0.42, -1.45, 0.72), 0.11, gm))
                turret.append(cyl((side * 0.42, -1.5, 0.72), 0.15, 0.2, chrome, rot=(math.pi / 2, 0, 0)))
                turret.append(cyl((side * 0.42, -1.61, 0.72), 0.08, 0.02, bglow, rot=(math.pi / 2, 0, 0)))
            turret.append(cube((0.95, 0.35, 1.25), (0.45, 0.7, 0.55), M('ammo', color=(0.2, 0.25, 0.12), rough=0.6, metal=0.2), bevel=0.04))
            for k in range(8): turret.append(cyl((0.75 - k * 0.04, 0.0 - k * 0.1, 1.45 - k * 0.07), 0.05, 0.24, brass, rot=(0, math.pi / 2, 0)))
    if br == 'b':
        # hanging line-array boxes in a curve above the cabinet, with a scope; more at level 3
        n = 3 if level == 2 else 5
        boxm = mat('arraybox', (0.04, 0.04, 0.05), 0.5, coat=0.3)
        for k in range(n):
            z = 1.95 + k * 0.24; y = 0.15 - k * 0.04
            turret.append(cube((0, y, z), (1.2 - k * 0.06, 0.55, 0.2), boxm, rot=(math.radians(-6 * k), 0, 0), bevel=0.03))
            turret.append(cube((0, y - 0.28, z), (1.05 - k * 0.06, 0.02, 0.12), bglow, bevel=0))
        turret.append(limb((0, 0.5, 1.7), (0, 0.5, 1.95 + n * 0.24), 0.04, chrome))
        turret.append(limb((0.5, -0.2, 1.85), (0.5, -0.9, 1.85), 0.07, gm)); turret.append(cyl((0.5, -0.92, 1.85), 0.06, 0.02, bglow, rot=(math.pi / 2, 0, 0)))
        if level >= 3:
            # rotary barrel cluster around the main gun
            for k in range(6):
                a = k / 6 * math.tau
                turret.append(limb((math.cos(a) * 0.22, -0.5, 1.08 + math.sin(a) * 0.22), (math.cos(a) * 0.22, -1.9, 1.08 + math.sin(a) * 0.22), 0.06, chrome))
            turret.append(cyl((0, -1.2, 1.08), 0.34, 0.1, gm, rot=(math.pi / 2, 0, 0)))
    if br == 'a': objs += treads()
    if br == 'b' and level >= 3:
        # radar dish on top of the array mast
        dish = M('dish', color=(0.9, 0.92, 0.95), rough=0.3, metal=0.2)
        turret.append(cyl((0, 0.3, 3.35), 0.12, 0.35, dish, rot=(math.radians(-60), 0, 0), r2=0.75))
        turret.append(sphere((0, 0.05, 3.5), 0.08, mat('bglow_b', BRANCH_GLOW['b'], 0.3, emit=8, emit_color=BRANCH_GLOW['b'])))
    repaint(v, ('cabinet', 'gunmetal'))
    t = group(turret); t.rotation_euler = (-tilt, 0, 0); t.location = (0, 0, -0.2)
    group(objs + [t], rot_z=math.radians(-35), scale=TIER_SCALE[level])
    render(art_name('altavoz', v), 'tower')


def mortero_bombo(v='1'):
    """LUZ → MORTERO BOMBO: a kick drum turned into a mortar on a cymbal-armoured tripod.
    DOBLE BOMBO (a) adds a second tube, then a second drum; GONG DE ASEDIO (b) mounts a siege
    gong behind it, then a giant glowing gong on a frame."""
    reset(); level, br = tier(v)
    pink = (1.0, 0.2, 0.6)
    objs = pedestal(pink) + upgrade_base(level, br)
    chrome = M('chrome', **CHROME); gm = M('gunmetal', **GUNMETAL); brass = M('brass', **BRASS)
    shell = mat('drumshell', (0.75, 0.02, 0.25), 0.15, 0.7, coat=1.0)
    head_m = mat('drumhead', (0.95, 0.93, 0.88), 0.45)
    logo = mat('drumlogo', pink, 0.3, emit=5, emit_color=pink)
    # tripod of chrome stands
    for k in range(3):
        a = k / 3 * math.tau + 0.3
        objs.append(limb((math.cos(a) * 0.8, math.sin(a) * 0.8, 0.32), (0, 0, 1.0), 0.045, chrome))
    drum = []
    # drum lying on its side, pointing up at ~55 degrees like a mortar
    drum.append(cyl((0, 0, 0), 0.75, 0.8, shell))
    for z in (-0.4, 0.4): drum.append(torus((0, 0, z), 0.76, 0.045, chrome))
    drum.append(cyl((0, 0, 0.41), 0.72, 0.02, head_m, verts=64))
    drum.append(cyl((0, 0, -0.41), 0.72, 0.02, head_m, verts=64))
    drum.append(torus((0, 0, 0.43), 0.45, 0.04, logo))
    for k in range(10):
        a = k / 10 * math.tau
        drum.append(limb((math.cos(a) * 0.79, math.sin(a) * 0.79, -0.36), (math.cos(a) * 0.79, math.sin(a) * 0.79, 0.36), 0.025, chrome))
    # mortar tube through the head, with blast rings
    drum.append(cyl((0, 0, 0.85), 0.22, 1.0, gm, bevel=0.01))
    drum.append(cyl((0, 0, 1.38), 0.28, 0.1, chrome))
    drum.append(cyl((0, 0, 1.44), 0.17, 0.03, mat('mortarglow', pink, 0.3, emit=12, emit_color=pink)))
    for z in (0.55, 0.75, 1.0): drum.append(torus((0, 0, z), 0.23, 0.025, brass))
    if br == 'a' and level == 2:
        drum.append(cyl((0.42, 0.25, 0.75), 0.15, 0.9, gm, bevel=0.01)); drum.append(cyl((0.42, 0.25, 1.22), 0.2, 0.08, chrome))
        drum.append(cyl((0.42, 0.25, 1.27), 0.12, 0.03, mat('bglow_a', BRANCH_GLOW['a'], 0.3, emit=10, emit_color=BRANCH_GLOW['a'])))
    if br:
        drum.append(torus((0, 0, -0.43), 0.45, 0.04, mat('bglow_' + br, BRANCH_GLOW[br], 0.3, emit=8, emit_color=BRANCH_GLOW[br])))
    d = group(drum); d.rotation_euler = (math.radians(-35), 0, 0); d.location = (0, 0.15, 1.35)
    if br == 'a' and level >= 3:
        # double kick: the whole drum mortar twice, side by side
        d.location = (-0.5, 0.15, 1.3); d.scale = (0.85,) * 3
        twin = []
        for o in drum:
            c = o.copy(); c.data = o.data; c.parent = None; bpy.context.collection.objects.link(c); twin.append(c)
        d2 = group(twin); d2.rotation_euler = (math.radians(-35), 0, 0); d2.location = (0.5, 0.15, 1.3); d2.scale = (0.85,) * 3
        objs.append(d2)
    if br == 'b':
        # siege gong behind the drum on a chrome frame, with a felt mallet
        gold = M('gong', color=(0.95, 0.68, 0.2), rough=0.22, metal=1.0)
        R = 0.7 if level == 2 else 1.0; gz = 1.55 if level == 2 else 1.75
        objs.append(cyl((0, 0.95, gz), R, 0.05, gold, rot=(math.pi / 2, 0, 0), verts=64))
        objs.append(torus((0, 0.92, gz), R * 0.55, 0.02, gold, rot=(math.pi / 2, 0, 0)))
        for side in (-1, 1): objs.append(limb((side * (R + 0.15), 0.95, 0.3), (side * (R + 0.15), 0.95, gz + R + 0.1), 0.05, chrome))
        objs.append(limb((-(R + 0.15), 0.95, gz + R + 0.1), ((R + 0.15), 0.95, gz + R + 0.1), 0.05, chrome))
        objs.append(limb((R * 0.4, 0.75, gz + 0.9), (R * 0.1, 0.8, gz + 0.1), 0.03, mat('stick', (0.85, 0.65, 0.4), 0.5)))
        objs.append(sphere((R * 0.08, 0.78, gz + 0.05), 0.12, mat('felt', (0.9, 0.15, 0.4), 0.9)))
        if level >= 3:
            objs.append(torus((0, 0.9, gz), R + 0.02, 0.04, mat('bglow_b', BRANCH_GLOW['b'], 0.3, emit=8, emit_color=BRANCH_GLOW['b']), rot=(math.pi / 2, 0, 0)))
    # cymbals as armour plates on both sides
    cym = M('cymbal', color=(0.95, 0.7, 0.25), rough=0.25, metal=1.0)
    for side in (-1, 1):
        c = cyl((side * 0.95, 0.15, 1.2), 0.5, 0.06, cym, rot=(0, side * math.radians(70), 0), r2=0.1)
        objs.append(c)
        objs.append(cyl((side * 1.0, 0.15, 1.2), 0.06, 0.12, chrome, rot=(0, side * math.radians(70), 0)))
    # drumsticks crossed like crossed shells
    wood = mat('stick', (0.85, 0.65, 0.4), 0.5)
    objs.append(limb((-0.55, -0.85, 0.36), (0.55, -0.55, 0.42), 0.04, wood, r2=0.025))
    objs.append(limb((0.55, -0.85, 0.36), (-0.55, -0.55, 0.42), 0.04, wood, r2=0.025))
    if br == 'a' and level >= 2:
        # rocket pods on both flanks: a drum-kit multiple launcher
        pod = M('pod', color=(0.1, 0.1, 0.11), rough=0.4, metal=0.8); tip = mat('rocket', (1.0, 0.3, 0.1), 0.4, emit=3, emit_color=(1.0, 0.35, 0.1))
        for side in (-1, 1):
            cx = side * (1.25 if level >= 3 else 1.1)
            objs.append(cube((cx, 0.1, 1.0), (0.5, 0.6, 0.55), pod, rot=(math.radians(-30), 0, 0), bevel=0.05))
            for i in range(2):
                for j in range(2):
                    objs.append(cyl((cx - 0.11 + i * 0.22, -0.18, 1.12 - j * 0.2 + 0.1), 0.07, 0.12, tip, rot=(math.radians(60), 0, 0)))
    if br == 'b' and level >= 3:
        # pagoda roof over the siege gong
        roof = mat('roof', (0.75, 0.05, 0.15), 0.4, coat=0.6)
        objs.append(cyl((0, 0.6, 3.05), 1.3, 0.35, roof, verts=4, r2=0.25, rot=(0, 0, math.pi / 4), smooth=False))
        objs.append(sphere((0, 0.6, 3.3), 0.14, mat('bglow_b', BRANCH_GLOW['b'], 0.3, emit=8, emit_color=BRANCH_GLOW['b'])))
    repaint(v, ('drumshell', 'pedestal'))
    group(objs + [d], rot_z=math.radians(20), scale=TIER_SCALE[level])
    render(art_name('estrobo', v), 'tower')


def ampli_alambrada(v='1'):
    """BARRERA → AMPLI ALAMBRADA: a guitar amp stack fortified with razor wire made of strings.
    CUERDAS DE ACERO (a) adds more coils, then electrified wire and a tesla coil; MURO DE AMPLIS (b)
    adds side stacks, then a full wall of amps with horns on top."""
    reset(); level, br = tier(v)
    cyan = (0.1, 0.9, 1.0)
    objs = pedestal(cyan) + upgrade_base(level, br)
    tolex = mat('tolex', (0.03, 0.03, 0.03), 0.75)
    cloth = mat('grillecloth', (0.55, 0.47, 0.35), 0.9)
    piping = M('piping', **BRASS); chrome = M('chrome', **CHROME)
    led = mat('ampled', cyan, 0.3, emit=10, emit_color=cyan)
    sand = mat('sandbag', (0.55, 0.47, 0.32), 0.95)
    # sandbags around the front
    for k in range(7):
        a = math.radians(-160 + k * 23)
        objs.append(sphere((math.cos(a) * 0.95, math.sin(a) * 0.75 - 0.05, 0.42), 0.28, sand, scale=(1.2, 0.8, 0.55)))
    # two-cabinet stack + head
    for i, z in enumerate((0.82, 1.48)):
        objs.append(cube((0, 0.25, z), (1.3, 0.7, 0.62), tolex, bevel=0.05))
        objs.append(cube((0, -0.11, z), (1.12, 0.03, 0.5), cloth, bevel=0.01))
        objs.append(cube((0, -0.12, z + 0.27), (1.14, 0.02, 0.02), piping, bevel=0))
    objs.append(cube((0, 0.25, 1.98), (1.3, 0.62, 0.36), tolex, bevel=0.04))
    objs.append(cube((0, -0.07, 1.98), (1.18, 0.03, 0.26), piping, bevel=0.01))
    for k in range(6):
        objs.append(cyl((-0.45 + k * 0.17, -0.1, 1.98), 0.045, 0.06, M('knob', color=BLACK, rough=0.3, metal=0.0), rot=(math.pi / 2, 0, 0)))
    objs.append(sphere((0.52, -0.1, 1.98), 0.05, led))
    # razor wire coil (guitar strings) along the top and in front
    wire = M('wire', color=(0.85, 0.85, 0.9), rough=0.15, metal=1.0)
    if br == 'a' and level >= 3: wire = mat('livewire', (0.6, 1.0, 0.4), 0.2, emit=5, emit_color=BRANCH_GLOW['a'])
    def coil(y, z, x0, x1, R, turns):
        pts = []
        n = turns * 10
        for i in range(n + 1):
            t = i / n; a = t * turns * math.tau
            pts.append(Vector((x0 + (x1 - x0) * t, y + math.cos(a) * R, z + math.sin(a) * R)))
        o = tube(pts, 0.014, wire, 'coil'); o.data.resolution_u = 4
        barbs = []
        for i in range(0, n, 3):
            p = pts[i]; barbs.append(limb(p + Vector((0, -0.05, -0.05)), p + Vector((0, 0.05, 0.05)), 0.008, wire))
        return [o] + barbs
    objs += coil(0.25, 2.3, -0.7, 0.7, 0.16, 9)
    objs += coil(-0.95, 0.75, -0.95, 0.95, 0.22, 11)
    if br == 'a':
        objs += coil(-0.6, 1.25, -0.8, 0.8, 0.18, 10)
        steel_spike = M('spike', color=(0.75, 0.75, 0.8), rough=0.2, metal=1.0)
        for k in range(7):
            x = -1.05 + k * 0.35
            objs.append(cyl((x, -1.25, 0.5), 0.07, 0.6, steel_spike, rot=(math.radians(-35), 0, 0), r2=0.0))
        objs.append(cube((0, -1.12, 0.3), (2.3, 0.12, 0.12), M('gunmetal', **GUNMETAL), bevel=0.02))
        if level >= 3:
            # tesla coil on the amp head, throwing little arcs
            # a real tesla tower on the amp head, crackling with arcs
            cu = M('coilbody', color=(0.75, 0.42, 0.15), rough=0.3, metal=1.0)
            objs.append(cyl((0, 0.25, 2.75), 0.16, 1.1, cu))
            for k in range(6): objs.append(torus((0, 0.25, 2.3 + k * 0.17), 0.2, 0.03, cu))
            objs.append(torus((0, 0.25, 3.4), 0.45, 0.14, M('chrome', **CHROME)))
            objs.append(sphere((0, 0.25, 3.4), 0.22, mat('arc', (0.85, 1.0, 0.4), 0.2, emit=14, emit_color=(0.85, 1.0, 0.4))))
            spark = mat('arc', (0.85, 1.0, 0.4), 0.2, emit=14, emit_color=(0.85, 1.0, 0.4))
            for k in range(7):
                a = k / 7 * math.tau
                objs.append(tube([Vector((math.cos(a) * 0.5, 0.25 + math.sin(a) * 0.5, 3.4)), Vector((math.cos(a + .35) * 0.95, 0.25 + math.sin(a + .35) * 0.95, 3.6)), Vector((math.cos(a - .1) * 1.35, 0.25 + math.sin(a - .1) * 1.35, 3.1))], 0.018, spark, 'arc'))
    if br == 'b':
        # side stacks turn the amp into a wall; level 3 doubles them and adds PA horns on top
        hb = mat('bglow_b', BRANCH_GLOW['b'], 0.3, emit=8, emit_color=BRANCH_GLOW['b'])
        for side in (-1, 1):
            x = side * 1.22
            for i in range(1 if level == 2 else 2):
                z = 0.72 + i * 0.6
                objs.append(cube((x, 0.45, z), (0.95, 0.65, 0.58), tolex, bevel=0.04))
                objs.append(cube((x, 0.11, z), (0.8, 0.03, 0.46), cloth, bevel=0.01))
                objs.append(cube((x, 0.1, z + 0.25), (0.82, 0.02, 0.03), hb, bevel=0))
            if level >= 3:
                objs.append(cube((x, 0.45, 1.88), (0.6, 0.45, 0.3), tolex, bevel=0.03))
                objs.append(cyl((x, 0.0, 1.88), 0.1, 0.5, M('chrome', **CHROME), rot=(math.pi / 2, 0, 0), r2=0.3))
                objs.append(torus((x, -0.25, 1.88), 0.3, 0.025, hb, rot=(math.pi / 2, 0, 0)))
    # mic stands as spiked posts holding the wire
    for x in (-0.95, 0.95):
        objs.append(limb((x, -0.95, 0.3), (x, -0.95, 1.05), 0.03, chrome))
        objs.append(sphere((x, -0.95, 1.1), 0.08, M('micgrille', color=(0.6, 0.6, 0.65), rough=0.3, metal=1.0), scale=(1, 1, 1.3)))
    # sonic shield shimmer in front
    shield = mat('shield', cyan, 0.2, emit=2, emit_color=cyan)
    for k in range(2):
        objs.append(torus((0, -0.15, 1.2), 0.95 + k * 0.2, 0.008, shield, rot=(math.pi / 2, 0, 0), scale=(1, 1, 1)))
    if br == 'a' and level == 2:
        # a small coil already crackles on top at level 2
        cu = M('coilbody', color=(0.75, 0.42, 0.15), rough=0.3, metal=1.0)
        objs.append(cyl((0, 0.25, 2.45), 0.1, 0.5, cu)); objs.append(sphere((0, 0.25, 2.75), 0.15, mat('arc', (0.85, 1.0, 0.4), 0.2, emit=10, emit_color=(0.85, 1.0, 0.4))))
    if br == 'b' and level >= 3:
        # a third row on top of the wall: the centre stack gets a big PA horn cluster
        for x in (-0.45, 0.45):
            objs.append(cyl((x, -0.05, 2.45), 0.12, 0.6, M('chrome', **CHROME), rot=(math.pi / 2, 0, 0), r2=0.4))
            objs.append(torus((x, -0.35, 2.45), 0.4, 0.03, mat('bglow_b', BRANCH_GLOW['b'], 0.3, emit=8, emit_color=BRANCH_GLOW['b']), rot=(math.pi / 2, 0, 0)))
    repaint(v, ('tolex', 'pedestal'))
    group(objs, rot_z=math.radians(20), scale=TIER_SCALE[level])
    render(art_name('barrera', v), 'tower')


def patinetero():
    """PATINETERO: a delivery rider on an electric scooter, helmet, insulated backpack, zero brakes."""
    reset(); skin = SKIN[2]
    jacket = mat('ridejacket', (0.2, 0.85, 0.35), 0.55)
    # Standing on the deck: legs together, leaning forward into the bar.
    objs, head, hands = body(skin, None, (0.1, 0.1, 0.14), (0.95, 0.4, 0.15), stride=0.05, lean=-0.2,
                             torso_mat=jacket, arms=[Vector((-0.35, -0.75, 1.15)), Vector((0.35, -0.75, 1.15))])
    for o in objs: o.location.z += 0.22
    objs += face(head + Vector((0, 0, 0.22)), 'big', 'open', mood='sly')
    h = head + Vector((0, 0, 0.22))
    helmet = mat('helmet', (1.0, 0.42, 0.08), 0.25, coat=1)
    stripe = mat('helmstripe', (1.0, 1.0, 1.0), 0.3, emit=0.6)
    objs.append(sphere(h + Vector((0, 0.06, 0.3)), 0.56, helmet, scale=(1, 1.05, 0.62)))
    objs.append(cube(h + Vector((0, 0.0, 0.64)), (0.12, 0.9, 0.06), stripe, bevel=0.03))
    objs.append(cube(h + Vector((0, -0.5, 0.3)), (0.7, 0.18, 0.04), helmet, rot=(0.35, 0, 0), bevel=0.02))
    # Insulated delivery box on the back.
    box = mat('ridebox', (0.2, 0.85, 0.35), 0.45, coat=0.6)
    objs.append(cube((0, 0.62, 1.35), (0.85, 0.55, 0.8), box, bevel=0.07))
    objs.append(cube((0, 0.34, 1.45), (0.5, 0.03, 0.3), mat('boxlogo', (1, 1, 1), 0.4, emit=0.8), bevel=0.01))
    # Scooter: deck, wheels, stem, bar with a glowing front light.
    deck = mat('deck', (0.08, 0.08, 0.1), 0.3, 0.6)
    wheel = mat('wheel', (0.02, 0.02, 0.03), 0.6)
    glow = mat('scootglow', (0.2, 1.0, 0.95), 0.2, emit=5, emit_color=(0.2, 1.0, 0.95))
    objs.append(cube((0, -0.05, 0.16), (0.42, 1.35, 0.08), deck, bevel=0.03))
    objs.append(cube((0, -0.05, 0.11), (0.44, 1.3, 0.02), glow, bevel=0.0))
    for y in (-0.72, 0.62): objs.append(cyl((0, y, 0.14), 0.15, 0.12, wheel, rot=(0, math.pi / 2, 0)))
    objs.append(limb((0, -0.72, 0.2), (0, -0.85, 1.2), 0.045, deck))
    objs.append(limb((-0.42, -0.85, 1.2), (0.42, -0.85, 1.2), 0.04, deck))
    objs.append(sphere((0, -0.92, 1.0), 0.09, glow, scale=(1, 0.6, 1)))
    # Speed streaks behind.
    streak = mat('streak', (1.0, 0.95, 0.5), 0.5, emit=2, emit_color=(1, 0.95, 0.5))
    for k, z in enumerate([0.3, 0.75, 1.3]):
        objs.append(limb((-0.3 + k * 0.25, 1.0, z), (-0.3 + k * 0.25, 1.7, z), 0.022, streak))
    group(objs, rot_z=math.radians(-35))
    render('patinetero', 'enemy')


def segurata():
    """EL SEGURATA: the boss. A huge bouncer in black with a walkie, an earpiece and arms crossed."""
    reset(); skin = SKIN[3]
    suit = mat('suit', (0.03, 0.03, 0.04), 0.55)
    objs, head, hands = body(skin, None, (0.04, 0.04, 0.05), (0.02, 0.02, 0.02), h=1.1, wide=1.45, stride=0.15,
                             torso_mat=suit, arms=[Vector((0.25, -0.5, 1.05)), Vector((-0.25, -0.5, 1.12))])
    objs += face(head, 'shades', 'smirk', mood='angry')
    # Shaved head shine and a thick neck.
    objs.append(cyl(head + Vector((0, 0, -0.5)), 0.32, 0.3, mat('skin%d' % SKIN.index(skin), skin, 0.5)))
    # SECURITY on the chest, earpiece wire, gold chain.
    tag = mat('sectag', (1.0, 0.85, 0.2), 0.3, emit=1.2, emit_color=(1.0, 0.85, 0.2))
    objs.append(cube((0, -0.5, 1.32), (0.62, 0.04, 0.14), tag, bevel=0.02))
    wire = mat('wire', (0.85, 0.85, 0.9), 0.3)
    objs.append(tube([head + Vector((0.5, -0.05, 0.0)), head + Vector((0.48, -0.1, -0.35)), Vector((0.42, -0.3, 1.45))], 0.018, wire, 'earwire'))
    # Walkie in the right hand with a red glowing antenna.
    walkie = mat('walkie', (0.08, 0.08, 0.09), 0.4, 0.3)
    red = mat('walkieled', (1.0, 0.15, 0.2), 0.2, emit=6, emit_color=(1.0, 0.15, 0.2))
    w = Vector((0.85, -0.45, 1.35))
    objs.append(limb((0.5, 0, 1.7), w, 0.16, suit))
    objs.append(sphere(w, 0.19, mat('skin%d' % SKIN.index(skin), skin, 0.5)))
    objs.append(cube(w + Vector((0.05, -0.08, 0.3)), (0.2, 0.12, 0.45), walkie, bevel=0.03))
    objs.append(limb(w + Vector((0.1, -0.08, 0.5)), w + Vector((0.1, -0.08, 0.9)), 0.025, walkie))
    objs.append(sphere(w + Vector((0.1, -0.08, 0.93)), 0.06, red))
    for k in range(2): objs.append(torus(w + Vector((0.1, -0.08, 0.95)), 0.16 + k * 0.12, 0.014, red, rot=(math.pi / 2, 0, 0)))
    group(objs, rot_z=math.radians(-15), scale=0.92)
    render('segurata', 'enemy')


def mike():
    """MIKE, the one everybody blames: a big friendly staff guy shouting through a neon megaphone."""
    reset(); skin = SKIN[0]
    tee = mat('staff', (0.03, 0.03, 0.04), 0.7)
    objs, head, hands = body(skin, None, (0.12, 0.13, 0.2), (0.9, 0.9, 0.92), wide=1.3, stride=0.18,
                             torso_mat=tee, arms=[Vector((-0.8, -0.1, 1.6)), Vector((0.45, -0.55, 1.5))])
    objs += face(head, 'shades', 'open', mood='angry')
    # beard and a backwards lime staff cap
    beard = mat('beard', (0.25, 0.13, 0.06), 0.8)
    objs.append(sphere(head + Vector((0, -0.3, -0.32)), 0.34, beard, scale=(1.05, 0.6, 0.55)))
    cap = mat('mikecap', (0.85, 1.0, 0.42), 0.5)
    objs.append(sphere(head + Vector((0, 0.02, 0.24)), 0.54, cap, scale=(1, 1, 0.55)))
    objs.append(cube(head + Vector((0, 0.58, 0.2)), (0.45, 0.35, 0.04), cap, bevel=0.03))
    # STAFF band on the chest
    band = mat('staffband', (1.0, 0.43, 0.66), 0.4, emit=1.5, emit_color=(1.0, 0.43, 0.66))
    objs.append(cube((0, -0.36, 0.98), (0.55, 0.04, 0.12), band, bevel=0.02))
    # neon megaphone from the mouth out to his left (screen right), with shout rings
    horn = mat('horn', (0.95, 0.95, 0.97), 0.25); rim = mat('hornrim', (0.18, 0.9, 1.0), 0.3, emit=5, emit_color=(0.18, 0.9, 1.0))
    d = Vector((1, -0.45, 0.05)).normalized(); rot = (0, math.pi / 2, -0.42)
    mouth = head + Vector((0.2, -0.45, -0.18))
    objs.append(cyl(mouth + d * 0.35, 0.09, 0.6, horn, rot=rot, r2=0.3))
    objs.append(torus(mouth + d * 0.65, 0.3, 0.03, rim, rot=rot))
    for k in range(2):
        objs.append(torus(mouth + d * (0.95 + k * 0.3), 0.4 + k * 0.14, 0.025, rim, rot=rot))
    group(objs, rot_z=math.radians(-12))
    render('mike', 'enemy')


ALL = dict(waterparty=waterparty, guysong=guysong, tentacion=tentacion, hippies=hippies, multipasao=multipasao, patinetero=patinetero, segurata=segurata,
           altavoz=canon_bafle, estrobo=mortero_bombo, barrera=ampli_alambrada, mike=mike)
for _base, _fn in (('altavoz', canon_bafle), ('estrobo', mortero_bombo), ('barrera', ampli_alambrada)):
    for _v in ('2a', '2b', '3a', '3b'): ALL[f'{_base}-{_v}'] = (lambda f, v: lambda: f(v))(_fn, _v)
for name, fn in ALL.items():
    if ONLY and name not in ONLY.split(','): continue
    fn()
