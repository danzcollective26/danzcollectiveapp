// Simulated players for LIBRE: how many pieces and points a game lasts. node scripts/maleta/libre.ts part parts games
import { aim, createGame, drop, landing, PIECES, shake, step } from '../../src/arcade/maleta/engine.ts'
const [m,n,N,gap]=process.argv.slice(2).map(Number);const t0=Date.now()
for(const who of ['azar','normal']){for(let seed=m+1;seed<=N;seed+=n){if(Date.now()-t0>80000)break;const g=createGame(seed*131);let s=seed*7919;const R=()=>(s=s*16807%2147483647)/2147483647;R()
 while(g.phase==='playing'&&g.drops<500){if(g.cooldown<=0){let x=R()*10,tp=-Infinity;if(who!=='azar'){for(let a=.7;a<9.4;a+=.5){aim(g,a);const y=landing(g);let sc=-y*1.2;for(const p of g.pieces)if(Math.hypot(p.x-g.handX,p.y-y)-PIECES[p.level].r-PIECES[g.current].r<.15)sc+=p.level===g.current?14:p.level===g.current+1?3:Math.abs(p.level-g.current)*-.8;if(sc>tp){tp=sc;x=g.handX}}x+=(R()-.5)*.9}
  aim(g,x);drop(g)} if(g.danger>.3)shake(g);for(let k=0;k<(gap||100);k++)step(g);g.events=[]}
 console.log(who,g.score,g.drops,g.best)}}
