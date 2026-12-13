"""
MIKE&MONEY · 3D toon street furniture for Madrid and Pekín.

Models are built in sprite units (1 unit = one game unit; the root is scaled by 1/74 to metres) with the same
toon shading, outline and 28-degree camera as the cast, but facing the camera straight on. Ground depth is
stretched by 1/sin(28°) so a footprint looks on screen as deep as the obstacle's collision box.
Each prop renders into a 260 x 300 unit cell with its footprint centre at (130, 220); pack_props.py crops them
into public/arcade/mike-money/props-3d-v2.webp plus src/arcade/mike/props3d.ts.

Run:  python3 scripts/mike-money-3d/build_props.py [--only kiosco,farola] [--samples 32]
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import build_sprites as B
from build_sprites import part, pivot, new_root, curve, toon
from build_bosses import text

B.CELL_W, B.CELL_H, B.FOOT_X, B.FOOT_Y = 260, 300, 130, 220
OUT = B.arg('--out', '/tmp/mm3d/props')
D = 1.0                               # true depth: the 2D props read as facades, not floor plans
H = 1 / math.cos(math.radians(28))   # height stretch, so heights match the 2D props
U = 1 / 74

STONE = ('#b8b0a0', '#7d7566', '#e2dccf'); DARK = ('#2b2733', '#16131a', '#4a4555'); GOLD = ('#ffd23f', '#b8860b', '#fff3b0')
RED = ('#d23a2c', '#8a1a14', '#ff8a6a'); GREEN = ('#2f7a54', '#1c4a33', '#5fb07f'); GLOW = ('#fff3b0', '#ffe7a8', '#ffffff')
LEAF = ('#3a7a44', '#24502c', '#6ab070')


def root():
    r = new_root('prop'); r.scale = (U, U, U)
    return r


def P(kind, x, y, z, sx, sy, sz, mat, parent=None, **kw):
    """part() in units, with depth (y) stretched for ground footprints. Outline width given in units."""
    kw.setdefault('outline', 1.4)
    return part(kind, (x, y * D, z * H), (sx, sy * D, sz * H), mat, parent or B.ROOT, **kw)


def farola():
    root()
    P('cyl', 0, 0, 3, 7, 7, 3, DARK, outline=1.2)
    P('cyl', 0, 0, 40, 2.6, 2.6, 36, DARK, subdiv=0, outline=1.0)
    P('cone', 0, 0, 79, 6, 6, 3, DARK, subdiv=0, outline=1.0)
    P('cube', 0, 0, 86, 7, 7, 6, GLOW, subdiv=0, outline=1.2)
    P('cone', 0, 0, 95, 10, 10, 4, DARK, subdiv=0, outline=1.2)
    P('sphere', 0, 0, 100, 2, 2, 2, DARK, subdiv=0, outline=0.8)


def farolillo():
    root()
    P('cyl', 0, 0, 33, 2, 2, 33, ('#5a3422', '#3a2016', '#7a4a30'), subdiv=0, outline=1.0)
    P('cube', 5, 0, 65, 7, 1.5, 1.5, ('#5a3422', '#3a2016', '#7a4a30'), subdiv=0, outline=0.8)
    P('cyl', 10, 0, 59, 0.5, 0.5, 4, DARK, subdiv=0, outline=0)
    P('sphere', 10, 0, 45, 11, 11, 12, RED, outline=1.4)
    P('cyl', 10, 0, 56, 6.5, 6.5, 1.6, GOLD, subdiv=0, outline=0.8)
    P('cyl', 10, 0, 34, 6.5, 6.5, 1.6, GOLD, subdiv=0, outline=0.8)
    P('cyl', 10, 0, 27, 0.8, 0.8, 4, GOLD, subdiv=0, outline=0)


def arbol():
    root()
    P('cyl', 0, 0, 16, 5, 5, 16, ('#6a4428', '#3e2716', '#8a5e3a'), outline=1.2)
    for x, y, z, r in [(-12, 1, 40, 18), (12, -1, 42, 18), (0, 2, 58, 22), (-4, -3, 50, 15), (6, 3, 66, 12)]:
        P('sphere', x, y, z, r, r * 0.9, r * 0.95, LEAF, outline=1.5)


def fuente():
    root()
    r = 70
    P('cyl', 0, 0, 6, r, r * 0.72, 6, STONE, vertices=40, outline=1.6)
    P('cyl', 0, 0, 9, r - 9, (r - 9) * 0.72, 3.5, ('#2f7fb8', '#1c5a8a', '#6bd5ff'), vertices=40, subdiv=0, outline=0)
    P('cyl', 0, 0, 20, 8, 8, 14, STONE, outline=1.2)
    P('cyl', 0, 0, 34, 20, 20, 3, STONE, vertices=32, outline=1.2)
    P('cyl', 0, 0, 44, 4, 4, 8, STONE, outline=1.0)
    for i in range(6):
        a = i / 6 * math.tau
        P('sphere', math.cos(a) * 16, math.sin(a) * 12, 40, 3, 3, 6, ('#d6f1ff', '#9fd6ff', '#ffffff'), subdiv=1, outline=0)
    P('sphere', 0, 0, 56, 4, 4, 7, ('#d6f1ff', '#9fd6ff', '#ffffff'), subdiv=1, outline=0)


def estatua():
    """El Oso y el Madroño, cartoon bronze."""
    root()
    r = 46
    P('cube', 0, 0, 12, r * 0.85, r * 0.5, 12, STONE, bevel=3, subdiv=1, outline=1.5)
    P('cube', 0, 0, 25, r * 0.7, r * 0.4, 2, ('#8a8274', '#5a5448', '#b0a898'), subdiv=0, outline=1.0)
    bronze = ('#3c7a5a', '#244a36', '#7fc09a')
    # The strawberry tree: trunk and a round crown with red fruit.
    P('cyl', 12, 2, 50, 4, 4, 24, bronze, outline=1.2)
    P('sphere', 12, 2, 80, 20, 16, 15, bronze, outline=1.5)
    for x, z in [(2, 82), (20, 86), (14, 72), (26, 76)]:
        P('sphere', x, -6, z, 2.4, 2.4, 2.4, ('#e8362b', '#8a1a14', '#ff8a6a'), subdiv=1, outline=0.6)
    # The bear on its hind legs, paws on the trunk.
    P('sphere', -8, 0, 46, 12, 9, 16, bronze, outline=1.4)
    P('sphere', -6, -3, 66, 8, 7, 7.5, bronze, outline=1.2)
    for s in (-1, 1): P('sphere', -6 + s * 6, -2, 72, 2.6, 2, 2.6, bronze, subdiv=1, outline=0.8)
    P('sphere', -1, -8, 64, 3.6, 3.6, 3, bronze, subdiv=1, outline=0.8)
    for z in (52, 58):
        P('cyl', 2, -2, z, 2.6, 2.6, 6, bronze, rot=(0, math.pi / 2 * 0.8, 0), subdiv=0, outline=1.0)
    for s in (-1, 1): P('sphere', -8 + s * 6, -2, 30, 4, 4, 5, bronze, outline=1.0)


def pagoda():
    root()
    r = 60
    P('cube', 0, 0, 5, r * 0.95, r * 0.55, 5, STONE, bevel=2, subdiv=1, outline=1.5)
    for i in range(4):
        w = r * (0.75 - i * 0.14); z0 = 12 + i * 34
        P('cube', 0, 0, z0 + 11, w * 0.7, w * 0.42, 11, RED if i % 2 == 0 else ('#b82a22', '#7a1a14', '#ff7a5a'), bevel=1, subdiv=0, outline=1.4)
        P('cube', 0, -w * 0.43, z0 + 12, 4, 0.5, 6, GLOW, subdiv=0, outline=0.6)
        # Roof with upturned corners.
        P('cube', 0, 0, z0 + 25, w * 1.15, w * 0.68, 3, GREEN, bevel=2.5, subdiv=1, outline=1.4)
        P('cone', 0, 0, z0 + 30, w * 0.9, w * 0.55, 5, GREEN, subdiv=0, outline=1.2, tip=0.45)
        for sx in (-1, 1):
            for sy in (-1, 1):
                P('cone', sx * w * 1.12, sy * w * 0.62, z0 + 29, 2.6, 2.6, 5, GOLD, rot=(sy * -0.5, sx * 0.5, 0), subdiv=0, outline=0.6)
    P('cyl', 0, 0, 156, 1.6, 1.6, 10, GOLD, subdiv=0, outline=0.6)
    P('sphere', 0, 0, 168, 4.5, 4.5, 4.5, GOLD, subdiv=1, outline=0.8)


def terraza():
    root()
    for i, x in enumerate((-29, 0, 29)):
        y = 14 if i != 1 else 20
        P('cyl', x, y, 9, 9, 9, 1.4, ('#f3efe4', '#c9c2b2', '#ffffff'), vertices=20, subdiv=0, outline=1.0)
        P('cyl', x, y, 4, 1.2, 1.2, 4, DARK, subdiv=0, outline=0.6)
        for s in (-1, 1): P('cube', x + s * 12, y + 2, 5, 3, 3, 5, ('#a8303f', '#6a1a24', '#e86a7a'), bevel=1, subdiv=0, outline=0.8)
    P('cyl', 0, 4, 22, 1.4, 1.4, 22, DARK, subdiv=0, outline=0.8)
    # Striped parasol: a red cone with white panels.
    P('cone', 0, 4, 46, 52, 30, 8, ('#a8303f', '#6a1a24', '#e86a7a'), subdiv=0, outline=1.4)
    for i in range(6):
        a = (i + 0.5) / 6 * math.tau
        P('cube', math.cos(a) * 26, 4 + math.sin(a) * 15, 46.5, 3.5, 0.4, 4.6, ('#f3efe4', '#c9c2b2', '#ffffff'),
          rot=(0, -0.3, a), subdiv=0, outline=0)
    P('sphere', 0, 4, 55, 2, 2, 2, GOLD, subdiv=0, outline=0.5)


def kiosco():
    root()
    w, d = 45, 30
    P('cube', 0, 0, 15, w, d, 15, GREEN, bevel=3, subdiv=1, outline=1.5)
    P('cube', 0, -d - 0.5, 18, w - 8, 0.5, 9, ('#ffe7a8', '#d9c07a', '#fff8e0'), subdiv=0, outline=0.6)
    cols = ['#ff5fa2', '#ffd23f', '#6bd5ff', '#ff8a1f']
    for i, c in enumerate(cols):
        P('cube', -27 + i * 18, -d - 1.2, 18, 6, 0.6, 6, c, subdiv=0, outline=0.5)
    P('cube', 0, 0, 34, w + 6, d + 5, 4, ('#245a40', '#163a28', '#3f8a64'), bevel=2, subdiv=1, outline=1.5)
    P('cube', 0, -d - 5, 40, w - 6, 0.8, 5, ('#1c4a33', '#123022', '#2f6b4f'), subdiv=0, outline=0.8)
    t = text('PRENSA', (0, (-d - 6) * D, 40 * H), 8, '#ffd23f', B.ROOT)
    t.scale = (1, 1, H)


def metro():
    root()
    w, d = 80, 35
    P('cube', 0, 6, 8, w, d - 6, 8, ('#3a3540', '#24202a', '#5a5560'), bevel=2, subdiv=0, outline=1.5)
    P('cube', 0, 8, 12, w - 14, d - 16, 5, ('#16131a', '#0b0910', '#2b2733'), subdiv=0, outline=0)
    for i in range(5):
        P('cube', 0, 18 - i * 5, 12 - i * 2.2, w - 16, 2.2, 0.6, ('#c8bea8', '#8a8070', '#e8e0cc'), subdiv=0, outline=0)
    for sx in (-1, 1):
        P('cube', sx * (w - 4), 6, 14, 2, d - 8, 4, ('#c9c2b2', '#7d7566', '#ffffff'), subdiv=0, outline=0.8)
    # The red sign on two posts.
    for sx in (-1, 1): P('cyl', sx * 30, -d + 6, 24, 1.6, 1.6, 24, DARK, subdiv=0, outline=0.6)
    P('cube', 0, -d + 6, 52, 44, 2, 13, RED, bevel=2.5, subdiv=1, outline=1.4)
    P('cube', 0, -d + 3.8, 52, 36, 0.5, 8.5, ('#1b2a6b', '#0e1640', '#3a4a9b'), subdiv=0, outline=0.6)
    t = text('METRO', (0, (-d + 3.0) * D, 52 * H), 11, '#ffffff', B.ROOT)
    t.scale = (1, 1, H)


def puerta():
    root()
    w = 50
    for sx in (-1, 1):
        P('cyl', sx * 15, 0, 34, 5, 5, 34, RED, outline=1.4)
        P('cyl', sx * 15, 0, 3, 7, 7, 3, STONE, subdiv=0, outline=1.0)
    P('cube', 0, 0, 66, 26, 5, 3.5, GOLD, bevel=1, subdiv=0, outline=1.2)
    P('cube', 0, 0, 74, 34, 9, 4, GREEN, bevel=2, subdiv=1, outline=1.4)
    P('cone', 0, 0, 80, 30, 8, 5, GREEN, subdiv=0, outline=1.2, tip=0.5)
    for sx in (-1, 1): P('cone', sx * 34, 0, 79, 2.4, 2.4, 5, GOLD, rot=(0, sx * 0.6, 0), subdiv=0, outline=0.6)


def bicis():
    """A row of shared bikes, parked at an angle so their frames read from the camera."""
    root()
    P('cube', 0, 8, 2, 50, 3, 2, ('#55505d', '#35303d', '#7a7580'), subdiv=0, outline=0.8)
    cols = [('#e8362b', '#8a1a14', '#ff8a6a'), GOLD, ('#6bd5ff', '#2f7fb8', '#d6f1ff'), ('#ff5fa2', '#a8306a', '#ffb0d6')]
    for i, c in enumerate(cols):
        bk = B.pivot('bike', (-36 + i * 24, 0, 0), B.ROOT); bk.rotation_euler = (0, 0, math.radians(-35))
        for wx in (-9, 9):
            part('torus', (wx, 0, 7), (6.5, 6.5, 6.5), DARK, bk, rot=(math.pi / 2, 0, 0), minor=0.16, subdiv=0, outline=0.6, segs=20)
        curve([(-9, 0, 7), (-1, 0, 14), (9, 0, 7)], 1.2, c[0], bk)
        curve([(-1, 0, 14), (6, 0, 15), (9, 0, 7)], 1.0, c[0], bk)
        curve([(6, 0, 15), (7, 0, 19)], 1.0, c[0], bk)
        curve([(7, -5, 19), (7, 5, 19)], 0.8, '#2b2733', bk)
        part('cube', (-2, 0, 16), (3.5, 1.6, 0.8), DARK, bk, subdiv=0, outline=0.4)
        part('cube', (10.5, 0, 13), (2.5, 3.5, 2), c, bk, subdiv=0, outline=0.5)  # front basket


SET = [('farola', farola), ('farolillo', farolillo), ('arbol', arbol), ('fuente', fuente), ('estatua', estatua),
       ('pagoda', pagoda), ('terraza', terraza), ('kiosco', kiosco), ('metro', metro), ('puerta', puerta), ('bicis', bicis)]


GRANITE = ('#e6d6b4', '#a8946e', '#fff4dc'); MARBLE = ('#f1ece2', '#b9b0a0', '#ffffff'); NAVY = ('#1d1a2c', '#100e1a', '#2f2b44')
BRONZE = ('#3c7a5a', '#244a36', '#7fc09a'); BLUE = ('#2c5fb8', '#183a7a', '#6a9aef'); JADE = ('#2f9a7a', '#1c6050', '#6ad0b0')
CREAM = ('#f3efe4', '#c9c2b2', '#ffffff'); WOOD = ('#7a4a2a', '#4a2a16', '#a87048')


def alcala():
    """Puerta de Alcalá: five openings (three arches), columns, attic and the crest on top."""
    root()
    w, d = 108, 20
    P('cube', 0, 0, 4, w + 6, d + 6, 4, GRANITE, bevel=1.5, subdiv=0, outline=1.4)
    P('cube', 0, 0, 52, w, d, 44, GRANITE, bevel=1.5, subdiv=0, outline=1.6)
    # Openings: arches in the middle three bays, square doors at the ends.
    for i, x in enumerate((-80, -40, 0, 40, 80)):
        arch = i in (1, 2, 3)
        hgt = 52 if i == 2 else 44
        P('cube', x, -d - 0.6, 8 + hgt / 2 - (6 if arch else 0), 11 if arch else 9, 0.6, hgt / 2 - (6 if arch else 0), NAVY, subdiv=0, outline=0)
        if arch: P('cyl', x, -d - 0.6, 8 + hgt - 12, 11, 0.6, 11, NAVY, rot=(math.pi / 2, 0, 0), vertices=24, subdiv=0, outline=0)
        # Keystone and a little lion head over the arches.
        if arch: P('cube', x, -d - 1.5, 8 + hgt + 1, 3, 1.5, 4, GRANITE, subdiv=0, outline=0.8)
    # Columns between the bays.
    for x in (-60, -20, 20, 60):
        for s in (-1, 1):
            P('cyl', x + s * 5, -d - 3, 48, 2.6, 2.6, 38, GRANITE, subdiv=0, outline=1.0)
            P('cube', x + s * 5, -d - 3, 88, 3.6, 3.6, 2, GRANITE, subdiv=0, outline=0.8)
    P('cube', 0, -2, 98, w + 4, d + 4, 4, GRANITE, bevel=1, subdiv=0, outline=1.4)
    # Attic with the inscription panel and pediment.
    P('cube', 0, 0, 112, 44, d - 4, 10, GRANITE, bevel=1, subdiv=0, outline=1.4)
    P('cube', 0, -d + 3.4, 112, 30, 0.5, 6, ('#cdbb94', '#8f7c58', '#efe2c4'), subdiv=0, outline=0.5)
    P('cyl', 0, 0, 120, 12, d - 4, 46, GRANITE, vertices=3, rot=(0, -math.pi / 2, 0), subdiv=0, outline=1.2)
    # The crest: shield flanked by figures, in bronze-grey stone.
    P('cube', 0, -2, 138, 7, 3, 9, ('#d6c08a', '#9a8452', '#f4e2b0'), bevel=2, subdiv=1, outline=1.0)
    for s in (-1, 1):
        P('sphere', s * 14, -2, 134, 4, 3, 7, GRANITE, subdiv=1, outline=0.8)
        P('sphere', s * 14, -2, 143, 2.6, 2.6, 2.6, GRANITE, subdiv=1, outline=0.6)
        # Trophies (armour piles) over the side bays.
        P('sphere', s * 82, -2, 108, 6, 4, 8, GRANITE, subdiv=1, outline=0.8)


def cibeles():
    """Cibeles: the goddess on her chariot pulled by two lions, in a round basin."""
    root()
    r = 70
    P('cyl', 0, 0, 6, r, r * 0.72, 6, MARBLE, vertices=48, outline=1.6)
    P('cyl', 0, 0, 9, r - 9, (r - 9) * 0.72, 3.5, ('#2f7fb8', '#1c5a8a', '#6bd5ff'), vertices=48, subdiv=0, outline=0)
    P('cube', 0, 6, 16, 34, 20, 8, ('#a8a090', '#6a6458', '#cfc8b8'), bevel=3, subdiv=1, outline=1.2)
    # Chariot with big wheels.
    P('cube', 6, 4, 32, 18, 12, 10, MARBLE, bevel=3, subdiv=1, outline=1.2)
    for s in (-1, 1): P('cyl', 6 + s * 2, 4 - s * 14, 28, 10, 2, 10, MARBLE, rot=(math.pi / 2, 0, 0), vertices=20, subdiv=0, outline=1.0)
    # The goddess, seated, with crown and sceptre.
    P('sphere', 8, 4, 50, 9, 8, 12, MARBLE, outline=1.2)
    P('sphere', 8, 2, 66, 5.5, 5.5, 6, MARBLE, outline=1.0)
    P('cyl', 8, 2, 73, 4.5, 4.5, 2.5, ('#d6c08a', '#9a8452', '#f4e2b0'), subdiv=0, outline=0.6)
    P('cyl', -2, -2, 58, 0.9, 0.9, 16, ('#d6c08a', '#9a8452', '#f4e2b0'), rot=(0, -0.3, 0), subdiv=0, outline=0.4)
    # Two lions pulling to the left.
    for y in (-8, 12):
        P('sphere', -22, y, 28, 11, 6, 7, ('#d8cfa8', '#9a9070', '#f4ecd0'), outline=1.0)
        P('sphere', -34, y, 34, 6.5, 6.5, 6.5, ('#c8a868', '#8a6a38', '#e8cc90'), outline=1.0)
        P('sphere', -37, y - 2, 33, 3, 3, 3, ('#d8cfa8', '#9a9070', '#f4ecd0'), subdiv=1, outline=0.6)
        for lx in (-28, -16): P('cyl', lx, y, 21, 1.8, 1.8, 5, ('#d8cfa8', '#9a9070', '#f4ecd0'), subdiv=0, outline=0.6)
    # Water jets.
    for i in range(8):
        a = i / 8 * math.tau
        P('sphere', math.cos(a) * 50, math.sin(a) * 34, 16, 2.4, 2.4, 6, ('#d6f1ff', '#9fd6ff', '#ffffff'), subdiv=1, outline=0)


def churreria():
    """A churros stall: striped awning, counter with a pot of chocolate and a sign."""
    root()
    w, d = 45, 26
    P('cube', 0, 0, 16, w, d, 16, CREAM, bevel=2, subdiv=0, outline=1.4)
    P('cube', 0, -d - 0.5, 20, w - 6, 0.5, 7, ('#ffe7a8', '#d9c07a', '#fff8e0'), subdiv=0, outline=0.5)
    # Churros on the counter and a cup of chocolate.
    for i in range(5): P('cyl', -22 + i * 7, -d - 4, 33, 1.3, 1.3, 7, ('#d8952a', '#9a5a14', '#f4c060'), rot=(0, 1.2, 0.3), subdiv=0, outline=0.5)
    P('cyl', 18, -d - 4, 34, 4, 4, 3, ('#5a2e18', '#341a0c', '#7a4a2a'), subdiv=0, outline=0.6)
    P('cube', 0, -d - 3, 32, w - 2, 3, 1.4, WOOD, subdiv=0, outline=0.8)
    # Red and white striped awning.
    for i in range(8):
        P('cube', -w + 6 + i * 12.5, -d / 2 - 4, 44, 6.25, d + 8, 2, RED if i % 2 == 0 else CREAM, rot=(-0.18, 0, 0), subdiv=0, outline=1.0)
    P('cube', 0, 2, 58, 30, 2, 8, RED, bevel=2, subdiv=1, outline=1.2)
    t = text('CHURROS', (0, (-0.5) * D, 58 * H), 9, '#fff3b0', B.ROOT); t.scale = (1, 1, H)


def ratonperez():
    """Calle del Arenal: the tiny house of the Ratoncito Pérez, a shop window with a mouse and his biscuit tin."""
    root()
    w, d = 30, 18
    P('cube', 0, 0, 30, w, d, 30, ('#c9a27a', '#8a6a48', '#ead0a8'), bevel=1.5, subdiv=0, outline=1.4)
    P('cube', 0, -d - 0.5, 26, 18, 0.6, 14, ('#ffcf7a', '#c89040', '#fff0c0'), subdiv=0, outline=0.8)
    P('cube', 0, -d - 1, 41, 22, 1.5, 2, WOOD, subdiv=0, outline=0.6)
    # The mouse in the window: grey body, big round ears, red bow tie, glasses.
    P('sphere', 0, -d - 1.5, 18, 5, 3, 6, ('#a8a0b0', '#6a6274', '#d0c8d8'), outline=0.8)
    P('sphere', 0, -d - 2, 27, 4, 3.5, 4, ('#a8a0b0', '#6a6274', '#d0c8d8'), outline=0.8)
    for s in (-1, 1): P('sphere', s * 4.5, -d - 1.8, 32, 3, 1, 3, ('#ff9ab0', '#a8506a', '#ffd0dc'), subdiv=1, outline=0.6)
    P('cube', 0, -d - 3, 22.5, 2.2, 0.5, 1.2, RED, subdiv=0, outline=0.3)
    P('cube', 8, -d - 2, 14, 4, 3, 3, GOLD, bevel=1, subdiv=1, outline=0.6)
    # Roof and sign.
    P('cube', 0, 0, 62, w + 4, d + 4, 2, ('#5a2f2a', '#3a1d1a', '#8a4a40'), subdiv=0, outline=1.2)
    P('cube', 0, -d - 1, 52, 24, 0.8, 6, ('#1c4a33', '#123022', '#2f6b4f'), subdiv=0, outline=0.8)
    t = text('RATÓN PÉREZ', (0, (-d - 2) * D, 52 * H), 4.4, '#ffd23f', B.ROOT); t.scale = (1, 1, H)


def chimeneas():
    """La Casa de las Siete Chimeneas: a two-storey house with its seven chimneys (and its famous ghost)."""
    root()
    w, d = 70, 26
    P('cube', 0, 0, 34, w, d, 34, ('#d8a070', '#9a6440', '#f4c898'), bevel=1, subdiv=0, outline=1.5)
    for x in (-48, -24, 0, 24, 48):
        for z in (18, 48):
            P('cube', x, -d - 0.5, z, 6, 0.6, 8, ('#2a2238', '#16121e', '#3a3250'), subdiv=0, outline=0.6)
            P('cube', x, -d - 1.2, z - 8.5, 7.5, 1.5, 1, CREAM, subdiv=0, outline=0.4)
    P('cube', 0, -d - 0.7, 14, 6, 0.6, 12, WOOD, subdiv=0, outline=0.6)
    # A sloped roof and the seven chimneys.
    P('cube', 0, 0, 70, w + 4, d + 4, 2, ('#8a3a2a', '#5a2018', '#b85a44'), subdiv=0, outline=1.2)
    P('cyl', 0, 0, 72, 14, d + 2, w + 2, ('#8a3a2a', '#5a2018', '#b85a44'), vertices=3, rot=(0, -math.pi / 2, 0), subdiv=0, outline=1.2)
    for i in range(7):
        x = -54 + i * 18; y = (-8 if i % 2 else 8)
        P('cube', x, y, 88, 3.5, 3.5, 9, ('#c88a5a', '#8a5a34', '#e8b080'), subdiv=0, outline=0.8)
        P('cube', x, y, 98, 4.5, 4.5, 1.2, ('#8a5a34', '#5a3a20', '#b0805a'), subdiv=0, outline=0.6)


def cielo():
    """Templo del Cielo: three white marble terraces, a round red hall and three blue roofs."""
    root().scale = (U * 1.32,) * 3
    for i, r in enumerate((70, 58, 46)):
        P('cyl', 0, 0, 4 + i * 8, r, r * 0.72, 4, MARBLE, vertices=48, subdiv=0, outline=1.3)
        P('torus', 0, 0, 8.5 + i * 8, r - 1, (r - 1) * 0.72, 1, MARBLE, minor=0.06, segs=48, subdiv=0, outline=0.6)
    z = 28
    for i, (r, h) in enumerate(((34, 18), (26, 14), (18, 12))):
        P('cyl', 0, 0, z + h / 2, r * 0.8, r * 0.8 * 0.72, h / 2, RED, vertices=32, subdiv=0, outline=1.2)
        P('cyl', 0, 0, z + h * 0.75, r * 0.8 + 0.4, r * 0.8 * 0.72 + 0.4, 1.5, JADE, vertices=32, subdiv=0, outline=0.6)
        z += h
        P('cone', 0, 0, z + 5, r * 1.18, r * 1.18 * 0.72, 5, BLUE, vertices=40, tip=0.55, subdiv=0, outline=1.4)
        z += 6
    P('sphere', 0, 0, z + 6, 4.5, 4.5, 6, GOLD, subdiv=1, outline=0.8)
    P('cyl', 0, 0, z + 1, 2, 2, 3, GOLD, subdiv=0, outline=0.6)


def leon():
    """A stone guardian lion on its plinth, curly mane and a ball under one paw."""
    root().scale = (U * 1.5,) * 3
    stone = ('#bdb6aa', '#7d766a', '#e0dace')
    P('cube', 0, 0, 8, 14, 11, 8, stone, bevel=1.5, subdiv=0, outline=1.2)
    P('sphere', 0, 2, 26, 9, 8, 10, stone, outline=1.1)
    P('sphere', 0, -4, 40, 9, 8, 9, stone, outline=1.1)
    for s in (-1, 1):
        for z in (36, 44): P('sphere', s * 7, -6, z, 3, 3, 3, stone, subdiv=1, outline=0.6)
        P('cyl', s * 6, -6, 20, 2.6, 2.6, 6, stone, subdiv=0, outline=0.8)
    P('sphere', 0, -11, 38, 4, 2.4, 3, stone, subdiv=1, outline=0.7)
    for s in (-1, 1): P('sphere', s * 3.5, -11.5, 42.5, 1.4, 0.8, 1.4, ('#2a2238', '#16121e', '#3a3250'), subdiv=0, outline=0)
    P('sphere', 7, -9, 19, 4, 4, 4, stone, subdiv=1, outline=0.8)


def baozi():
    """A hutong stall of steamed buns: bamboo steamers stacked high, red lanterns and steam."""
    root()
    w, d = 45, 26
    P('cube', 0, 0, 14, w, d, 14, WOOD, bevel=1.5, subdiv=0, outline=1.4)
    P('cube', 0, -d - 0.5, 16, w - 6, 0.5, 7, RED, subdiv=0, outline=0.5)
    bamboo = ('#d8b060', '#9a7a34', '#f4d890')
    for x in (-24, 0, 24):
        for k in range(3 if x else 4):
            P('cyl', x, -6, 30 + k * 7, 10, 7, 3.2, bamboo, vertices=24, subdiv=0, outline=0.8)
        P('cone', x, -6, 30 + (3 if x else 4) * 7 - 1, 10.5, 7.5, 3, bamboo, vertices=24, tip=0.2, subdiv=0, outline=0.8)
        for k in range(2): P('sphere', x + (k - 0.5) * 6, -6, 30 + (3 if x else 4) * 7 + 6 + k * 6, 3 + k, 3 + k, 3 + k, ('#ffffff', '#d8e0f0', '#ffffff'), subdiv=1, outline=0)
    for s in (-1, 1):
        P('cyl', s * (w - 2), -d, 30, 1.2, 1.2, 30, WOOD, subdiv=0, outline=0.6)
        P('sphere', s * (w - 2), -d - 2, 54, 6, 6, 7, RED, outline=1.0)
        P('cyl', s * (w - 2), -d - 2, 61, 3.5, 3.5, 1, GOLD, subdiv=0, outline=0.4)
    P('cube', 0, -d, 62, w, 2, 1.6, WOOD, subdiv=0, outline=0.8)
    P('cube', 0, 2, 70, 22, 1.5, 6, RED, bevel=1.5, subdiv=1, outline=1.0)
    for i in range(3): P('sphere', -12 + i * 12, 0.2, 70, 2.6, 0.6, 2.6, GOLD, subdiv=1, outline=0)


def dragones():
    """El Muro de los Nueve Dragones: a glazed-tile screen with dragons over waves, under a yellow tiled roof."""
    root()
    w, d = 112, 10
    P('cube', 0, 0, 6, w + 4, d + 3, 6, MARBLE, bevel=1, subdiv=0, outline=1.3)
    P('cube', 0, 0, 40, w, d, 28, ('#2a6aa8', '#18407a', '#5a9ad8'), bevel=1, subdiv=0, outline=1.5)
    # Waves along the bottom.
    for i in range(14):
        P('sphere', -w + 8 + i * 16, -d - 0.4, 16, 8, 1, 4, ('#6ad0e0', '#2f8a9a', '#b0f0f8'), subdiv=1, outline=0.5)
    cols = [GOLD, ('#e8e4dc', '#a8a49c', '#ffffff'), ('#ff8a1f', '#a8500a', '#ffc070'), JADE, GOLD, ('#ff5a3a', '#a82a1a', '#ffa080'), JADE, ('#e8e4dc', '#a8a49c', '#ffffff'), GOLD]
    for i, c in enumerate(cols):
        x = -96 + i * 24; z = 42 + (6 if i % 2 else -2)
        # A dragon: a wavy body of beads, a head and a pearl.
        curve([(x - 9 + k * 2.6, -d - 1.5, (z + math.sin(k * 0.9 + i) * 6) * H) for k in range(9)], 2.4, c[0], B.ROOT)
        P('sphere', x + 14, -d - 2, z + math.sin(8 * 0.9 + i) * 6 + 2, 4.6, 2, 3.6, c, subdiv=1, outline=0.7)
        P('cone', x + 13, -d - 2, z + math.sin(8 * 0.9 + i) * 6 + 7, 1.2, 1, 3, c, subdiv=0, outline=0.4)
        P('sphere', x + 6, -d - 2, z + 13, 1.8, 1, 1.8, ('#ffffff', '#d0d8e0', '#ffffff'), subdiv=1, outline=0.4)
    P('cube', 0, 0, 72, w + 8, d + 6, 4, ('#f2c230', '#9a6a10', '#fff0a0'), bevel=1.5, subdiv=0, outline=1.4)
    P('cyl', 0, 0, 76, 8, d + 5, w + 6, ('#f2c230', '#9a6a10', '#fff0a0'), vertices=3, rot=(0, -math.pi / 2, 0), subdiv=0, outline=1.2)
    for s in (-1, 1): P('cone', s * (w + 6), 0, 80, 2.6, 2.6, 5, GOLD, rot=(0, s * 0.6, 0), subdiv=0, outline=0.6)


SET += [('alcala', alcala), ('cibeles', cibeles), ('churreria', churreria), ('ratonperez', ratonperez), ('chimeneas', chimeneas),
        ('cielo', cielo), ('leon', leon), ('baozi', baozi), ('dragones', dragones)]

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for name, build in SET:
        if B.ONLY and name not in B.ONLY: continue
        sc = B.setup_scene()
        build()
        sc.render.filepath = os.path.join(OUT, f'{name}.png')
        bpy.ops.render.render(write_still=True)
        print('rendered', name, flush=True)
