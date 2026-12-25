"""Packs the rendered frames into WebP atlases: a row per character, one frame per column.

  python3 pack_atlas.py            cast  (/tmp/mm3d/frames24 -> cast-3d-v9.webp, 8 frames, 192x230 cells, 2.4 px per unit)
  python3 pack_atlas.py --bosses   bosses (/tmp/mm3d/bosses32 -> bosses-3d-v4.webp, 4 frames, 512x410 cells, 3.2 px per unit)
"""
import os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from grade import grade, ink_outline

HERE = os.path.dirname(os.path.abspath(__file__))
PUBLIC = os.path.join(HERE, '../../public/arcade/mike-money')
# Keep these orders in sync with CAST_ROWS and BOSS_ROWS in src/arcade/mike/sprites3d.ts.
CAST = ['mike', 'guarda', 'pesado', 'prestame', 'selfi', 'patinete', 'guia', 'excursion', 'mochila', 'foto', 'timbre', 'taichi', 'mikeidle',
        # MM48: Mike in 8 directions (S, SE, NE, N walks; SE, E, NE, N idles; W, SW, NW are mirrors).
        'mikes', 'mikese', 'mikene', 'miken', 'mikeidlese', 'mikeidlee', 'mikeidlene', 'mikeidlen']
BOSSES = ['tapon', 'tapon-rojo', 'dragon', 'seg-a', 'seg-b']


def pack(frames_dir, rows, frames, out, ink=2):
    w, h = Image.open(os.path.join(frames_dir, f'{rows[0]}-0.png')).size
    atlas = Image.new('RGBA', (w * frames, h * len(rows)), (0, 0, 0, 0))
    for r, name in enumerate(rows):
        for f in range(frames):
            im = Image.open(os.path.join(frames_dir, f'{name}-{f}.png')).convert('RGBA')
            # Mike's own model is paler and has no ink line: give him deeper colour and the cast's outline.
            # Everyone gets the same dark ink line as Mike, so the 3D cast reads as one style and pops off the ground.
            # MM41: Mike gets a white rim outside the ink so he is found at a glance in any crowd;
            # the zombis lose ~15 % saturation so Mike and the money own the strongest colours.
            if name.startswith('mike'): im = ink_outline(ink_outline(grade(im, 1.5, 1.15, 1.15), ink), ink, (255, 255, 255))
            elif name == 'guarda': im = ink_outline(grade(im), ink)
            else: im = ink_outline(grade(im, 1.1), ink)
            atlas.alpha_composite(im, (f * w, r * h))
    os.makedirs(os.path.dirname(out), exist_ok=True)
    atlas.save(out, 'WEBP', quality=90, method=6)
    print(out, atlas.size, os.path.getsize(out) // 1024, 'KB')


if '--bosses' in sys.argv:
    # MM43: bosses rendered at 3.2 px per unit (build_bosses.py --r 3.2) so they stay sharp drawn ~2x bigger.
    pack('/tmp/mm3d/bosses32', BOSSES, 4, os.path.join(PUBLIC, 'bosses-3d-v4.webp'), ink=4)
else:
    # MM36: rendered at 2.4 px per unit (1.5x the old 1.6) with a 3 px ink line to keep the same look.
    pack('/tmp/mm3d/frames24', CAST, 8, os.path.join(PUBLIC, 'cast-3d-v9.webp'), ink=3)
