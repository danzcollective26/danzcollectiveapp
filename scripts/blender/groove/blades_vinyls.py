"""Groove Ninja Vinyl Cut sprites: three blades (katana, doble filo, aguja) and vinyls per label colour.
Run: python blades_vinyls.py -- <outdir>   (bpy 5.3, Cycles CPU)"""
import sys, math, bpy
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from common import *

outdir = sys.argv[sys.argv.index('--') + 1]

def base(size=384, ortho=3.6, cam=((0.9, -7, 1.6), (0.15, 0, 0.0))):
    scene = reset()
    scene.render.resolution_x = scene.render.resolution_y = size
    scene.render.film_transparent = True
    scene.cycles.samples = 48
    scene.render.image_settings.color_mode = 'RGBA'
    scene.view_settings.view_transform = 'Standard'; scene.view_settings.look = 'None'
    area((-2.5, -4, 4), (math.radians(50), 0, math.radians(-30)), 5, (1, 0.95, 0.9), 900)
    area((3.5, 2, 1.5), (math.radians(80), 0, math.radians(120)), 4, (0.4, 0.8, 1), 700)
    area((-3, 3, 0.5), (math.radians(100), 0, math.radians(-140)), 4, (1, 0.35, 0.75), 500)
    camera(cam[0], cam[1], lens=50, ortho=ortho)
    return scene

def render(name):
    bpy.context.scene.render.filepath = f'{outdir}/{name}.png'
    bpy.ops.render.render(write_still=True)

steel = lambda: mat('steel', (0.75, 0.82, 0.9), 0.22, 0.35, coat=1.0)
def blade_mesh(length, width, loc=(0, 0, 0), tilt=0.0):
    # a thin bevelled slab with a pointed tip
    bpy.ops.mesh.primitive_cube_add(location=loc)
    o = bpy.context.object; o.scale = (length / 2, 0.03, width / 2); bpy.ops.object.transform_apply(scale=True)
    me = o.data
    for v in me.vertices:
        if v.co.x > 0 and v.co.z > 0: v.co.z -= width * 0.45
        if v.co.x > 0: v.co.x += width * 0.6 if v.co.z < 0 else 0
    mod = o.modifiers.new('b', 'BEVEL'); mod.width = 0.02; mod.segments = 2
    bpy.ops.object.shade_smooth()
    return put(o, steel())

def hilt(x, wrap=(0.08, 0.06, 0.1), guard=(0.95, 0.7, 0.2)):
    gm = mat('guard', guard, 0.25, 1.0)
    cyl((x, 0, 0), 0.24, 0.06, gm, rot=(0, math.pi / 2, 0))
    cyl((x - 0.42, 0, 0), 0.075, 0.8, mat('wrap', wrap, 0.7), rot=(0, math.pi / 2, 0), verts=12)
    for k in range(5):
        torus((x - 0.12 - k * 0.15, 0, 0), 0.08, 0.018, mat('band', (0.95, 0.4, 0.7), 0.4), rot=(0, math.pi / 2, 0))
    sphere((x - 0.85, 0, 0), 0.09, gm)

def glow(color, strength=4):
    return emission('edge' + str(color), color, strength)

def tilt():
    bpy.ops.object.select_all(action='DESELECT')
    meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    for o in meshes:
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        for m in o.modifiers:
            bpy.ops.object.modifier_apply(modifier=m.name)
    bpy.ops.object.join()
    o = bpy.context.object
    bpy.ops.object.origin_set(type='ORIGIN_GEOMETRY')
    o.location = (0, 0, 0); o.rotation_euler = (0, math.radians(-30), 0)

# --- katana
base(ortho=4.6, cam=((0.5, -7, 0.8), (0.45, 0, 0.1)))
blade_mesh(2.1, 0.32, loc=(0.9, 0, 0))
cube((0.9, -0.035, -0.07), (2.2, 0.004, 0.03), glow((0.5, 0.95, 1)))
hilt(-0.3)
tilt()
render('blade-katana')

# --- doble filo (twin blades)
base(ortho=4.6, cam=((0.5, -7, 0.8), (0.45, 0, 0.1)))
for dz in (0.2, -0.2):
    blade_mesh(1.9, 0.24, loc=(0.8, 0, dz))
    cube((0.8, -0.035, dz - 0.06), (1.9, 0.004, 0.025), glow((1, 0.55, 0.85)))
cube((-0.25, 0, 0), (0.12, 0.16, 0.62), mat('guard2', (0.95, 0.35, 0.7), 0.3, 0.6), bevel=0.03)
hilt(-0.33, wrap=(0.12, 0.04, 0.1), guard=(0.95, 0.35, 0.7))
tilt()
render('blade-twin')

# --- aguja (stylus needle)
base(ortho=4.6, cam=((0.5, -7, 0.8), (0.45, 0, 0.1)))
cone((1.0, 0, 0), 0.12, 0.0, 1.9, steel(), rot=(0, math.pi / 2, 0), verts=24)
sphere((2.02, 0, 0), 0.035, glow((1, 0.9, 0.4), 8))
cyl((0.0, 0, 0), 0.11, 0.25, mat('cart', (0.95, 0.75, 0.25), 0.25, 1.0), rot=(0, math.pi / 2, 0))
hilt(-0.15, wrap=(0.06, 0.06, 0.08), guard=(0.95, 0.75, 0.25))
tilt()
render('blade-needle')

# --- vinyls: top-down, glossy grooves, coloured label with the DANZ flower
LABELS = {'v0': (0.75, 1.0, 0.25), 'v1': (1.0, 0.35, 0.55), 'v2': (0.6, 0.48, 1.0), 'v3': (0.4, 0.85, 0.75), 'gold': (1.0, 0.78, 0.2), 'ice': (0.55, 0.92, 1.0)}
for name, col in LABELS.items():
    base(size=256, ortho=2.3, cam=((0, -0.6, 6), (0, 0, 0)))
    for l in [o for o in bpy.context.scene.objects if o.type == 'LIGHT']: l.data.energy *= 0.3
    disc = 'gold' if name == 'gold' else 'ice' if name == 'ice' else None
    body = mat('rec', (0.012, 0.012, 0.016), 0.18) if not disc else mat('rec', (0.9, 0.65, 0.15), 0.18, 1.0) if disc == 'gold' else mat('rec', (0.55, 0.85, 1.0), 0.05, 0.0)
    if disc == 'ice':
        body.node_tree.nodes['Principled BSDF'].inputs['Transmission Weight'].default_value = 0.6
    cyl((0, 0, 0), 1.0, 0.04, body, verts=96)
    grm = mat('groove', (0.02, 0.02, 0.025) if not disc else (0.6, 0.4, 0.08) if disc == 'gold' else (0.8, 0.95, 1.0), 0.4, 0.3)
    for r in [0.42 + i * 0.045 for i in range(13)]:
        torus((0, 0, 0.021), r, 0.006, grm)
    torus((0, 0, 0.0), 1.0, 0.02, mat('rim', (0.2, 0.2, 0.22), 0.3, 0.6))
    cyl((0, 0, 0.025), 0.34, 0.012, mat('label', col, 0.6), verts=64)
    petal = mat('petal', (1, 1, 1), 0.5)
    for i in range(6):
        a = i * math.pi / 3
        sphere((math.cos(a) * 0.12, math.sin(a) * 0.12, 0.035), 0.085, petal, scale=(1, 1, 0.25))
    sphere((0, 0, 0.04), 0.06, mat('pollen', (1, 0.82, 0.1), 0.4), scale=(1, 1, 0.3))
    cyl((0, 0, 0.03), 0.02, 0.03, mat('hole', (0.01, 0.01, 0.01), 0.5), verts=16)
    render(f'vinyl-{name}')
