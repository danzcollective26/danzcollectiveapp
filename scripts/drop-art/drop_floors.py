# DROP DEFENSE boards for the other two nights, rendered top-down in Blender at 960x1350
# (the 640x900 board at 1.5x). The paths here must match MAPS in src/arcade/drop/engine.ts.
# Usage: python3 scripts/drop-art/drop_floors.py <out_dir> [samples] [terraza,club,nave]
import sys, os, math, random
sys.argv = [sys.argv[0]] + sys.argv[1:]
OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/drop-floors'
SAMPLES = int(sys.argv[2]) if len(sys.argv) > 2 else 64
ONLY = sys.argv[3] if len(sys.argv) > 3 else None
import bpy
from mathutils import Vector

# Reuse the material and primitive helpers of the sprite script without running it.
_here = os.path.dirname(os.path.abspath(__file__))
_src = open(os.path.join(_here, 'drop_art.py')).read().split('# ---------------------------------------------------------------- palette')[0]
_g = {'__name__': 'drop_art_helpers', 'sys': sys}
_saved = sys.argv; sys.argv = [sys.argv[0], OUT, str(SAMPLES)]
exec(_src, _g)
sys.argv = _saved
reset, mat, sphere, cyl, cube, torus, tube, limb = (_g[k] for k in ('reset', 'mat', 'sphere', 'cyl', 'cube', 'torus', 'tube', 'limb'))

# Lanes and pads come straight from the engine (rounded corners included), so floors never drift.
import json, subprocess
_maps = json.loads(subprocess.check_output(['node', os.path.join(_here, 'export-maps.ts')], text=True))
TERRAZA, CLUB, NAVE = _maps['terraza']['lanes'], _maps['club']['lanes'], _maps['nave']['lanes']
PADS = {k: [tuple(p) for p in v['pads']] for k, v in _maps.items()}


def W(x, y, z=0.0):
    """Board pixels (640x900, y down) to Blender metres (x right, y up)."""
    return Vector((x / 100 - 3.2, 4.5 - y / 100, z))


def camera():
    s = bpy.context.scene
    s.render.resolution_x, s.render.resolution_y = 960, 1350
    s.render.film_transparent = False
    cam = bpy.data.cameras.new('cam'); cam.type = 'ORTHO'; cam.ortho_scale = 9.0
    co = bpy.data.objects.new('cam', cam); s.collection.objects.link(co); s.camera = co
    co.location = (0, 0, 30); co.rotation_euler = (0, 0, 0)


def lamp(name, loc, energy, color, size=3.0, kind='AREA'):
    L = bpy.data.lights.new(name, kind); L.energy = energy; L.color = color
    if kind == 'AREA': L.size = size
    if kind == 'POINT': L.shadow_soft_size = size
    o = bpy.data.objects.new(name, L); bpy.context.scene.collection.objects.link(o); o.location = loc
    return o


def path_strip(lanes, width, m, z, name):
    """Flat strip following each lane, with round joints so corners stay clean."""
    # Segments stop short of each corner and a square fills the corner, so no faces overlap
    # (coplanar overlaps render as black patches in Cycles).
    corners = set()
    for lane in lanes:
        for a, b in zip(lane, lane[1:]):
            A, B = W(*a, z), W(*b, z); d = B - A; L = d.length
            if L < width: continue
            mid = (A + B) / 2
            along = L - width
            size = (along, width, 0.04) if abs(d.x) > abs(d.y) else (width, along, 0.04)
            cube(mid, size, m, bevel=0)
        for p in lane: corners.add(p)
    for p in corners: cube(W(*p, z), (width, width, 0.04), m, bevel=0)


def walk(lane, step, offset=0.0):
    """Points every `step` px along a lane (board px), with the unit tangent there."""
    seg = [(a, b, math.dist(a, b)) for a, b in zip(lane, lane[1:]) if math.dist(a, b) > 0.01]
    total = sum(L for _, _, L in seg); d = offset
    while d < total:
        rest = d
        for a, b, L in seg:
            if rest <= L:
                t = rest / L; yield (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t), ((b[0] - a[0]) / L, (b[1] - a[1]) / L); break
            rest -= L
        d += step


def ribbon(lanes, width, m, z, name, side=None):
    """Flat ribbon following each (rounded) lane: one clean mesh, mitred at the bends.
    side=-1/1 gives a thin strip on one edge only (borders, hazard lines)."""
    for k, lane in enumerate(lanes):
        pts = [p for i, p in enumerate(lane) if i == 0 or math.dist(p, lane[i - 1]) > 0.5]
        verts, faces = [], []
        for i, p in enumerate(pts):
            a = pts[max(0, i - 1)]; b = pts[min(len(pts) - 1, i + 1)]
            tx, ty = b[0] - a[0], b[1] - a[1]; L = math.hypot(tx, ty) or 1; tx, ty = tx / L, ty / L
            nx, ny = -ty, tx
            lo, hi = (-width / 2, width / 2) if side is None else ((width / 2 - 7, width / 2) if side > 0 else (-width / 2, -width / 2 + 7))
            for o in (lo, hi):
                v = W(p[0] + nx * o, p[1] + ny * o, z + k * 0.002); verts.append((v.x, v.y, v.z))
            if i: faces.append((2 * i - 2, 2 * i - 1, 2 * i + 1, 2 * i))
        me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
        o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); me.materials.append(m)


def noisy(name, c1, c2, scale=8.0, rough=0.6, detail=6.0, coat=0.0, emit=0.0):
    """Material with a noise texture between two colours: wood grain, carpet pile, asphalt."""
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    tex = nt.nodes.new('ShaderNodeTexNoise'); tex.inputs['Scale'].default_value = scale; tex.inputs['Detail'].default_value = detail
    ramp = nt.nodes.new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].color = (*c1, 1); ramp.color_ramp.elements[1].color = (*c2, 1)
    nt.links.new(tex.outputs['Fac'], ramp.inputs['Fac']); nt.links.new(ramp.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rough
    if coat: b.inputs['Coat Weight'].default_value = coat
    if emit: nt.links.new(ramp.outputs['Color'], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = emit
    return m


def ground(m):
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, 0)); g = bpy.context.object; g.scale = (6.6, 9.2, 1); g.data.materials.append(m)


def along(lane, step, offset, fn, straight=False, skip=None):
    for p, (tx, ty) in walk(lane, step, offset):
        if skip and skip(p): continue
        if straight and not straight_at(lane, p): continue
        fn(p, tx, ty, math.atan2(-ty, tx))


def straight_at(lane, p, r=22):
    """True when the lane runs straight within r px of p (no bend nearby)."""
    for a, b, c in zip(lane, lane[1:], lane[2:]):
        if math.dist(b, p) < r:
            u = (b[0] - a[0], b[1] - a[1]); v = (c[0] - b[0], c[1] - b[1])
            lu, lv = math.hypot(*u) or 1, math.hypot(*v) or 1
            if (u[0] * v[0] + u[1] * v[1]) / (lu * lv) < 0.999: return False
    return True


def on_lane(lane, p, tol=3):
    for a, b in zip(lane, lane[1:]):
        dx, dy = b[0] - a[0], b[1] - a[1]; L2 = dx * dx + dy * dy or 1
        t = max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2))
        if math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy) < tol: return True
    return False


def rope_line(lanes, step, off, post_m, rope_m, post_r=0.035, post_h=0.4, sag=0.08, lamp_m=None, lamp_every=0):
    """Posts on both edges of a walk with a sagging rope between them (stanchions, beach rope)."""
    for lane in lanes:
        for side in (-1, 1):
            prev = None; k = 0
            for p, (tx, ty) in walk(lane, step, step / 2):
                q = (p[0] - ty * off * side, p[1] + tx * off * side)
                top = W(q[0], q[1], post_h)
                cyl(W(q[0], q[1], post_h / 2), post_r, post_h, post_m, verts=16)
                sphere(top, post_r * 1.5, post_m, seg=12)
                if lamp_m and lamp_every and k % lamp_every == 0: sphere(top + Vector((0, 0, post_r * 2)), post_r * 1.6, lamp_m, seg=12)
                if prev is not None and (top - prev).length < step / 100 * 1.15 and straight_at(lane, p, step):
                    mid = (top + prev) / 2 - Vector((0, 0, sag))
                    tube([prev - Vector((0, 0, 0.03)), mid, top - Vector((0, 0, 0.03))], 0.014, rope_m, 'rope')
                prev = top; k += 1


def pad_spots(pads, m):
    for p in pads: cyl(W(*p, 0.07), 0.22, 0.02, m, verts=40, smooth=False)


def palm(x, y, s=1.0):
    trunk = mat('trunk', (0.4, 0.26, 0.14), 0.8); leaf = mat('leaf', (0.1, 0.55, 0.25), 0.6)
    top = W(x, y, 1.6 * s)
    limb(W(x, y, 0), top, 0.09 * s, trunk, r2=0.06 * s)
    for k in range(7):
        a = k / 7 * math.tau
        tip = top + Vector((math.cos(a) * 0.9 * s, math.sin(a) * 0.9 * s, -0.35 * s))
        tube([top, top + (tip - top) * 0.5 + Vector((0, 0, 0.2 * s)), tip], 0.11 * s, leaf, 'leaf').scale = (1, 1, 0.35)
    for k in range(3): sphere(top + Vector((math.cos(k * 2.1) * 0.14, math.sin(k * 2.1) * 0.14, -0.1)), 0.09 * s, mat('coco', (0.35, 0.2, 0.08), 0.6))


def terraza():
    reset(); camera()
    random.seed(4)
    sand = mat('sand', (0.07, 0.055, 0.045), 0.9)
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, 0)); g = bpy.context.object; g.scale = (6.6, 9.2, 1); g.data.materials.append(sand)
    # wooden deck under the inner area
    deck = mat('deck', (0.07, 0.04, 0.03), 0.55, coat=0.3); seam = mat('seam', (0.03, 0.02, 0.015), 0.7)
    cube(W(320, 455, 0.005), (6.0, 8.2, 0.01), deck, bevel=0)
    for k in range(28): cube(W(320, 50 + k * 30, 0.012), (6.0, 0.015, 0.005), seam, bevel=0)
    # Night boardwalk (art review P0): the walk is the one light, warm surface on the board,
    # edged with a pink neon rope like the other nights' emissive borders.
    # Boardwalk: real planks across the walk (three timber tones, small gaps), on dark joists,
    # with a rope rail on wooden posts and a warm lamp every few posts.
    joist = mat('joist', (0.035, 0.022, 0.014), 0.8)
    ribbon(TERRAZA, 64, joist, 0.02, 'joists')
    woods = [noisy('plank%d' % k, c1, c2, scale=40, rough=0.55) for k, (c1, c2) in enumerate([((0.62, 0.4, 0.2), (0.78, 0.55, 0.3)), ((0.55, 0.34, 0.17), (0.7, 0.47, 0.25)), ((0.7, 0.48, 0.26), (0.85, 0.63, 0.38))])]
    for lane in TERRAZA:
        along(lane, 12.5, 6, lambda p, tx, ty, a: cube(W(p[0], p[1], 0.045), (0.105, 0.6, 0.03), random.choice(woods), rot=(0, 0, a + random.uniform(-0.03, 0.03)), bevel=0.006))
    post = mat('post', (0.3, 0.19, 0.1), 0.7); rope = mat('rope', (0.85, 0.75, 0.55), 0.8)
    lantern = mat('lantern', (1.0, 0.7, 0.35), 0.3, emit=14, emit_color=(1.0, 0.68, 0.32))
    rope_line(TERRAZA, 70, 37, post, rope, post_r=0.04, post_h=0.35, sag=0.07, lamp_m=lantern, lamp_every=4)
    # pool in the top-left pocket and a small one by the VIP cabana
    water = mat('pool', (0.0, 0.45, 0.7), 0.05, emit=1.5, emit_color=(0.0, 0.55, 0.8))
    tile = mat('pooltile', (0.85, 0.9, 0.9), 0.3)
    cube(W(320, 165, 0.02), (3.1, 0.8, 0.06), tile, bevel=0.05); cube(W(320, 165, 0.05), (2.95, 0.66, 0.03), water, bevel=0.04)
    # VIP cabana at the end of the walk
    canvas = mat('canvas', (1.0, 0.95, 0.88), 0.7); stripe = mat('stripe', (1.0, 0.3, 0.45), 0.6)
    for k in range(4): cyl(W(320 + (k % 2 * 2 - 1) * 70, 470 + (k // 2 * 2 - 1) * 60, 0.6), 0.04, 1.2, mat('pole', (0.9, 0.9, 0.9), 0.3, 1.0))
    cube(W(320, 470, 1.22), (1.6, 1.4, 0.05), canvas, bevel=0.02)
    for k in range(4): cube(W(270 + k * 33, 470, 1.25), (0.16, 1.4, 0.02), stripe, bevel=0)
    # palms, loungers, beach balls and lanterns in the free corners
    for (x, y, s) in [(40, 30, 1.0), (620, 20, 0.9), (20, 870, 1.0), (625, 880, 0.9), (300, 860, 0.8), (620, 470, 0.7)]: palm(x, y, s)
    lounger = mat('lounger', (1.0, 1.0, 1.0), 0.4); towel = mat('towel', (1.0, 0.55, 0.1), 0.7)
    for x, y in [(120, 160), (520, 160)]:
        cube(W(x, y, 0.15), (0.5, 1.0, 0.1), lounger, bevel=0.03); cube(W(x, y + 10, 0.21), (0.42, 0.7, 0.02), towel, bevel=0.01)
    for k, (x, y) in enumerate([(300, 560), (630, 200), (15, 500)]):
        sphere(W(x, y, 0.18), 0.18, mat('ball%d' % k, [(1, 0.2, 0.3), (0.2, 0.6, 1), (1, 0.85, 0.1)][k], 0.3, coat=1))
    # string lights over the walk
    bulb_cols = [(1, 0.7, 0.3), (1, 0.4, 0.6), (0.4, 0.9, 1)]
    for row in [(30, 140, 610, 140), (30, 770, 610, 770)]:
        x0, y0, x1, y1 = row
        for k in range(14):
            t = k / 13; c = bulb_cols[k % 3]
            sphere(W(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 1.5 - math.sin(t * math.pi) * 0.3), 0.05, mat('bulb%d' % (k % 3), c, 0.3, emit=12, emit_color=c))
    pad_spots(PADS['terraza'], mat('padspot', (0.16, 0.08, 0.04), 0.7))
    # moonlit night: cool soft key, warm pools of light under the string lights
    lamp('moon', (-6, 8, 12), 0.35, (0.55, 0.65, 1.0), kind='SUN').data.angle = 0.3
    bpy.data.objects['moon'].rotation_euler = (0.5, -0.4, 0)
    lamp('fill', (0, 0, 10), 45, (0.5, 0.6, 1.0), size=10)
    for k, (x, y) in enumerate([(160, 140), (480, 140), (160, 770), (480, 770), (320, 455)]):
        lamp('warm%d' % k, W(x, y, 2.2), 70, (1.0, 0.72, 0.42), size=0.6, kind='POINT')
    bpy.context.scene.cycles.samples = SAMPLES
    bpy.context.scene.render.filepath = os.path.join(OUT, 'floor-terraza.png')
    bpy.ops.render.render(write_still=True); print('wrote terraza')


def nave():
    reset(); camera()
    random.seed(7)
    concrete = mat('concrete', (0.09, 0.095, 0.11), 0.85)
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, 0)); g = bpy.context.object; g.scale = (6.6, 9.2, 1); g.data.materials.append(concrete)
    seam = mat('slab', (0.04, 0.04, 0.05), 0.9)
    for k in range(1, 7): cube(W(k * 100 - 30, 450, 0.003), (0.02, 9.2, 0.004), seam, bevel=0)
    for k in range(1, 10): cube(W(320, k * 100 - 20, 0.003), (6.6, 0.02, 0.004), seam, bevel=0)
    # Painted warehouse lanes: worn asphalt, black-and-yellow hazard edges and yellow chevrons
    # that point the way. The two queues cut across in an X and share the zigzag to the VIP.
    asphalt = noisy('asphalt', (0.06, 0.06, 0.07), (0.13, 0.13, 0.15), scale=60, rough=0.85)
    ribbon(NAVE, 62, asphalt, 0.02, 'lane')
    yellow = mat('hz_y', (1.0, 0.7, 0.0), 0.55); black = mat('hz_k', (0.02, 0.02, 0.02), 0.6)
    paint = mat('paint', (1.0, 0.78, 0.1), 0.5, emit=0.6, emit_color=(1.0, 0.78, 0.1))
    for side in (-1, 1): ribbon(NAVE, 64, yellow, 0.03, 'hazard', side=side)
    for li, lane in enumerate(NAVE):
        shared = (lambda p: on_lane(NAVE[0], p)) if li else None
        for side in (-1, 1):
            def dash(p, tx, ty, a, side=side):
                q = (p[0] - ty * 28.5 * side, p[1] + tx * 28.5 * side)
                cube(W(q[0], q[1], 0.045), (0.07, 0.075, 0.012), black, rot=(0, 0, a + 0.6), bevel=0)
            along(lane, 16, 8, dash, straight=True, skip=shared)
        def chevron(p, tx, ty, a):
            for sgn in (-1, 1):
                q = (p[0] - tx * 6 + (-ty) * 9 * sgn, p[1] - ty * 6 + tx * 9 * sgn)
                cube(W(q[0], q[1], 0.05), (0.2, 0.05, 0.01), paint, rot=(0, 0, a + sgn * 0.7), bevel=0)
        along(lane, 130, 60, chevron, skip=(lambda p: on_lane(NAVE[0], p)) if lane is not NAVE[0] else None)
    # oil stains and tyre marks on the concrete
    oil = mat('oil', (0.035, 0.035, 0.04), 0.5)
    for x, y in [(610, 380), (30, 330), (470, 880), (40, 420), (600, 760), (330, 110)]:
        cyl(W(x, y, 0.006), random.uniform(0.15, 0.3), 0.004, oil, verts=32)
    # two roller doors at the top, crates and speaker stacks
    door = mat('door', (0.3, 0.32, 0.36), 0.4, 0.8)
    for x in (40, 600):
        cube(W(x, 40, 0.5), (1.4, 0.3, 1.0), door, bevel=0.02)
        for k in range(6): cube(W(x, 40, 0.15 + k * 0.15), (1.42, 0.32, 0.02), seam, bevel=0)
    crate = mat('crate', (0.35, 0.25, 0.12), 0.7); crate2 = mat('crate2', (0.1, 0.35, 0.45), 0.5, 0.4)
    for (x, y, m, h) in [(30, 880, crate, 0.6), (85, 885, crate2, 0.45), (615, 470, crate, 0.5), (615, 530, crate2, 0.7), (25, 560, crate, 0.4), (610, 880, crate2, 0.6), (560, 880, crate, 0.4)]:
        cube(W(x, y, h / 2), (0.5, 0.5, h), m, rot=(0, 0, random.uniform(-0.3, 0.3)), bevel=0.03)
    box = mat('stack', (0.03, 0.03, 0.035), 0.5); cone = mat('stackcone', (0.12, 0.12, 0.13), 0.4, 0.5)
    for x, y in [(30, 230), (610, 230)]:
        cube(W(x, y, 0.5), (0.8, 0.55, 1.0), box, bevel=0.03)
        cyl(W(x, y, 1.02), 0.22, 0.04, cone)
    # No laser beams: at phone size they read as part of the path (expert review).
    pad_spots(PADS['nave'], mat('padspot', (0.06, 0.065, 0.08), 0.8))
    lamp('top', (0, 0, 12), 550, (0.65, 0.75, 1.0), size=9)
    lamp('pinkL', (-3, -1, 3), 500, (1.0, 0.2, 0.7), size=2)
    lamp('cyanR', (3, 2, 3), 500, (0.2, 0.8, 1.0), size=2)
    bpy.context.scene.cycles.samples = SAMPLES
    bpy.context.scene.render.filepath = os.path.join(OUT, 'floor-nave.png')
    bpy.ops.render.render(write_still=True); print('wrote nave')




def club():
    """EL CLUB, re-rendered in the shared style (art review P0): dark floor, the red carpet as the
    path with glowing gold stanchion edges, a readable DJ booth and bar, no props that look like holes."""
    reset(); camera()
    random.seed(3)
    floor = mat('clubfloor', (0.03, 0.025, 0.04), 0.5, coat=0.2)
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, 0)); g = bpy.context.object; g.scale = (6.6, 9.2, 1); g.data.materials.append(floor)
    seam = mat('clubseam', (0.015, 0.012, 0.02), 0.8)
    for k in range(1, 9): cube(W(k * 80 - 20, 450, 0.003), (0.012, 9.2, 0.004), seam, bevel=0)
    for k in range(1, 12): cube(W(320, k * 80 - 10, 0.003), (6.6, 0.012, 0.004), seam, bevel=0)
    # Dance floor: dim LED tiles in club colours under everything.
    for gx in range(8):
        for gy in range(12):
            if random.random() < 0.3:
                c = random.choice([(1.0, 0.2, 0.6), (0.2, 0.8, 1.0), (0.6, 0.3, 1.0)])
                dark = tuple(v * 0.08 for v in c)
                cube(W(gx * 80 + 20, gy * 80 + 30, 0.004), (0.72, 0.72, 0.004), mat('led%d%d' % (gx, gy), dark, 0.35, emit=random.choice([0.08, 0.15]), emit_color=c), bevel=0)
    # Red carpet with real pile, a brass trim on both edges and stanchions with velvet rope.
    carpet = noisy('carpet', (0.42, 0.015, 0.06), (0.66, 0.05, 0.12), scale=90, rough=0.9, detail=8)
    ribbon(CLUB, 54, carpet, 0.03, 'carpet')
    brass = mat('brass', (0.95, 0.66, 0.25), 0.25, 1.0)
    for side in (-1, 1): ribbon(CLUB, 62, brass, 0.032, 'trim', side=side)
    post = mat('post', (0.95, 0.66, 0.25), 0.15, 1.0); velvet = mat('velvet', (0.5, 0.0, 0.08), 0.6)
    rope_line(CLUB, 80, 40, post, velvet, post_r=0.03, post_h=0.45, sag=0.1)
    # DJ booth top right: deck with two glowing platters and a mixer
    booth = mat('booth', (0.06, 0.06, 0.08), 0.4, 0.3); plat = mat('platter', (0.02, 0.02, 0.02), 0.2)
    ring = mat('platring', (0.2, 0.9, 1.0), 0.3, emit=6, emit_color=(0.2, 0.9, 1.0))
    cube(W(530, 70, 0.45), (1.9, 0.8, 0.9), booth, bevel=0.04)
    for x in (480, 580):
        cyl(W(x, 70, 0.92), 0.26, 0.03, plat, verts=48); torus(W(x, 70, 0.94), 0.26, 0.02, ring)
    cube(W(530, 70, 0.93), (0.3, 0.5, 0.04), mat('mixer', (0.3, 0.3, 0.33), 0.3, 0.8), bevel=0.01)
    # bar along the right wall with bottles that catch the light
    bar = mat('bar', (0.12, 0.05, 0.08), 0.3, coat=0.8)
    cube(W(625, 360, 0.5), (0.4, 2.6, 1.0), bar, bevel=0.03)
    for k in range(9):
        c = [(1, 0.3, 0.6), (0.3, 0.9, 1), (0.85, 1, 0.4)][k % 3]
        cyl(W(625, 250 + k * 27, 1.1), 0.04, 0.2, mat('bottle%d' % (k % 3), c, 0.1, emit=2, emit_color=c))
    # VIP lounge bottom right, lime velvet rope
    sofa = mat('sofa', (0.08, 0.02, 0.1), 0.6); lime = mat('vipline', (0.85, 1.0, 0.4), 0.3, emit=4, emit_color=(0.85, 1.0, 0.4))
    cube(W(560, 885, 0.2), (1.4, 0.3, 0.4), sofa, bevel=0.06)
    cube(W(470, 860, 0.02), (0.05, 1.0, 0.03), lime, bevel=0)
    # warm candle glows on the floor (flat, so nothing reads as a hole or an enemy)
    for k, (x, y) in enumerate([(40, 400), (40, 620), (600, 180), (300, 420), (40, 230)]):
        lamp('candle%d' % k, W(x, y, 0.6), 18, (1.0, 0.6, 0.3), size=0.2, kind='POINT')
    # entrance door top left
    cube(W(90, 8, 0.5), (1.0, 0.16, 1.0), mat('clubdoor', (0.3, 0.05, 0.1), 0.4), bevel=0.02)
    pad_spots(PADS['club'], mat('padspot', (0.07, 0.06, 0.09), 0.7))
    lamp('top', (0, 0, 12), 160, (0.8, 0.75, 1.0), size=9)
    lamp('pinkL', (-3, -2, 3), 230, (1.0, 0.2, 0.65), size=2)
    lamp('cyanR', (3, 3, 3), 200, (0.2, 0.8, 1.0), size=2)
    bpy.context.scene.cycles.samples = SAMPLES
    bpy.context.scene.render.filepath = os.path.join(OUT, 'floor-club.png')
    bpy.ops.render.render(write_still=True); print('wrote club')


for name, fn in dict(terraza=terraza, club=club, nave=nave).items():
    if ONLY and name not in ONLY.split(','): continue
    fn()
