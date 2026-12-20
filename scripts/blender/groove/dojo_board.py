# Vinyl Cut backdrop in the slicing-game tradition: a deep, warm wooden dojo board.
# Vertical planks with real grain, knots, gaps, blade scars and a burned DANZ mark,
# lit by one warm overhead light with a strong vignette so the vinyls pop.
# Usage: python dojo_board.py -- out.png [samples]
import sys, math, random, bpy, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *

args = sys.argv[sys.argv.index('--') + 1:]
out = args[0]; samples = int(args[1]) if len(args) > 1 else 64
scene = reset()
scene.render.resolution_x, scene.render.resolution_y = 960, 1140
scene.cycles.samples = samples
random.seed(7)

def wood_material(name, base, dark, seed):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = 0.55
    tc = nt.nodes.new('ShaderNodeNewGeometry')
    mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1.1, 0.09, 1.1); mp.inputs['Location'].default_value = (seed * 3.1, seed * 1.7, seed * 0.9)
    nt.links.new(tc.outputs['Position'], mp.inputs[0])
    noise = nt.nodes.new('ShaderNodeTexNoise'); noise.inputs['Scale'].default_value = 2.2; noise.inputs['Detail'].default_value = 6
    nt.links.new(mp.outputs[0], noise.inputs['Vector'])
    wave = nt.nodes.new('ShaderNodeTexWave'); wave.wave_type = 'BANDS'; wave.bands_direction = 'X'
    wave.inputs['Scale'].default_value = 2.2; wave.inputs['Distortion'].default_value = 14; wave.inputs['Detail'].default_value = 4; wave.inputs['Detail Roughness'].default_value = 0.7
    nt.links.new(mp.outputs[0], wave.inputs['Vector'])
    fine = nt.nodes.new('ShaderNodeTexNoise'); fine.inputs['Scale'].default_value = 140; fine.inputs['Detail'].default_value = 3
    mpf = nt.nodes.new('ShaderNodeMapping'); mpf.inputs['Scale'].default_value = (1, 0.03, 1)
    nt.links.new(tc.outputs['Position'], mpf.inputs[0]); nt.links.new(mpf.outputs[0], fine.inputs['Vector'])
    mix = nt.nodes.new('ShaderNodeMath'); mix.operation = 'MULTIPLY_ADD'; mix.inputs[1].default_value = 0.22
    nt.links.new(wave.outputs['Fac'], mix.inputs[0]); nt.links.new(fine.outputs['Fac'], mix.inputs[2])
    ramp = nt.nodes.new('ShaderNodeValToRGB'); nt.links.new(mix.outputs[0], ramp.inputs[0])
    ramp.color_ramp.elements[0].position = 0.15; ramp.color_ramp.elements[0].color = (*dark, 1)
    ramp.color_ramp.elements[1].position = 1.0; ramp.color_ramp.elements[1].color = (*base, 1)
    # large-scale tone variation and old stains, so the board reads as lived-in wood
    big = nt.nodes.new('ShaderNodeTexNoise'); big.inputs['Scale'].default_value = 0.45; big.inputs['Detail'].default_value = 2
    mpb = nt.nodes.new('ShaderNodeMapping'); mpb.inputs['Location'].default_value = (seed * 2.3, 0, 0)
    nt.links.new(tc.outputs['Position'], mpb.inputs[0]); nt.links.new(mpb.outputs[0], big.inputs['Vector'])
    bigr = nt.nodes.new('ShaderNodeMapRange'); bigr.inputs['From Min'].default_value = 0.3; bigr.inputs['From Max'].default_value = 0.7; bigr.inputs['To Min'].default_value = 0.55; bigr.inputs['To Max'].default_value = 1.05
    nt.links.new(big.outputs['Fac'], bigr.inputs['Value'])
    tone = nt.nodes.new('ShaderNodeMix'); tone.data_type = 'RGBA'; tone.blend_type = 'MULTIPLY'; tone.inputs['Factor'].default_value = 1
    nt.links.new(ramp.outputs[0], tone.inputs['A'])
    gray = nt.nodes.new('ShaderNodeCombineColor'); nt.links.new(bigr.outputs[0], gray.inputs[0]); nt.links.new(bigr.outputs[0], gray.inputs[1]); nt.links.new(bigr.outputs[0], gray.inputs[2])
    nt.links.new(gray.outputs[0], tone.inputs['B'])
    nt.links.new(tone.outputs['Result'], b.inputs['Base Color'])
    bump = nt.nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.35; bump.inputs['Distance'].default_value = 0.02
    nt.links.new(mix.outputs[0], bump.inputs['Height']); nt.links.new(bump.outputs[0], b.inputs['Normal'])
    return m

# planks, slightly uneven in width, height and tone
x = -4.8
i = 0
while x < 4.8:
    w = random.uniform(0.95, 1.25)
    tone = random.uniform(0.85, 1.1)
    base = (0.42 * tone, 0.2 * tone, 0.085 * tone); dark = (0.12 * tone, 0.045 * tone, 0.018 * tone)
    bpy.ops.mesh.primitive_cube_add(location=(x + w / 2, 0, random.uniform(-0.015, 0.015)), rotation=(0, random.uniform(-0.025, 0.025), 0))
    p = bpy.context.object; p.scale = (w / 2 - 0.025, 7.5, 0.12)
    bev = p.modifiers.new('b', 'BEVEL'); bev.width = 0.035; bev.segments = 3
    put(p, wood_material(f'plank{i}', base, dark, i))
    x += w; i += 1
# dark gap behind
bpy.ops.mesh.primitive_plane_add(size=30, location=(0, 0, -0.2)); put(bpy.context.object, mat('gap', (0.01, 0.006, 0.004), 0.9))

# blade scars: a few short carved cuts away from the play centre
scar = mat('scar', (0.05, 0.02, 0.008), 0.85)
for k in range(9):
    cx, cy = random.uniform(-3.8, 3.8), random.uniform(-6, 6)
    if abs(cx) < 2.2 and -3 < cy < 4: continue
    ang = random.choice((-1, 1)) * random.uniform(0.5, 1.0); ln = random.uniform(0.35, 0.9)
    cube((cx, cy, 0.121), (ln, 0.03, 0.012), scar, rot=(0, 0, ang))

# warm overhead pool of light + cool fill, nothing else: vignette comes from falloff
area((0, 0.6, 5.0), (0, 0, 0), 3.2, (1.0, 0.8, 0.58), 520, shape='DISK')
area((0, -4, 6), (math.radians(35), 0, 0), 6, (0.55, 0.65, 1.0), 25)
scene.view_settings.look = 'AgX - Medium High Contrast'
camera((0, -1.2, 10.5), (0, 0.3, 0), lens=36)
scene.render.filepath = out
bpy.ops.render.render(write_still=True)
