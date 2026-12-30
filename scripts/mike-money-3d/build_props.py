"""
MIKE&MONEY · 3D toon street furniture for Madrid and Pekín.

Models are built in sprite units (1 unit = one game unit; the root is scaled by 1/74 to metres) with the same
toon shading, outline and 28-degree camera as the cast, but facing the camera straight on. Ground depth is
stretched by 1/sin(28°) so a footprint looks on screen as deep as the obstacle's collision box.
Each prop renders into a 260 x 300 unit cell with its footprint centre at (130, 220); pack_props.py crops them
into public/arcade/mike-money/props-3d-v8.webp plus src/arcade/mike/props3d.ts.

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
    # MM47: about 2.6 Mike-heights tall (was 1.6).
    P('cyl', 0, 0, 72, 2.8, 2.8, 68, DARK, subdiv=0, outline=1.0)
    P('cone', 0, 0, 143, 7, 7, 3, DARK, subdiv=0, outline=1.0)
    P('cube', 0, 0, 151, 8, 8, 7, GLOW, subdiv=0, outline=1.2)
    P('cone', 0, 0, 161, 11.5, 11.5, 4.5, DARK, subdiv=0, outline=1.2)
    P('sphere', 0, 0, 167, 2.2, 2.2, 2.2, DARK, subdiv=0, outline=0.8)


def farolillo():
    root()
    # MM47: a taller post (about 2.2 Mike-heights), lantern 40 units higher.
    P('cyl', 0, 0, 53, 2.2, 2.2, 53, ('#5a3422', '#3a2016', '#7a4a30'), subdiv=0, outline=1.0)
    P('cube', 5, 0, 105, 7, 1.5, 1.5, ('#5a3422', '#3a2016', '#7a4a30'), subdiv=0, outline=0.8)
    P('cyl', 10, 0, 99, 0.5, 0.5, 4, DARK, subdiv=0, outline=0)
    P('sphere', 10, 0, 85, 11, 11, 12, '#ff4a3e', outline=1.4)
    for a in range(8): P('cube', 10 + math.cos(a * math.pi / 4) * 10.6, math.sin(a * math.pi / 4) * 10.6, 85, 0.6, 0.6, 8, ('#a82018', '#6a1210', '#d84a3a'), subdiv=0, outline=0)
    P('cyl', 10, 0, 96, 6.5, 6.5, 1.6, GOLD, subdiv=0, outline=0.8)
    P('cyl', 10, 0, 74, 6.5, 6.5, 1.6, GOLD, subdiv=0, outline=0.8)
    P('cyl', 10, 0, 67, 0.8, 0.8, 4, GOLD, subdiv=0, outline=0)


LEAVES = ('#5e5e5e', '#858585', '#b6b6b6')  # MM53: greys that take each tree's own colour in the game


def arbol():
    """A layered crown over a forked trunk: dark underneath, brighter leaves on top. The game gives it its colour."""
    root()
    k = 1.6; bark = ('#6a4428', '#3e2716', '#8a5e3a')
    P('cone', 0, 0, 14 * k, 5.6 * k, 5.6 * k, 14 * k, bark, tip=0.6, outline=1.0)
    for a, l in ((0.5, 14), (2.5, 13), (4.4, 12)):
        curve([(0, 0, 22 * k * H), (math.cos(a) * l * k * 0.6, math.sin(a) * l * k * 0.6, 32 * k * H), (math.cos(a) * l * k, math.sin(a) * l * k, 42 * k * H)], 2.2 * k, bark[0], B.ROOT)
    crown = [(-13, 2, 40, 14, 0), (13, 3, 41, 14, 0), (0, -10, 39, 13, 0), (1, 11, 42, 14, 0), (-9, -7, 48, 13, 1), (10, -6, 50, 13, 1), (0, 6, 54, 15, 1), (-14, 6, 51, 10, 1), (15, 5, 53, 9, 1), (-5, -7, 58, 10, 2), (7, -3, 61, 9.5, 2), (-1, 3, 66, 9, 2), (-11, 0, 57, 7.5, 2), (13, -8, 56, 6, 2)]
    for x, y, z, r, tone in crown:
        P('sphere', x * k, y * k, z * k, r * k, r * k * 0.95, r * k * 0.8, LEAVES[tone], tag='tint', outline=1.3 if tone < 2 else 0)
    for i in range(16):
        a, r = i * 2.4, 11 + (i * 7) % 9
        P('sphere', math.cos(a) * r * k, math.sin(a) * r * k, (62 - r * 0.75 + (i % 3) * 2) * k, 2.6 * k, 2.6 * k, 2 * k, LEAVES[2], tag='tint', outline=0)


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


BRICK = ('#c0603a', '#7a3420', '#e88a60'); WATER = ('#2f7fb8', '#1c5a8a', '#6bd5ff'); GLASS = ('#bfe6ff', '#7aa8c8', '#ffffff')
YELLOW = ('#f2c230', '#9a6a10', '#fff0a0'); GREY = ('#8a8496', '#55505d', '#b8b2c4')


def prism(x, y, z, half_w, depth, height, mat, **kw):
    """A gabled roof: a triangular prism along x, apex up."""
    kw.setdefault('outline', 1.2)
    return P('cyl', x, y, z, height, depth, half_w, mat, vertices=3, rot=(0, -math.pi / 2, 0), subdiv=0, **kw)


def reloj():
    """Real Casa de Correos, Puerta del Sol: brick and stone facade with the New Year clock tower and its ball."""
    root()
    w, d = 108, 22
    P('cube', 0, 0, 34, w, d, 34, BRICK, bevel=1, subdiv=0, outline=1.5)
    P('cube', 0, 0, 2, w + 2, d + 2, 2, GRANITE, subdiv=0, outline=1.0)
    for x in range(-90, 91, 20):
        for z in (20, 50):
            P('cube', x, -d - 0.5, z, 5, 0.6, 8, ('#2a2238', '#16121e', '#3a3250'), subdiv=0, outline=0.5)
            P('cube', x, -d - 1.2, z - 9, 6.5, 1.4, 1, GRANITE, subdiv=0, outline=0.4)
    P('cube', 0, -d - 1, 24, 14, 1, 22, GRANITE, subdiv=0, outline=0.8)
    P('cube', 0, 0, 70, w + 3, d + 3, 2.5, GRANITE, subdiv=0, outline=1.2)
    # Clock tower.
    P('cube', 0, 0, 84, 14, 12, 12, GRANITE, bevel=1, subdiv=0, outline=1.2)
    P('cyl', 0, -12.5, 86, 8, 0.6, 8, CREAM, rot=(math.pi / 2, 0, 0), vertices=32, subdiv=0, outline=0.8)
    P('cube', 0, -13.4, 88, 0.8, 0.3, 5, NAVY, subdiv=0, outline=0); P('cube', 2, -13.4, 86, 3.5, 0.3, 0.8, NAVY, subdiv=0, outline=0)
    P('cube', 0, 0, 100, 10, 9, 4, GRANITE, subdiv=0, outline=1.0)
    for s in (-1, 1): P('cyl', s * 7, 0, 108, 0.8, 0.8, 6, DARK, subdiv=0, outline=0.4)
    P('cyl', 0, 0, 116, 0.8, 0.8, 4, DARK, subdiv=0, outline=0.4)
    P('sphere', 0, 0, 120, 4.5, 4.5, 4.5, GOLD, subdiv=1, outline=0.8)
    for s in (-1, 1): prism(s * 70, 0, 74, 30, d, 8, ('#5a5560', '#35303d', '#7a7580'))


def estanque():
    """El Retiro: the big pond with rowing boats and the Alfonso XII colonnade behind."""
    root()
    r = 100
    P('cyl', 0, 0, 3, r, r * 0.6, 3, GRANITE, vertices=56, subdiv=0, outline=1.4)
    P('cyl', 0, 0, 5, r - 5, (r - 5) * 0.6, 2, WATER, vertices=56, subdiv=0, outline=0)
    # Colonnade with the horseman on top, at the back of the pond.
    P('cube', 0, 64, 22, 60, 6, 18, GRANITE, bevel=1, subdiv=0, outline=1.2)
    for x in range(-50, 51, 12): P('cyl', x, 57, 22, 2.2, 2.2, 17, GRANITE, subdiv=0, outline=0.8)
    P('cube', 0, 62, 50, 14, 8, 10, GRANITE, subdiv=0, outline=1.0)
    P('sphere', 0, 62, 66, 8, 4, 6, BRONZE, outline=1.0); P('sphere', 2, 62, 76, 3, 3, 4, BRONZE, outline=0.8)
    # Rowing boats.
    for x, y, c in [(-50, -10, RED), (30, -24, CREAM), (-10, 14, ('#3f6fd8', '#23408a', '#7aa0f0')), (56, 8, GOLD)]:
        P('sphere', x, y, 7, 12, 5, 3, c, outline=1.0)
        P('sphere', x, y, 11, 3, 3, 4, ('#ff8a1f', '#a8500a', '#ffc070'), subdiv=1, outline=0.6)
        P('cyl', x, y, 9, 0.6, 0.6, 10, WOOD, rot=(0, 1.2, 0.4), subdiv=0, outline=0.3)


def cristal():
    """Palacio de Cristal del Retiro: an iron and glass hall with a domed centre."""
    root()
    w, d = 60, 34
    P('cube', 0, 0, 4, w + 4, d + 4, 4, GRANITE, subdiv=0, outline=1.2)
    P('cube', 0, 0, 22, w, d, 14, GLASS, bevel=1, subdiv=0, outline=1.3)
    for x in range(-56, 57, 10): P('cube', x, -d - 0.3, 22, 0.6, 0.6, 14, DARK, subdiv=0, outline=0)
    P('cube', 0, -d - 4, 18, 12, 4, 12, GLASS, subdiv=0, outline=1.0)
    P('cyl', 0, 0, 42, 22, 16, 8, GLASS, vertices=32, subdiv=0, outline=1.2)
    P('sphere', 0, 0, 52, 22, 16, 16, GLASS, outline=1.3)
    for a in range(8): P('cube', math.cos(a / 8 * math.tau) * 11, math.sin(a / 8 * math.tau) * 8 - 4, 60, 0.5, 0.5, 6, DARK, subdiv=0, outline=0)
    P('sphere', 0, 0, 70, 2, 2, 2, GOLD, subdiv=0, outline=0.5)


def debod():
    """Templo de Debod: the Egyptian temple, with its pylon gates in a line."""
    root()
    sand = ('#e2c48a', '#a8885a', '#fbe4b0')
    for x, h in [(-48, 30), (-20, 26)]:
        P('cube', x, 0, h / 2 + 4, 8, 8, h / 2, sand, subdiv=0, outline=1.2)
        P('cube', x + 14, 0, h / 2 + 4, 8, 8, h / 2, sand, subdiv=0, outline=1.2)
        P('cube', x + 7, 0, h + 6, 18, 9, 3, sand, subdiv=0, outline=1.0)
    P('cube', 34, 0, 22, 28, 18, 18, sand, bevel=1, subdiv=0, outline=1.4)
    P('cube', 34, 0, 42, 30, 20, 2.5, sand, subdiv=0, outline=1.0)
    P('cube', 34, -18.5, 18, 8, 0.6, 12, NAVY, subdiv=0, outline=0.5)
    P('cube', 34, -19, 34, 14, 0.6, 1.4, ('#3f6fd8', '#23408a', '#7aa0f0'), subdiv=0, outline=0)
    P('cube', 0, 0, 2, 70, 22, 2, ('#2f7fb8', '#1c5a8a', '#6bd5ff'), subdiv=0, outline=0.8)


def felipe():
    """Plaza Mayor: Felipe III on horseback over a stone pedestal."""
    root()
    P('cube', 0, 0, 12, 18, 12, 12, GRANITE, bevel=2, subdiv=1, outline=1.3)
    P('sphere', 0, 0, 34, 14, 6, 8, BRONZE, outline=1.1)
    P('sphere', 12, 0, 44, 4, 3, 7, BRONZE, rot=(0, 0.5, 0), outline=0.9)
    P('sphere', 15, 0, 50, 3.5, 2.5, 3, BRONZE, outline=0.8)
    for x, y in [(-9, -4), (-9, 4), (8, -4), (8, 4)]: P('cyl', x, y, 25, 1.6, 1.6, 6, BRONZE, subdiv=0, outline=0.6)
    P('sphere', -1, 0, 46, 4, 3.5, 6, BRONZE, outline=0.8); P('sphere', -1, 0, 56, 2.6, 2.6, 2.8, BRONZE, outline=0.6)
    P('cyl', -1, 0, 59, 3.4, 3.4, 0.8, BRONZE, subdiv=0, outline=0.4)


def bocata():
    """A bar of squid sandwiches: zinc counter, hanging legs of ham and a chalk board."""
    root()
    w, d = 45, 26
    P('cube', 0, 0, 22, w, d, 22, ('#2f6b4f', '#1c4a33', '#4f9a74'), bevel=1, subdiv=0, outline=1.4)
    P('cube', 0, -d - 0.5, 22, w - 6, 0.6, 14, ('#ffcf7a', '#c89040', '#fff0c0'), subdiv=0, outline=0.6)
    for x in (-24, -8, 8, 24): P('sphere', x, -d - 2, 32, 3.2, 2, 6, ('#a8402a', '#6a2010', '#d87050'), subdiv=1, outline=0.6)
    P('cube', 0, -d - 3, 14, w - 2, 3, 2, ('#b8b8c0', '#7a7a84', '#e8e8f0'), subdiv=0, outline=0.8)
    for i, x in enumerate((-28, -10, 10, 28)):
        P('cyl', x, -d - 4, 19, 5, 2.2, 1.6, ('#e8c070', '#a8803a', '#fff0b0'), rot=(0, 0, 0), subdiv=0, outline=0.5)
    P('cube', 0, 0, 48, w + 3, d + 3, 3, ('#1c4a33', '#123022', '#2f6b4f'), subdiv=0, outline=1.2)
    P('cube', 0, -d - 1, 54, 30, 1, 6, ('#ffd23f', '#a88a10', '#fff0a0'), subdiv=0, outline=0.8)
    t = text('CALAMARES', (0, (-d - 2.8) * D, 54 * H), 6.5, '#2b2733', B.ROOT); t.scale = (1, 1, H)
    P('cube', 44, -d - 6, 12, 7, 1, 10, ('#2b2733', '#16131a', '#4a4555'), subdiv=0, outline=0.8)


def rastro():
    """A Sunday flea-market stall from El Rastro: a canvas awning over boxes of odds and ends."""
    root()
    w, d = 45, 26
    P('cube', 0, 0, 10, w, d, 10, WOOD, subdiv=0, outline=1.2)
    cols = ['#ff5fa2', '#6bd5ff', '#ffd23f', '#7ee08f', '#ff8a1f', '#c8b8e8']
    for i in range(6):
        x = -36 + i * 14.5
        P('cube', x, -6, 23, 6, 8, 3 + (i % 3) * 2, cols[i], bevel=1, subdiv=0, outline=0.6)
    P('sphere', -30, -10, 30, 4, 4, 4, GOLD, subdiv=1, outline=0.6)
    P('cyl', 22, -10, 32, 3, 3, 6, ('#3a3540', '#24202a', '#5a5560'), subdiv=0, outline=0.6)
    for s in (-1, 1): P('cyl', s * (w - 2), -d + 2, 26, 1, 1, 26, WOOD, subdiv=0, outline=0.5)
    P('cube', 0, -4, 52, w + 4, d + 4, 1.2, ('#e8e0cc', '#a89c80', '#fff8e8'), rot=(-0.2, 0, 0), subdiv=0, outline=1.0)


def tiananmen():
    """The gate of Tiananmen, drawn our way: red wall with five arches, white bridges and a double yellow roof."""
    root()
    w, d = 108, 22
    P('cube', 0, 0, 22, w, d, 22, RED, bevel=1, subdiv=0, outline=1.5)
    for x in (-60, -30, 0, 30, 60):
        hg = 14 if x == 0 else 11
        P('cube', x, -d - 0.5, 4 + hg / 2, 5 if x else 6, 0.6, hg / 2, NAVY, subdiv=0, outline=0)
        P('cyl', x, -d - 0.5, 4 + hg, 5 if x else 6, 0.6, 5 if x else 6, NAVY, rot=(math.pi / 2, 0, 0), vertices=20, subdiv=0, outline=0)
    P('cube', 0, -d - 14, 3, w - 10, 6, 3, MARBLE, subdiv=0, outline=1.0)
    P('cube', 0, 0, 46, w * 0.78, d * 0.7, 2, MARBLE, subdiv=0, outline=0.8)
    P('cube', 0, 0, 58, w * 0.7, d * 0.55, 10, RED, subdiv=0, outline=1.2)
    for x in range(-70, 71, 14): P('cyl', x, -d * 0.55 - 1, 58, 1.6, 1.6, 10, RED, subdiv=0, outline=0.6)
    P('cube', 0, 0, 72, w * 0.86, d * 0.8, 3, YELLOW, bevel=1, subdiv=0, outline=1.2)
    P('cube', 0, 0, 80, w * 0.68, d * 0.55, 6, RED, subdiv=0, outline=1.0)
    prism(0, 0, 88, w * 0.72, d * 0.7, 8, YELLOW)
    for s in (-1, 1):
        P('cone', s * w * 0.86, 0, 75, 2, 2, 5, GOLD, rot=(0, s * 0.6, 0), subdiv=0, outline=0.5)
        P('sphere', s * 92, -d - 8, 12, 5, 5, 8, RED, outline=1.0)


def tambor():
    """The Drum Tower: a tall grey brick base with an arch and a red two-roof pavilion holding the drums."""
    root()
    P('cube', 0, 0, 22, 50, 26, 22, ('#7a7884', '#4a4854', '#a8a6b4'), bevel=1, subdiv=0, outline=1.5)
    P('cube', 0, -26.5, 14, 8, 0.6, 9, NAVY, subdiv=0, outline=0); P('cyl', 0, -26.5, 23, 8, 0.6, 8, NAVY, rot=(math.pi / 2, 0, 0), vertices=20, subdiv=0, outline=0)
    P('cube', 0, 0, 56, 40, 20, 12, RED, subdiv=0, outline=1.3)
    for x in range(-36, 37, 9): P('cyl', x, -21, 56, 1.4, 1.4, 12, RED, subdiv=0, outline=0.5)
    for x in (-18, 0, 18): P('cyl', x, -21.5, 56, 6, 1.4, 6, ('#c8352b', '#8a1a14', '#ff8a6a'), rot=(math.pi / 2, 0, 0), vertices=20, subdiv=0, outline=0.6)
    P('cube', 0, 0, 70, 48, 26, 2.5, ('#2f4a3e', '#1c2e26', '#4f7a64'), bevel=1, subdiv=0, outline=1.2)
    P('cube', 0, 0, 78, 34, 16, 6, RED, subdiv=0, outline=1.0)
    prism(0, 0, 86, 40, 20, 8, ('#2f4a3e', '#1c2e26', '#4f7a64'))


def houhai():
    """Houhai lake: willows on the bank and little pedal boats."""
    root()
    r = 90
    P('cyl', 0, 0, 3, r, r * 0.6, 3, ('#bdb6aa', '#7d766a', '#e0dace'), vertices=56, subdiv=0, outline=1.4)
    P('cyl', 0, 0, 5, r - 5, (r - 5) * 0.6, 2, ('#2f8a8a', '#1c5a5a', '#6ad0d0'), vertices=56, subdiv=0, outline=0)
    for x, y, c in [(-36, -6, RED), (20, -20, YELLOW), (40, 16, JADE)]:
        P('cube', x, y, 8, 9, 6, 3, c, bevel=2, subdiv=1, outline=0.8)
        P('sphere', x + 3, y, 14, 5, 4, 4, c, outline=0.8)
    for a in (2.3, 0.8):
        x, y = math.cos(a) * 80, math.sin(a) * 48 + 8
        P('cyl', x, y, 18, 2.5, 2.5, 18, WOOD, subdiv=0, outline=0.8)
        for k in range(5):
            P('sphere', x - 10 + k * 5, y - 2, 30 - abs(k - 2) * 2, 4, 3, 14, ('#7ac060', '#3a7a30', '#b0e890'), outline=0.6)


def siheyuan():
    """A hutong courtyard gate: grey brick, a red door with brass knockers and a small tiled roof."""
    root()
    P('cube', 0, 0, 20, 38, 18, 20, ('#6a6874', '#45434e', '#8e8c98'), subdiv=0, outline=1.4)
    P('cube', 0, -18.5, 15, 10, 0.8, 15, RED, subdiv=0, outline=0.8)
    for s in (-1, 1): P('sphere', s * 3, -19.6, 16, 1.5, 0.6, 1.5, GOLD, subdiv=0, outline=0.3)
    P('cube', 0, -19, 34, 8, 0.6, 2.4, ('#2f4a3e', '#1c2e26', '#4f7a64'), subdiv=0, outline=0.4)
    for s in (-1, 1): P('cube', s * 16, -20, 4, 3, 3, 4, ('#bdb6aa', '#7d766a', '#e0dace'), subdiv=0, outline=0.6)
    prism(0, 0, 41, 42, 21, 7, ('#3a3846', '#22202c', '#5a5866'))
    for s in (-1, 1): P('sphere', s * 28, -22, 34, 4.5, 4.5, 5, RED, outline=0.8)


def mahjong():
    """A folding table of mahjong in the street, with two stools."""
    root()
    P('cube', 0, 0, 14, 18, 14, 1.4, ('#2f8a5a', '#1c5a3a', '#5fc090'), subdiv=0, outline=0.9)
    for x in (-14, 14):
        for y in (-10, 10): P('cyl', x, y, 6, 0.8, 0.8, 7, DARK, subdiv=0, outline=0)
    for i in range(10): P('cube', -12 + i * 2.7, -9, 16.5, 1.1, 1.6, 1.4, CREAM, subdiv=0, outline=0.3)
    for i in range(8): P('cube', -9 + i * 2.7, 9, 16.5, 1.1, 1.6, 1.4, CREAM, subdiv=0, outline=0.3)
    for x in (-24, 24): P('cyl', x, 0, 5, 5, 5, 5, RED, subdiv=0, outline=0.7)


def tanghulu():
    """A cart of tanghulu: candied hawthorn skewers stuck in a straw post."""
    root()
    P('cube', 0, 0, 10, 26, 14, 10, WOOD, subdiv=0, outline=1.2)
    for s in (-1, 1): P('cyl', s * 24, -14, 6, 6, 1.5, 6, DARK, rot=(math.pi / 2, 0, 0), vertices=16, subdiv=0, outline=0.6)
    P('cyl', 0, 0, 36, 6, 6, 18, ('#e8c070', '#a8803a', '#fff0b0'), subdiv=0, outline=0.8)
    for k in range(10):
        a = k / 10 * math.tau
        x, y = math.cos(a) * 8, math.sin(a) * 6
        P('cyl', x * 1.6, y * 1.6, 44 + (k % 3) * 4, 0.4, 0.4, 8, WOOD, rot=(y * 0.06, -x * 0.06, 0), subdiv=0, outline=0)
        for j in range(3): P('sphere', x * (1.7 + j * 0.25), y * (1.7 + j * 0.25), 46 + (k % 3) * 4 + j * 3.4, 2, 2, 2, ('#e8362b', '#8a1a14', '#ff9a7a'), subdiv=0, outline=0.3)


def rickshaw():
    """A red pedal rickshaw with a canopy."""
    root()
    P('cyl', -14, 0, 9, 9, 2, 9, DARK, rot=(math.pi / 2, 0, 0), vertices=20, subdiv=0, outline=0.8)
    P('cyl', 16, -10, 6, 6, 1.6, 6, DARK, rot=(math.pi / 2, 0, 0), vertices=16, subdiv=0, outline=0.6)
    P('cube', -14, 0, 20, 10, 12, 6, RED, bevel=2, subdiv=1, outline=1.0)
    P('cube', -18, 0, 28, 4, 12, 8, RED, bevel=1, subdiv=0, outline=0.8)
    P('cube', -12, 0, 42, 14, 14, 1.2, YELLOW, rot=(0, -0.2, 0), subdiv=0, outline=0.9)
    curve([(-4, 0, 16 * H), (12, -6, 14 * H), (16, -10, 6 * H)], 1.2, '#2b2733', B.ROOT)
    P('cube', 8, -6, 22, 3, 2, 1, DARK, subdiv=0, outline=0.4)


SET += [('reloj', reloj), ('estanque', estanque), ('cristal', cristal), ('debod', debod), ('felipe', felipe), ('bocata', bocata), ('rastro', rastro),
        ('tiananmen', tiananmen), ('tambor', tambor), ('houhai', houhai), ('siheyuan', siheyuan), ('mahjong', mahjong), ('tanghulu', tanghulu), ('rickshaw', rickshaw)]


# ── City blocks: rows of houses along the avenues (facade to the street and the camera), 200 x 50 units. ──
OCHRE = ('#e3a95c', '#a8683a', '#ffd49a'); SHUTTER = ('#2f7a54', '#1c4a33', '#5fb07f'); IRON = ('#1d1a22', '#0e0c12', '#3a3542')
TERRA = ('#b8553a', '#7a2f1e', '#e08060'); PLUM = ('#7a3a5a', '#4a1e34', '#a85a80'); TILE = ('#4a4a58', '#2a2a34', '#6a6a7a')


NIGHT = '#2a2445'; LIT_WINDOW = '#ffb13d'; NEON_PINK = '#ff3fa1'; NEON_BLUE = '#3fe0fe'
WALL = ('#858585', '#a6a6a6', '#6a6a6a')  # MM53: walls take each house's own colour in the game


def madrid_house(floors, trim, awning, sign, neon, extra):
    """MM53: a Madrid block with real depth: lit windows, balconies with geraniums, a striped awning, neon and a tiled roof."""
    root()
    w, d = 85, 25; h = 22 + 15 * floors; top = h * 2
    P('cube', 0, 0, h, w, d, h, WALL[0], tag='tint', bevel=1, subdiv=0, outline=1.5)
    P('cube', 0, -1, 20, w + 1.5, d + 1, 20, ('#d8c8b4', '#a8937c', '#f4e8d8'), subdiv=0, outline=0.8)
    P('cube', 0, -1, 3, w + 3, d + 2.5, 3, GRANITE, subdiv=0, outline=0.6)
    P('cube', 0, -1, 41, w + 3, d + 3, 1.8, trim, subdiv=0, outline=0.6)
    for sx in (-1, 1):  # quoins down both corners
        for z in range(48, int(top) - 6, 20): P('cube', sx * (w - 3), -d - 0.4, z, 4.4 if z % 2 else 3.2, 1, 4.6, trim, subdiv=0, outline=0)
    for f in range(floors):
        z = 60 + f * 30
        P('cube', 0, -d - 0.6, z - 15.5, w, 1, 0.9, trim, subdiv=0, outline=0)
        for i, x in enumerate((-64, -32, 0, 32, 64)):
            lit = (i * 3 + f * 5 + extra) % 4 < 2
            P('cube', x, -d - 0.6, z, 8.6, 0.9, 11.6, trim, subdiv=0, outline=0.5)
            P('cube', x, -d - 1.4, z, 6.4, 0.6, 9.6, LIT_WINDOW if lit else NIGHT, subdiv=0, outline=0)
            P('cube', x, -d - 2, z, 0.6, 0.4, 9.6, trim, subdiv=0, outline=0)
            for sx in (-1, 1): P('cube', x + sx * 11.4, -d - 1.6, z, 2.7, 0.7, 10.4, SHUTTER if extra % 2 else ('#7a4030', '#4a2418', '#a86850'), rot=(0, 0, sx * -0.25), subdiv=0, outline=0)
            if (i + f) % 2 == 0:
                P('cube', x, -d - 5.4, z - 11, 12.5, 5, 0.9, trim, subdiv=0, outline=0.5)
                P('cube', x, -d - 10, z - 3.6, 12.5, 0.4, 0.5, IRON, subdiv=0, outline=0)
                for b in range(-4, 5): P('cube', x + b * 3, -d - 10, z - 7.3, 0.35, 0.35, 3.8, IRON, subdiv=0, outline=0)
                P('cube', x, -d - 10.6, z - 3.4, 10, 1.8, 1.8, '#4f9a4a', subdiv=0, outline=0)
                for b, c in ((-7, '#ff4a66'), (0, '#ff8ab8'), (7, '#ff4a66')): P('cone', x + b, -d - 10.8, z - 0.4, 3.2, 2.6, 2.4, c, rot=(0, 0, 0), subdiv=0, outline=0)
    # The shop: a lit window, a striped awning, its sign and a neon blade on the corner.
    P('cube', -30, -d - 2.4, 17, 34, 0.6, 12, '#ffe7a8', subdiv=0, outline=0.6)
    for x in (-52, -30, -8): P('cube', x, -d - 3, 17, 0.8, 0.5, 12, IRON, subdiv=0, outline=0)
    P('cube', 34, -d - 2.4, 15, 10, 0.8, 15, WOOD, subdiv=0, outline=0.6); P('cube', 34, -d - 3.2, 19, 6.5, 0.4, 8, LIT_WINDOW, subdiv=0, outline=0)
    for k in range(10): P('cube', -61.5 + k * 7, -d - 11, 32, 3.5, 11, 1, awning if k % 2 else ('#fff4e4', '#d8c8b8', '#ffffff'), rot=(-0.45, 0, 0), subdiv=0, outline=0.5)
    P('cube', 22, -d - 3, 36, 44, 1, 6.4, ('#1d1a2c', '#100e1a', '#2f2b44'), subdiv=0, outline=0.6)
    t = text(sign, (22 * D, (-d - 4.4) * D, 37 * H), 9, neon, B.ROOT); t.scale = (1, 1, H)
    P('cube', 73, -d - 9, 66, 3, 8, 20, ('#1d1a2c', '#100e1a', '#2f2b44'), subdiv=0, outline=0.6)
    for k, c in enumerate((neon, LIT_WINDOW, neon)): P('cube', 73, -d - 9, 54 + k * 12, 3.6, 5.5, 4, c, subdiv=0, outline=0)
    # Cornice, tiled hip roof with ribs, dormers with light, chimneys and an aerial.
    P('cube', 0, 0, top + 1.5, w + 5, d + 5, 2.6, trim, subdiv=0, outline=1.0)
    P('cube', 0, 0, top - 4, w + 2.5, d + 2.5, 2, trim, subdiv=0, outline=0)
    prism(0, 0, top + 10, w + 3, d + 4, 15, TERRA)
    for k in range(13): P('cyl', -78 + k * 13, -12.5, top + 14, 1.6, 1.6, 15.5, ('#d8704c', '#8a3a24', '#f0a080'), rot=(-0.78, 0, 0), vertices=4, subdiv=0, outline=0)
    P('cyl', 0, 0, top + 25.5, 2, 2, w + 2, ('#d8704c', '#8a3a24', '#f0a080'), rot=(0, math.pi / 2, 0), vertices=4, subdiv=0, outline=0)
    for x in (-44, 4, 50):
        P('cube', x, -d * 0.72, top + 12, 7.5, 6, 8, trim, subdiv=0, outline=0.7); P('cube', x, -d * 0.72 - 6.4, top + 12, 4.4, 0.6, 5.6, LIT_WINDOW if x != 4 else NIGHT, subdiv=0, outline=0)
        P('cyl', x, -d * 0.72 - 1, top + 23, 11, 8, 7, TERRA, rot=(math.pi / 2, 0, 0), vertices=3, subdiv=0, outline=0.6)
    for x in (-66, 27): P('cube', x, 8, top + 26, 5, 5, 11, ('#c88a5a', '#8a5a34', '#e8b080'), subdiv=0, outline=0.6); P('cube', x, 8, top + 37, 6.2, 6.2, 1.4, TERRA, subdiv=0, outline=0)
    P('cube', 70, 8, top + 34, 0.6, 0.6, 14, IRON, subdiv=0, outline=0)
    for k in range(3): P('cube', 70, 8, top + 38 + k * 4, 6 - k, 0.4, 0.4, IRON, subdiv=0, outline=0)


def casa_m1(): madrid_house(4, CREAM, ('#d23a2c', '#8a1a14', '#ff8a6a'), 'VERMÚ', NEON_PINK, 0)
def casa_m2(): madrid_house(5, ('#f0dcc0', '#b89a78', '#fff4e0'), ('#2f7a54', '#1c4a33', '#5fb07f'), 'CHURROS', LIT_WINDOW, 1)
def casa_m3(): madrid_house(3, CREAM, ('#2c5fb8', '#183a7a', '#6a9aef'), 'DISCOS', NEON_BLUE, 2)


def eaves(z, half, depth, roof, rib):
    """A curved Chinese roof skirt: a sloping tiled band, ribs and corners that turn up."""
    P('cube', 0, 0, z, half, depth, 1.6, roof, subdiv=0, outline=0.9)
    P('cube', 0, -depth + 1, z - 2.4, half - 2, 1.4, 1.2, GOLD, subdiv=0, outline=0)
    for k in range(14): P('cyl', -half + 5 + k * (half * 2 - 10) / 13, -depth * 0.78, z + 2.6, 1.3, 1.3, depth * 0.3, rib, rot=(-1.25, 0, 0), vertices=4, subdiv=0, outline=0)
    for sx in (-1, 1): curve([(sx * (half - 8), -depth + 3, (z + 2) * H), (sx * half, -depth, (z + 3.5) * H), (sx * (half + 6), -depth - 4, (z + 10) * H)], 1.9, rib[0], B.ROOT)


def pekin_house(roof, rib, floors, sign, extra):
    """MM53: a Beijing tea house: paper windows lit from inside, red columns, curved tiled eaves, lanterns and a vertical neon."""
    root()
    w, d = 85, 25; h = 26 + 11.5 * floors; top = h * 2
    P('cube', 0, 0, h, w, d, h, WALL[0], tag='tint', bevel=1, subdiv=0, outline=1.5)
    P('cube', 0, -1, 3, w + 3, d + 3, 3, ('#9a94aa', '#5f596a', '#c8c2d4'), subdiv=0, outline=0.8)
    for x in (-80, -48, -16, 16, 48, 80):
        P('cyl', x, -d - 2.5, h, 2.6, 2.6, h, RED, subdiv=0, outline=0.6); P('cyl', x, -d - 2.5, 5, 3.8, 3.8, 3, ('#9a94aa', '#5f596a', '#c8c2d4'), subdiv=0, outline=0)
    for f in range(floors + 1):
        z = 21 if f == 0 else 48 + (f - 0.5) * 23 + 4
        for i, x in enumerate((-64, -32, 0, 32, 64)):
            if f == 0 and i == 2:
                P('cube', x, -d - 1, 19, 12, 0.8, 17, RED, subdiv=0, outline=0.6); P('cube', x, -d - 1.9, 19, 0.5, 0.4, 17, DARK, subdiv=0, outline=0)
                for a in (-8, -4, 4, 8):
                    for b in range(4): P('cube', x + a, -d - 2, 8 + b * 7, 0.8, 0.8, 0.8, GOLD, subdiv=0, outline=0)
                continue
            hz = 12 if f == 0 else 7.5
            P('cube', x, -d - 0.8, z, 12.5, 0.8, hz + 1.2, ('#8a2a24', '#5a1614', '#b84a3a'), subdiv=0, outline=0.4)
            P('cube', x, -d - 1.7, z, 11.2, 0.5, hz, LIT_WINDOW if (i + f * 2 + extra) % 3 else NIGHT, subdiv=0, outline=0)
            for k in (-7, -3.5, 0, 3.5, 7): P('cube', x + k, -d - 2.3, z, 0.45, 0.35, hz, ('#6a1e1a', '#3a0e0c', '#8a3a30'), subdiv=0, outline=0)
            for k in (-0.5, 0.5): P('cube', x, -d - 2.3, z + k * hz, 11.2, 0.35, 0.45, ('#6a1e1a', '#3a0e0c', '#8a3a30'), subdiv=0, outline=0)
        if f and f <= floors: eaves(z - 14, w + 5, d + 9, roof, rib)
    P('cube', 0, -d - 1.2, top - 5, w, 1, 3, ('#2c6a8a', '#1a3e5a', '#5a9aba'), subdiv=0, outline=0)
    for k in range(8): P('cube', -77 + k * 22, -d - 2.2, top - 5, 3, 0.6, 1.6, GOLD, subdiv=0, outline=0)
    # The great roof: a wide skirt, a steep crown, a ridge with golden ends.
    eaves(top + 2, w + 9, d + 12, roof, rib)
    prism(0, 0, top + 14, w - 2, d + 2, 17, roof)
    for k in range(13): P('cyl', -78 + k * 13, -11.7, top + 18.3, 1.6, 1.6, 16, rib, rot=(-0.68, 0, 0), vertices=4, subdiv=0, outline=0)
    P('cube', 0, 0, top + 32, w, 2.4, 2.4, rib, subdiv=0, outline=0.6)
    for sx in (-1, 1): P('cone', sx * (w - 1), 0, top + 38, 3.4, 3.4, 7, GOLD, rot=(0, sx * 0.5, 0), subdiv=0, outline=0.6)
    P('cube', 0, -d - 7, 43, 27, 1.2, 6.5, GOLD, subdiv=0, outline=0.6); P('cube', 0, -d - 8.4, 43, 25, 0.6, 5, ('#1d1a2c', '#100e1a', '#2f2b44'), subdiv=0, outline=0)
    t = text(sign, (0, (-d - 9.4) * D, 43.6 * H), 8, LIT_WINDOW, B.ROOT); t.scale = (1, 1, H)
    P('cube', 74, -d - 9, 62, 3, 8, 22, ('#1d1a2c', '#100e1a', '#2f2b44'), subdiv=0, outline=0.6)
    for k in range(4): P('cube', 74, -d - 9, 47 + k * 10, 3.6, 5.5, 3.2, NEON_PINK if k % 2 else NEON_BLUE, subdiv=0, outline=0)
    for x in (-62, -34, 34, 56):
        P('cyl', x, -d - 9, 38, 0.4, 0.4, 4, DARK, subdiv=0, outline=0); P('sphere', x, -d - 9, 28, 6, 6, 6.6, '#ff4a3e', outline=0.9)
        for q in (22, 34): P('cyl', x, -d - 9, q, 3.6, 3.6, 0.9, GOLD, subdiv=0, outline=0)


def casa_p1(): pekin_house(TILE, ('#6a6a80', '#3a3a4a', '#8a8aa0'), 2, 'TEA HOUSE', 0)
def casa_p2(): pekin_house(('#2f7a68', '#1c4038', '#4f9a84'), ('#4aa08a', '#2a6a5a', '#7ac8b0'), 3, 'KARAOKE', 1)
def casa_p3(): pekin_house(('#c8862c', '#7a4a14', '#f0b85a'), ('#e8a83e', '#9a6a1e', '#ffd07a'), 3, 'NOODLES', 2)


SET += [('casa_m1', casa_m1), ('casa_m2', casa_m2), ('casa_m3', casa_m3), ('casa_p1', casa_p1), ('casa_p2', casa_p2), ('casa_p3', casa_p3)]


# ── Pickups and gadgets, so money, water, the printer and the safe share the cast's toon look. ──
CASH = ('#6fe88a', '#2f7a3a', '#c8f5b0'); STEEL = ('#6a7888', '#3a4450', '#a8b8c8'); WATER = ('#7fd4ff', '#2f86c0', '#e0f6ff')


def bill(col):
    """A small fan of three bills, tilted up so the camera reads the face."""
    root()
    for i, (dx, rz) in enumerate(((-3, 0.35), (0, 0), (3, -0.35))):
        P('cube', dx, -i * 0.6, 6 + i * 0.3, 9, 4.5, 0.5, col, rot=(0.9, 0, rz), subdiv=0, outline=0.7)
    P('cyl', 0, -2.0, 7.4, 2.2, 2.2, 0.4, ('#ffffff', '#cfe8cf', '#ffffff'), rot=(0.9, 0, 0), vertices=16, subdiv=0, outline=0.3)


def billete(): bill(CASH)
def billete_oro(): bill(GOLD)


def agua():
    root()
    P('cyl', 0, 0, 9, 4.5, 4.5, 9, WATER, vertices=20, subdiv=0, outline=0.9)
    P('cyl', 0, 0, 10, 4.7, 4.7, 3, ('#ffffff', '#c8d8e8', '#ffffff'), vertices=20, subdiv=0, outline=0.4)
    P('sphere', 0, 0, 18, 4.5, 4.5, 3, WATER, subdiv=0, outline=0.7)
    P('cyl', 0, 0, 21, 2, 2, 1.5, WATER, vertices=16, subdiv=0, outline=0.5)
    P('cyl', 0, 0, 23.5, 2.2, 2.2, 1.4, ('#2c5fb8', '#183a7a', '#6a9aef'), vertices=16, subdiv=0, outline=0.6)


def impresora():
    root()
    P('cube', 0, 0, 7, 13, 9, 7, ('#e8e4ee', '#a8a2b4', '#ffffff'), bevel=1.5, subdiv=1, outline=1.1)
    P('cube', 0, -2, 15, 9, 5, 1.6, DARK, subdiv=0, outline=0.7)
    P('cube', 0, 2, 19, 7, 0.4, 5, CASH, rot=(-0.3, 0, 0), subdiv=0, outline=0.5)
    P('cube', 0, -9.5, 4, 8, 0.6, 1.2, CASH, subdiv=0, outline=0.4)
    P('sphere', 9, -9, 11, 1.4, 1.4, 1.4, ('#7ee08f', '#2f7a3a', '#ffffff'), subdiv=0, outline=0.3)


def caja():
    root()
    P('cube', 0, 0, 13, 14, 11, 13, STEEL, bevel=1.5, subdiv=1, outline=1.3)
    P('cube', 0, -11.2, 13, 11, 0.6, 10, ('#7d8c9c', '#4a5664', '#b8c8d8'), subdiv=0, outline=0.6)
    P('cyl', -1, -12.4, 14, 4.2, 4.2, 1, GOLD, rot=(math.pi / 2, 0, 0), vertices=20, subdiv=0, outline=0.6)
    P('cube', 8, -12.4, 14, 1.2, 1, 4.5, DARK, subdiv=0, outline=0.4)
    for x in (-10, 10): P('cyl', x, 0, 1, 2, 2, 1, DARK, vertices=12, subdiv=0, outline=0.4)


SET += [('billete', billete), ('billete_oro', billete_oro), ('agua', agua), ('impresora', impresora), ('caja', caja)]


# ── Street cars in the same toon look: side view (screen-right; left is mirrored in game), front (coming down) and back. ──
GLASS = ('#2b3550', '#161c2c', '#6a7aa0'); TYRE = ('#1d1a22', '#0e0c12', '#3a3542'); LAMP = ('#fff1c0', '#ffe7a8', '#ffffff'); BRAKE = ('#ff4a3d', '#a81f17', '#ff9a8a')
STEER = 1.45   # vertical cars: stretched in depth so they read about as long as the lane footprint


def hexmat(h):
    n = int(h[1:], 16); r, g, b = n >> 16, (n >> 8) & 255, n & 255
    d = lambda f: '#%02x%02x%02x' % tuple(max(0, min(255, int(c * f))) for c in (r, g, b))
    return (h, d(0.62), d(1.25))


def car_model(body_hex, stripe, sign, orient):
    """orient: 'side' (nose to +x), 'front' (nose to the camera), 'back' (nose away)."""
    root(); body = hexmat(body_hex)
    if orient == 'side':
        M = lambda a, c, z, sa, sc, sz: (a, c, z, sa, sc, sz)          # along = x, across = y
    else:
        sgn = -1 if orient == 'front' else 1                               # front: nose towards the camera (-y)
        M = lambda a, c, z, sa, sc, sz: (c, a * sgn * STEER, z, sc, sa * STEER, sz)
    def Q(kind, a, c, z, sa, sc, sz, mat, **kw):
        x, y, zz, sx, sy, sz2 = M(a, c, z, sa, sc, sz)
        return part(kind, (x, y, zz * H), (sx, sy, sz2 * H), mat, B.ROOT, outline=kw.pop('outline', 1.2), **kw)
    for a in (-46, 46):
        for c in (-26, 26):
            x, y, z, sx, sy, sz = M(a, c, 9, 9, 4, 9)
            part('sphere', (x, y, z * H), (sx, sy, sz * H), TYRE, B.ROOT, subdiv=0, outline=0.8)
    Q('cube', 0, 0, 16, 72, 28, 9, body, bevel=4, subdiv=1)
    Q('cube', -6, 0, 31, 30, 24, 8, body, bevel=4, subdiv=1)
    Q('cube', -6, 0, 30, 26, 24.8, 5, GLASS, subdiv=0, outline=0.5)            # side windows
    Q('cube', 26, 0, 29, 4, 21, 6, GLASS, subdiv=0, outline=0.6)               # windscreen
    Q('cube', -38, 0, 29, 4, 21, 5.5, GLASS, subdiv=0, outline=0.6)            # rear window
    for c in (-20, 20):
        Q('cube', 72, c, 17, 1.5, 5, 3, LAMP, subdiv=0, outline=0.4)
        Q('cube', -72, c, 17, 1.5, 5, 3, BRAKE, subdiv=0, outline=0.4)
    if stripe:
        Q('cube', 0, 0, 16, 73, 28.6, 2.2, hexmat(stripe), subdiv=0, outline=0.3)
    if sign:
        Q('cube', -6, 0, 41, 6, 9, 2.5, hexmat(sign), subdiv=0, outline=0.5)


CAR_LOOKS = {'m0': ('#f4f1ea', '#d8312a', '#7ee08f'), 'm2': ('#3a7bd5', None, None), 'm3': ('#e8443a', None, None), 'm4': ('#ffd23f', None, None),
             'p0': ('#e8443a', '#ffd23f', '#ff5a3a'), 'p1': ('#ffd23f', '#e8443a', '#ff5a3a'), 'p2': ('#2fb37a', None, None), 'p3': ('#f4f1ea', None, None)}
for _k, (_b, _s, _g) in CAR_LOOKS.items():
    for _o in ('side', 'front', 'back'):
        SET.append((f'car_{_k}_{_o}', (lambda b=_b, s=_s, g=_g, o=_o: car_model(b, s, g, o))))

TALL = {'casa_m1', 'casa_m2', 'casa_m3', 'casa_p1', 'casa_p2', 'casa_p3'}
TALL_CELL = (260 * 1.5, 300 * 1.5, 195, 370)  # keep in sync with TALL_GROUND in pack_props.py

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for name, build in SET:
        if B.ONLY and name not in B.ONLY: continue
        # MM47: the city blocks are 4-5 storeys now, so they get a taller cell (same width and ground point).
        # Width and height grow together: Blender fits the ortho scale to the longer side, so the aspect must not change.
        B.CELL_W, B.CELL_H, B.FOOT_X, B.FOOT_Y = TALL_CELL if name in TALL else (260, 300, 130, 220)
        sc = B.setup_scene()
        build()
        sc.render.filepath = os.path.join(OUT, f'{name}.png')
        bpy.ops.render.render(write_still=True)
        print('rendered', name, flush=True)
