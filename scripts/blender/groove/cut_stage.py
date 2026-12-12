# Vinyl Cut arena: a neon "vinyl tunnel" of concentric rings receding into the dark,
# glossy floor, laser fans. Centre stays dark so the flying vinyls read clearly.
# Usage: python cut_stage.py -- out.png [samples]
import sys, math, bpy, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *

out = sys.argv[sys.argv.index('--') + 1]
samples = int(sys.argv[sys.argv.index('--') + 2]) if len(sys.argv) > sys.argv.index('--') + 2 else 64
scene = reset()
scene.view_settings.view_transform = 'Standard'
scene.view_settings.look = 'Medium High Contrast'
scene.render.resolution_x, scene.render.resolution_y = 960, 1140
scene.cycles.samples = samples

palette = [(1.0, 0.12, 0.55), (0.1, 0.75, 1.0), (0.55, 0.15, 1.0), (1.0, 0.45, 0.1)]
CZ = 3.4
# tunnel of rings, each with a thin twin ring, getting dimmer with depth
for i in range(11):
    y = 1.0 + i * 1.55
    col = palette[i % len(palette)]
    fade = max(0.25, 1 - i * 0.085)
    torus((0, y, CZ), 3.3, 0.055, emission(f'ring{i}', col, 2.6 * fade), rot=(math.pi / 2, 0, 0))
    torus((0, y + 0.18, CZ), 3.05, 0.016, emission(f'ringb{i}', col, 1.3 * fade), rot=(math.pi / 2, 0, 0))
    # vinyl-groove dashes on alternating rings
    if i % 2 == 0:
        for k in range(24):
            a = k / 24 * math.tau
            cube((math.cos(a) * 3.55, y, CZ + math.sin(a) * 3.55), (0.06, 0.03, 0.22), emission(f'tick{i}_{k}', col, 1.8 * fade), rot=(0, -a, 0))
# far end: giant dark vinyl with glowing label
far = 1.0 + 11 * 1.55
cyl((0, far, CZ), 3.2, 0.1, mat('farvinyl', (0.015, 0.012, 0.02), 0.25, 0.2, coat=0.8), rot=(math.pi / 2, 0, 0), verts=96)
for r in (2.9, 2.5, 2.1, 1.7):
    torus((0, far - 0.06, CZ), r, 0.008, emission(f'groove{r}', (0.6, 0.3, 0.9), 1.2), rot=(math.pi / 2, 0, 0))
cyl((0, far - 0.08, CZ), 0.95, 0.02, emission('label', (1.0, 0.2, 0.6), 1.4), rot=(math.pi / 2, 0, 0), verts=64)
cyl((0, far - 0.1, CZ), 0.12, 0.02, mat('hole', (0, 0, 0), 0.5), rot=(math.pi / 2, 0, 0))

# glossy reflective floor with LED grid lines
floor = mat('floor', (0.01, 0.008, 0.015), 0.06, 0.3, coat=1.0)
bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 10, 0)); put(bpy.context.object, floor)
for i in range(-6, 7):
    cube((i * 1.1, 10, 0.005), (0.012, 22, 0.004), emission(f'gx{i}', (0.9, 0.15, 0.7), 0.7))
for j in range(0, 18):
    cube((0, j * 1.3 - 2, 0.005), (8, 0.012, 0.004), emission(f'gy{j}', (0.2, 0.6, 1.0), 0.5))

# laser fans rising from behind the speaker stacks, outward only (centre stays clean)
for side in (-1, 1):
    for k in range(4):
        t = 0.12 + k * 0.16
        L = 12
        sx, sz = side * 4.3, 2.7
        cyl((sx + side * math.sin(t) * L / 2, 1.2, sz + math.cos(t) * L / 2), 0.01, L,
            emission(f'laser{side}{k}', (0.15, 1.0, 0.55) if k % 2 else (1.0, 0.1, 0.6), 2.2), rot=(0, side * t, 0), verts=8)

# speaker stacks silhouettes at the sides
cab = mat('cab', (0.03, 0.03, 0.035), 0.35, 0.3)
cone_m = mat('cone', (0.01, 0.01, 0.012), 0.6)
for side in (-1, 1):
    for z in (0.65, 1.95):
        cube((side * 4.3, 0.6, z), (1.2, 1.0, 1.25), cab, bevel=0.04)
        cyl((side * 4.3, 0.08, z), 0.45, 0.06, cone_m, rot=(math.pi / 2, 0, 0))
        torus((side * 4.3, 0.06, z), 0.47, 0.02, emission(f'spk{side}{z}', (1.0, 0.2, 0.6) if side < 0 else (0.2, 0.7, 1.0), 2), rot=(math.pi / 2, 0, 0))

area((0, -6, 5), (math.radians(60), 0, 0), 5, (1, 0.8, 0.9), 60)
world = scene.world.node_tree.nodes['Background']; world.inputs['Color'].default_value = (0.01, 0.004, 0.015, 1)
camera((0, -7.6, 2.6), (0, 4, 3.1), lens=26)
scene.render.filepath = out
bpy.ops.render.render(write_still=True)
