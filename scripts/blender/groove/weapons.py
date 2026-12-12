import sys, math, bpy
sys.path.insert(0, '/home/claude/blender')
from common import *

outdir = sys.argv[sys.argv.index('--') + 1]
only = sys.argv[sys.argv.index('--') + 2].split(',') if len(sys.argv) > sys.argv.index('--') + 2 else None
samples = 48

def outline_mat():
    m = bpy.data.materials.get('hull')
    if m: return m
    m = bpy.data.materials.new('hull'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    geo = nt.nodes.new('ShaderNodeNewGeometry'); tr = nt.nodes.new('ShaderNodeBsdfTransparent')
    em = nt.nodes.new('ShaderNodeEmission'); em.inputs['Color'].default_value = (0.012, 0.008, 0.02, 1)
    mix = nt.nodes.new('ShaderNodeMixShader'); o = nt.nodes.new('ShaderNodeOutputMaterial')
    lp = nt.nodes.new('ShaderNodeLightPath')
    inv = nt.nodes.new('ShaderNodeMath'); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1
    nt.links.new(geo.outputs['Backfacing'], inv.inputs[1])
    mul = nt.nodes.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'
    nt.links.new(inv.outputs[0], mul.inputs[0]); nt.links.new(lp.outputs['Is Camera Ray'], mul.inputs[1])
    fac = nt.nodes.new('ShaderNodeMath'); fac.operation = 'SUBTRACT'; fac.inputs[0].default_value = 1
    nt.links.new(mul.outputs[0], fac.inputs[1])
    nt.links.new(fac.outputs[0], mix.inputs[0]); nt.links.new(em.outputs[0], mix.inputs[1]); nt.links.new(tr.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], o.inputs[0])
    return m

def hull_all(width=0.035):
    m = outline_mat()
    for o in list(bpy.context.scene.objects):
        if o.type != 'MESH' or o.get('nohull'): continue
        o.data.materials.append(m)
        s = o.modifiers.new('hull', 'SOLIDIFY'); s.thickness = width; s.offset = 1; s.use_flip_normals = True
        s.material_offset = len(o.data.materials) - 1; s.use_rim = False

def toy(name, color, rough=0.28, metal=0.0):
    return mat(name, color, rough, metal, coat=0.6)

def setup():
    scene = reset()
    scene.render.resolution_x = scene.render.resolution_y = 384
    scene.render.film_transparent = True
    scene.cycles.samples = samples
    scene.render.image_settings.color_mode = 'RGBA'
    scene.view_settings.view_transform = 'Standard'; scene.view_settings.look = 'None'
    area((-2.5, -4, 4), (math.radians(50), 0, math.radians(-30)), 5, (1, 0.95, 0.9), 900)
    area((3.5, 2, 1.5), (math.radians(80), 0, math.radians(120)), 4, (0.4, 0.8, 1), 700)
    area((-3, 3, 0.5), (math.radians(100), 0, math.radians(-140)), 4, (1, 0.35, 0.75), 500)
    camera((0.9, -7, 1.6), (0.15, 0, 0.0), lens=50, ortho=3.6)
    return scene

GRIP = (0.06, 0.05, 0.07)
def grip(x=-0.45, col=GRIP, angle=0.35):
    cube((x, 0, -0.5), (0.34, 0.36, 0.8), toy('grip', col, 0.6), bevel=0.08, rot=(0, angle, 0))
    cube((x + 0.28, 0, -0.32), (0.06, 0.3, 0.32), toy('trig', (0.85, 0.85, 0.85), 0.3, 0.8), bevel=0.02)

def glass():
    m = mat('glass', (0.9, 1, 0.95), 0.02)
    m.node_tree.nodes['Principled BSDF'].inputs['Transmission Weight'].default_value = 1.0
    return m

def blaster():
    body = toy('b1', (0.0, 0.62, 0.58)); dark = toy('b2', (0.04, 0.06, 0.08), 0.4)
    cube((-0.1, 0, 0.1), (1.3, 0.5, 0.55), body, bevel=0.14)
    cyl((0.85, 0, 0.12), 0.16, 0.8, dark, rot=(0, math.pi / 2, 0))
    for x in (0.65, 0.85, 1.05): cyl((x, 0, 0.12), 0.21, 0.07, body, rot=(0, math.pi / 2, 0))
    cyl((1.27, 0, 0.12), 0.12, 0.06, emission('tip', (0.4, 1, 0.95), 8), rot=(0, math.pi / 2, 0))
    cube((-0.15, 0, 0.47), (0.6, 0.18, 0.2), dark, bevel=0.05)
    sphere((-0.15, -0.1, 0.47), 0.07, emission('scope', (0.4, 1, 0.95), 5))
    cube((-0.55, 0, 0.35), (0.3, 0.06, 0.3), body, bevel=0.03, rot=(0, -0.5, 0))
    grip()

def scatter():
    body = toy('s1', (1.0, 0.6, 0.02)); dark = toy('s2', (0.05, 0.05, 0.06), 0.35, 0.3)
    cube((-0.2, 0, 0.1), (1.2, 0.55, 0.5), body, bevel=0.12)
    for dy in (-0.13, 0.13): cyl((0.75, dy, 0.18), 0.12, 1.1, dark, rot=(0, math.pi / 2, 0))
    cyl((1.3, 0, 0.18), 0.3, 0.12, body, rot=(0, math.pi / 2, 0), bevel=0.03)
    sphere((0.05, 0, 0.6), 0.27, mat('disco', (0.9, 0.9, 0.95), 0.08, 1.0))
    cube((0.55, 0, -0.12), (0.5, 0.4, 0.16), dark, bevel=0.05)
    cube((-0.95, 0, 0.0), (0.5, 0.4, 0.42), body, bevel=0.12, rot=(0, -0.25, 0))
    grip(-0.35)

def laser():
    body = toy('l1', (0.92, 0.08, 0.22)); white = toy('l2', (0.92, 0.9, 0.95)); dark = toy('l3', (0.05, 0.05, 0.07), 0.35)
    cube((-0.15, 0, 0.12), (1.5, 0.42, 0.42), body, bevel=0.12)
    cyl((0.85, 0, 0.14), 0.13, 0.9, white, rot=(0, math.pi / 2, 0))
    for x in (0.55, 0.75, 0.95): torus((x, 0, 0.14), 0.16, 0.035, emission('coil' + str(x), (1, 0.4, 0.5), 6), rot=(0, math.pi / 2, 0))
    sphere((1.33, 0, 0.14), 0.15, emission('crystal', (1, 0.5, 0.6), 9), scale=(1.4, 1, 1))
    cube((-0.1, 0, 0.45), (0.8, 0.14, 0.18), dark, bevel=0.05)
    cube((-1.05, 0, 0.05), (0.45, 0.36, 0.35), body, bevel=0.1)
    grip(-0.4)

def paint():
    body = toy('p1', (0.18, 0.72, 0.1)); dark = toy('p2', (0.06, 0.05, 0.08), 0.35)
    cube((-0.15, 0, 0.05), (1.1, 0.48, 0.5), body, bevel=0.14)
    cone((0.75, 0, 0.08), 0.22, 0.1, 0.55, dark, rot=(0, math.pi / 2, 0))
    cyl((1.05, 0, 0.08), 0.12, 0.08, emission('ptip', (1, 0.9, 0.2), 4), rot=(0, math.pi / 2, 0))
    sphere((-0.15, 0, 0.62), 0.33, glass())
    sphere((-0.15, 0, 0.55), 0.26, emission('liquid', (0.55, 1, 0.3), 1.2), scale=(1, 1, 0.8))
    cyl((-0.15, 0, 0.32), 0.12, 0.12, dark)
    grip(-0.42)

def cannon():
    body = toy('c1', (0.42, 0.16, 0.9)); dark = toy('c2', (0.04, 0.04, 0.05), 0.4); metal = mat('c3', (0.8, 0.8, 0.85), 0.2, 1.0)
    cyl((0.0, 0, 0.15), 0.38, 1.3, body, rot=(0, math.pi / 2, 0), bevel=0.06)
    cone((0.95, 0, 0.15), 0.32, 0.62, 0.55, body, rot=(0, math.pi / 2, 0))
    cone((1.18, 0, 0.15), 0.56, 0.18, 0.14, dark, rot=(0, math.pi / 2, 0))
    sphere((1.2, 0, 0.15), 0.14, metal)
    for x in (-0.35, 0.05, 0.4): torus((x, 0, 0.15), 0.39, 0.04, metal, rot=(0, math.pi / 2, 0))
    cyl((-0.25, 0, 0.6), 0.12, 0.2, emission('bassled', (0.8, 0.5, 1), 5))
    grip(-0.35)

def boomerang():
    body = toy('o1', (1.0, 0.35, 0.06)); vin = mat('vin', (0.015, 0.015, 0.02), 0.2); lab = toy('o2', (1.0, 0.85, 0.3))
    cube((-0.4, 0, 0.05), (0.9, 0.42, 0.42), body, bevel=0.12)
    cube((0.2, 0, 0.05), (0.6, 0.2, 0.2), body, bevel=0.06)
    cyl((0.75, 0, 0.25), 0.62, 0.05, vin, rot=(math.radians(70), 0, 0), verts=64)
    for r in (0.3, 0.42, 0.52):
        torus((0.75, 0.0, 0.25), r, 0.006, mat('grv' + str(r), (0.3, 0.3, 0.32), 0.2), rot=(math.radians(70), 0, 0))
    cyl((0.75, -0.03, 0.26), 0.2, 0.07, lab, rot=(math.radians(70), 0, 0))
    grip(-0.45)

def flower():
    body = toy('f1', (1.0, 0.86, 0.6)); dark = toy('f2', (0.07, 0.05, 0.05), 0.35)
    cube((-0.3, 0, 0.05), (1.0, 0.44, 0.44), body, bevel=0.13)
    cone((0.55, 0, 0.07), 0.13, 0.3, 0.75, dark, rot=(0, math.pi / 2, 0))
    petal = toy('petal', (1, 1, 1), 0.35)
    for i in range(6):
        a = i * math.pi / 3
        sphere((1.05 + math.cos(a) * 0.3, -0.1, 0.07 + math.sin(a) * 0.3), 0.21, petal, scale=(1, 0.3, 1))
    sphere((1.05, -0.2, 0.07), 0.15, emission('pol', (1, 0.75, 0.05), 2.5), scale=(1, 0.5, 1))
    grip(-0.5)

def yeppo():
    glove = toy('g1', (0.6, 0.9, 0.12)); cuff = toy('g2', (1, 1, 1))
    sphere((0.25, 0, 0.1), 0.55, glove, scale=(1.05, 0.85, 0.95))
    for i, z in enumerate((0.4, 0.15, -0.1, -0.33)):
        sphere((0.72, 0.0, z), 0.19, glove, scale=(1.2, 0.95, 0.9))
    sphere((0.35, -0.45, -0.05), 0.2, glove, scale=(1.3, 0.8, 0.9))
    cyl((-0.42, 0, 0.05), 0.42, 0.35, cuff, rot=(0, math.pi / 2, 0), bevel=0.08)
    for z in (0.3, 0.05, -0.2):
        cube((0.48, -0.42, z + 0.06), (0.04, 0.02, 0.18), toy('seam', (0.4, 0.6, 0.15)), rot=(0, 0, 0))

for name, fn in [('blaster', blaster), ('scatter', scatter), ('laser', laser), ('paint', paint), ('cannon', cannon), ('boomerang', boomerang), ('flower', flower), ('yeppo', yeppo)]:
    if only and name not in only: continue
    setup(); fn(); hull_all()
    bpy.context.scene.render.filepath = f'{outdir}/weapon-{name}.png'
    bpy.ops.render.render(write_still=True)
