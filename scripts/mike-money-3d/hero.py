"""
MIKE&MONEY · the hero, with the face and hair of the real Mike: the head sculpted for «Letra pequeña»
(public/arcade/letra-pequena/gente/mike.bin) on a taller, athletic body. export_diorama.py calls build(look).

Looks: 'calle' white tee and shorts · 'bomber' open purple jacket and headphones · 'traje' purple suit and shades.
"""
import json, math, os, struct
import bmesh, bpy
from mathutils import Euler, Matrix, Vector
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
HEAD = os.path.join(HERE, '../../public/arcade/letra-pequena/gente/mike.bin')
SKIN, INK, GOLD, DEEP_GOLD, WHITE, VIOLET, DEEP = '#eaa981', '#22202c', '#ffc928', '#a86a00', '#fbf7ee', '#7a35e8', '#4c1ba6'
TEE, HEM = '#cbc2b6', '#a59bab'      # white once the hero's own light is on it
K = 0.385            # head size


def pieces():
    data = open(HEAD, 'rb').read(); n = struct.unpack('<H', data[:2])[0]; o = 2 + n; out = {}
    for name, v, t in json.loads(data[2:o]):
        p = np.frombuffer(data, '<i2', v * 3, o).reshape(-1, 3) / 12000; o += v * 6
        ix = np.frombuffer(data, '<u2', t * 3, o).reshape(-1, 3); o += t * 6 + v * 3
        c = np.frombuffer(data, 'u1', v * 3, o).reshape(-1, 3) / 255; o += v * 3; o += o % 2
        out[name] = (p, ix, c)
    return out


def mesh(name, pts, faces, paint, base, parent, edge=1, colors=None):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(map(float, p)) for p in pts], [], [tuple(map(int, f)) for f in faces]); me.validate()
    if colors is not None:
        a = me.color_attributes.new('col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[colors, np.ones(len(colors))].ravel().astype('f4'))
    me.shade_smooth(); me.materials.append(paint(base)); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); o.parent = parent; o['edge'] = edge; return o


def comb(p, ix, c):
    """The sculpted hair has dozens of tiny spikes that turn to noise at phone size: melt them into a smooth scalp."""
    hair = (p[:, 1] > .89) | ((p[:, 2] < -.12) & (p[:, 1] > .42)) | (c.max(1) < .62) & ((p[:, 1] > .74) | ((p[:, 1] > .32) & (p[:, 2] < .1) & (c.max(1) < .5)))
    bm = bmesh.new(); bm.verts.layers.float_color.new('col'); bm.verts.layers.int.new('hair'); lay = bm.verts.layers.float_color['col']; tag = bm.verts.layers.int['hair']; vs = [bm.verts.new(q) for q in p]
    for v, k, h in zip(vs, c, hair): v[lay] = (*k, 1); v[tag] = int(h)
    for f in ix:
        try: bm.faces.new([vs[i] for i in f])
        except ValueError: pass
    bmesh.ops.remove_doubles(bm, verts=[v for v in bm.verts if v[tag]], dist=.022)
    inner = [v for v in bm.verts if v[tag] and all(e.other_vert(v)[tag] for e in v.link_edges) and not v.is_boundary]
    for _ in range(9): bmesh.ops.smooth_vert(bm, verts=inner, factor=.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    # What is left is only the scalp: it sinks under the locks that quiff() puts on top.
    for v in bm.verts:
        if not v[tag]: continue
        k = 1 - .2 * max(0, min(1, (v.co.y - .5) / .3)); v.co = Vector((v.co.x * k, .7 + (v.co.y - .7) * k, -.1 + (v.co.z + .1) * k)); v[lay] = (*DARK, 1)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v[tag] and v.co.y > .86], context='VERTS')
    bm.verts.index_update(); q = np.array([v.co[:] for v in bm.verts]); k = np.array([v[lay][:3] for v in bm.verts]); f = [[v.index for v in g.verts] for g in bm.faces]; bm.free()
    return q, f, k


DARK, LIGHT = (.11, .056, .038), (.33, .18, .1)


def quiff():
    """His hair as a dozen big locks fused into one piece, swept up from the forehead. Units of the sculpted head."""
    # centre, radii, turn, tilt (negative lifts the front end)
    locks = [((0, .74, -.1), (.495, .35, .42), 0, 0), ((0, .57, -.23), (.455, .3, .3), 0, 0)]                                                                    # cap and nape
    locks += [((-.32, .96, .2), (.13, .1, .26), .5, -.35), ((-.14, 1.04, .26), (.14, .12, .3), .5, -.55), ((.08, 1.1, .27), (.15, .14, .32), .45, -.7), ((.27, 1.07, .2), (.14, .14, .3), .4, -.6)]   # the quiff, climbing to one side
    locks += [((-.18, 1.0, -.08), (.16, .12, .28), .35, -.15), ((.07, 1.06, -.1), (.15, .12, .3), .35, -.2), ((.28, 1.0, -.1), (.13, .12, .28), .3, -.2), ((0, .93, -.36), (.24, .15, .19), 0, .5)]   # top and crown
    locks += [((-.02, 1.16, .44), (.06, .055, .19), .6, -.8), ((.2, 1.24, .4), (.065, .06, .21), .55, -.95), ((.4, 1.18, .26), (.06, .055, .19), .75, -.8), ((.3, 1.16, -.02), (.06, .05, .19), 1.0, -.6), ((.12, 1.13, -.2), (.06, .05, .18), 2.2, -.5), ((-.26, 1.08, -.18), (.06, .05, .17), 3.6, -.5)]   # loose tips
    locks += [((x * .4, .84, .0), (.1, .16, .22), 0, .1) for x in (-1, 1)] + [((-.24, .72, -.42), (.12, .22, .14), .3, .35), ((.02, .76, -.45), (.13, .24, .13), 0, .35), ((.26, .7, -.41), (.12, .22, .14), -.3, .35)]   # sides and back
    bm = bmesh.new()
    for c, r, yaw, tilt in locks: bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1, matrix=Matrix.Translation(c) @ Matrix.Rotation(yaw, 4, 'Y') @ Matrix.Rotation(tilt, 4, 'X') @ Matrix.Diagonal((*r, 1)))
    me = bpy.data.meshes.new('quiff'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('quiff', me); bpy.context.scene.collection.objects.link(o)
    m = o.modifiers.new('one', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = .022; m = o.modifiers.new('soft', 'SMOOTH'); m.factor = .4; m.iterations = 2; m = o.modifiers.new('low', 'DECIMATE'); m.ratio = .13
    ev = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); q = ev.to_mesh(); pts = np.array([v.co[:] for v in q.vertices]); faces = [list(f.vertices) for f in q.polygons]; ev.to_mesh_clear(); bpy.data.objects.remove(o)
    tone = []
    for x in pts:      # the top of each lock catches the light
        near = min(locks[2:], key=lambda k: sum(((x[i] - k[0][i]) / k[1][i]) ** 2 for i in range(3))); k = max(0, min(1, (x[1] - near[0][1]) / near[1][1] * 1.4 + .15)); tone.append([a + (b - a) * k for a, b in zip(DARK, LIGHT)])
    return pts, faces, np.array(tone)


def build(look, part, pivot, paint, new_root):
    new_root('mike')
    def loft(rings, mat, parent, edge=1, n=16, box=2.6, arc=None):
        """Rings (z, depth radius, width radius, forward offset): a smooth tube of rounded-square section. arc leaves a gap in front."""
        rings = sorted(rings); pts, faces = [], []; a0, a1 = (arc, math.tau - arc) if arc else (0, math.tau); m = n + 1 if arc else n
        for z, rx, ry, *f in rings:
            for i in range(m):
                a = a0 + (a1 - a0) * i / n; c, s = math.cos(a), math.sin(a); e = 2 / box
                pts.append((math.copysign(abs(c) ** e, c) * rx + (f[0] if f else 0), math.copysign(abs(s) ** e, s) * ry, z))
        for r in range(len(rings) - 1):
            for i in range(n if arc else m): j = i + 1 if arc else (i + 1) % m; faces.append((r * m + i, r * m + j, (r + 1) * m + j, (r + 1) * m + i))
        if not arc: faces += [tuple(range(m))[::-1], tuple(range((len(rings) - 1) * m, len(rings) * m))]
        o = mesh('loft', pts, faces, paint, mat, parent, edge)
        if arc: s = o.modifiers.new('thick', 'SOLIDIFY'); s.thickness = .022; s.offset = 1
        return o
    street, jacket, suit = look == 'calle', look == 'bomber', look == 'traje'
    leg = VIOLET if suit else INK; sleeve = VIOLET if jacket or suit else WHITE; shoe = WHITE if suit else VIOLET if street else '#f0283c'
    hips = pivot('hips', (0, 0, .42)); legs, arms = [], []
    loft([(-.055, .075, .1), (-.03, .11, .142), (.03, .118, .15), (.07, .112, .145)], leg, hips)
    for s in (-1, 1):
        th = pivot('thigh', (0, s * .08, 0), hips)
        loft([(.02, .075, .07), (-.06, .08 if street else .088, .08), (-.17, .082 if street else .072, .08 if street else .066), (-.225, .088 if street else .066, .083 if street else .062)], leg, th, box=2.3, n=12)
        if street: loft([(-.2, .088, .084), (-.222, .093, .088)], GOLD, th, 0, n=12, box=2.3)
        sh = pivot('shin', (0, 0, -.22), th)
        if street:
            loft([(.03, .054, .052), (-.05, .06, .056), (-.13, .046, .044), (-.2, .044, .042)], SKIN, sh, box=2.1, n=10)
            loft([(-.13, .052, .05), (-.2, .053, .051)], WHITE, sh, 0, box=2.1, n=10)
        else:
            loft([(.03, .066, .062), (-.06, .068, .062), (-.15, .058, .056), (-.185, .063, .06)], leg, sh, box=2.3, n=12)
            loft([(-.175, .05, .048), (-.215, .05, .048)], WHITE if jacket else SKIN, sh, 0, n=10)
            if jacket: part('cube', (0, s * .064, -.05), (.012, .004, .1), GOLD, sh, outline=0)
        part('cube', (.04, 0, -.212), (.12, .068, .043), shoe, sh, bevel=.035)
        part('cube', (.045, 0, -.246), (.13, .075, .017), '#d8c9ff' if suit else WHITE, sh, bevel=.012)
        part('cube', (.075, 0, -.178), (.045, .036, .012), GOLD if suit or street else WHITE, sh, bevel=.008, rot=(0, .3, 0), outline=0)
        legs.append((th, sh))
    body = pivot('body', (0, 0, .04), hips); inner = TEE
    torso = [(-.03, .11, .142), (.05, .108, .138), (.16, .124, .168, .004), (.27, .136, .192, .006), (.33, .118, .182), (.37, .08, .12, -.005), (.395, .064, .072, -.008)]
    if street: torso = [(-.03, .1, .13), (.05, .108, .14), (.16, .126, .178, .004), (.27, .138, .205, .006), (.33, .12, .19), (.37, .08, .12, -.005), (.395, .064, .072, -.008)]
    loft(torso, inner, body)
    if street:                                                                                              # the tee hangs loose over the shorts
        shirt = [(-.022, .178, .184, .026), (.004, .164, .178, .018), (.06, .134, .168, .004), (.16, .132, .181, .004), (.24, .139, .199, .006)]; loft(shirt, TEE, body)
        loft([(-.03, .181, .187, .026), (-.012, .175, .184, .023)], HEM, body, 0)
    def at(z):
        """Half depth, half width and offset of the clothes at a height."""
        rows = shirt + [(*q, 0)[:4] for q in torso if q[0] > .25]
        return [float(np.interp(z, [q[0] for q in rows], [q[i] for q in rows])) for i in (1, 2, 3)]
    def skinned(o, d, off):
        """Where a ray from inside the torso leaves it."""
        lo, hi = 0, .5
        for _ in range(24):
            m = (lo + hi) / 2; q = o + d * m; rx, ry, fx = at(q.z); inside = -.07 < q.z < .4 and (abs(q.x - fx) / rx) ** 2.6 + (abs(q.y) / ry) ** 2.6 < 1
            lo, hi = (m, hi) if inside else (lo, m)
        return o + d * (lo + off)
    if suit: loft([(z, rx + .006, ry + .006, *f) for z, rx, ry, *f in torso[:3]], DEEP, body)                       # waistcoat
    if jacket or suit:
        cut = .62 if jacket else .5; puff = 1.12 if jacket else 1.09; low = -.03 if jacket else -.07
        coat = [(low, .122 * puff, .152 * puff), (.05, .113 * puff, .143 * puff)] + [(z, rx * puff, ry * (puff - .03), *f) for z, rx, ry, *f in torso[2:5]] + [(.372, .092, .135, -.012)]
        loft(coat, VIOLET, body, arc=cut, n=18)
        if jacket:
            loft([(-.055, .132, .164), (-.02, .142, .176)], DEEP, body, 0, arc=cut, n=18)                    # ribbed waist
            for s in (-1, 1): part('cube', (.128, s * .082, .15), (.012, .011, .165), GOLD, body, outline=0, rot=(0, .06, s * .2))
            loft([(.35, .1, .13, -.014), (.4, .098, .112, -.012)], DEEP, body, 0, arc=.75, n=14)
        else:
            for s in (-1, 1):
                part('cube', (.146, s * .07, .25), (.01, .03, .1), DEEP, body, outline=0, rot=(s * -.42, .1, s * .3), bevel=.008)   # lapels
                for z in (.03, .1): part('cyl', (.13, s * .04, z), (.014, .014, .006), GOLD, body, rot=(0, math.pi / 2, 0), outline=0)
            part('cube', (.13, -.11, .275), (.012, .026, .022), GOLD, body, rot=(0, .1, -.45), outline=0)
    # The gold chain: thick links down to a medal.
    if street:
        def link(a):
            """Round the nape and down to the breastbone, lying on the tee."""
            f = (1 + math.cos(a)) / 2; y = .112 * math.sin(a); z = .388 - .15 * f ** 1.5; rx, ry, fx = at(z); x = rx * max(0, 1 - min(1, abs(y) / ry) ** 2.6) ** (1 / 2.6)
            return Vector((fx + (x + .007 if f > .32 else -.075 * (1 - f / .32) + (x + .007) * f / .32), y, z + .012 * (1 - f)))
        for i in range(19):
            a = math.tau * i / 19; q = link(a); way = (link(a + .08) - q).normalized()
            part('sphere', q, (.024, .015, .013), GOLD, body, rot=way.to_track_quat('X', 'Z').to_euler(), outline=0)
        o = down = None; q = link(0) + Vector((.006, 0, 0)); part('cyl', q + Vector((.0, 0, -.03)), (.043, .043, .011), GOLD, body, rot=(0, math.pi / 2 - .1, 0)); part('cube', q + Vector((.013, 0, -.03)), (.003, .008, .022), DEEP_GOLD, body, outline=0)
        # The bum bag worn across the back: his purple reads from every side.
        o = Vector((0, .01, .17)); d = Vector((0, .2, -.185)).normalized(); n = Vector((1, 0, 0)).cross(d); pts = []; N = 56
        for i in range(N):
            v = Vector((math.cos(math.tau * i / N), 0, 0)) + d * math.sin(math.tau * i / N)
            for w in (-.024, 0, .024): pts.append(skinned(o + n * w, v, .012))
        st = mesh('strap', pts, [(3 * i + w, 3 * ((i + 1) % N) + w, 3 * ((i + 1) % N) + w + 1, 3 * i + w + 1) for i in range(N) for w in (0, 1)], paint, VIOLET, body, 0); st.modifiers.new('thick', 'SOLIDIFY').thickness = .012
        q = skinned(o, Vector((-1, 0, 0)), .04); R = Matrix.Rotation(math.atan2(d.z, d.y), 4, 'X'); put = lambda v: q + (R @ Vector(v))
        part('cube', q, (.056, .13, .08), VIOLET, body, bevel=.034, rot=R.to_euler()); part('cube', put((-.057, 0, .02)), (.004, .096, .011), GOLD, body, outline=0, rot=R.to_euler())
        part('cube', put((-.054, 0, -.03)), (.006, .074, .026), DEEP, body, outline=0, bevel=.008, rot=R.to_euler())
    else:
      for i in range(15):
        a = -2.05 + 4.1 * i / 14; y = .1 * math.sin(a); d = (1 + math.cos(a)) / 2
        part('sphere', (-.03 + .175 * d ** .8 + (.012 if d > .6 else 0), y, .375 - .135 * d ** 1.4), (.0165, .0165, .0165), GOLD, body, outline=0)
    if not street: part('cyl', (.158, 0, .213), (.034, .034, .011), GOLD, body, rot=(0, math.pi / 2, 0)); part('cube', (.171, 0, .213), (.003, .007, .018), DEEP_GOLD, body, outline=0)
    if jacket:
        bag = VIOLET if street else GOLD
        loft([(.0, .126, .16), (.03, .126, .16)], '#17141c', body, 0)
        part('cube', (.145, .03, .012), (.046, .09, .045), bag, body, bevel=.028); part('cube', (.192, .03, .022), (.004, .062, .006), GOLD if street else DEEP_GOLD, body, outline=0)
    if jacket:                                                                                               # headphones round the neck
        loft([(.385, .118, .128, -.01), (.415, .118, .128, -.01)], INK, body, 0, arc=1.0, n=14)
        for s in (-1, 1): part('cyl', (.085, s * .115, .385), (.05, .05, .026), INK, body, rot=(0, math.pi / 2 - .3, s * .7)); part('cyl', (.108, s * .134, .39), (.034, .034, .012), GOLD, body, rot=(0, math.pi / 2 - .3, s * .7), outline=0)
    for s in (-1, 1):
        up = pivot('upper', (0, s * (.19 if street else .206), .305), body); fat = 1.18 if jacket else 1.08 if suit else 1
        if street:
            loft([(.045, .03, .026), (.026, .056, .05), (-.02, .07, .064), (-.075, .073, .067), (-.125, .078, .071)], TEE, up, box=2.1, n=12); loft([(-.133, .08, .073), (-.113, .079, .072)], VIOLET, up, 0, box=2.1, n=12)
            loft([(-.06, .05, .048), (-.17, .047, .045)], SKIN, up, box=2.1, n=10)
        else: loft([(.05, .035, .03), (.03, .066 * fat, .06 * fat), (-.03, .072 * fat, .066 * fat), (-.17, .06 * fat, .056 * fat)], sleeve, up, box=2.1, n=12)
        fo = pivot('fore', (0, s * .006, -.16), up)
        if street: loft([(.02, .046, .044), (-.04, .052, .048), (-.12, .038, .036)], SKIN, fo, box=2.1, n=10)
        else:
            loft([(.03, .058 * fat, .054 * fat), (-.05, .06 * fat, .056 * fat), (-.105, .05 * fat, .047 * fat)], sleeve, fo, box=2.1, n=12)
            loft([(-.1, .05, .047), (-.125, .05, .047)], DEEP if jacket else WHITE, fo, 0, n=10)
        g = 1.28 if street else 1; part('cube', (.004, 0, -.16 - .008 * (g > 1)), (.044 * g, .036 * g, .046 * g), SKIN, fo, bevel=.026 * g)
        part('sphere', (.04 * g, -s * .02 * g, -.142), (.02 * g, .019 * g, .036 * g), SKIN, fo, rot=(0, .4, 0), outline=0)
        if street:
            for i in (-1, 0, 1): part('sphere', (.03, i * .026, -.205), (.034, .0165, .03), SKIN, fo, outline=.008)          # knuckles
        if s > 0:
            w = .054 if street else .062; part('cyl', (0, 0, -.115), (w, w - .003, .017), GOLD, fo); part('cyl', (0, w, -.115), (.028, .028, .009), DEEP if street else WHITE, fo, rot=(math.pi / 2, 0, 0), outline=0)
        elif street:
            # An open fan of five bills, turned towards the camera.
            T = Matrix.Translation((.012, -.004, -.19)) @ Matrix.Rotation(-1.45, 4, 'Z')
            for i in range(-2, 3):
                m = T @ Matrix.Rotation(-.55 + i * .3, 4, 'Y') @ Matrix.Translation((.035, i * .006, -.085)); part('cube', m.translation, (.04, .005, .092), '#6fe88c' if i % 2 else '#53cf72', fo, rot=m.to_euler(), outline=.012)
                m = m @ Matrix.Translation((0, .006 if i == 2 else 0, 0)); i == 2 and part('cyl', m.translation, (.02, .02, .003), '#e9ffe9', fo, rot=(m @ Matrix.Rotation(math.pi / 2, 4, 'X')).to_euler(), outline=0)
        else:
            for i in (-1, 0, 1): part('cube', (.05, .006 * i, -.215), (.05, .006, .075), '#5fd47a', fo, rot=(0, .35 + i * .32, 0), outline=.012 if i == 0 else 0)
        arms.append((up, fo))
    head = pivot('head', (.004, 0, .385), body)
    for name, (p, ix, c) in pieces().items():
        if not name.startswith(('cara', 'ojo', 'parp', 'ceja', 'boca')): continue
        if suit and name.startswith(('ojo', 'parp')): continue
        if name == 'cara':
            c = np.clip(np.where(c[:, :1] > .6, c * 1.1, c * [.8, .82, .9]), 0, 1)                              # clear skin, dark brown hair
            if street: p, ix, c = comb(p, ix, c)
        o = mesh(name, np.c_[p[:, 2], p[:, 0], p[:, 1]] * K, ix, paint, '#ffffff', head, 1 if name == 'cara' else 0, c)
        if name == 'cara': d = o.modifiers.new('low', 'DECIMATE'); d.ratio = .6
    if street: p, ix, c = quiff(); mesh('quiff', np.c_[p[:, 2], p[:, 0], p[:, 1]] * K, ix, paint, '#ffffff', head, 1, c)
    if suit:
        G = lambda kind, x, y, z, a, b, c, mat, **k: part(kind, (z * K, x * K, y * K), (c * K, a * K, b * K), mat, head, **k)
        G('cube', 0, .575, .52, .06, .018, .02, GOLD, outline=0)
        for s in (-1, 1):
            G('cube', s * .19, .53, .43, .175, .115, .035, GOLD, bevel=.03, rot=(0, 0, s * .28)); G('cube', s * .19, .53, .452, .15, .092, .035, '#12101a', bevel=.026, rot=(0, 0, s * .28), outline=0)
            G('cube', s * .19 - .05, .565, .5, .045, .013, .01, '#ffffff', rot=(.5, 0, s * .28), outline=0); G('cube', s * .43, .565, .16, .014, .02, .26, GOLD, rot=(0, 0, s * .22), outline=0)
    # An open mouth that the winning clips push out of the beard.
    shut = .43 * K; mouth = pivot('mouth', (shut, 0, .228 * K), head)
    part('sphere', (0, 0, 0), (.055 * K, .12 * K, .078 * K), '#4a1420', mouth, outline=0); part('cube', (.042 * K, 0, .034 * K), (.012 * K, .062 * K, .016 * K), '#fffdf6', mouth, outline=0); part('sphere', (.03 * K, 0, -.042 * K), (.035 * K, .07 * K, .035 * K), '#ff7f8f', mouth, outline=0)
    return dict(hips=hips, legs=legs, arms=arms, body=body, head=head, mouth=mouth, shut=shut - .045, lift=.066)
