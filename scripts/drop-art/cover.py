# Lobby cover for DROP DEFENSE: the club floor with towers and gatecrashers composited on it.
# Usage: python3 scripts/drop-art/cover.py (run from the repo root, after pack.py)
from PIL import Image, ImageDraw, ImageFilter
A='public/arcade/drop/'
S=1.5
floor=Image.open(A+'floor.webp').convert('RGBA')
PATH=[(90,-30),(90,150),(360,150),(360,320),(130,320),(130,500),(520,500),(520,670),(200,670),(200,820),(560,820),(560,940)]
PADS=[(200,75),(250,235),(470,235),(250,410),(40,410),(330,410),(330,585),(600,585),(420,760),(100,745),(380,880),(610,330)]
import math
seg=[math.dist(PATH[i],PATH[i+1]) for i in range(len(PATH)-1)]
def at(d):
  for i,l in enumerate(seg):
    if d<=l: a,b=PATH[i],PATH[i+1];t=d/l;return (a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t)
    d-=l
glow=Image.new('RGBA',floor.size,(0,0,0,0));g=ImageDraw.Draw(glow)
towers={1:'altavoz',3:'estrobo',5:'altavoz',6:'estrobo',2:'barrera',7:'altavoz',8:'altavoz',9:'barrera'}
col={'altavoz':(255,182,39,70),'estrobo':(255,111,168,80),'barrera':(47,211,224,60)}
rng={'altavoz':140,'estrobo':110,'barrera':100}
for p,t in towers.items():
  x,y=PADS[p]; r=rng[t]*S; g.ellipse((x*S-r,y*S-r,x*S+r,y*S+r),fill=col[t])
floor.alpha_composite(glow.filter(ImageFilter.GaussianBlur(30)))
items=[]
for p,t in towers.items():
  x,y=PADS[p]; items.append((y,'t',t,x,y))
en=[('waterparty',60),('hippies',120),('guysong',200),('multipasao',300),('hippies',380),('tentacion',470),('waterparty',560),('guysong',650),('hippies',720),('multipasao',800),('waterparty',900),('tentacion',1010),('hippies',1100)]
size={'waterparty':15,'guysong':14,'tentacion':19,'hippies':12,'multipasao':16}
for t,d in en:
  x,y=at(d); items.append((y,'e',t,x,y))
for _,k,t,x,y in sorted(items):
  if k=='t':
    im=Image.open(A+t+'.webp').convert('RGBA').resize((int(110*S),)*2,Image.LANCZOS)
    floor.alpha_composite(im,(int((x-55)*S),int((y-72)*S)))
  else:
    big=size[t]; sz=big*5; top=big*1.2-sz
    sh=Image.new('RGBA',floor.size,(0,0,0,0)); ImageDraw.Draw(sh).ellipse(((x-big)*S,(y+big*.8-big*.35)*S,(x+big)*S,(y+big*.8+big*.35)*S),fill=(0,0,0,150)); floor.alpha_composite(sh)
    im=Image.open(A+t+'.webp').convert('RGBA').resize((int(sz*S),)*2,Image.LANCZOS)
    floor.alpha_composite(im,(int((x-sz/2)*S),int((y+top)*S)))
# lightning flash for Mike
out=floor.crop((0,90,960,1370)).convert('RGB') if False else floor.crop((0,40,960,1320)).convert('RGB').resize((720,960),Image.LANCZOS)
out.save(A+'cover.webp',quality=82)
print(out.size)
