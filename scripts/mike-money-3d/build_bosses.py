"""
MIKE&MONEY · 3D toon bosses.

Builds the two city bosses with the same toon shading, outline and 3/4 camera as the cast
(build_sprites.py) and renders them into public/arcade/mike-money/bosses-3d-v1.webp:

  tapon      El Tapón de la M-30: a yellow car with a zombi at the wheel (4 frames: wheels and bounce)
  tapon-rojo the same car while it charges (red, angry headlights)
  dragon     El Dragón de papel: the paper dragon's head, side view, jaw opening (4 frames)
  seg-a/b    the dragon's body segments, gold and red, with little walking legs (4 frames)

A cell is 160 x 128 sprite units with the ground point at (80, 100); 74 units per metre.
Run:  python3 scripts/mike-money-3d/build_bosses.py [--samples 32]
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector
import build_sprites as B
from build_sprites import part, pivot, new_root, curve, toon

B.CELL_W, B.CELL_H, B.FOOT_X, B.FOOT_Y = 160, 128, 80, 100
OUT = B.arg('--out', '/tmp/mm3d/bosses')
FRAMES = 4
M = 1 / 74  # metres per sprite unit


def text(body, loc, size, color, parent, rot=(math.pi / 2, 0, 0)):
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = body; cu.size = size; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'
    cu.extrude = 0.002
    o = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(o)
    o.parent = parent; o.location = loc; o.rotation_euler = rot
    o.data.materials.append(toon(color))
    return o


def build_tapon(red):
    root = new_root('tapon')
    body_c = ('#e8452b', '#8a1a10', '#ff9a7a') if red else ('#f2c230', '#9a6a10', '#fff0a0')
    car = pivot('car', (0, 0, 0), root)
    # Chassis: a chunky rounded box, cabin on top, bumpers.
    part('cube', (0, 0, 0.36), (0.78, 0.4, 0.2), body_c, car, bevel=0.12, subdiv=2, outline=0.022)
    part('cube', (-0.08, 0, 0.66), (0.42, 0.34, 0.16), body_c, car, bevel=0.1, subdiv=2, outline=0.02)
    glass = ('#9fd6ff', '#5a8ab8', '#e6f6ff')
    part('cube', (0.33, 0, 0.66), (0.02, 0.3, 0.12), glass, car, rot=(0, -0.35, 0), bevel=0.02, subdiv=1, outline=0.01)
    for side in (-1, 1):
        part('cube', (-0.08, side * 0.345, 0.67), (0.34, 0.01, 0.11), glass, car, bevel=0.02, subdiv=1, outline=0.008)
    part('cube', (0.8, 0, 0.27), (0.05, 0.42, 0.07), '#c9c2b2', car, bevel=0.03, subdiv=1, outline=0.014)
    part('cube', (-0.8, 0, 0.27), (0.05, 0.42, 0.07), '#c9c2b2', car, bevel=0.03, subdiv=1, outline=0.014)
    # Plate with M-30 on the front bumper, and a taxi-style roof sign for silliness.
    part('cube', (0.86, 0, 0.27), (0.01, 0.15, 0.045), '#f3efe4', car, subdiv=0, outline=0.006)
    text('M-30', (0.875, 0, 0.27), 0.07, '#1b2a6b', car, rot=(math.pi / 2, 0, math.pi / 2))
    part('cyl', (-0.02, 0, 0.83), (0.15, 0.15, 0.02), '#2b2733', car, subdiv=0, outline=0.01)  # open sunroof
    # Headlights: angry slits while charging, round and goofy otherwise.
    for side in (-1, 1):
        hl = part('sphere', (0.78, side * 0.26, 0.4), (0.04, 0.09, 0.07), ('#fff3b0', '#ffd23f', '#ffffff'), car, subdiv=1, outline=0.012)
        if red:
            part('cube', (0.82, side * 0.26, 0.47), (0.02, 0.11, 0.02), '#1a1220', car, rot=(side * -0.35, 0, 0), subdiv=0, outline=0)
    # Grille grin.
    curve([(0.83, -0.16, 0.32), (0.86, 0, 0.29), (0.83, 0.16, 0.32)], 0.012, '#1a1220', car)
    # The zombi driver pops out of the sunroof, honking at everyone.
    drv = pivot('driver', (-0.02, 0, 0.95), car)
    part('cyl', (0, 0, -0.1), (0.1, 0.1, 0.06), '#7b4fd0', drv, subdiv=0, outline=0.012)
    arm = pivot('arm', (0.02, -0.12, -0.08), drv)
    part('cyl', (0, 0, 0.1), (0.035, 0.035, 0.1), B.ZOMBI_SKIN[0], arm, subdiv=0, outline=0.01)
    part('sphere', (0, 0, 0.21), (0.05, 0.05, 0.05), B.ZOMBI_SKIN[0], arm, subdiv=1, outline=0.01)
    part('sphere', (0, 0, 0), (0.13, 0.12, 0.12), B.ZOMBI_SKIN, drv, outline=0.012)
    part('sphere', (0.1, -0.04, 0.02), (0.03, 0.035, 0.04), '#ffffff', drv, subdiv=1, outline=0.006)
    part('sphere', (0.1, 0.05, 0.01), (0.025, 0.028, 0.03), '#ffffff', drv, subdiv=1, outline=0.006)
    part('sphere', (0.125, -0.035, 0.02), (0.012, 0.014, 0.014), '#1a1014', drv, subdiv=0, outline=0)
    part('sphere', (0.12, 0.055, 0.01), (0.01, 0.012, 0.012), '#1a1014', drv, subdiv=0, outline=0)
    part('sphere', (-0.02, 0, 0.07), (0.11, 0.115, 0.07), '#4a3a2a', drv, outline=0.01)
    # Wheels with a hub mark so their spin reads.
    wheels = []
    for x in (-0.5, 0.5):
        for side in (-1, 1):
            w = pivot('wheel', (x, side * 0.4, 0.17), car)
            part('cyl', (0, 0, 0), (0.17, 0.17, 0.07), '#1a1416', w, rot=(math.pi / 2, 0, 0), subdiv=1, outline=0.014, vertices=24)
            part('cyl', (0, side * 0.04, 0), (0.08, 0.08, 0.04), '#c9c2b2', w, rot=(math.pi / 2, 0, 0), subdiv=0, outline=0.008)
            part('cube', (0.04, side * 0.075, 0), (0.035, 0.01, 0.012), '#1a1416', w, subdiv=0, outline=0)
            wheels.append(w)
    # Exhaust puff ball behind (cartoon smoke, not dirty).
    part('sphere', (-0.95, 0.2, 0.25), (0.08, 0.08, 0.08), ('#e6e0ec', '#a8a2b0', '#ffffff'), car, outline=0.01)
    root.scale = (1.0, 1.0, 1.0)
    root.rotation_euler = (0, 0, math.radians(-24))
    def pose(f):
        for w in wheels: w.rotation_euler = (0, f / FRAMES * math.tau, 0)
        car.location.z = 0.025 * abs(math.sin(f / FRAMES * math.tau))
        car.rotation_euler = (0, 0.03 * math.sin(f / FRAMES * math.tau), 0)
        arm.rotation_euler = (0.5 + 0.35 * math.sin(f / FRAMES * math.tau), 0, 0)
    return pose


def build_dragon_head():
    root = new_root('dragon')
    head = pivot('head', (0, 0, 0.55), root)
    red = ('#e8362b', '#8a1a14', '#ff8a6a'); gold = ('#ffd23f', '#b8860b', '#fff3b0')
    part('sphere', (0, 0, 0), (0.42, 0.32, 0.3), red, head, outline=0.022)
    part('sphere', (0.36, 0, -0.02), (0.24, 0.22, 0.16), gold, head, outline=0.018)  # snout
    for side in (-1, 1):
        part('sphere', (0.56, side * 0.07, 0.05), (0.03, 0.03, 0.03), '#1a1220', head, subdiv=1, outline=0)  # nostrils
    # Big droopy googly eye and a heavy brow.
    for side in (-1, 1):
        part('sphere', (0.14, side * 0.2, 0.17), (0.1, 0.08, 0.1), '#ffffff', head, outline=0.012)
        part('sphere', (0.2, side * 0.25, 0.15), (0.04, 0.03, 0.045), '#1a1220', head, subdiv=1, outline=0)
        part('sphere', (0.13, side * 0.21, 0.25), (0.11, 0.075, 0.05), red, head, rot=(0, 0.2, 0), outline=0.01)  # droopy lid
    # Mane of gold paper spikes along the top and back.
    for i in range(6):
        a = i / 5
        part('cone', (0.05 - a * 0.5, 0, 0.26 - a * 0.05), (0.07, 0.05, 0.14), gold, head, rot=(0, -0.5 - a * 0.6, 0), subdiv=1, outline=0.012)
    # Antler horns.
    for side in (-1, 1):
        curve([(-0.05, side * 0.12, 0.25), (-0.2, side * 0.2, 0.5), (-0.4, side * 0.22, 0.58)], 0.025, gold[0], head)
        curve([(-0.2, side * 0.2, 0.5), (-0.14, side * 0.26, 0.64)], 0.018, gold[0], head)
    # Whiskers.
    whisk = []
    for side in (-1, 1):
        whisk.append(curve([(0.5, side * 0.15, -0.02), (0.75, side * 0.35, 0.02), (0.9, side * 0.42, -0.12)], 0.014, gold[0], head))
    # Lower jaw on a hinge, with paper teeth.
    jaw = pivot('jaw', (0.05, 0, -0.12), head)
    part('sphere', (0.28, 0, -0.06), (0.32, 0.24, 0.09), red, jaw, outline=0.018)
    for i in range(4):
        part('cone', (0.18 + i * 0.1, 0, 0.03), (0.03, 0.2, 0.05), '#ffffff', jaw, subdiv=0, outline=0.006, tip=0)
    part('sphere', (0.3, 0, 0.0), (0.24, 0.18, 0.03), '#5a0f14', jaw, subdiv=1, outline=0)  # mouth inside
    root.rotation_euler = (0, 0, 0)
    def pose(f):
        t = f / FRAMES * math.tau
        jaw.rotation_euler = (0, 0.18 + 0.28 * (0.5 - 0.5 * math.cos(t)), 0)
        head.rotation_euler = (0.05 * math.sin(t), -0.04 * math.sin(t), 0)
    return pose


def build_segment(odd):
    root = new_root('seg')
    seg = pivot('seg', (0, 0, 0.36), root)
    main = ('#e8362b', '#8a1a14', '#ff8a6a') if odd else ('#ffd23f', '#b8860b', '#fff3b0')
    band = ('#ffd23f', '#b8860b', '#fff3b0') if odd else ('#e8362b', '#8a1a14', '#ff8a6a')
    part('sphere', (0, 0, 0), (0.3, 0.28, 0.24), main, seg, outline=0.02)
    part('torus', (0, 0, 0), (0.22, 0.26, 0.26), band, seg, rot=(0, math.pi / 2, 0), minor=0.1, subdiv=1, outline=0.012)
    for i in range(3):
        part('cone', (-0.12 + i * 0.12, 0, 0.22), (0.05, 0.035, 0.09), ('#ffd23f', '#b8860b', '#fff3b0'), seg, rot=(0, -0.4, 0), subdiv=1, outline=0.01)
    legs = []
    for x in (-0.12, 0.12):
        for side in (-1, 1):
            lg = pivot('leg', (x, side * 0.14, 0.18), root)
            part('cyl', (0, 0, -0.08), (0.035, 0.035, 0.08), '#2b2733', lg, subdiv=0, outline=0.01)
            part('sphere', (0.03, 0, -0.17), (0.06, 0.045, 0.03), '#f1ede4', lg, subdiv=1, outline=0.01)
            legs.append((lg, (1 if x > 0 else -1) * side))
    root.rotation_euler = (0, 0, math.radians(-24))
    def pose(f):
        t = f / FRAMES * math.tau
        for lg, ph in legs: lg.rotation_euler = (0, 0.55 * math.sin(t) * ph, 0)
        seg.location.z = 0.36 + 0.02 * abs(math.cos(t))
    return pose


SET = [('tapon', lambda: build_tapon(False)), ('tapon-rojo', lambda: build_tapon(True)),
       ('dragon', build_dragon_head), ('seg-a', lambda: build_segment(False)), ('seg-b', lambda: build_segment(True))]

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for name, build in SET:
        if B.ONLY and name not in B.ONLY: continue
        sc = B.setup_scene()
        pose = build()
        for f in range(FRAMES):
            pose(f)
            sc.render.filepath = os.path.join(OUT, f'{name}-{f}.png')
            bpy.ops.render.render(write_still=True)
        print('rendered', name, flush=True)
