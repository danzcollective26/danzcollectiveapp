# Vinyl Cut as a "DJ pinball table": lacquered playfield printed with a giant vinyl,
# chrome wireform ramps, pop bumpers, slingshots, flippers and plastic inserts.
# Writes the render and a JSON with the inserts projected to the 640x760 SVG space,
# so the game can light them on top of the static background.
# Usage: python pinball_table.py -- out.png [samples] [inserts.json]
import sys, math, json, bpy, bmesh, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

args = sys.argv[sys.argv.index('--') + 1:]
out = args[0]; samples = int(args[1]) if len(args) > 1 else 64
json_out = args[2] if len(args) > 2 else None
scene = reset()
scene.view_settings.view_transform = 'Standard'
scene.view_settings.look = 'Medium High Contrast'
scene.render.resolution_x, scene.render.resolution_y = 960, 1140
scene.cycles.samples = samples
W, L = 6.4, 10.6

# ---------- playfield: lacquer with a printed vinyl and starburst
pf = bpy.data.materials.new('playfield'); pf.use_nodes = True
nt = pf.node_tree; b = nt.nodes['Principled BSDF']
b.inputs['Roughness'].default_value = 0.22; b.inputs['Coat Weight'].default_value = 1.0; b.inputs['Coat Roughness'].default_value = 0.03
tc = nt.nodes.new('ShaderNodeNewGeometry')
mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Location'].default_value = (0, -0.6, 0)
nt.links.new(tc.outputs['Position'], mp.inputs[0])
# distance from centre -> grooves + base gradient
ln = nt.nodes.new('ShaderNodeVectorMath'); ln.operation = 'LENGTH'; nt.links.new(mp.outputs[0], ln.inputs[0])
grooves = nt.nodes.new('ShaderNodeMath'); grooves.operation = 'SINE'
gm = nt.nodes.new('ShaderNodeMath'); gm.operation = 'MULTIPLY'; gm.inputs[1].default_value = 38
nt.links.new(ln.outputs['Value'], gm.inputs[0]); nt.links.new(gm.outputs[0], grooves.inputs[0])
disc = nt.nodes.new('ShaderNodeMath'); disc.operation = 'LESS_THAN'; disc.inputs[1].default_value = 2.35
nt.links.new(ln.outputs['Value'], disc.inputs[0])
label = nt.nodes.new('ShaderNodeMath'); label.operation = 'LESS_THAN'; label.inputs[1].default_value = 0.62
nt.links.new(ln.outputs['Value'], label.inputs[0])
# starburst rays outside the disc
sepx = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(mp.outputs[0], sepx.inputs[0])
at = nt.nodes.new('ShaderNodeMath'); at.operation = 'ARCTAN2'; nt.links.new(sepx.outputs['Y'], at.inputs[0]); nt.links.new(sepx.outputs['X'], at.inputs[1])
rays = nt.nodes.new('ShaderNodeMath'); rays.operation = 'MULTIPLY'; rays.inputs[1].default_value = 8
nt.links.new(at.outputs[0], rays.inputs[0])
rs = nt.nodes.new('ShaderNodeMath'); rs.operation = 'SINE'; nt.links.new(rays.outputs[0], rs.inputs[0])
rg = nt.nodes.new('ShaderNodeMath'); rg.operation = 'GREATER_THAN'; rg.inputs[1].default_value = 0.0; nt.links.new(rs.outputs[0], rg.inputs[0])
base = nt.nodes.new('ShaderNodeMix'); base.data_type = 'RGBA'
base.inputs['A'].default_value = (0.20, 0.015, 0.16, 1); base.inputs['B'].default_value = (0.30, 0.03, 0.22, 1)
nt.links.new(rg.outputs[0], base.inputs['Factor'])
vin = nt.nodes.new('ShaderNodeMix'); vin.data_type = 'RGBA'
gr = nt.nodes.new('ShaderNodeMapRange'); gr.inputs['From Min'].default_value = -1; gr.inputs['To Min'].default_value = 0.012; gr.inputs['To Max'].default_value = 0.03
nt.links.new(grooves.outputs[0], gr.inputs['Value'])
vcol = nt.nodes.new('ShaderNodeCombineColor'); nt.links.new(gr.outputs[0], vcol.inputs[0]); nt.links.new(gr.outputs[0], vcol.inputs[1]); nt.links.new(gr.outputs[0], vcol.inputs[2])
nt.links.new(disc.outputs[0], vin.inputs['Factor']); nt.links.new(base.outputs['Result'], vin.inputs['A']); nt.links.new(vcol.outputs[0], vin.inputs['B'])
lab = nt.nodes.new('ShaderNodeMix'); lab.data_type = 'RGBA'; lab.inputs['B'].default_value = (1.0, 0.42, 0.05, 1)
nt.links.new(label.outputs[0], lab.inputs['Factor']); nt.links.new(vin.outputs['Result'], lab.inputs['A'])
nt.links.new(lab.outputs['Result'], b.inputs['Base Color'])
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, 0)); p = bpy.context.object; p.scale = (W, L, 1); put(p, pf)

# ---------- cabinet walls (wood with black paint) + apron
wood = mat('wood', (0.16, 0.06, 0.025), 0.35, coat=0.6)
paint = mat('blackpaint', (0.01, 0.01, 0.012), 0.3, coat=0.5)
for s in (-1, 1):
    cube((s * (W / 2 + 0.2), 0, 0.3), (0.4, L + 0.4, 0.7), wood, bevel=0.03)
    cube((s * (W / 2 + 0.05), 0, 0.32), (0.08, L, 0.62), paint)
cube((0, L / 2 + 0.2, 0.3), (W + 0.8, 0.4, 0.7), wood, bevel=0.03)
apron = mat('apron', (0.03, 0.02, 0.04), 0.35, 0.4)
cube((0, -L / 2 + 0.22, 0.12), (W, 0.44, 0.24), apron, bevel=0.04)

chrome = mat('chrome', (0.95, 0.95, 0.97), 0.06, 1.0)

def tube(points, r, m, name):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(points) - 1)
    for bp, pt in zip(sp.bezier_points, points):
        bp.co = pt; bp.handle_left_type = bp.handle_right_type = 'AUTO'
    cu.bevel_depth = r; cu.bevel_resolution = 4; cu.resolution_u = 24
    ob = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(ob)
    ob.data.materials.append(m); return ob

# ---------- outer chrome guide rail around the top arch
arch = [(math.cos(a) * 2.95, 2.3 + math.sin(a) * 2.6, 0.1) for a in [i / 12 * math.pi for i in range(13)]]
tube(arch, 0.05, chrome, 'arch')

# ---------- wireform ramps (3 chrome wires each), rising toward the top
def wire_ramp(path, name):
    for k, (dx, dz) in enumerate(((-0.16, 0), (0.16, 0), (0, -0.12))):
        pts = []
        for i, (x, y, z) in enumerate(path):
            # offset sideways relative to direction
            j = min(i + 1, len(path) - 1); i0 = j - 1
            d = Vector(path[j]) - Vector(path[i0]); n = Vector((-d.y, d.x, 0)).normalized()
            pts.append(tuple(Vector((x, y, z)) + n * dx + Vector((0, 0, dz))))
        tube(pts, 0.022, chrome, f'{name}{k}')
    for i in range(1, len(path) - 1, 2):
        x, y, z = path[i]
        cyl((x, y, z / 2 - 0.06), 0.02, max(0.05, z - 0.12), chrome, verts=8)
wire_ramp([(-2.6, -2.2, 0.25), (-2.75, 0.5, 0.65), (-2.5, 3.2, 1.0), (-1.2, 4.6, 1.1), (0.2, 4.7, 1.0)], 'rampL')
wire_ramp([(2.6, -2.2, 0.25), (2.75, 0.5, 0.65), (2.45, 3.0, 0.95), (1.6, 3.9, 0.9)], 'rampR')

# ---------- pop bumpers
def bumper(x, y, col, i):
    cyl((x, y, 0.05), 0.48, 0.1, mat(f'bbase{i}', (0.02, 0.02, 0.02), 0.3))
    cyl((x, y, 0.22), 0.36, 0.26, mat(f'bskirt{i}', col, 0.2, emit=col, strength=1.6, coat=1))
    cyl((x, y, 0.4), 0.52, 0.08, mat(f'bring{i}', (0.9, 0.9, 0.92), 0.15, 0.9), verts=48, bevel=0.03)
    cyl((x, y, 0.52), 0.44, 0.14, mat(f'bcap{i}', (0.96, 0.96, 0.96), 0.08, coat=1, emit=(1, 1, 1), strength=0.6), bevel=0.05)
    cyl((x, y, 0.6), 0.24, 0.01, emission(f'bstar{i}', col, 3), verts=5)
bumper(-1.15, 3.35, (1.0, 0.1, 0.5), 0); bumper(1.15, 3.35, (0.1, 0.7, 1.0), 1); bumper(0, 4.35, (1.0, 0.55, 0.05), 2)

# ---------- slingshots + flippers
rubber = mat('rubber', (0.02, 0.02, 0.02), 0.6)
for s in (-1, 1):
    bm = bmesh.new()
    pts = [(s * 2.3, -1.6), (s * 2.3, -3.1), (s * 1.45, -3.55)]
    vs = [bm.verts.new((x, y, 0)) for x, y in pts] + [bm.verts.new((x, y, 0.35)) for x, y in pts]
    bm.faces.new(vs[:3][::-1] if s > 0 else vs[:3]); bm.faces.new(vs[3:] if s > 0 else vs[3:][::-1])
    for i in range(3):
        a, c = i, (i + 1) % 3
        f = [vs[a], vs[c], vs[c + 3], vs[a + 3]]
        bm.faces.new(f if s > 0 else f[::-1])
    me = bpy.data.meshes.new('sling'); bm.to_mesh(me); ob = bpy.data.objects.new('sling', me); bpy.context.collection.objects.link(ob)
    put(ob, mat(f'slingplastic{s}', (0.6, 0.6, 0.65), 0.2, coat=1, emit=(1.0, 0.25, 0.7) if s < 0 else (0.2, 0.8, 1.0), strength=0.5))
    tube([(s * 2.25, -1.65, 0.18), (s * 1.95, -2.7, 0.18), (s * 1.5, -3.48, 0.18)], 0.06, mat(f'slingrubber{s}', (0.95, 0.95, 0.95), 0.5), f'srub{s}')
    tube([(s * 2.9, -1.3, 0.12), (s * 2.9, -3.4, 0.12), (s * 1.35, -4.2, 0.12)], 0.035, chrome, f'inlane{s}')
    # flipper: tapered capsule
    bpy.ops.mesh.primitive_cylinder_add(radius=0.2, depth=0.22, location=(0, 0, 0))
    fl = bpy.context.object
    bm2 = bmesh.new(); bm2.from_mesh(fl.data)
    for v in bm2.verts:
        if v.co.x > 0: v.co.x += 1.15; v.co.y *= 0.5
    bm2.to_mesh(fl.data); bm2.free()
    fl.location = (s * 1.4, -4.25, 0.15); fl.rotation_euler = (0, 0, math.radians(-155 if s > 0 else -25))
    put(fl, mat(f'flipper{s}', (0.97, 0.97, 0.97), 0.25, coat=1))
    cyl((s * 1.4, -4.25, 0.28), 0.09, 0.06, mat(f'pivot{s}', (0.9, 0.2, 0.2), 0.3))

# ---------- inserts: arrow shields fanning out from the flippers, round lamps around the disc
inserts = []
def arrow(x, y, ang, col, name):
    bm = bmesh.new()
    shape = [(0, 0.3), (0.17, 0.04), (0.17, -0.2), (0, -0.06), (-0.17, -0.2), (-0.17, 0.04)]
    ca, sa = math.cos(ang), math.sin(ang)
    vs = [bm.verts.new((x + px * ca - py * sa, y + px * sa + py * ca, 0.004)) for px, py in shape]
    bm.faces.new(vs)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
    put(ob, mat(name, col, 0.1, coat=1, emit=col, strength=0.35))
    inserts.append({'kind': 'arrow', 'x': x, 'y': y, 'ang': ang, 'col': col})
cols = [(1.0, 0.1, 0.5), (1.0, 0.55, 0.05), (1.0, 0.9, 0.1), (0.1, 0.9, 0.5), (0.1, 0.7, 1.0)]
for i, a in enumerate((-0.62, -0.31, 0, 0.31, 0.62)):
    arrow(math.sin(a) * 2.3, -4.9 + math.cos(a) * 2.6, -a, cols[i], f'arrow{i}')
for k in range(16):
    a = k / 16 * math.tau
    x, y = math.cos(a) * 2.6, 0.6 + math.sin(a) * 2.6
    col = cols[k % 5]
    cyl((x, y, 0.003), 0.13, 0.006, mat(f'lamp{k}', col, 0.1, coat=1, emit=col, strength=0.35), verts=32)
    inserts.append({'kind': 'lamp', 'x': x, 'y': y, 'col': col})

# ---------- ball + DANZ decal on the apron
sphere((1.9, -1.2, 0.13), 0.13, chrome)
bpy.ops.object.text_add(location=(0, -L / 2 + 0.22, 0.245)); t = bpy.context.object
t.data.body = 'DANZ'; t.data.align_x = 'CENTER'; t.data.align_y = 'CENTER'; t.data.size = 0.3; t.data.extrude = 0.01
put(t, emission('apron_text', (1.0, 0.45, 0.05), 3))

# ---------- backboard behind the top of the table: lit panel with chase lamps and neon logo
back = bpy.data.materials.new('backpanel'); back.use_nodes = True
bn = back.node_tree; bn.nodes.clear()
bo = bn.nodes.new('ShaderNodeOutputMaterial'); btc = bn.nodes.new('ShaderNodeTexCoord')
bsep = bn.nodes.new('ShaderNodeSeparateXYZ'); bn.links.new(btc.outputs['Generated'], bsep.inputs[0])
bramp = bn.nodes.new('ShaderNodeValToRGB'); bn.links.new(bsep.outputs['Y'], bramp.inputs[0])
bramp.color_ramp.elements[0].color = (0.35, 0.02, 0.3, 1); bramp.color_ramp.elements[1].color = (0.03, 0.01, 0.12, 1)
bem = bn.nodes.new('ShaderNodeEmission'); bem.inputs['Strength'].default_value = 0.9
bn.links.new(bramp.outputs[0], bem.inputs['Color']); bn.links.new(bem.outputs[0], bo.inputs[0])
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, L / 2 + 0.42, 1.9), rotation=(math.pi / 2 - 0.25, 0, 0))
bp_ = bpy.context.object; bp_.scale = (W + 0.8, 3.6, 1); put(bp_, back)
for i, (r, col) in enumerate(((2.9, (1.0, 0.15, 0.55)), (2.45, (1.0, 0.55, 0.08)), (2.0, (0.15, 0.75, 1.0)))):
    torus((0, L / 2 - 0.08, 0.3), r, 0.06, emission(f'sun{i}', col, 1.8), rot=(math.pi / 2 - 0.25, 0, 0))
for k in range(9):
    a_ = math.pi * (0.1 + 0.8 * k / 8)
    sphere((math.cos(a_) * 3.3, L / 2 - 0.12 + math.sin(a_) * 3.3 * math.sin(0.25), 0.3 + math.sin(a_) * 3.3 * math.cos(0.25)), 0.1, emission(f'chase{k}', (1.0, 0.75, 0.3), 3))
scene.world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.03, 0.015, 0.05, 1)

# ---------- lights
area((0, 6, 7), (math.radians(-35), 0, 0), 5, (1, 0.92, 0.85), 700, size_y=5)
area((0, -9, 6), (math.radians(55), 0, 0), 6, (1, 0.9, 0.85), 250)
area((-6, 0, 4), (0, math.radians(-60), 0), 4, (1, 0.2, 0.6), 500)
area((6, 1, 4), (0, math.radians(60), 0), 4, (0.2, 0.6, 1), 500)
for o in scene.objects:
    if o.type == 'LIGHT': o.visible_glossy = False
cam = camera((0, -5.4, 8.6), (0, 0.55, 0), lens=31)
bpy.context.view_layer.update()

if json_out:
    res = []
    for it in inserts:
        v = world_to_camera_view(scene, cam, Vector((it['x'], it['y'], 0)))
        tip = world_to_camera_view(scene, cam, Vector((it['x'] - math.sin(it.get('ang', 0)) * 0.4, it['y'] + math.cos(it.get('ang', 0)) * 0.4, 0)))
        sx, sy = v.x * 640, (1 - v.y) * 760
        tx, ty = tip.x * 640, (1 - tip.y) * 760
        r = math.hypot(tx - sx, ty - sy)
        col = '#%02x%02x%02x' % tuple(int(c * 255) for c in it['col'])
        res.append({'k': it['kind'], 'x': round(sx, 1), 'y': round(sy, 1), 'r': round(r, 1), 'a': round(math.degrees(math.atan2(tx - sx, -(ty - sy))), 1), 'c': col})
    json.dump(res, open(json_out, 'w'))
scene.render.filepath = out
bpy.ops.render.render(write_still=True)
