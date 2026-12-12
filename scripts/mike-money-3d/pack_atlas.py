"""Packs the rendered frames into one WebP atlas: a row per character, 8 walk frames per row."""
import os, sys
from PIL import Image

FRAMES_DIR = sys.argv[1] if len(sys.argv) > 1 else '/tmp/mm3d/frames'
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(__file__), '../../public/arcade/mike-money/cast-3d-v2.webp')
# Keep this order in sync with CAST_ROWS in src/arcade/mike/sprites3d.ts.
ROWS = ['mike', 'guarda', 'pesado', 'prestame', 'selfi', 'patinete', 'guia', 'excursion', 'mochila', 'foto', 'timbre', 'taichi']
FRAMES = 8
first = Image.open(os.path.join(FRAMES_DIR, 'mike-0.png'))
w, h = first.size
atlas = Image.new('RGBA', (w * FRAMES, h * len(ROWS)), (0, 0, 0, 0))
for r, name in enumerate(ROWS):
    for f in range(FRAMES):
        atlas.alpha_composite(Image.open(os.path.join(FRAMES_DIR, f'{name}-{f}.png')).convert('RGBA'), (f * w, r * h))
os.makedirs(os.path.dirname(OUT), exist_ok=True)
atlas.save(OUT, 'WEBP', quality=90, method=6)
print(OUT, atlas.size, os.path.getsize(OUT) // 1024, 'KB')
