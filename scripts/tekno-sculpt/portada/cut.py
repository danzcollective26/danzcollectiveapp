import numpy as np, sys
from PIL import Image, ImageFilter, ImageChops
import pathlib; R=str(pathlib.Path(__file__).resolve().parents[3]/'public/arcade/tekno-ko')+'/'
def load(n): return np.asarray(Image.open(R+n+'.webp').convert('RGBA')).astype(np.float32)
def dil(m,r):
    return np.asarray(Image.fromarray((m*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(2*r+1)))>127
def clean(a,reach=8):
    """Off with the sticker border: near-white pixels reached from outside, a few steps at most."""
    al=a[...,3]>110; rgb=a[...,:3]; out=~al
    # only the real outside, from the frame
    seed=np.zeros_like(out); seed[0,:]=seed[:,0]=seed[:,-1]=True; seed&=out
    while True:
        n=dil(seed,1)&out
        if (n==seed).all(): break
        seed=n
    light=(rgb.min(-1)>120)&((rgb.max(-1)-rgb.min(-1))<150)
    pale=light|((rgb.max(-1)>200)&(rgb.min(-1)>90))
    cur=seed.copy()
    for _ in range(reach): cur=cur|(dil(cur,1)&(pale|out))
    # Windows between an arm and a body, or under loose hair: white, closed in by ink and close to the outside.
    white=rgb.min(-1)>222; near=dil(cur,12); left=white&~cur&al
    while left.any():
        y,x=np.argwhere(left)[0]; c=np.zeros_like(left); c[y,x]=True
        while True:
            n=dil(c,1)&white&al
            if (n==c).all(): break
            c=n
        left&=~c; ring=dil(c,3)&~dil(c,2)&~cur; size=c.sum()
        if 12<size<900 and (c&near).any() and ring.any() and (rgb.max(-1)[ring]<90).mean()>.72: cur|=dil(c,1); print('gap',x,y,size)
    keep=~cur
    b=a.copy(); lum=rgb.max(-1); hole=keep&(~al|dil(cur,1)|(dil(cur,2)&(lum>70))); b[hole]=[14,10,20,255]; b[...,3]=np.where(keep,255,0)
    return b
def shock(im,passes=2,r=2,blur=1.0):
    for _ in range(passes):
        im=im.filter(ImageFilter.GaussianBlur(blur))
        lo=np.asarray(im.filter(ImageFilter.MinFilter(2*r+1))).astype(np.float32); hi=np.asarray(im.filter(ImageFilter.MaxFilter(2*r+1))).astype(np.float32); v=np.asarray(im).astype(np.float32)
        t=(v-lo)/np.maximum(hi-lo,1); t=t*t*(3-2*t); im=Image.fromarray(np.clip(lo+(hi-lo)*t,0,255).astype(np.uint8))
    return im
def up(a,k):
    al=a[...,3:]/255; rgb=a[...,:3]*al+np.array([14,10,20])*(1-al)
    s=(round(a.shape[1]*k),round(a.shape[0]*k))
    im=Image.fromarray(rgb.astype(np.uint8)).resize(s,Image.LANCZOS); m=Image.fromarray(a[...,3].astype(np.uint8)).resize(s,Image.BICUBIC)
    r=max(1,round(k*.5)); im=shock(im,2,r,k*.22)
    m=m.filter(ImageFilter.GaussianBlur(k*.8)).point(lambda v:max(0,min(255,int((v-128)*3+128))))
    im.putalpha(m); return im
def register(full,cara):
    """Where the big face sits on the small body."""
    F=full[...,:3]*(full[...,3:]/255); C=cara[...,:3]*(cara[...,3:]/255); best=(1e9,)
    top=F[:260]
    for px in range(70,150,2):
        c=np.asarray(Image.fromarray(C.astype(np.uint8)).resize((px,px),Image.LANCZOS)).astype(np.float32)[::2,::2]
        for y in range(0,260-px,2):
            for x in range(0,F.shape[1]-px,2):
                d=np.abs(top[y:y+px:2,x:x+px:2]-c).mean()
                if d<best[0]: best=(d,px,x,y)
    d,p0,x0,y0=best
    for px in range(p0-2,p0+3):
        c=np.asarray(Image.fromarray(C.astype(np.uint8)).resize((px,px),Image.LANCZOS)).astype(np.float32)
        for y in range(max(0,y0-3),y0+4):
            for x in range(max(0,x0-3),x0+4):
                t=F[y:y+px,x:x+px]
                if t.shape!=c.shape: continue
                d=np.abs(t-c).mean()
                if d<best[0]: best=(d,px,x,y)
    return best
def build(n,k):
    full=load(n); d,px,x,y=register(full,load(n+'-cara')); b=clean(full); out=up(b,k)
    face=load(n+'-cara'); f=up(np.dstack([face[...,:3],np.where(face[...,3]>110,255,0)]).astype(np.float32),px*k/192)
    # the big face only where the clean body is, fading at its edges
    w,h=f.size; X,Y=round(x*k),round(y*k)
    yy,xx=np.mgrid[0:h,0:w]; e=np.minimum.reduce([np.where(x<=1,1e9,xx),np.where(y<=1,1e9,yy),w-1-xx,h-1-yy])/(w*.06); fade=np.clip(e,0,1)*(d<12)
    fa=np.asarray(f.getchannel('A'))/255*fade
    lay=Image.new('L',out.size,0); lay.paste(Image.fromarray((fa*255).astype(np.uint8)),(X,Y))
    col=Image.new('RGB',out.size); col.paste(f.convert('RGB'),(X,Y))
    inner=out.getchannel('A').filter(ImageFilter.MinFilter(max(3,round(k*2)|1))).filter(ImageFilter.GaussianBlur(k*.4))
    rgb=Image.composite(col,out.convert('RGB'),ImageChops.multiply(lay,inner)); rgb.putalpha(out.getchannel('A'))
    rgb.save(f'{sys.argv[3]}/{n}.png'); print(n,k,best(d,px,x,y),rgb.size)
def best(*a): return tuple(round(float(v),1) for v in a)
if __name__=='__main__': build(sys.argv[1],float(sys.argv[2]))
