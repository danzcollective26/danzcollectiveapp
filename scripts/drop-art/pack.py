# Packs the Blender renders into the game's sprites: crop to a fixed frame, add a dark
# outline so they read on the club floor at phone size, and save as WebP.
# Usage: python3 scripts/drop-art/pack.py <render_dir> public/arcade/drop
import sys
from PIL import Image, ImageFilter

src, dst = sys.argv[1], sys.argv[2]
SIZES = {'altavoz': 256, 'estrobo': 256, 'barrera': 256, 'waterparty': 192, 'guysong': 192, 'tentacion': 192, 'hippies': 192, 'multipasao': 192}
for name, size in SIZES.items():
    im = Image.open(f'{src}/{name}.png').convert('RGBA')
    a = im.getchannel('A')
    solid = a.point(lambda v: 255 if v > 90 else 0)
    ring = solid.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(1.2))
    outline = Image.new('RGBA', im.size, (13, 9, 18, 0)); outline.putalpha(ring)
    out = Image.alpha_composite(outline, im)
    out = out.resize((size, size), Image.LANCZOS)
    out.save(f'{dst}/{name}.webp', quality=88, method=6)
    print(name, size)

# Boards for the other nights (drop_floors.py), if they were rendered into the same folder.
import os
for name in ('floor-terraza', 'floor-nave'):
    path = f'{src}/{name}.png'
    if os.path.exists(path):
        Image.open(path).convert('RGB').save(f'{dst}/{name}.webp', quality=80, method=6)
        print(name)
