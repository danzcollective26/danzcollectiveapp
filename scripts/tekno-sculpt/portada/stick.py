"""The two sticks in the mouth, redrawn thin: a toothpick and a match, nothing that looks lit."""
import sys
from PIL import Image, ImageDraw
def stick(d, n, skin, over, a, b, head=None):
    im = Image.open(f'{d}/{n}.png').convert('RGBA'); k = 4; lay = Image.new('RGBA', (im.width*k, im.height*k)); p = ImageDraw.Draw(lay)
    q = lambda v: (v[0]*k, v[1]*k)
    p.line([q(over[0]), q(over[1])], fill=skin, width=27*k)
    p.line([q(a), q(b)], fill=(20, 12, 20, 255), width=11*k); p.line([q(a), q(b)], fill=(232, 196, 132, 255), width=6*k)
    if head: x, y = q(b); p.ellipse([x-8*k, y-8*k, x+8*k, y+8*k], fill=(20, 12, 20, 255)); p.ellipse([x-5.5*k, y-5.5*k, x+5.5*k, y+5.5*k], fill=head)
    Image.alpha_composite(im, lay.resize(im.size, Image.LANCZOS)).save(f'{d}/{n}.png')
stick(sys.argv[1], 'roncero', (250, 203, 156, 255), ((488, 352), (519, 370)), (474, 342), (524, 374), (214, 40, 36, 255))
