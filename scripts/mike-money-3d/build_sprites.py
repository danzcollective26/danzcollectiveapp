"""
MIKE&MONEY · 3D toon sprites.

Builds Mike, the ten zombis and the bodyguard from primitives in Blender (bpy), shades them with a
fixed-light cel ramp, outlines them with an inverted hull and renders an 8-frame walk for each one.
The frames are packed by pack_atlas.py into public/arcade/mike-money/.

Run:  python3 scripts/mike-money-3d/build_sprites.py [--only mike,pesado] [--samples 24]
Needs the `bpy` wheel (pip install bpy). Renders with Cycles on the CPU; no GPU or window needed.
"""
import math, os, sys
import bpy
from mathutils import Matrix, Vector

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
def arg(name, default=None):
    return ARGS[ARGS.index(name) + 1] if name in ARGS else default

OUT = arg('--out', '/tmp/mm3d/frames')
ONLY = set(arg('--only', '').split(',')) - {''}
SAMPLES = int(arg('--samples', '24'))
FRAMES = 8
# A cell is 80 x 96 sprite units; the feet sit at (40, 88). R pixels per unit.
CELL_W, CELL_H, FOOT_X, FOOT_Y = 80, 96, 40, 88
R = float(arg('--r', '2.4'))  # MM36: 2.4 px per unit (was 1.6), sharp at 2x screens
UNITS_PER_METRE = 74.0  # Mike's 1.24 m chibi body is about 77 units tall.

LIGHT = Vector((-0.45, -0.55, 0.75)).normalized()
RIM = Vector((0.85, 0.35, 0.25)).normalized()


def hexrgb(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    # sRGB to linear, because the Standard view transform turns it back.
    return tuple(((v + 0.055) / 1.055) ** 2.4 if v > 0.04045 else v / 12.92 for v in c) + (1.0,)


_mats = {}
def toon(base, shade=None, light=None):
    key = (base, shade, light)
    if key in _mats: return _mats[key]
    m = bpy.data.materials.new(f'toon {base}')
    m.use_nodes = True
    nt = m.node_tree; n = nt.nodes; l = nt.links
    n.clear()
    out = n.new('ShaderNodeOutputMaterial')
    geo = n.new('ShaderNodeNewGeometry')
    def dot(vec):
        v = n.new('ShaderNodeVectorMath'); v.operation = 'DOT_PRODUCT'
        v.inputs[1].default_value = vec
        l.new(geo.outputs['Normal'], v.inputs[0]); return v
    d = dot(LIGHT)
    ramp = n.new('ShaderNodeValToRGB'); ramp.color_ramp.interpolation = 'CONSTANT'
    els = ramp.color_ramp.elements
    els[0].position = 0.0; els[0].color = hexrgb(shade or darker(base, 0.62))
    els[1].position = 0.12; els[1].color = hexrgb(base)
    e3 = els.new(0.82); e3.color = hexrgb(light or lighter(base, 0.25))
    map_ = n.new('ShaderNodeMapRange'); map_.inputs['From Min'].default_value = -1; map_.inputs['From Max'].default_value = 1
    l.new(d.outputs['Value'], map_.inputs['Value'])
    # Map dot (-1..1) so that 0.12 of the ramp sits at a grazing angle.
    l.new(map_.outputs['Result'], ramp.inputs['Fac'])
    # Warm rim from the back-right.
    rd = dot(RIM)
    rim = n.new('ShaderNodeMath'); rim.operation = 'GREATER_THAN'; rim.inputs[1].default_value = 0.72
    l.new(rd.outputs['Value'], rim.inputs[0])
    rimk = n.new('ShaderNodeMath'); rimk.operation = 'MULTIPLY'; rimk.inputs[1].default_value = 0.45
    l.new(rim.outputs[0], rimk.inputs[0])
    mix = n.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'SCREEN'
    l.new(rimk.outputs[0], mix.inputs['Factor'])
    l.new(ramp.outputs['Color'], mix.inputs[6]); mix.inputs[7].default_value = hexrgb('#ffe2a0')
    em = n.new('ShaderNodeEmission'); l.new(mix.outputs[2], em.inputs['Color'])
    l.new(em.outputs[0], out.inputs['Surface'])
    _mats[key] = m
    return m


def darker(h, k):
    h = h.lstrip('#'); return '#' + ''.join(f'{int(int(h[i:i+2],16)*k):02x}' for i in (0, 2, 4))
def lighter(h, k):
    h = h.lstrip('#'); return '#' + ''.join(f'{min(255,int(int(h[i:i+2],16)+(255-int(h[i:i+2],16))*k)):02x}' for i in (0, 2, 4))


_outline = None
def outline_mat():
    global _outline
    if _outline: return _outline
    m = bpy.data.materials.new('outline'); m.use_nodes = True
    n = m.node_tree.nodes; l = m.node_tree.links; n.clear()
    out = n.new('ShaderNodeOutputMaterial'); geo = n.new('ShaderNodeNewGeometry')
    em = n.new('ShaderNodeEmission'); em.inputs['Color'].default_value = hexrgb('#140d1a')
    tr = n.new('ShaderNodeBsdfTransparent'); mix = n.new('ShaderNodeMixShader')
    l.new(geo.outputs['Backfacing'], mix.inputs['Fac']); l.new(em.outputs[0], mix.inputs[1]); l.new(tr.outputs[0], mix.inputs[2])
    l.new(mix.outputs[0], out.inputs['Surface'])
    _outline = m
    return m


ROOT = None
def new_root(name):
    global ROOT
    ROOT = bpy.data.objects.new(name, None); bpy.context.scene.collection.objects.link(ROOT)
    return ROOT

def pivot(name, loc, parent=None):
    e = bpy.data.objects.new(name, None); bpy.context.scene.collection.objects.link(e)
    e.parent = parent or ROOT; e.location = loc
    return e

def part(prim, loc, size, mat, parent=None, rot=(0, 0, 0), subdiv=2, outline=0.018, smooth=True, **kw):
    """A primitive with its scale baked into the mesh, so the outline keeps an even width."""
    add = {'sphere': lambda: bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=14, radius=1),
           'cube': lambda: bpy.ops.mesh.primitive_cube_add(size=2),
           'cyl': lambda: bpy.ops.mesh.primitive_cylinder_add(vertices=kw.get('vertices', 16), radius=1, depth=2),
           'cone': lambda: bpy.ops.mesh.primitive_cone_add(vertices=16, radius1=1, radius2=kw.get('tip', 0), depth=2),
           'torus': lambda: bpy.ops.mesh.primitive_torus_add(major_radius=1, minor_radius=kw.get('minor', 0.25), major_segments=kw.get('segs', 32), minor_segments=10)}[prim]
    add()
    o = bpy.context.active_object
    o.data.transform(Matrix.Diagonal(Vector(size).to_4d()))
    if prim == 'cube' and kw.get('bevel', 0):
        b = o.modifiers.new('bevel', 'BEVEL'); b.width = kw['bevel']; b.segments = 3
    o.rotation_euler = rot; o.location = loc
    o.parent = parent or ROOT
    o.data.materials.append(toon(*mat) if isinstance(mat, tuple) else toon(mat))
    if smooth:
        for p in o.data.polygons: p.use_smooth = True
    if subdiv:
        s = o.modifiers.new('subsurf', 'SUBSURF'); s.levels = s.render_levels = subdiv
    if outline:
        o.data.materials.append(outline_mat())
        so = o.modifiers.new('outline', 'SOLIDIFY'); so.thickness = -outline; so.offset = 1
        so.use_flip_normals = True; so.material_offset = 1; so.use_rim = False
    return o

def curve(points, radius, mat, parent=None, outline=0.0):
    cu = bpy.data.curves.new('c', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = radius; cu.bevel_resolution = 3
    sp = cu.splines.new('POLY'); sp.points.add(len(points) - 1)
    for p, c in zip(sp.points, points): p.co = (*c, 1)
    o = bpy.data.objects.new('c', cu); bpy.context.scene.collection.objects.link(o); o.parent = parent or ROOT
    o.data.materials.append(toon(mat))
    return o


# ───────────── bodies ─────────────

SKIN = '#e2a786'
def humanoid(c):
    """Shared chibi body. c: dict of colours and options. Returns pivots for the walk."""
    root = ROOT
    sc = c.get('scale', 1.0)
    hips = pivot('hips', (0, 0, 0.34), root)
    body = pivot('body', (0, 0, 0), hips)
    legs = []
    for side in (-1, 1):
        hip = pivot('hip', (0, side * 0.08, 0.0), hips)
        part('cyl', (0, 0, -0.14), (0.072, 0.072, 0.14), c['pants'], hip)
        part('cube', (0.04, 0, -0.3), (0.095, 0.065, 0.04), c.get('shoes', '#f1ede4'), hip, bevel=0.035, subdiv=1)
        legs.append(hip)
    # Torso.
    part('cube', (0, 0, 0.15), (0.13, 0.165, 0.17), c['shirt'], body, bevel=0.08, subdiv=2)
    if c.get('belt'): part('cyl', (0, 0, 0.02), (0.125, 0.16, 0.02), c['belt'], body, subdiv=1)
    arms = []
    for side in (-1, 1):
        sh = pivot('shoulder', (0, side * 0.19, 0.27), body)
        part('sphere', (0, 0, -0.02), (0.07, 0.07, 0.075), c['shirt'], sh)  # sleeve
        part('cyl', (0, 0, -0.11), (0.05, 0.05, 0.09), c.get('arm', c['skin']), sh)
        part('sphere', (0, 0, -0.21), (0.058, 0.058, 0.058), c['skin'], sh)
        arms.append(sh)
    neck = pivot('neck', (0, 0, 0.33), body)
    part('cyl', (0, 0, 0.0), (0.05, 0.05, 0.04), c['skin'], neck)
    head = pivot('head', (0, 0, 0.17), neck)
    part('sphere', (0, 0, 0), (0.21, 0.2, 0.19), c['skin'], head)
    for side in (-1, 1): part('sphere', (-0.01, side * 0.19, -0.01), (0.04, 0.025, 0.05), c['skin'], head)
    hips.scale = (sc, sc, sc)
    return {'hips': hips, 'body': body, 'legs': legs, 'arms': arms, 'head': head}


def face_mike(h):
    hd = h['head']
    hair = '#2f1d14'
    # Messy short hair: a cap plus tufts.
    part('sphere', (-0.07, 0, 0.08), (0.18, 0.205, 0.15), hair, hd)
    for i, (x, y, z, r) in enumerate([(0.1, -0.08, 0.15, 0.055), (0.11, 0.05, 0.16, 0.06), (0.04, -0.15, 0.13, 0.05), (0.0, 0.13, 0.15, 0.055), (-0.08, 0.0, 0.19, 0.065), (0.14, -0.01, 0.12, 0.045)]):
        part('cone', (x, y, z), (r, r, r * 1.3), hair, hd, rot=(0.4 * (i % 2 - 0.5), -0.9, 0.3 * i), subdiv=1)
    # Short beard around the jaw.
    part('sphere', (0.06, 0, -0.06), (0.155, 0.185, 0.11), '#9a6e55', hd, subdiv=2, outline=0)
    part('sphere', (0.08, 0, -0.01), (0.15, 0.17, 0.13), SKIN, hd, subdiv=2, outline=0)
    # Eyes, brows, nose and a confident smile.
    for side in (-1, 1):
        part('sphere', (0.185, side * 0.08, 0.03), (0.02, 0.034, 0.042), '#ffffff', hd, subdiv=1, outline=0)
        part('sphere', (0.198, side * 0.078, 0.028), (0.012, 0.022, 0.028), '#2a1a12', hd, subdiv=1, outline=0)
        part('cube', (0.19, side * 0.08, 0.095), (0.014, 0.05, 0.014), hair, hd, rot=(side * 0.2, 0, 0), subdiv=0, outline=0)
    part('sphere', (0.215, 0, -0.01), (0.03, 0.026, 0.035), '#c98466', hd, subdiv=1, outline=0)
    curve([(0.195, -0.065, -0.07), (0.208, -0.02, -0.088), (0.208, 0.03, -0.088), (0.192, 0.07, -0.062)], 0.009, '#3a1a14', hd)


def face_zombi(h, c):
    hd = h['head']
    # Droopy eyes: one big, one small; heavy lids; silly grin with one tooth.
    part('sphere', (0.15, -0.07, 0.03), (0.055, 0.066, 0.071), '#fff3b0', hd, subdiv=2, outline=0.01)
    part('sphere', (0.15, 0.08, 0.02), (0.044, 0.05, 0.053), '#fff3b0', hd, subdiv=2, outline=0.01)
    part('sphere', (0.19, -0.06, 0.02), (0.018, 0.022, 0.022), '#1a1014', hd, subdiv=1, outline=0)
    part('sphere', (0.18, 0.085, 0.01), (0.014, 0.016, 0.016), '#1a1014', hd, subdiv=1, outline=0)
    part('cube', (0.16, -0.07, 0.085), (0.04, 0.065, 0.016), c['skin_shade'], hd, subdiv=1, outline=0)
    curve([(0.17, -0.07, -0.07), (0.185, -0.02, -0.09), (0.18, 0.04, -0.08), (0.165, 0.08, -0.06)], 0.009, '#2a1418', hd)
    part('cube', (0.185, 0.0, -0.1), (0.01, 0.014, 0.016), '#ffffff', hd, subdiv=0, outline=0.006)
    # A stitched patch: cartoon, never gory.
    curve([(0.02, 0.19, 0.06), (0.06, 0.185, 0.0)], 0.006, c['skin_shade'], hd)
    hat = c.get('hat'); col = c.get('hat_color', '#444444')
    if hat == 'cap':
        part('sphere', (0, 0, 0.07), (0.205, 0.2, 0.15), col, hd); part('cube', (0.2, 0, 0.09), (0.09, 0.13, 0.012), col, hd, rot=(0, -0.15, 0), bevel=0.01, subdiv=1)
    elif hat == 'helmet':
        part('sphere', (-0.04, 0, 0.09), (0.2, 0.215, 0.15), col, hd); part('cube', (-0.02, 0, 0.23), (0.12, 0.02, 0.025), '#2b2733', hd, subdiv=1)
    elif hat == 'band':
        part('torus', (0, 0, 0.05), (0.215, 0.205, 0.05), col, hd, minor=0.22, subdiv=1)
        part('sphere', (-0.04, 0, 0.12), (0.16, 0.17, 0.1), c.get('hair', '#3a2a1a'), hd)
    else:
        hc = c.get('hair', '#4a3a2a')
        part('sphere', (-0.04, 0, 0.08), (0.17, 0.18, 0.12), hc, hd)
        for i, (x, y, z) in enumerate([(0.08, -0.08, 0.14), (0.0, 0.08, 0.17), (-0.08, -0.04, 0.16)]):
            part('cone', (x, y, z), (0.05, 0.05, 0.08), hc, hd, rot=(0.3 * (i - 1), -0.5, 0), subdiv=1)


# ───────────── cast ─────────────

ZOMBI_SKIN = ('#bfd873', '#7c9450')  # MM34: olive, bright green is for money only
LOOKS = {
    'pesado':    dict(shirt='#8a8496', pants='#554c80', hat='hair', hair='#7a4a2c', scale=1.0),
    'prestame':  dict(shirt='#c8643c', pants='#5a4a3c', hat='cap', hat_color='#f6e3b8', scale=0.92),
    'selfi':     dict(shirt='#ff5fa2', pants='#4a4a72', hat='hair', hair='#f2c230', prop='phone', scale=0.95),
    'patinete':  dict(shirt='#3fb0d8', pants='#4a4a72', hat='helmet', hat_color='#ff8a1f', vehicle='scooter', scale=0.95),
    'guia':      dict(shirt='#ff8a1f', pants='#554c80', hat='cap', hat_color='#ff4a3c', prop='flag', scale=1.0),
    'excursion': dict(shirt='#3f6fd8', pants='#4a4a72', hat='cap', hat_color='#ffd23f', scale=0.82),
    'mochila':   dict(shirt='#6b8a3a', pants='#4a3a2a', hat='cap', hat_color='#ff5fa2', prop='backpack', scale=1.15),
    'foto':      dict(shirt='#ffb04a', pants='#e8e2d2', hat='cap', hat_color='#f3efe4', prop='camera', scale=0.95),
    'timbre':    dict(shirt='#e8362b', pants='#4a4a72', hat='helmet', hat_color='#f3efe4', vehicle='bike', scale=1.0),
    'taichi':    dict(shirt='#f3efe4', pants='#f3efe4', hat='hair', hair='#d6d0dc', belt='#2b2733', scale=1.0),
}


def build_mike():
    new_root('mike')
    h = humanoid(dict(shirt='#ffffff', pants='#2a2d38', skin=SKIN, shoes='#f4f1ea'))
    face_mike(h)
    b = h['body']
    # Thick gold chain with a medal, and a gold watch.
    part('torus', (0.025, 0, 0.27), (0.1, 0.12, 0.05), '#ffd23f', b, rot=(0, 0.6, 0), minor=0.2, segs=24, subdiv=1, outline=0.008)
    part('cyl', (0.11, 0, 0.2), (0.03, 0.03, 0.01), ('#ffd23f', '#b8860b', '#fff3b0'), b, rot=(0, 1.35, 0), subdiv=1, outline=0.01)
    part('torus', (0, 0, -0.17), (0.05, 0.05, 0.05), '#ffd23f', h['arms'][0], minor=0.35, subdiv=1, outline=0.008)
    return h, 'human'


def build_guard():
    new_root('guarda')
    h = humanoid(dict(shirt='#26222c', pants='#16141a', skin='#c69172', shoes='#0b0910', arm='#26222c'))
    hd = h['head']
    part('sphere', (-0.02, 0, 0.07), (0.19, 0.195, 0.13), '#1a1216', hd)
    part('cube', (0.185, 0, 0.03), (0.02, 0.15, 0.035), '#0b0910', hd, rot=(0, 0, 0), bevel=0.012, subdiv=1, outline=0.006)
    part('cube', (0.11, 0, 0.31), (0.02, 0.03, 0.06), '#f3efe4', h['body'], subdiv=1, outline=0)  # shirt collar
    curve([(0.0, 0.2, 0.0), (0.03, 0.22, -0.08), (0.0, 0.21, -0.16)], 0.006, '#f3efe4', hd)  # earpiece cord
    return h, 'human'


def build_zombi(kind):
    new_root(kind)
    L = dict(LOOKS[kind]); L['skin'] = ZOMBI_SKIN[0]; L['skin_shade'] = ZOMBI_SKIN[1]
    h = humanoid(dict(shirt=L['shirt'], pants=L['pants'], skin=L['skin'], belt=L.get('belt'), scale=L['scale']))
    face_zombi(h, L)
    b = h['body']
    if kind == 'guia': part('cube', (0.112, 0, 0.2), (0.01, 0.12, 0.02), '#ffd23f', b, subdiv=0, outline=0)
    prop = L.get('prop')
    if prop == 'phone':
        part('cube', (0.03, 0, -0.29), (0.012, 0.05, 0.08), '#2b2733', h['arms'][1], bevel=0.01, subdiv=1, outline=0.008)
    if prop == 'camera':
        part('cube', (0.14, 0, 0.12), (0.05, 0.08, 0.05), '#2b2733', b, bevel=0.015, subdiv=1)
        part('cyl', (0.2, 0, 0.12), (0.035, 0.035, 0.03), '#6bd5ff', b, rot=(0, math.pi / 2, 0), subdiv=1, outline=0.008)
    if prop == 'flag':
        # The guide's pennant, held up high so the group can follow it.
        part('cyl', (0.12, 0.2, 0.66), (0.014, 0.014, 0.36), '#d6d0dc', ROOT, subdiv=0, outline=0.006)
        part('cube', (0.22, 0.2, 0.95), (0.1, 0.008, 0.06), '#ff4a3c', ROOT, bevel=0.0, subdiv=0, outline=0.008)
        part('sphere', (0.12, 0.2, 1.03), (0.025, 0.025, 0.025), '#ffd23f', ROOT, subdiv=1, outline=0.006)
    if prop == 'backpack':
        part('cube', (-0.16, 0, 0.17), (0.08, 0.13, 0.15), '#c86b2b', b, bevel=0.05, subdiv=2)
        part('cube', (-0.24, 0, 0.12), (0.02, 0.09, 0.07), '#8a4517', b, bevel=0.02, subdiv=1)
    v = L.get('vehicle')
    if v == 'scooter':
        part('cube', (0.02, 0, 0.03), (0.3, 0.06, 0.018), '#2b2733', ROOT, bevel=0.015, subdiv=1)
        part('cyl', (0.3, 0, 0.32), (0.015, 0.015, 0.3), '#c9c2b2', ROOT, rot=(0, 0.15, 0), subdiv=0, outline=0.008)
        part('cyl', (0.34, 0, 0.62), (0.012, 0.012, 0.13), '#2b2733', ROOT, rot=(math.pi / 2, 0, 0), subdiv=0, outline=0.006)
        for x in (-0.26, 0.3): part('cyl', (x, 0, 0.04), (0.045, 0.045, 0.025), '#111111', ROOT, rot=(math.pi / 2, 0, 0), subdiv=1, outline=0.008)
    if v == 'bike':
        for x in (-0.24, 0.26): part('torus', (x, 0, 0.13), (0.13, 0.13, 0.13), '#1a1416', ROOT, rot=(math.pi / 2, 0, 0), minor=0.14, subdiv=1, outline=0.008)
        curve([(-0.24, 0, 0.13), (-0.02, 0, 0.3), (0.26, 0, 0.13)], 0.018, '#c8352b', ROOT)
        curve([(-0.02, 0, 0.3), (0.2, 0, 0.42), (0.24, 0, 0.52)], 0.018, '#c8352b', ROOT)
        curve([(0.24, -0.13, 0.52), (0.24, 0.13, 0.52)], 0.014, '#2b2733', ROOT)
        part('sphere', (-0.05, 0, 0.34), (0.07, 0.045, 0.022), '#2b2733', ROOT, subdiv=1, outline=0.008)
        part('sphere', (0.25, -0.09, 0.54), (0.022, 0.022, 0.022), '#ffd23f', ROOT, subdiv=1, outline=0.006)  # the bell
    return h, ('zombi-' + v) if v else 'zombi'


# ───────────── walk and render ─────────────

def pose(h, style, f):
    BASE = 0.34
    ph = f / FRAMES * math.tau; s = math.sin(ph); bob = (1 - abs(math.cos(ph))) * 0.03
    hips, body = h['hips'], h['body']
    sc = hips.scale[0]
    if style in ('zombi-scooter', 'zombi-bike'):
        # Riding: legs still, a gentle rock, arms on the handlebar.
        hips.location.z = BASE * sc + (0.12 if style == 'zombi-bike' else 0.06) * sc
        body.rotation_euler = (0.04 * s, 0.25, 0)
        for leg in h['legs']: leg.rotation_euler = (0, -0.3 if style == 'zombi-bike' else 0.05, 0)
        if style == 'zombi-bike':
            h['legs'][0].rotation_euler = (0, -0.6 + 0.6 * s, 0); h['legs'][1].rotation_euler = (0, -0.6 - 0.6 * s, 0)
        for arm in h['arms']: arm.rotation_euler = (0, -1.3, 0)
        h['head'].rotation_euler = (0.08 * s, 0, 0)
        return
    hips.location.z = BASE * sc + bob * sc
    h['legs'][0].rotation_euler = (0, 0.55 * s, 0); h['legs'][1].rotation_euler = (0, -0.55 * s, 0)
    if style == 'human':
        h['arms'][0].rotation_euler = (0.1, -0.5 * s, 0); h['arms'][1].rotation_euler = (-0.1, 0.5 * s, 0)
        body.rotation_euler = (0, 0.05, 0.06 * s)
        h['head'].rotation_euler = (0, 0, -0.04 * s)
    else:
        # The zombi shuffle: arms out front, a lurch and a lolling head.
        h['arms'][0].rotation_euler = (0.05, -1.45 + 0.12 * s, 0); h['arms'][1].rotation_euler = (-0.05, -1.4 - 0.12 * s, 0)
        body.rotation_euler = (0.08 * s, 0.14, 0)
        h['head'].rotation_euler = (0.16 * s, 0.1, 0.05)


def setup_scene():
    global _outline
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _mats.clear(); _outline = None
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = False; sc.cycles.max_bounces = 0; sc.cycles.transparent_max_bounces = 16
    sc.render.film_transparent = True
    sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
    sc.render.resolution_x = round(CELL_W * R); sc.render.resolution_y = round(CELL_H * R)
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    world = bpy.data.worlds.new('w'); sc.world = world
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.type = 'ORTHO'
    # Ortho scale: the frame is CELL_W units wide; UNITS_PER_METRE units per metre.
    cam.data.ortho_scale = CELL_W / UNITS_PER_METRE
    # Looking down at 35 degrees from the front (-Y); the figure turns towards screen-right.
    elev = math.radians(28)
    d = 10
    # Shift so the feet (origin) land at (FOOT_X, FOOT_Y) of the cell.
    sx = (CELL_W / 2 - FOOT_X) / UNITS_PER_METRE
    sy = (FOOT_Y - CELL_H / 2) / UNITS_PER_METRE  # metres below centre on screen
    cam.data.shift_x = sx / cam.data.ortho_scale
    cam.data.shift_y = -sy / cam.data.ortho_scale * (CELL_W / CELL_H) * 0 + 0
    cam.location = (0, -d * math.cos(elev), d * math.sin(elev))
    cam.rotation_euler = (math.pi / 2 - elev, 0, 0)
    # Move the camera so the ground origin projects to FOOT_Y: shift along the camera's up axis.
    up = cam.rotation_euler.to_matrix() @ Vector((0, 1, 0))
    cam.location = cam.location + up * sy
    return sc


def render_cast(name, builder):
    sc = setup_scene()
    h, style = builder()
    # Face screen-right, turned a little towards the camera.
    ROOT.rotation_euler = (0, 0, math.radians(-42))
    os.makedirs(OUT, exist_ok=True)
    for f in range(FRAMES):
        pose(h, style, f)
        sc.render.filepath = os.path.join(OUT, f'{name}-{f}.png')
        bpy.ops.render.render(write_still=True)
    print('rendered', name, flush=True)


CAST = [('mike', build_mike), ('guarda', build_guard)] + [(k, (lambda k=k: build_zombi(k))) for k in LOOKS]
if __name__ == '__main__':
    for name, builder in CAST:
        if ONLY and name not in ONLY: continue
        render_cast(name, builder)
