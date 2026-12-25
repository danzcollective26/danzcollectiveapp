"""Colour grade for every MIKE&MONEY atlas: livelier colour and a touch more contrast, alpha untouched.
Applied when packing, on the raw Blender renders, so running a pack script twice never grades twice."""
from PIL import Image, ImageEnhance


def grade(im, color=1.3, contrast=1.08, gamma=1.0):
    im = im.convert('RGBA')
    a = im.getchannel('A')
    rgb = im.convert('RGB')
    if gamma != 1.0:
        lut = [round(255 * (i / 255) ** gamma) for i in range(256)] * 3
        rgb = rgb.point(lut)
    rgb = ImageEnhance.Contrast(ImageEnhance.Color(rgb).enhance(color)).enhance(contrast)
    out = rgb.convert('RGBA'); out.putalpha(a)
    return out


def ink_outline(im, px=2, color=(26, 18, 32)):
    """A cartoon ink line around the silhouette, like the rest of the cast (the M$M model has none of its own)."""
    from PIL import ImageFilter
    im = im.convert('RGBA')
    a = im.getchannel('A').point(lambda v: 255 if v > 40 else 0)
    grown = a.filter(ImageFilter.MaxFilter(px * 2 + 1))
    ink = Image.new('RGBA', im.size, color + (0,)); ink.putalpha(grown)
    ink.alpha_composite(im)
    return ink
