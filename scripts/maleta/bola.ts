// Simulated players for LA BOLA: how often each level is passed. node scripts/maleta/bola.ts part parts games chk [levels]
import {createShots,shoot,stepShots,needed,plan,toneOf} from '../../src/arcade/maleta/shots.ts'
import {aim,takeEvents} from '../../src/arcade/maleta/engine.ts'
import {SHOT_LEVELS as L,order} from '../../src/arcade/maleta/shotLevels.ts'
// m n games mode('chk'|'tune') levels
const [m,n,G]=process.argv.slice(2,5).map(Number),tune=process.argv[5]==='tune',list=process.argv[6]?.split(',').map(Number);let seed=5;const R=()=>(seed=seed*16807%2147483647)/2147483647,N=()=>Math.sqrt(-2*Math.log(R()))*Math.cos(6.2832*R())
const W=[0,1.6,3.1,4.7],target=(i:number)=>.97-.5*i/59+(i%10<2?.05:0)-(i%10===9?.05:0)
for(const i of (list??L.map((_,i)=>i)).filter((_,k)=>k%n===m)){const l0=L[i];let R0:any=null
 for(const k of tune?[1,1.15,.88,1.3,.76]:[1]){const l={...l0,box:{...l0.box,w:l0.box.w*k}},h=l.box.w/2+(l.box.move?.x??0)+.14;if(l.box.x-h<.05||l.box.x+h>9.95)continue;if(l.plus&&Math.abs(l.plus.x-l.box.x)<h+.14+.85+.1)continue
  const aimAt:Record<string,number>={},frac:string[]=[]
  for(const t of new Set([...l.queue,...order(i,6).queue]))for(const plus of l.plus?[false,true]:[false]){const q:number[]=[];for(let x=.5;x<=9.5;x+=.2){let c=0;for(const w of W){const g=createShots({...l,ask:undefined,goal:3,queue:[t,0,0,0,0,0,0,0,0,0,0]});g.time=w;aim(g,x);shoot(g);while(g.pieces.length)stepShots(g);if(takeEvents(g).some(e=>e.type==='in'&&Boolean((e as any).plus)===plus))c++}q.push(c)}
   const s=q.map((_,k)=>[-2,-1,0,1,2].reduce((a,d)=>a+(q[k+d]??0)*[1,2,3,2,1][d+2],0));aimAt[t+(plus?'p':'')]=.5+.2*s.indexOf(Math.max(...s));frac.push(`${t}${plus?'p':''}:${(q.reduce((a,b)=>a+b)/q.length/4).toFixed(2)}/${(Math.max(...s)/36).toFixed(2)}`)}
  for(const sp of tune?[2,3,4,5,6,7]:[l0.queue.length-needed(l0)]){const lx={...l,...order(i,sp)};let win=0,rnd=0;for(let k=0;k<G*1.5;k++){const rand=k>=G,g=createShots(lx);g.time=R()*8;const s=g.shots!
    while(g.phase==='playing'){if(!g.pieces.length&&g.drops<lx.queue.length){for(let q=R()*60+90;q>0;q--)stepShots(g);const c=lx.queue[g.drops];let x=aimAt[c]
      if(lx.ask?.type==='gold')x=aimAt[c+'p'];else if(lx.ask?.type==='set'){const mv=plan(lx,Boolean(l.plus),s.inside,lx.queue.slice(g.drops))?.move??'main';x=mv==='plus'?aimAt[c+'p']:mv==='skip'?(l.box.x>5?.6:9.4):x}
      aim(g,rand?R()*10:x+N()*.35);shoot(g)}stepShots(g)}
    if(g.phase==='won')rand?rnd++:win++}
   const p=win/G,e=Math.abs(p-target(i))+(k===1?0:.04);if(!R0||e<R0.e)R0={e,sp,k,p,rnd:rnd/G*2,need:needed(lx)};if(p>target(i)+.12)break}
  if(!tune)console.log(String(i).padStart(2),l0.ask?.type??'-','sp',R0.sp,'need',R0.need,'win',R0.p.toFixed(2),'rnd',R0.rnd.toFixed(2),'t',target(i).toFixed(2),frac.join(' '))
  if(R0?.e<.05)break}
 if(tune)console.log('T',i,R0.sp,R0.k,R0.p.toFixed(2),target(i).toFixed(2))}
