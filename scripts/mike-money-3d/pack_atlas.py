"""Packs the rendered frames into WebP atlases: a row per character, one frame per column.

  python3 pack_atlas.py            cast  (/tmp/mm3d/frames  -> cast-3d-v3.webp, 8 frames, 128x154 cells)
  python3 pack_atlas.py --bosses   bosses (/tmp/mm3d/bosses -> bosses-3d-v1.webp, 4 frames, 256x205 cells)
"""
import os, sys
from PIL import Image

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
            atlas.alpha_composite(Image.open(os.path.join(frames_dir, f'{name}-{f}.png')).convert('RGBA'), (f * w, r * h))
    os.makedirs(os.path.dirname(out), exist_ok=True)
    atlas.save(out, 'WEBP', quality=90, method=6)
    print(out, atlas.size, os.path.getsize(out) // 1024, 'KB')


if '--bosses' in sys.argv:
    pack('/tmp/mm3d/bosses', BOSSES, 4, os.path.join(PUBLIC, 'bosses-3d-v1.webp'))
else:
    pack('/tmp/mm3d/frames', CAST, 8, os.path.join(PUBLIC, 'cast-3d-v3.webp'))
