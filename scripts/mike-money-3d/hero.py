"""
MIKE&MONEY · the hero, with the face and hair of the real Mike: the head sculpted for «Letra pequeña»
(public/arcade/letra-pequena/gente/mike.bin) on a taller, athletic body. export_diorama.py calls build(look).

Looks: 'calle' white tee and shorts · 'bomber' open purple jacket and headphones · 'traje' purple suit and shades.
"""
import json, math, os, struct
import bpy
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
HEAD = os.path.join(HERE, '../../public/arcade/letra-pequena/gente/mike.bin')
SKIN, INK, GOLD, DEEP_GOLD, WHITE, VIOLET, DEEP = '#eaa981', '#22202c', '#ffc928', '#a86a00', '#fbf7ee', '#7a35e8', '#4c1ba6'
TEE = '#dcd4c8'      # white once the hero's own light is on it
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
    leg = VIOLET if suit else INK; sleeve = VIOLET if jacket or suit else WHITE; shoe = WHITE if suit else '#f0283c'
    hips = pivot('hips', (0, 0, .42)); legs, arms = [], []
    loft([(-.055, .075, .1), (-.03, .11, .142), (.03, .118, .15), (.07, .112, .145)], leg, hips)
    for s in (-1, 1):
        th = pivot('thigh', (0, s * .08, 0), hips)
        loft([(.02, .075, .07), (-.06, .088, .08), (-.17, .084 if street else .072, .08 if street else .066), (-.225, .088 if street else .066, .083 if street else .062)], leg, th, box=2.3, n=12)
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
        part('cube', (.075, 0, -.178), (.045, .036, .012), GOLD if suit else WHITE, sh, bevel=.008, rot=(0, .3, 0), outline=0)
        legs.append((th, sh))
    body = pivot('body', (0, 0, .04), hips); inner = TEE
    torso = [(-.03, .11, .142), (.05, .108, .138), (.16, .124, .168, .004), (.27, .136, .192, .006), (.33, .118, .182), (.37, .08, .12, -.005), (.395, .064, .072, -.008)]
    loft(torso, inner, body)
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
    for i in range(15):
        a = -2.05 + 4.1 * i / 14; y = .1 * math.sin(a); d = (1 + math.cos(a)) / 2
        part('sphere', (-.03 + .175 * d ** .8 + (.012 if d > .6 else 0), y, .375 - .135 * d ** 1.4), (.0165, .0165, .0165), GOLD, body, outline=0)
    part('cyl', (.158, 0, .213), (.034, .034, .011), GOLD, body, rot=(0, math.pi / 2, 0)); part('cube', (.171, 0, .213), (.003, .007, .018), DEEP_GOLD, body, outline=0)
    if not suit:
        bag = VIOLET if street else GOLD
        loft([(.0, .126, .16), (.03, .126, .16)], '#17141c', body, 0)
        part('cube', (.145, .03, .012), (.046, .09, .045), bag, body, bevel=.028); part('cube', (.192, .03, .022), (.004, .062, .006), GOLD if street else DEEP_GOLD, body, outline=0)
    if jacket:                                                                                               # headphones round the neck
        loft([(.385, .118, .128, -.01), (.415, .118, .128, -.01)], INK, body, 0, arc=1.0, n=14)
        for s in (-1, 1): part('cyl', (.085, s * .115, .385), (.05, .05, .026), INK, body, rot=(0, math.pi / 2 - .3, s * .7)); part('cyl', (.108, s * .134, .39), (.034, .034, .012), GOLD, body, rot=(0, math.pi / 2 - .3, s * .7), outline=0)
    for s in (-1, 1):
        up = pivot('upper', (0, s * (.19 if street else .206), .305), body); fat = 1.18 if jacket else 1.08 if suit else 1
        if street:
            loft([(.05, .035, .03), (.03, .068, .06), (-.02, .078, .072), (-.085, .076, .07)], TEE, up, box=2.1, n=12)
            loft([(-.06, .05, .048), (-.17, .047, .045)], SKIN, up, box=2.1, n=10)
        else: loft([(.05, .035, .03), (.03, .066 * fat, .06 * fat), (-.03, .072 * fat, .066 * fat), (-.17, .06 * fat, .056 * fat)], sleeve, up, box=2.1, n=12)
        fo = pivot('fore', (0, s * .006, -.16), up)
        if street: loft([(.02, .046, .044), (-.04, .052, .048), (-.12, .038, .036)], SKIN, fo, box=2.1, n=10)
        else:
            loft([(.03, .058 * fat, .054 * fat), (-.05, .06 * fat, .056 * fat), (-.105, .05 * fat, .047 * fat)], sleeve, fo, box=2.1, n=12)
            loft([(-.1, .05, .047), (-.125, .05, .047)], DEEP if jacket else WHITE, fo, 0, n=10)
        part('cube', (.004, 0, -.16), (.044, .036, .046), SKIN, fo, bevel=.026)
        part('sphere', (.04, -s * .012, -.142), (.018, .017, .032), SKIN, fo, rot=(0, .4, 0), outline=0)
        if s > 0:
            w = .054 if street else .062; part('cyl', (0, 0, -.115), (w, w - .003, .014), GOLD, fo); part('cyl', (0, w, -.115), (.026, .026, .009), WHITE, fo, rot=(math.pi / 2, 0, 0), outline=0)
        else:
            for i in (-1, 0, 1): part('cube', (.05, .006 * i, -.215), (.05, .006, .075), '#5fd47a', fo, rot=(0, .35 + i * .32, 0), outline=.012 if i == 0 else 0)
        arms.append((up, fo))
    head = pivot('head', (.004, 0, .385), body)
    for name, (p, ix, c) in pieces().items():
        if not name.startswith(('cara', 'ojo', 'parp', 'ceja', 'boca')): continue
        if suit and name.startswith(('ojo', 'parp')): continue
        if name == 'cara': c = np.clip(np.where(c[:, :1] > .6, c * 1.1, c * [.8, .82, .9]), 0, 1)             # clear skin, dark brown hair
        o = mesh(name, np.c_[p[:, 2], p[:, 0], p[:, 1]] * K, ix, paint, '#ffffff', head, 1 if name == 'cara' else 0, c)
        if name == 'cara': d = o.modifiers.new('low', 'DECIMATE'); d.ratio = .6
    if suit:
        G = lambda kind, x, y, z, a, b, c, mat, **k: part(kind, (z * K, x * K, y * K), (c * K, a * K, b * K), mat, head, **k)
        G('cube', 0, .575, .52, .06, .018, .02, GOLD, outline=0)
        for s in (-1, 1):
            G('cube', s * .19, .53, .43, .175, .115, .035, GOLD, bevel=.03, rot=(0, 0, s * .28)); G('cube', s * .19, .53, .452, .15, .092, .035, '#12101a', bevel=.026, rot=(0, 0, s * .28), outline=0)
            G('cube', s * .19 - .05, .565, .5, .045, .013, .01, '#ffffff', rot=(.5, 0, s * .28), outline=0); G('cube', s * .43, .565, .16, .014, .02, .26, GOLD, rot=(0, 0, s * .22), outline=0)
    return dict(hips=hips, legs=legs, arms=arms, body=body, head=head, lift=.066)
