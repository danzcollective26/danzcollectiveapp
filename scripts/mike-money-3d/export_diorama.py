"""
MIKE&MONEY · MM50: every model of the game as light real-time geometry for the 3D diorama (src/arcade/mike/stage3d.ts).

It runs the same builders that made the sprites (build_props, build_sprites, build_bosses) with a low-poly `part`,
adds the models that only existed as flat drawings (the hero, the Great Wall, a pigeon, the briefcase...), bakes
ambient occlusion into the vertex colours and writes one compressed file:

  public/arcade/mike-money/diorama-v3.bin   zlib( u32 header length | JSON header | vertex and index data )

Vertex (20 bytes): int16 x,y,z,bone · int8 normal xyz + outline flag · uint8 r,g,b,kind · int8 smooth normal xyz, 0
kind: 0 painted, 128 takes the instance's own colour (shirts), 215 glows a little (the bills in Mike's hand), 255 glows.
Characters carry `clips`: per frame one 3x4 matrix per bone, so the game bends them on the GPU and can turn them freely.
Units are game units, y is up and every model looks towards +z (towards the camera).

The hero is modelled here from scratch after the approved look; the owner's .blend is neither read nor shipped.

"""
import json, math, os, struct, sys, zlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
import build_sprites as B
import hero

HERE = os.path.dirname(os.path.abspath(__file__))
GLOWS = {'#fff3b0', '#ffe7a8', '#fff1c0', '#ff4a3d', '#ffb13d', '#ff3fa1', '#3fe0fe', '#ff4a3e'}
PANES = {'#2a2238'}


# ── A low-poly version of part() and friends. The builders look these names up when they run. ──
def paint(base, *_):
    key = f'c{base}'
    m = bpy.data.materials.get(key)
    if not m: m = bpy.data.materials.new(key); m['hex'] = base
    return m


def low_part(prim, loc, size, mat, parent=None, rot=(0, 0, 0), subdiv=2, outline=0.018, smooth=True, **kw):
    root_k = B.ROOT.scale[0] if parent in (None, B.ROOT) else 1
    big = max(size) * root_k * 74                    # radius in game units
    if prim == 'sphere':
        s, r = (14, 9) if big > 8 else (10, 7) if big > 3 else (7, 5)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=s, ring_count=r, radius=1)
    elif prim == 'cube': bpy.ops.mesh.primitive_cube_add(size=2)
    elif prim == 'cyl':
        v = kw.get('vertices', 16)
        bpy.ops.mesh.primitive_cylinder_add(vertices=v if v < 8 else min(v, 20 if big > 14 else 12 if big > 4 else 8), radius=1, depth=2)
    elif prim == 'cone': bpy.ops.mesh.primitive_cone_add(vertices=10 if big > 4 else 7, radius1=1, radius2=kw.get('tip', 0), depth=2)
    else: bpy.ops.mesh.primitive_torus_add(major_radius=1, minor_radius=kw.get('minor', 0.25), major_segments=20 if big > 10 else 14, minor_segments=6)
    o = bpy.context.active_object
    o.data.transform(Matrix.Diagonal(Vector(size).to_4d()))
    soft = prim == 'cube' and kw.get('bevel', 0) and subdiv
    if prim == 'cube' and kw.get('bevel', 0):
        b = o.modifiers.new('bevel', 'BEVEL'); b.width = kw['bevel']; b.segments = 2 if soft else 1
        if soft: b.width *= 1.5
    o.rotation_euler = rot; o.location = loc; o.parent = parent or B.ROOT
    o.data.materials.append(paint(*mat) if isinstance(mat, tuple) else paint(mat))
    round_ = prim in ('sphere', 'torus') or soft or (prim in ('cyl', 'cone') and kw.get('vertices', 16) >= 8)
    for p in o.data.polygons: p.use_smooth = bool(round_) and not (prim in ('cyl', 'cone') and len(p.vertices) > 4)
    if prim in ('cyl', 'cone'): 
        m = o.modifiers.new('split', 'EDGE_SPLIT'); m.split_angle = math.radians(50); m.use_edge_sharp = False
    o['edge'] = 1 if outline and outline * root_k * 74 >= 0.55 else 0
    if kw.get('tag'): o['tag'] = kw['tag']
    return o


def low_curve(points, radius, mat, parent=None, outline=0.0):
    cu = bpy.data.curves.new('c', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = radius; cu.bevel_resolution = 1; cu.resolution_u = 1
    sp = cu.splines.new('POLY'); sp.points.add(len(points) - 1)
    for p, c in zip(sp.points, points): p.co = (*c, 1)
    o = bpy.data.objects.new('c', cu); bpy.context.scene.collection.objects.link(o); o.parent = parent or B.ROOT
    o.data.materials.append(paint(mat)); return o


B.part, B.curve, B.toon = low_part, low_curve, paint
import build_bosses as BB
import build_props as BP
_text = BB.text
def flat_text(body, *a, **k):
    o = _text(body, *a, **k); o.data.extrude = 0; o.data.resolution_u = 2; return o
BP.text = BB.text = flat_text
part, pivot, P = low_part, B.pivot, BP.P
WHITE = '#fbf7ee'


# ── The hero ──
def build_mike():
    """Mike, three heads tall: short curly brown hair, short beard, big shades with a gold rim, purple tee, gold chain,
    watch and bum bag, black jeans and red trainers. Purple and gold belong to him alone."""
    B.new_root('mike')
    skin, hair, tee, jean, gold = '#e8ad88', '#3a2216', '#7a35e8', '#25232f', '#ffc928'
    hips = pivot('hips', (0, 0, 0.42)); legs = []; arms = []
    part('sphere', (0, 0, 0.02), (0.115, 0.15, 0.1), jean, hips)
    for s in (-1, 1):
        th = pivot('thigh', (0, s * 0.082, 0), hips); part('cyl', (0, 0, -0.09), (0.078, 0.076, 0.105), jean, th)
        sh = pivot('shin', (0, 0, -0.19), th); part('cyl', (0, 0, -0.07), (0.066, 0.066, 0.09), jean, sh)
        part('cyl', (0, 0, -0.135), (0.072, 0.07, 0.018), '#3a3850', sh, outline=0)                         # turned-up hem
        part('cube', (0.045, 0, -0.185), (0.125, 0.074, 0.05), '#f0283c', sh, bevel=0.035)
        part('cube', (0.045, 0, -0.218), (0.132, 0.08, 0.02), WHITE, sh, bevel=0.012)
        part('cube', (0.12, 0, -0.165), (0.03, 0.045, 0.018), WHITE, sh, bevel=0.01, outline=0)
        legs.append((th, sh))
    body = pivot('body', (0, 0, 0.04), hips)
    part('cube', (0, 0, 0.17), (0.135, 0.18, 0.175), tee, body, bevel=0.08)
    part('cube', (0.0, 0, 0.012), (0.14, 0.178, 0.022), tee, body, bevel=0.015)
    part('torus', (0.02, 0, 0.3), (0.1, 0.115, 0.05), gold, body, rot=(0, 0.62, 0), minor=0.17)              # chain
    part('cyl', (0.142, 0, 0.2), (0.042, 0.042, 0.012), gold, body, rot=(0, math.pi / 2, 0))                # medal
    part('cube', (0.156, 0, 0.2), (0.004, 0.009, 0.024), '#7a5200', body, outline=0)
    # Gold bum bag on a black strap.
    part('torus', (0, 0, 0.03), (0.142, 0.182, 0.06), '#17141c', body, minor=0.16, rot=(0.12, 0, 0), outline=0)
    part('cube', (0.155, 0.03, 0.025), (0.055, 0.105, 0.052), gold, body, bevel=0.03, rot=(0.12, 0, 0))
    part('cube', (0.212, 0.03, 0.04), (0.005, 0.075, 0.008), '#7a5200', body, outline=0, rot=(0.12, 0, 0))
    for s in (-1, 1):
        up = pivot('upper', (0, s * 0.195, 0.285), body)
        part('sphere', (0, 0, -0.01), (0.083, 0.08, 0.085), tee, up); part('cyl', (0, s * 0.006, -0.065), (0.072, 0.07, 0.05), tee, up)
        part('cyl', (0, s * 0.006, -0.115), (0.05, 0.05, 0.05), skin, up)
        fo = pivot('fore', (0, s * 0.008, -0.155), up)
        part('cyl', (0, 0, -0.055), (0.047, 0.047, 0.07), skin, fo); part('sphere', (0.004, 0, -0.145), (0.062, 0.056, 0.064), skin, fo)
        if s > 0: part('torus', (0, 0, -0.095), (0.055, 0.055, 0.07), gold, fo, minor=0.3)                    # watch
        else:
            # A fan of bills in the throwing hand.
            for i in (-1, 0, 1): part('cube', (0.05, 0.006 * i, -0.205), (0.05, 0.006, 0.075), '#5fd47a', fo, rot=(0, 0.35 + i * 0.32, 0), outline=0.012 if i == 0 else 0)
        arms.append((up, fo))
    head = pivot('head', (0, 0, 0.36), body)
    part('cyl', (0, 0, 0.0), (0.062, 0.062, 0.05), skin, head, outline=0)
    part('sphere', (0.005, 0, 0.2), (0.205, 0.198, 0.2), skin, head)
    for s in (-1, 1): part('sphere', (-0.005, s * 0.198, 0.185), (0.04, 0.026, 0.052), skin, head)
    # Beard: a darker jaw with a moustache and a smirk.
    part('sphere', (0.028, 0, 0.115), (0.19, 0.188, 0.125), '#5e3a28', head, outline=0)
    part('sphere', (0.075, 0, 0.205), (0.142, 0.165, 0.125), skin, head, outline=0)
    part('cube', (0.212, 0, 0.128), (0.014, 0.062, 0.013), '#4a2c1e', head, bevel=0.01, outline=0)
    part('cube', (0.216, 0.016, 0.1), (0.01, 0.042, 0.011), '#fff8f0', head, rot=(0.16, 0, 0), outline=0)
    part('sphere', (0.218, 0, 0.17), (0.028, 0.027, 0.025), '#dc9c76', head, outline=0)
    # Big shades, his signature.
    part('cube', (0.19, 0, 0.222), (0.02, 0.17, 0.012), gold, head, outline=0)
    for s in (-1, 1):
        part('sphere', (0.183, s * 0.083, 0.215), (0.04, 0.088, 0.064), gold, head)
        part('sphere', (0.195, s * 0.083, 0.214), (0.04, 0.078, 0.054), '#12101a', head, outline=0)
        part('cube', (0.232, s * 0.083 - 0.024, 0.232), (0.004, 0.018, 0.008), '#ffffff', head, rot=(0.5, 0, 0), outline=0)
        part('cube', (0.09, s * 0.196, 0.222), (0.1, 0.008, 0.011), gold, head, outline=0)
    # Hair: short, dense curls with a low fringe that touches the shades.
    part('sphere', (-0.025, 0, 0.262), (0.194, 0.206, 0.156), hair, head)
    for ring, (n, lift, r) in enumerate([(14, 0.2, 0.036), (11, 0.66, 0.042), (6, 1.12, 0.042), (1, 1.57, 0.038)]):
        for i in range(n):
            a = i / n * math.tau + ring * 0.4; side = math.cos(lift); low = 0.02 if math.cos(a) > 0.35 and ring == 0 else 0
            part('sphere', (-0.025 + 0.176 * side * math.cos(a), 0.188 * side * math.sin(a), 0.262 + low + 0.136 * math.sin(lift)), (r, r, r * 0.86), hair if (i + ring) % 3 else '#4a2d1d', head)
    return dict(hips=hips, legs=legs, arms=arms, body=body, head=head)


def pose_mike(h, clip, t):
    """t runs 0..1 over the clip."""
    bend_mike(h, clip, t); h['hips'].location.z += h.get('lift', 0)


def bend_mike(h, clip, t):
    s, c = math.sin(t * math.tau), math.cos(t * math.tau); E = lambda o, x=0, y=0, z=0: setattr(o, 'rotation_euler', (x, y, z))
    (tl, sl), (tr, sr) = h['legs']; (ul, fl), (ur, fr) = h['arms']   # l is his right hand (y < 0), the one with the bills
    h['hips'].location = (0, 0, 0.42); E(h['hips']); E(h['body']); E(h['head']); talk = 0
    if clip == 'walk':
        # A run with some swagger: chest forward, chin up so the face reads from the high camera, the bills at chest height.
        h['hips'].location.z = 0.445 + 0.02 * abs(s); h['hips'].location.y = 0.02 * c; E(h['hips'], 0, 0.08, 0.16 * s); E(h['body'], 0.03 * s, 0.24, -0.34 * s); E(h['head'], -0.03 * s, -0.46, 0.2 * s)
        for th, sh, k, q in ((tl, sl, s, c), (tr, sr, -s, -c)): E(th, 0, -0.85 * k - 0.15, 0); E(sh, 0, 0.3 + 1.15 * max(0, q), 0)
        E(ul, -0.45, -0.45 + 0.3 * s, 0); E(fl, 0, -1.4, 0); E(ur, 0.2, -0.95 * s, 0); E(fr, 0, -1.3, 0)
    elif clip == 'idle':
        # Weight on one leg, hip out, a slow breath and a nod to the beat.
        h['hips'].location.z = 0.412 + 0.006 * s; h['hips'].location.y = 0.045; E(h['hips'], 0.12, 0, 0.1); E(h['body'], -0.2, 0.02 + 0.02 * s, -0.08); E(h['head'], 0.09, -0.24 + 0.05 * c, 0.04 * s)
        E(tl, -0.34, -0.36, -0.25); E(sl, 0, 0.42, 0); E(tr, -0.06, 0.02, 0.3); E(sr, 0, 0.03, 0)
        E(ul, -0.25, -0.4 + 0.05 * s, 0); E(fl, 0, -1.35 - 0.06 * s, 0.1); E(ur, 0.72, 0.34, 0); E(fr, -1.35, -0.5, 0)
    elif clip == 'throw':
        # Three beats: wind up over the shoulder, whip the bill out with the whole body behind it, and follow through.
        beat = round(t * 3); E(ur, 0.35, 0.9, 0); E(fr, 0, -1.2, 0); E(tl, -0.12, 0.45, 0); E(sl, 0, 0.55, 0); E(tr, 0.12, -0.75, 0); E(sr, 0, 0.5, 0)
        h['hips'].location.z = (0.415, 0.395, 0.4)[beat]; E(h['hips'], 0, 0.08, (-0.1, 0.1, 0.14)[beat])
        if beat == 0: E(h['body'], 0, 0.0, -0.65); E(h['head'], 0, -0.24, 0.62); E(ul, -0.9, 0.9, 0); E(fl, 0, -0.8, 0); E(ur, 0.2, -0.9, 0)
        elif beat == 1: E(h['body'], 0, 0.22, 0.5); E(h['head'], 0, -0.42, -0.5); E(ul, 0, -1.75, -0.6); E(fl, 0, -0.1, 0)
        else: E(h['body'], 0, 0.3, 0.68); E(h['head'], 0, -0.46, -0.66); E(ul, 0.2, -1.05, -0.65); E(fl, 0, -0.45, 0)
    elif clip == 'win':
        # One fist of bills to the sky, the other hand on the hip, bouncing on open legs.
        h['hips'].location.z = 0.42 + 0.08 * abs(s); h['hips'].location.y = 0.02 * c; E(h['hips'], 0.08 * c, 0, 0); E(h['body'], -0.12 * c, -0.06, 0.12 * s); E(h['head'], 0.08 * s, -0.24, 0); talk = 1
        for th, sh, k in ((tl, sl, -1), (tr, sr, 1)): E(th, 0.28 * k, -0.2, 0); E(sh, 0, 0.32, 0)
        E(ul, -0.35, -2.9 + 0.18 * s, 0); E(fl, 0, -0.12 - 0.2 * abs(c), 0); E(ur, 0.72, 0.34, 0); E(fr, -1.35, -0.5, 0)
    elif clip == 'drop':
        # «¡Lo compro todo!»: he gathers himself, bursts open with a jump and holds it. The game plays it once.
        k = min(1, t / 0.2); k = k * k * (3 - 2 * k); u = max(0, min(1, (t - 0.2) / 0.16)); u = 1 - (1 - u) ** 3; hop = math.sin(math.pi * max(0, min(1, (t - 0.2) / 0.5)))
        crouch = k * (1 - u); mix = lambda low, high: low * crouch + high * u; talk = u
        h['hips'].location.z = 0.42 - 0.1 * crouch + 0.2 * hop; E(h['body'], 0, mix(0.38, -0.2), 0); E(h['head'], 0, mix(-0.35, -0.24), 0)
        for th, sh, q in ((tl, sl, -1), (tr, sr, 1)): E(th, mix(0.3, 0.34) * q, mix(-0.72, -0.1 - 0.35 * hop), 0); E(sh, 0, mix(1.0, 0.15 + 0.7 * hop), 0)
        E(ul, mix(-0.1, -0.5), mix(-0.9, -2.75), 0); E(fl, 0, mix(-1.7, -0.12), 0); E(ur, mix(0.1, 0.95), mix(-0.9, -1.75), 0); E(fr, 0, mix(-1.7, -0.25), 0)
        E(tl, mix(-0.3, -0.3), mix(-0.72, -0.15 - 0.75 * hop), 0); E(sl, 0, mix(1.0, 0.2 + 1.1 * hop), 0); h['body'].rotation_euler.z = 0.22 * u; h['head'].rotation_euler.z = -0.2 * u
    elif clip == 'fall':
        # The end of a run: he staggers back, his feet go and he lands sitting on the street, dazed. The game plays it once and holds it.
        ease = lambda a, b: (lambda q: q * q * (3 - 2 * q))(max(0, min(1, (t - a) / (b - a))))
        reel, sit = ease(0, 0.28), ease(0.28, 0.62); bump = math.sin(math.pi * max(0, min(1, (t - 0.62) / 0.2))); mix = lambda low, high: low * reel * (1 - sit) + high * sit; talk = reel * (1 - 0.5 * sit)
        h['hips'].location.z = 0.42 + 0.03 * reel * (1 - sit) - 0.29 * sit + 0.05 * bump; h['hips'].location.x = -0.05 * reel - 0.1 * sit
        E(h['body'], 0, mix(-0.4, -0.16) + 0.1 * bump, 0.1 * sit); E(h['head'], 0.2 * sit, mix(-0.3, -0.26) + 0.22 * bump, 0)
        E(tl, -0.3 * sit, mix(-0.9, -1.5) - 0.25 * bump, 0); E(sl, 0, mix(0.5, 0.18), 0); E(tr, 0.34 * sit, mix(0.15, -1.38) - 0.2 * bump, 0); E(sr, 0, mix(0.2, 0.5), 0)
        E(ul, mix(-1.3, -0.5), mix(-1.2, 0.72), 0); E(fl, 0, mix(-0.4, -0.15), 0); E(ur, mix(1.3, 0.5), mix(-1.2, 0.72), 0); E(fr, 0, mix(-0.4, -0.15), 0)
    if h.get('mouth'): h['mouth'].scale = (1, 1, max(0.02, talk)); h['mouth'].location.x = h['shut'] + 0.045 * talk


# ── Models that were flat drawings ──
def muralla():
    BP.root(); st = ('#b39d7c',); w, d = 100, 22
    P('cube', 0, 0, 22, w, d, 22, st, subdiv=0); P('cube', 0, 0, 45, w + 1.5, d + 1.5, 1.6, ('#8f7a5e',), subdiv=0)
    for i in range(8):
        for y in (-d + 3, d - 3): P('cube', -88 + i * 25, y, 52, 8, 3, 6, st, subdiv=0)
    for r in range(4):
        for i in range(8): P('cube', -86 + i * 25 + (r % 2) * 10 - 4, -d - 0.3, 6 + r * 10, 8, 0.5, 3.4, ('#a48d6c',) if (i + r) % 3 else ('#c4b08e',), subdiv=0, outline=0)


def maletin():
    BP.root()
    P('cube', 0, 0, 9, 14, 5, 9, ('#a8662c',), bevel=1.6); P('cube', 0, 0, 9, 14.4, 5.2, 1.2, BP.GOLD, subdiv=0, outline=0); P('torus', 0, 0, 19, 4, 4, 3, BP.GOLD, rot=(math.pi / 2, 0, 0)); P('cube', 0, -5.4, 10, 2, 0.8, 2, BP.GOLD, subdiv=0, outline=0)


def moneda():
    BP.root(); P('cyl', 0, 0, 0, 7, 7, 1.4, BP.GOLD, rot=(math.pi / 2, 0, 0)); P('cyl', 0, 0, 0, 4.8, 4.8, 1.9, ('#fff0a0',), rot=(math.pi / 2, 0, 0), outline=0)


def cadena():
    BP.root(); P('torus', 0, 0, 0, 11, 11, 9, BP.GOLD, minor=0.3); P('torus', 14, 0, 0, 9, 9, 8, ('#ffe27a',), minor=0.32, rot=(math.pi / 2, 0, 0))


def paloma():
    B.new_root('paloma'); k = 1 / 74
    b = pivot('b', (0, 0, 7 * k)); S = lambda x, y, z, a, bb, c, m, p=b, kind='sphere', **kw: part(kind, (x * k, y * k, z * k), (a * k, bb * k, c * k), m, p, outline=kw.pop('outline', 0.012), **kw)
    S(0, 0, 0, 7.5, 5, 5, '#a9afc0', tag='tint'); S(-8, 0, 0.5, 4.5, 2.6, 1.2, '#5d6172', outline=0); S(5.5, 0, 4.5, 3, 2.8, 4, '#4f9a86', outline=0); S(7, 0, 8, 3.4, 3.2, 3.2, '#8f95a8'); S(10.6, 0, 7.6, 1.8, 0.9, 0.9, '#ffb04a', outline=0)
    for s in (-1, 1): S(8.6, s * 2.7, 8.8, 0.8, 0.6, 0.8, '#ff7a3a', outline=0); S(1, s * 2, -6, 0.6, 0.6, 1.6, '#ff8a5a', kind='cyl', outline=0)
    ws = []
    for s in (-1, 1):
        w = pivot('w', (0, s * 4.2 * k, 2 * k), b); S(-1, s * 3.4, 0, 5, 5.2, 0.9, '#7c8296', w); ws.append(w)
    def pose(clip, t):
        a = math.sin(t * math.tau)
        for w, s in zip(ws, (-1, 1)): w.rotation_euler = ((s * a * 1.0) if clip == 'fly' else (-s * 1.25), 0, 0)
        b.rotation_euler = (0, 0 if clip == 'fly' else 0.55 * max(0, a), 0)
    return pose


def petardo():
    BP.root(); P('cyl', 0, 0, 0, 4.5, 4.5, 7, BP.RED, rot=(0, math.pi / 2, 0)); P('cyl', 0, 0, 0, 4.8, 4.8, 1.6, BP.GOLD, rot=(0, math.pi / 2, 0), outline=0); P('sphere', 9.5, 0, 0, 2.6, 2.6, 2.6, ('#fff3b0',), outline=0)


def mapa():
    BP.root()
    for i in (-1, 0, 1): P('cube', i * 9, 0, 0, 4.7, 0.6, 10, ('#f6ecd2',) if i else ('#e8d9b4',), rot=(0, 0, 0.3 * (1 if i % 2 else -1)), subdiv=0)
    P('cube', 0, -1.6, 1, 11, 0.5, 1, ('#ff5fa2',), rot=(0, 0.5, 0), subdiv=0, outline=0)


# ── Extraction ──
C = Matrix(((0, 1, 0, 0), (0, 0, 1, 0), (1, 0, 0, 0), (0, 0, 0, 1)))       # cast: Blender +x (nose) -> z, y -> x, z -> y
CP = Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1)))     # props: Blender -y (front) -> z, x -> x
RAYS = []
for i in range(40):
    z = 1 - (i + .5) / 40; a = i * 2.399963; r = math.sqrt(1 - z * z); RAYS.append(Vector((math.cos(a) * r, math.sin(a) * r, z)))


def lin(hexa): return [int(hexa.lstrip('#')[i:i + 2], 16) for i in (0, 2, 4)]


def extract(basis, clips=None, ground=True, tint=None, lean=False):
    """clips: list of (name, frames, pose(t)). Returns arrays in game units."""
    clips = clips or [('rest', 1, lambda t: None)]
    clips[0][2](0); bpy.context.view_layer.update()
    root = B.ROOT; bones = []; verts = []; index = []; base = 0; soup_v = []; soup_f = []
    dg = bpy.context.evaluated_depsgraph_get(); inv = root.matrix_world.inverted()
    U = 74 * root.scale[0] if root.scale[0] < 0.5 else 74                 # props are modelled in units under a 1/74 root
    single = len(clips) == 1 and clips[0][1] == 1
    for o in list(bpy.context.scene.objects):
        if o.type not in ('MESH', 'CURVE', 'FONT'): continue
        ev = o.evaluated_get(dg); me = ev.to_mesh()
        if not me or not me.polygons: continue
        par = o.parent or root
        if single: bone = 0; M = inv @ o.matrix_world
        else:
            if par not in bones: bones.append(par)
            bone = bones.index(par); M = par.matrix_world.inverted() @ o.matrix_world
        S = Matrix.Scale(U, 4) if not single else (Matrix.Scale(1, 4) if root.scale[0] < 0.5 else Matrix.Scale(74, 4))
        L = basis @ S @ M; N = L.to_3x3().inverted().transposed(); flip = L.determinant() < 0
        W = basis @ Matrix.Scale(74, 4) @ o.matrix_world
        hexa = (me.materials[0] or o.data.materials[0])['hex'] if me.materials else '#888888'
        kind = 215 if tint == 'noglow' and hexa in ('#6fe88c', '#53cf72') else 255 if hexa.lower() in GLOWS and tint != 'noglow' else 128 if hexa == tint or o.get('tag') == 'tint' else 0
        # Evening windows: two thirds of the dark panes of a landmark have somebody at home.
        if hexa.lower() in PANES and len(me.vertices) == 8 and (round(o.location.x * 97) + round(o.location.z * 61)) % 3: hexa, kind = '#ffb13d', 255
        edge = o.get('edge', 0); rgb = lin(hexa); own = me.color_attributes.get('col')
        me.calc_loop_triangles(); cn = me.corner_normals
        smooth = {}
        for t in me.loop_triangles:
            for vi, li in zip(t.vertices, t.loops):
                k = tuple(round(x, 5) for x in me.vertices[vi].co); smooth[k] = smooth.get(k, Vector()) + Vector(t.normal) * t.area ** .5
        off = len(soup_v); soup_v += [W @ v.co for v in me.vertices]
        for t in me.loop_triangles:
            if t.area < 1e-12: continue
            if lean and not edge:  # trim of the houses: the camera never sees its back or its underside
                f = (N @ Vector(t.normal)).normalized()
                if f.z < -.7 or f.y < -.7: continue
            soup_f.append([off + i for i in t.vertices])
            tri = []
            for vi, li in zip(t.vertices, t.loops):
                co = me.vertices[vi].co; n = (N @ Vector(cn[li].vector)).normalized(); h = (N @ smooth[tuple(round(x, 5) for x in co)]).normalized()
                verts.append((*(L @ co), bone, *n, edge, *([x * 255 for x in own.data[vi].color[:3]] if own else rgb), kind, *(h if edge else (0, 0, 0)), *(W @ co), *((W.to_3x3().inverted().transposed() @ Vector(cn[li].vector)).normalized())))
                tri.append(len(verts) - 1)
            index += tri[::-1] if flip else tri
        ev.to_mesh_clear()
    A = np.array(verts, dtype=np.float64)
    # Ambient occlusion: 40 rays over the hemisphere of each distinct point.
    if ground:
        n = len(soup_v); soup_v += [Vector((x, 0, z)) for x, z in ((-600, -600), (600, -600), (600, 600), (-600, 600))]; soup_f += [[n, n + 2, n + 1], [n, n + 3, n + 2]]
    tree = BVHTree.FromPolygons(soup_v, soup_f); seen = {}; size = max(12, min(70, float(np.ptp(A[:, 15:18], axis=0).max()) * .4))
    for i in range(len(A)):
        p, nn = Vector(A[i, 15:18]), Vector(A[i, 18:21]); k = (round(p.x, 1), round(p.y, 1), round(p.z, 1), round(nn.x, 1), round(nn.y, 1), round(nn.z, 1))
        if k not in seen:
            q = nn.to_track_quat('Z', 'Y'); hit = 0; o = p + nn * .35
            for r in RAYS:
                h = tree.ray_cast(o, q @ r, size)
                if h[0] is not None: hit += 1 - h[3] / size
            seen[k] = 1 - .36 * min(1, hit / len(RAYS) * 1.35)
        if A[i, 11] != 255: A[i, 8:11] *= seen[k]
    # Weld identical corners.
    A = A[:, :15]; ext = float(np.abs(A[:, :3]).max()) or 1; q = ext / 32000
    Q = np.zeros((len(A), 16), np.int32)
    Q[:, :3] = np.round(A[:, :3] / q); Q[:, 3] = A[:, 3]; Q[:, 4:7] = np.round(A[:, 4:7] * 127); Q[:, 7] = A[:, 7]; Q[:, 8:12] = np.round(A[:, 8:12]); Q[:, 12:15] = np.round(A[:, 12:15] * 127)
    uq, idx = np.unique(Q, axis=0, return_inverse=True); I = idx.reshape(-1)[np.array(index)]
    assert len(uq) < 65536, len(uq)
    rows = []; info = {}
    if not single:
        for name, frames, pose in clips:
            info[name] = [len(rows), frames]
            for f in range(frames):
                pose(f / frames); bpy.context.view_layer.update(); row = []
                for b in bones:
                    M = basis @ Matrix.Scale(74, 4) @ b.matrix_world @ Matrix.Scale(1 / 74, 4) @ basis.inverted()
                    # Vertices of a bone were scaled by U, so a bone matrix is plain metres-to-units already.
                    row += [x for r in M[:3] for x in r]
                rows.append(row)
    return dict(v=uq, i=I.astype(np.uint16), q=q, bones=len(bones) or 1, clips=info, rows=np.array(rows, np.float32))


def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)


OUTM = {}
def add(name, build, basis, clips=None, **kw):
    if B.ONLY and name not in B.ONLY: return
    clear(); r = build(); OUTM[name] = extract(basis, clips(r) if clips else None, **kw)
    m = OUTM[name]; print(f"{name:18s} {len(m['v']):6d} v {len(m['i']) // 3:6d} t {m['bones']} bones", flush=True)


def main():
    look = B.arg('--mike', 'calle')
    add('mike', build_mike if look == 'viejo' else lambda: hero.build(look, part, pivot, paint, B.new_root), C, lambda h: [(n, f, (lambda t, n=n: pose_mike(h, n, t))) for n, f in (('idle', 12), ('walk', 12), ('throw', 3), ('win', 12), ('drop', 12), ('fall', 12))], tint='noglow')
    def cast(kind):
        def f():
            r = B.build_guard() if kind == 'guarda' else B.build_zombi(kind); return r
        return f
    for kind in ['guarda', *B.LOOKS]:
        add(kind, cast(kind), C, lambda r: [('walk', 8, lambda t: B.pose(r[0], r[1], t * 8))], tint=B.LOOKS['pesado']['shirt'] if kind == 'pesado' else None)
    for name, build in BB.SET:
        def boss(build=build):
            pose = build(); B.ROOT.rotation_euler = (0, 0, 0); return pose
        add(name, boss, C, lambda pose: [('walk', 8, lambda t: pose(t * 4))], ground=name.startswith('tapon'))
    add('paloma', paloma, C, lambda p: [('rest', 6, lambda t: p('rest', t)), ('fly', 6, lambda t: p('fly', t))])
    for name, build in BP.SET:
        if name.startswith('car_') and not name.endswith('_side'): continue
        add(name[:-5] if name.startswith('car_') else name, build, CP, lean=name.startswith('casa_'))
    for f in (muralla, maletin, moneda, cadena, petardo, mapa): add(f.__name__, f, CP, ground=f is muralla)
    head, blobs, at = {}, [], 0
    for n, m in OUTM.items():
        v = m['v']; nv = len(v)
        planes = [v[:, :4].astype('<i2').tobytes(), v[:, 4:8].astype('i1').tobytes(), v[:, 8:12].astype('u1').tobytes(), v[:, 12:16].astype('i1').tobytes(), m['i'].astype('<u2').tobytes(), m['rows'].astype('<f4').tobytes()]
        if len(planes[4]) % 4: planes[4] += b'\0\0'
        data = b''.join(planes); head[n] = dict(at=at, v=nv, i=len(m['i']), q=round(m['q'], 8), bones=m['bones'], clips=m['clips'], rows=len(m['rows'])); blobs.append(data); at += len(data)
    h = json.dumps(head, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4)
    raw = struct.pack('<I', len(h)) + h + b''.join(blobs); out = B.arg('--out', os.path.join(HERE, '../../public/arcade/mike-money/diorama-v3.bin'))
    open(out, 'wb').write(zlib.compress(raw, 9)); print(out, len(raw) // 1024, 'KB ->', os.path.getsize(out) // 1024, 'KB', sum(len(m['v']) for m in OUTM.values()), 'v')


main()
