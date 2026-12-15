"""Packs the rendered frames into WebP atlases: a row per character, one frame per column.

  python3 pack_atlas.py            cast  (/tmp/mm3d/frames  -> cast-3d-v5.webp, 8 frames, 128x154 cells)
  python3 pack_atlas.py --bosses   bosses (/tmp/mm3d/bosses -> bosses-3d-v3.webp, 4 frames, 256x205 cells)
"""
import os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from grade import grade, ink_outline

HERE = os.path.dirname(os.path.abspath(__file__))
PUBLIC = os.path.join(HERE, '../../public/arcade/mike-money')
# Keep these orders in sync with CAST_ROWS and BOSS_ROWS in src/arcade/mike/sprites3d.ts.
CAST = ['mike', 'guarda', 'pesado', 'prestame', 'selfi', 'patinete', 'guia', 'excursion', 'mochila', 'foto', 'timbre', 'taichi', 'mikeidle']
BOSSES = ['tapon', 'tapon-rojo', 'dragon', 'seg-a', 'seg-b']


def pack(frames_dir, rows, frames, out):
    w, h = Image.open(os.path.join(frames_dir, f'{rows[0]}-0.png')).size
    atlas = Image.new('RGBA', (w * frames, h * len(rows)), (0, 0, 0, 0))
    for r, name in enumerate(rows):
        for f in range(frames):
            im = Image.open(os.path.join(frames_dir, f'{name}-{f}.png')).convert('RGBA')
            # Mike's own model is paler and has no ink line: give him deeper colour and the cast's outline.
            # Everyone gets the same dark ink line as Mike, so the 3D cast reads as one style and pops off the ground.
            im = ink_outline(grade(im, 1.5, 1.15, 1.15), 2) if name.startswith('mike') else ink_outline(grade(im), 2)
            atlas.alpha_composite(im, (f * w, r * h))
    os.makedirs(os.path.dirname(out), exist_ok=True)
    atlas.save(out, 'WEBP', quality=90, method=6)
    print(out, atlas.size, os.path.getsize(out) // 1024, 'KB')


if '--bosses' in sys.argv:
    pack('/tmp/mm3d/bosses', BOSSES, 4, os.path.join(PUBLIC, 'bosses-3d-v3.webp'))
else:
    pack('/tmp/mm3d/frames', CAST, 8, os.path.join(PUBLIC, 'cast-3d-v5.webp'))
