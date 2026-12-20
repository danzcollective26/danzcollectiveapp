"""Turns the bright zombi green of the cast atlas into a calmer olive (MM34).

Bright green is reserved for money; zombis keep a sickly olive (#A9C46C family).
Only the zombi rows (2..11) change; Mike, the guard and Mike idle keep their colours.

  python3 olive_skin.py <in.webp> <out.webp>
"""
import sys
import numpy as np
from PIL import Image

ROW_H, ZOMBI_ROWS = 154, range(2, 12)


def rgb_to_hsl(a):
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    mx, mn = a.max(-1), a.min(-1)
    l = (mx + mn) / 2
    ch = mx - mn
    s = np.where(ch == 0, 0, ch / (1 - np.abs(2 * l - 1) + 1e-6))
    h = np.zeros_like(l)
    safe = np.where(ch == 0, 1, ch)
    h = np.where(mx == r, ((g - b) / safe) % 6, h)
    h = np.where(mx == g, (b - r) / safe + 2, h)
    h = np.where(mx == b, (r - g) / safe + 4, h)
    return (h * 60) % 360, s, l


def hsl_to_rgb(h, s, l):
    c = (1 - np.abs(2 * l - 1)) * s
    x = c * (1 - np.abs((h / 60) % 2 - 1))
    m = l - c / 2
    z = np.zeros_like(h)
    k = (h // 60).astype(int) % 6
    r = np.choose(k, [c, x, z, z, x, c])
    g = np.choose(k, [x, c, c, x, z, z])
    b = np.choose(k, [z, z, x, c, c, x])
    return np.stack([r + m, g + m, b + m], -1)


def main(src, dst):
    im = np.asarray(Image.open(src).convert('RGBA')).astype(np.float32)
    for row in ZOMBI_ROWS:
        band = im[row * ROW_H:(row + 1) * ROW_H]
        rgb = band[..., :3] / 255
        h, s, l = rgb_to_hsl(rgb)
        sel = (band[..., 3] > 8) & (h > 68) & (h < 135) & (s > 0.22)
        nh = 80 + (h - 95) * 0.25
        ns = s * 0.68
        nl = l * 0.97 + 0.01
        out = hsl_to_rgb(nh, ns, nl)
        rgb[sel] = out[sel]
        band[..., :3] = np.clip(rgb * 255, 0, 255)
    Image.fromarray(im.astype(np.uint8), 'RGBA').save(dst, 'WEBP', quality=90, method=6)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
