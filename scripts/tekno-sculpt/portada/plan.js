const {c,put,W,H,rnd,mk}=window.api
const P='#ff3d9a',B='#25d6ff',Y='#ffd23f'
await put('monolito',600,30,1,false,Y,.05)
{const g=c.createLinearGradient(0,560,0,960);g.addColorStop(0,'#1a083800');g.addColorStop(1,'#1a0838e0');c.fillStyle=g;c.fillRect(0,480,W,H)}
await put('tomyhawk',95,450,.7,false,P,.08);await put('alpixel',1108,450,.72,true,B,.08)
await put('mesm',285,500,.74,true,P,.05);await put('bauldozer',918,480,.74,false,B,.05)
await put('leonidas',118,735,.82,false,P);await put('luismisil',1092,672,.84,true,B)
await put('jokannon',318,760,.86,false,P);await put('cosanostra',893,735,.78,true,B)
await put('juanfranela',215,945,.8,false,P);await put('roncero',985,935,.82,true,B)
await put('chicharro',600,715,.84,false,'#fff')
let g=c.createLinearGradient(0,1220,0,1470);g.addColorStop(0,'#0c072000');g.addColorStop(1,'#0c0720f5');c.fillStyle=g;c.fillRect(0,1220,W,H)
// dark corners
const v=c.createRadialGradient(600,760,620,600,760,1130);v.addColorStop(0,'#0000');v.addColorStop(1,'#05021099');c.fillStyle=v;c.fillRect(0,0,W,H)
// the name
const word=(text,x,y,px,wide)=>{c.save();c.translate(x,y);c.transform(1,-.055,-.16,1,0,0);c.font=`${px}px A`;c.textAlign='center';c.textBaseline='alphabetic';c.lineJoin='round';const s=wide/c.measureText(text).width;c.scale(s,1)
 c.shadowColor='#ff2f8a';c.shadowBlur=70;c.lineWidth=46;c.strokeStyle='#0b0616';c.strokeText(text,0,0);c.shadowBlur=0
 for(let i=22;i>0;i--){c.fillStyle=i>17?'#5b0f4e':'#e0186f';c.fillText(text,i*.75,i)}
 c.lineWidth=12;c.strokeStyle='#0b0616';c.strokeText(text,0,0)
 const cap=px*.86,f=c.createLinearGradient(0,-cap,0,0);f.addColorStop(0,'#fffbe0');f.addColorStop(.46,'#ffe04a');f.addColorStop(.5,'#ff9d1e');f.addColorStop(.56,'#ffc62e');f.addColorStop(1,'#fff3a0');c.fillStyle=f;c.fillText(text,0,0)
 c.restore()}
word('TEKNO K.O.',604,1545,268,1090)
// grain
const d=c.getImageData(0,0,W,H),a=d.data;for(let i=0;i<a.length;i+=4){const n=(rnd()-.5)*13;a[i]+=n;a[i+1]+=n;a[i+2]+=n}c.putImageData(d,0,0)
