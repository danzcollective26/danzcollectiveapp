// Simulated players for LA GIRA: how often a random hand and an ordinary player close each gig, and with how many stars. node scripts/maleta/gira.ts part parts games [gigs]
import { aim, CASE, createGame, drop, left, PIECES, shake, step, win } from '../../src/arcade/maleta/engine.ts'
import { complete, GIGS, starsFor } from '../../src/arcade/maleta/tour.ts'
const [m,n,N]=process.argv.slice(2,5).map(Number)
const only=process.argv[5]?.split(",").map(Number);for(const [k,i] of (only??[...Array(15).keys()]).entries()){if(k%n!==m)continue;const gig=GIGS[i],out:string[]=[];for(const who of ['azar','normal']){let w=0,three=0,two=0;const rest:number[]=[];for(let sd=1;sd<=N;sd++){const g=createGame(gig.seed,gig);let s=sd*7919+i+1;const R=()=>(s=s*16807%2147483647)/2147483647;R();R()
 while(g.phase==='playing'){if(complete(gig,g)){win(g);break}
  if(g.cooldown<=0&&left(g)>0){const r=PIECES[g.current].r;let x=5,low=Infinity
   if(who==='azar')x=R()*10;else{const same=g.currentKind==='junk'?undefined:g.pieces.filter(p=>p.level===g.current&&p.kind!=='junk').sort((a,b)=>b.y-a.y)[0]
    if(same&&!g.pieces.some(q=>q!==same&&q.y>same.y&&Math.abs(q.x-same.x)<PIECES[q.level].r+r*.6))x=same.x+(R()-.5)*.5
    else for(let k=0;k<11;k++){const at=g.pad+r+(CASE.w-2*(g.pad+r))*k/10;let y=r;for(const p of g.pieces){const rr=r+PIECES[p.level].r,d=Math.abs(p.x-at);if(d<rr)y=Math.max(y,p.y+Math.sqrt(rr*rr-d*d))}y+=R()*1.6;if(y<low){low=y;x=at}}}
   aim(g,x);drop(g)}
  if(left(g)===0||g.danger>.3)shake(g);for(let n=0;n<110;n++)step(g)}
 if(g.phase==='won'){w++;rest.push(left(g));const z=starsFor(gig,left(g));if(z===3)three++;if(z>1)two++}}
 rest.sort((a,b)=>a-b);const q=(k:number)=>rest[Math.floor(rest.length*k)]??'-'
 out.push(`${who} ${(w/N*100).toFixed(0)}% 2★${(two/N*100).toFixed(0)} 3★${(three/N*100).toFixed(0)} rest ${q(0)}/${q(.25)}/${q(.5)}/${q(.75)}/${q(.99)}`)}
console.log(String(i+1).padStart(2),gig.pieces,gig.stars.join(),gig.name,'|',out.join(' | '))}
