import sys, math, bpy, os
CHAOS = os.environ.get('CHAOS') == '1'
sys.path.insert(0, '/home/claude/blender')
from common import *

out = sys.argv[sys.argv.index('--') + 1]
samples = int(sys.argv[sys.argv.index('--') + 2]) if len(sys.argv) > sys.argv.index('--') + 2 else 64
scene = reset()
scene.render.resolution_x, scene.render.resolution_y = 960, 1140
scene.cycles.samples = samples
scene.cycles.volume_step_rate = 4

# --- LED wall: pixel grid x vertical gradient, dark in the middle so vinyls stay readable
wall = bpy.data.materials.new('ledwall'); wall.use_nodes = True
nt = wall.node_tree; nt.nodes.clear()
out_n = nt.nodes.new('ShaderNodeOutputMaterial')
tc = nt.nodes.new('ShaderNodeTexCoord')
sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Generated'], sep.inputs[0])
ramp = nt.nodes.new('ShaderNodeValToRGB'); nt.links.new(sep.outputs['Y'], ramp.inputs[0])
r = ramp.color_ramp
r.elements[0].position = 0.0; r.elements[0].color = (1.0, 0.25, 0.02, 1) if CHAOS else (0.9, 0.08, 0.45, 1)
r.elements[1].position = 1.0; r.elements[1].color = (0.3, 0.05, 0.7, 1) if CHAOS else (0.15, 0.55, 1.0, 1)
e = r.elements.new(0.55); e.color = (0.9, 0.03, 0.18, 1) if CHAOS else (0.35, 0.05, 0.9, 1)
# radial darkening toward the centre of the wall
grad = nt.nodes.new('ShaderNodeTexGradient'); grad.gradient_type = 'SPHERICAL'
mapn = nt.nodes.new('ShaderNodeMapping'); mapn.inputs['Location'].default_value = (-0.8, -0.75, 0); mapn.inputs['Scale'].default_value = (1.6, 1.5, 1)
nt.links.new(tc.outputs['Generated'], mapn.inputs[0]); nt.links.new(mapn.outputs[0], grad.inputs[0])
inv = nt.nodes.new('ShaderNodeMath'); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1.0
nt.links.new(grad.outputs['Fac'], inv.inputs[1])
pw = nt.nodes.new('ShaderNodeMath'); pw.operation = 'POWER'; pw.inputs[1].default_value = 1.6
nt.links.new(inv.outputs[0], pw.inputs[0])
brick = nt.nodes.new('ShaderNodeTexBrick'); brick.offset = 0; brick.squash_frequency = 1
brick.inputs['Scale'].default_value = 46; brick.inputs['Mortar Size'].default_value = 0.035
brick.inputs['Brick Width'].default_value = 0.5; brick.inputs['Row Height'].default_value = 0.5
brick.inputs['Color1'].default_value = (1, 1, 1, 1); brick.inputs['Color2'].default_value = (0.75, 0.75, 0.75, 1); brick.inputs['Mortar'].default_value = (0, 0, 0, 1)
nt.links.new(tc.outputs['UV'], brick.inputs['Vector'])
mul = nt.nodes.new('ShaderNodeMixRGB'); mul.blend_type = 'MULTIPLY'; mul.inputs[0].default_value = 1
nt.links.new(ramp.outputs[0], mul.inputs[1]); nt.links.new(brick.outputs['Color'], mul.inputs[2])
em = nt.nodes.new('ShaderNodeEmission'); nt.links.new(mul.outputs[0], em.inputs['Color'])
st = nt.nodes.new('ShaderNodeMath'); st.operation = 'MULTIPLY'; st.inputs[1].default_value = 1.6
nt.links.new(pw.outputs[0], st.inputs[0]); nt.links.new(st.outputs[0], em.inputs['Strength'])
nt.links.new(em.outputs[0], out_n.inputs[0])
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 3.2, 3.1), rotation=(math.pi / 2, 0, 0))
p = bpy.context.object; p.scale = (7.4, 5.6, 1); put(p, wall)
frame = mat('frame', (0.02, 0.02, 0.025), 0.35, 0.6)
cube((0, 3.25, 5.95), (7.6, 0.2, 0.18), frame); cube((0, 3.25, 0.25), (7.6, 0.2, 0.18), frame)

# --- big glowing ring behind the booth
ring_m = emission('ring', (0.1, 0.9, 1.0) if CHAOS else (1.0, 0.45, 0.08), 3.5)
torus((0, 3.0, 3.35), 1.75, 0.045, ring_m, rot=(math.pi / 2, 0, 0))
torus((0, 3.0, 3.35), 1.55, 0.018, emission('ring2', (1.0, 0.2, 0.6), 2.5), rot=(math.pi / 2, 0, 0))

# --- truss with moving heads
truss = mat('truss', (0.5, 0.5, 0.52), 0.3, 1.0)
for z in (6.2, 6.55):
    for y in (1.0, 1.35):
        cyl((0, y, z), 0.035, 9, truss, rot=(0, math.pi / 2, 0), verts=16)
for i in range(-9, 10):
    cyl((i * 0.45, 1.17, 6.37), 0.015, 0.5, truss, rot=(0.6 if i % 2 else -0.6, 0, 0), verts=8)
head_m = mat('head', (0.03, 0.03, 0.035), 0.3, 0.5)
beam_cols = [(1, 0.2, 0.6), (0.2, 0.7, 1), (1, 0.7, 0.2), (0.7, 0.3, 1), (0.2, 0.7, 1), (1, 0.2, 0.6)]
xs = [-3.4, -2.0, -0.7, 0.7, 2.0, 3.4]
for x, c in zip(xs, beam_cols):
    cube((x, 1.17, 5.95), (0.32, 0.3, 0.32), head_m, bevel=0.05)
    cyl((x, 1.0, 5.85), 0.1, 0.05, emission('lens' + str(x), c, 25), rot=(math.pi / 2, 0, 0), verts=24)
    tx = x * 0.35 + (1.6 if x < 0 else -1.6)
    spot((x, 0.8, 5.65), (tx, -2.5, 0), c, 16000, angle=0.1, blend=0.15)

# --- haze volume
bpy.ops.mesh.primitive_cube_add(location=(0, 0, 3.5)); haze = bpy.context.object; haze.scale = (8, 6, 4)
hv = bpy.data.materials.new('haze'); hv.use_nodes = True; hnt = hv.node_tree; hnt.nodes.clear()
vol = hnt.nodes.new('ShaderNodeVolumePrincipled'); vol.inputs['Density'].default_value = 0.03
ho = hnt.nodes.new('ShaderNodeOutputMaterial'); hnt.links.new(vol.outputs[0], ho.inputs['Volume'])
put(haze, hv)

# --- speaker stacks
cab = mat('cab', (0.025, 0.022, 0.03), 0.55)
grill = mat('grill', (0.01, 0.01, 0.012), 0.8)
cone_m = mat('cone', (0.04, 0.04, 0.045), 0.35, 0.2)
dust = mat('dust', (0.6, 0.6, 0.62), 0.2, 1.0)
for side in (-1, 1):
    x = side * 3.25
    for k, z in enumerate((0.75, 2.1, 3.45)):
        cube((x, 1.2, z), (1.25, 1.0, 1.3), cab, bevel=0.04)
        for dz in ((-0.28, 0.28) if k < 2 else (0,)):
            rr = 0.27 if k < 2 else 0.38
            cyl((x, 0.68, z + dz), rr + 0.04, 0.05, grill, rot=(math.pi / 2, 0, 0))
            cone((x, 0.64, z + dz), rr, rr * 0.35, 0.12, cone_m, rot=(-math.pi / 2, 0, 0))
            sphere((x, 0.57, z + dz), rr * 0.3, dust, scale=(1, 0.5, 1))
    cube((x, 0.69, 4.17), (1.1, 0.02, 0.03), emission('ledstrip' + str(side), (0.2, 0.8, 1) if side > 0 else (1, 0.2, 0.6), 12))

# --- booth
gloss = mat('booth', (0.012, 0.012, 0.016), 0.18, 0.0, coat=1.0)
top = mat('boothtop', (0.03, 0.03, 0.035), 0.25, 0.7)
cube((0, -0.2, 0.6), (4.6, 1.3, 1.2), gloss, bevel=0.03)
cube((0, -0.2, 1.235), (4.8, 1.45, 0.07), top, bevel=0.02)
cube((0, -0.86, 1.16), (4.6, 0.02, 0.035), emission('strip_pink', (1.0, 0.15, 0.55), 6))
cube((0, -0.86, 0.08), (4.6, 0.02, 0.035), emission('strip_cyan', (0.15, 0.75, 1.0), 6))
# side light columns on the booth front
for x in (-2.05, 2.05):
    cube((x, -0.86, 0.62), (0.05, 0.02, 0.95), emission('col' + str(x), (1.0, 0.55, 0.1), 4))
# DANZ flower logo
petal = emission('petal', (1, 0.98, 0.95), 2.2)
for i in range(6):
    a = i * math.pi / 3
    sphere((math.cos(a) * 0.2, -0.875, 0.62 + math.sin(a) * 0.2), 0.15, petal, scale=(1, 0.15, 1))
sphere((0, -0.9, 0.62), 0.12, emission('pollen', (1, 0.8, 0.1), 3), scale=(1, 0.2, 1))

# decks
plat = mat('platter', (0.5, 0.5, 0.52), 0.25, 1.0)
vinyl = mat('vinyl', (0.01, 0.01, 0.012), 0.22)
for side in (-1, 1):
    x = side * 1.35
    cube((x, -0.2, 1.3), (1.5, 1.15, 0.07), mat('deck' + str(side), (0.06, 0.06, 0.07), 0.35, 0.6), bevel=0.02)
    cyl((x - 0.1 * side, -0.2, 1.345), 0.52, 0.03, plat, verts=64)
    cyl((x - 0.1 * side, -0.2, 1.37), 0.49, 0.02, vinyl, verts=64)
    cyl((x - 0.1 * side, -0.2, 1.383), 0.16, 0.008, emission('label' + str(side), (1, 0.3, 0.65) if side < 0 else (0.25, 0.8, 1), 3), verts=48)
    arm = mat('arm', (0.8, 0.8, 0.82), 0.2, 1.0)
    cyl((x + 0.55 * side, 0.2, 1.42), 0.06, 0.12, arm, verts=24)
    cube((x + 0.38 * side, -0.05, 1.45), (0.04, 0.6, 0.03), arm, rot=(0, 0, 0.45 * side))
    cube((x - 0.62 * side, -0.62, 1.34), (0.12, 0.06, 0.01), emission('pitch' + str(side), (0.3, 1, 0.5), 5))
# mixer
cube((0, -0.2, 1.33), (0.95, 1.05, 0.12), mat('mixer', (0.05, 0.05, 0.06), 0.3, 0.7), bevel=0.02)
knob = mat('knob', (0.85, 0.85, 0.85), 0.25, 0.3)
for i, x in enumerate((-0.3, -0.1, 0.1, 0.3)):
    for j, y in enumerate((0.15, 0.0, -0.15)):
        cyl((x, -0.2 + y + 0.15, 1.41), 0.04, 0.05, knob, verts=16)
    cube((x, -0.55, 1.4), (0.03, 0.22, 0.01), emission('fader' + str(i), (0.2, 0.2, 0.22), 0.3))
    cube((x, -0.55 + (i % 3 - 1) * 0.06, 1.42), (0.07, 0.045, 0.04), knob)
    for k in range(5):
        cube((x + 0.06, 0.12 + 0.0, 1.395 + 0.0), (0.001, 0.001, 0.001), knob)
for k in range(8):
    c = (0.3, 1, 0.4) if k < 5 else (1, 0.8, 0.2) if k < 7 else (1, 0.2, 0.2)
    cube((-0.42, -0.62 + k * 0.05, 1.395), (0.025, 0.03, 0.01), emission('vu' + str(k), c, 6))
    cube((0.42, -0.62 + k * 0.05, 1.395), (0.025, 0.03, 0.01), emission('vu2' + str(k), c, 6 if k < 6 else 0.2))

# --- floor
floor = mat('floor', (0.02, 0.018, 0.025), 0.12, 0.0, coat=0.5)
bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, 0)); put(bpy.context.object, floor)
# stage edge LED
cube((0, -1.6, 0.03), (9, 0.05, 0.05), emission('edge', (1, 0.2, 0.6), 3))

# key / rim lights
area((0, -5, 4.5), (math.radians(55), 0, 0), 4, (1, 0.85, 0.75), 70)
area((-5, -1, 3), (0, math.radians(-70), 0), 3, (1, 0.2, 0.6), 300)
area((5, -1, 3), (0, math.radians(70), 0), 3, (0.2, 0.6, 1), 300)

bpy.ops.object.text_add(location=(0, 2.9, 3.05), rotation=(math.pi / 2, 0, 0))
t = bpy.context.object; t.data.body = 'BOOM' if CHAOS else 'DANZ'; t.data.align_x = 'CENTER'; t.data.size = 0.95; t.data.extrude = 0.03
put(t, emission('neon', (1.0, 0.85, 0.2) if CHAOS else (1.0, 0.25, 0.75), 4))
camera((0, -8.4, 2.3), (0, 0, 3.05), lens=31)
scene.render.filepath = out
bpy.ops.render.render(write_still=True)
