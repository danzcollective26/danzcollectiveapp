# Packs the Blender renders into the game's sprites: crop to a fixed frame, add a dark
# outline so they read on the club floor at phone size, and save as WebP.
# Usage: python3 scripts/drop-art/pack.py <render_dir> public/arcade/drop
import sys
from PIL import Image, ImageFilter

src, dst = sys.argv[1], sys.argv[2]
SIZES = {'altavoz': 320, 'estrobo': 320, 'barrera': 320, 'waterparty': 192, 'guysong': 192, 'tentacion': 192, 'hippies': 192, 'multipasao': 192, 'patinetero': 192, 'segurata': 256, 'mike': 256}
for _b in ('altavoz', 'estrobo', 'barrera'):
    for _v in ('2a', '2b', '3a', '3b'): SIZES[f'{_b}-{_v}'] = 320
# The game draws its own contact shadow (an SVG ellipse), so the faint Cycles shadow-catcher
# haze is cut: below this alpha it read as a dirty box on light floors (art review P0).
HAZE = 45
# Frame padding (per 512 px) so the outline is never clipped at the canvas edge; the game scales by 576/512.
PAD = 32
import os
ONLY = set(sys.argv[3].split(',')) if len(sys.argv) > 3 else None
for name, size in SIZES.items():
    if ONLY and name not in ONLY or not os.path.exists(f'{src}/{name}.png'): continue
    im = Image.open(f'{src}/{name}.png').convert('RGBA')
    im.putalpha(im.getchannel('A').point(lambda v: 0 if v < HAZE else v))
    pad = PAD * im.width // 512
    framed = Image.new('RGBA', (im.width + 2 * pad, im.height + 2 * pad), (0, 0, 0, 0)); framed.paste(im, (pad, pad))
    # Outline after downscaling, so it stays about 1 CSS px thick at phone size (review P1).
    small = framed.resize((size, size), Image.LANCZOS)
    solid = small.getchannel('A').point(lambda v: 255 if v > 110 else 0)
    width = 9 if size in (192, 320) else 11
    ring = solid.filter(ImageFilter.MaxFilter(width)).filter(ImageFilter.GaussianBlur(0.8))
    outline = Image.new('RGBA', small.size, (13, 9, 18, 0)); outline.putalpha(ring)
    out = Image.alpha_composite(outline, small)
    out.save(f'{dst}/{name}.webp', quality=90, method=6)
    print(name, size)

# Boards for the other nights (drop_floors.py), if they were rendered into the same folder.
import os
for name, out in (('floor-terraza', 'floor-terraza'), ('floor-club', 'floor'), ('floor-nave', 'floor-nave')):
    path = f'{src}/{name}.png'
    if os.path.exists(path):
        Image.open(path).convert('RGB').save(f'{dst}/{out}.webp', quality=80, method=6)
        print(name)
