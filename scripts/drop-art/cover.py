# Lobby cover for DROP DEFENSE (art review P2): a close hero shot instead of a dark board screenshot.
# One big CAÑÓN BAFLE in front, three gatecrashers coming down the red carpet on a diagonal,
# MIKE shouting from the side, pink back light. Built only from the packed sprites and floor.
# Usage: python3 scripts/drop-art/cover.py (run from the repo root, after pack.py and drop_floors.py)
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter
A = 'public/arcade/drop/'
W, H = 720, 960
floor = Image.open(A + 'floor.webp').convert('RGB')
# Zoom into the carpet bend in the middle of EL CLUB and push it back with blur and darkness.
crop = floor.crop((90, 330, 90 + 480, 330 + 640)).resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(3))
bg = ImageEnhance.Brightness(crop).enhance(0.55).convert('RGBA')
glow = Image.new('RGBA', (W, H), (0, 0, 0, 0)); g = ImageDraw.Draw(glow)
g.ellipse((260, 40, 760, 540), fill=(255, 70, 150, 120)); g.ellipse((-160, 520, 360, 1040), fill=(47, 211, 224, 70))
bg.alpha_composite(glow.filter(ImageFilter.GaussianBlur(90)))


def put(name, cx, foot, size, shadow=True):
    im = Image.open(A + name + '.webp').convert('RGBA').resize((size, size), Image.LANCZOS)
    if shadow:
        sh = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        ImageDraw.Draw(sh).ellipse((cx - size * .3, foot - size * .06, cx + size * .3, foot + size * .06), fill=(0, 0, 0, 150))
        bg.alpha_composite(sh.filter(ImageFilter.GaussianBlur(8)))
    # sprites keep their feet about 80 % down the frame
    bg.alpha_composite(im, (int(cx - size / 2), int(foot - size * .8)))


for name, cx, foot, size in [('hippies', 520, 260, 190), ('tentacion', 420, 380, 250), ('waterparty', 300, 520, 290)]:
    put(name, cx, foot, size)
put('altavoz', 230, 900, 520)
put('mike', 545, 935, 330)
# a little vignette so the lobby text on top stays readable
vig = Image.new('L', (W, H), 0); ImageDraw.Draw(vig).ellipse((-200, -150, W + 200, H + 150), fill=255)
vig = vig.filter(ImageFilter.GaussianBlur(120))
dark = Image.new('RGBA', (W, H), (13, 9, 18, 255)); dark.putalpha(vig.point(lambda v: int((255 - v) * .8)))
bg.alpha_composite(dark)
bg.convert('RGB').save(A + 'cover.webp', quality=84, method=6)
print('cover')
