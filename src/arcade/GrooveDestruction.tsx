import { useBackStep } from './backStep'
import ArcadeLobby from './ArcadeLobby'
import GameSurface from './GameSurface'
import { requestArcadeFullscreen } from './arcadeFullscreen'
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react'
import { DestructionFx, DestructionWeaponPreview, DestructionSfx } from './DestructionEffects'
import { readGroovePreferences } from './groovePreferences'
import type { GrooveScene } from './groove3d'
import './destruction.css'

export type DestructionWeapon='blaster'|'scatter'|'laser'|'paint'|'cannon'|'boomerang'|'flower'|'yeppo'
export type DestructionKind='vinyl'|'gold'|'shield'|'bomb'
export type DestructionTarget={id:number;x:number;y:number;vx:number;vy:number;radius:number;hp:number;maxHp:number;kind:DestructionKind;spin:number;spinV:number;layer:number;flash:number}
export type DestructionShot={x:number;y:number;fromX:number;fromY:number;born:number;weapon:DestructionWeapon;hits:number}
type Debris={id:number;x:number;y:number;vx:number;vy:number;angle:number;spin:number;born:number;layer:number;kind:DestructionKind;radius:number;side:1|-1}
type Popup={id:number;x:number;y:number;text:string;color:string;born:number;big:boolean}
export const DESTRUCTION_WEAPONS:Record<DestructionWeapon,{name:string;icon:string;description:string;damage:number;radius:number;cooldown:number;color:string}>={
 blaster:{name:'Bláster',icon:'✦',description:'Rápido y preciso',damage:1,radius:62,cooldown:160,color:'#f3a13e'},
 scatter:{name:'Escopeta disco',icon:'≋',description:'Abanico de bolas de espejo',damage:1,radius:115,cooldown:520,color:'#ffdb7c'},
 laser:{name:'Rayo continuo',icon:'⚡',description:'Columna que perfora blindajes',damage:3,radius:33,cooldown:440,color:'#e8553f'},
 paint:{name:'Pistola de pintura',icon:'◉',description:'Salpicadura gigante',damage:1,radius:140,cooldown:750,color:'#a6d86e'},
 cannon:{name:'Cañón de graves',icon:'♬',description:'Onda expansiva de subgraves',damage:2,radius:120,cooldown:850,color:'#e3a383'},
 boomerang:{name:'Vinilo bumerán',icon:'↝',description:'Rebota al disco de al lado',damage:2,radius:83,cooldown:610,color:'#ffa970'},
 flower:{name:'Lanzaflores',icon:'✿',description:'Una explosión de pétalos',damage:2,radius:108,cooldown:680,color:'#fff2b9'},
 yeppo:{name:'Guante de Yeppo',icon:'☝',description:'¡PUM! Sin pedir permiso',damage:3,radius:94,cooldown:930,color:'#c8f879'},
}
export const DESTRUCTION_DURATION=60_000
const GRAVITY=620, PIVOT={x:320,y:722}, LABELS=['#d9a23c','#b5482f','#eadbb5','#7a8a3a']
export function destructionHit(target:Pick<DestructionTarget,'x'|'y'|'radius'>,x:number,y:number,radius:number){
 return Math.hypot(target.x-x,target.y-y)<=target.radius+radius*.55
}
export function destructionScore(kind:DestructionKind,combo:number){
 if(kind==='bomb')return 0
 return (kind==='gold'?300:kind==='shield'?180:100)*Math.min(4,1+Math.floor(combo/5))
}
const keys=Object.keys(DESTRUCTION_WEAPONS) as DestructionWeapon[]
const random=(min:number,max:number)=>min+Math.random()*(max-min)
/** Fruit-Ninja style toss: every disc is launched from below the stage and falls back if you miss it. */
function launch(id:number,elapsed:number):DestructionTarget{
 const bomb=elapsed>9_000&&Math.random()<.14
 const kind:DestructionKind=bomb?'bomb':elapsed>12_000&&id%8===0?'shield':id%7===0?'gold':'vinyl'
 const radius=kind==='bomb'?40:kind==='shield'?50:random(38,48)
 const x=random(90,550),apex=random(130,330),vy=-Math.sqrt(2*GRAVITY*(800-apex)),flight=2*-vy/GRAVITY
 const vx=(random(150,490)-x)/flight
 const hp=kind==='shield'?3:1
 return {id,x,y:800,vx,vy,radius,hp,maxHp:hp,kind,spin:random(0,360),spinV:random(-220,220),layer:id%4,flash:-1}
}
function playChunk(){try{return localStorage.getItem('danz-groove-muted')!=='true'}catch{return true}}
export default function GrooveDestruction({onBack,direct=false}:{onBack:()=>void;/** Comes from the menu of Destrucción: starts at once instead of asking again. */direct?:boolean}){
 const [menuOpen,setMenuOpen]=useState(!direct)
 const [weapon,setWeapon]=useState<DestructionWeapon>('blaster')
 const [running,setRunning]=useState(false)
 const [,setFrame]=useState(0)
 const [shot,setShot]=useState<DestructionShot|null>(null)
 // Clear each shot's effect after it has played: with reduced motion its CSS fades are off, so it would stay on the board.
 useEffect(()=>{if(!shot)return;const t=window.setTimeout(()=>setShot(c=>c===shot?null:c),reduced?400:700);return()=>window.clearTimeout(t)},[shot])
 const [message,setMessage]=useState('¡Elige tu arma, apunta y dispara!')
 const [shake,setShake]=useState(0)
 const board=useRef<SVGSVGElement>(null)
 const sfx=useRef<DestructionSfx|null>(null)
 const g=useRef({elapsed:0,targets:[] as DestructionTarget[],debris:[] as Debris[],popups:[] as Popup[],id:0,spawn:600,last:0,running:false,lastFire:-10_000,combo:0,score:0,best:0,missed:0,destroyed:0,bombs:0,aim:-90})
 const selected=useRef(weapon)
 selected.current=weapon
 const reduced=typeof window!=='undefined'&&Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
 // The same 3D engine as Vinyl Cut draws the discs, speakers and breaks; the SVG keeps aim, weapons, effects and text.
 const wrap=useRef<HTMLDivElement>(null),scene3d=useRef<GrooveScene|null>(null),[threeD,setThreeD]=useState(false)
 const lite=readGroovePreferences().effects==='lite',calm=reduced||lite
 useEffect(()=>{
  if(!wrap.current)return
  let cancelled=false
  const host=wrap.current
  void import('./groove3d').then(({createGrooveScene})=>{
   if(cancelled)return
   const created=createGrooveScene(host,lite,()=>{scene3d.current?.dispose();scene3d.current=null;setThreeD(false)})
   if(!created)return
   scene3d.current=created;setThreeD(true)
  }).catch(()=>setThreeD(false))
  return()=>{cancelled=true;scene3d.current?.dispose();scene3d.current=null;setThreeD(false)}
 },[lite])
 useEffect(()=>{const s=g.current;scene3d.current?.renderDestruction({elapsed:s.elapsed,targets:s.targets,debris:s.debris},calm)})
 useEffect(()=>()=>{sfx.current?.destroy();sfx.current=null},[])
 const reset=()=>{
  requestArcadeFullscreen();setMenuOpen(false)
  g.current={elapsed:0,targets:[],debris:[],popups:[],id:0,spawn:600,last:0,running:true,lastFire:-10_000,combo:0,score:0,best:0,missed:0,destroyed:0,bombs:0,aim:-90}
  setShot(null);setMessage('¡FUEGO A LOS VINILOS! Evita los altavoces rojos.');setRunning(true);setFrame(f=>f+1)
 }
 const begin=useRef(reset);begin.current=reset
 useEffect(()=>{if(direct)begin.current()},[direct])
 useEffect(()=>{
  g.current.running=running
  if(!running)return
  let frame=0
  const tick=(now:number)=>{
   const s=g.current
   if(!s.running)return
   const dt=s.last?Math.min(50,now-s.last):0
   s.last=now;s.elapsed+=dt
   if(s.elapsed>=DESTRUCTION_DURATION){
    s.elapsed=DESTRUCTION_DURATION;s.running=false;s.targets=[];setRunning(false);setMenuOpen(true);setFrame(f=>f+1);return
   }
   s.spawn-=dt
   if(s.spawn<=0){
    const wave=1+(s.elapsed>15_000&&Math.random()<.55?1:0)+(s.elapsed>35_000&&Math.random()<.5?1:0)+(s.elapsed>48_000&&Math.random()<.4?1:0)
    for(let i=0;i<wave;i++)s.targets.push(launch(++s.id,s.elapsed))
    s.spawn=Math.max(520,1250-s.elapsed/70)+random(-120,160)
   }
   const t=dt/1000
   for(const target of s.targets){target.vy+=GRAVITY*t;target.x+=target.vx*t;target.y+=target.vy*t;target.spin+=target.spinV*t}
   const escaped=s.targets.filter(target=>target.vy>0&&target.y>840&&target.kind!=='bomb')
   if(escaped.length){s.missed+=escaped.length;s.combo=0;setMessage(escaped.length>1?`¡Se escaparon ${escaped.length} discos!`:'¡Uno se escapó! Racha a cero.')}
   s.targets=s.targets.filter(target=>!(target.vy>0&&target.y>840))
   s.debris=s.debris.filter(d=>s.elapsed-d.born<1100)
   s.popups=s.popups.filter(p=>s.elapsed-p.born<900)
   setFrame(f=>f+1)
   frame=requestAnimationFrame(tick)
  }
  frame=requestAnimationFrame(tick)
  return()=>{g.current.last=0;cancelAnimationFrame(frame)}
 },[running])
 const pause=()=>{g.current.running=false;setRunning(false);setMenuOpen(true)}
 const pauseRef=useRef(pause);pauseRef.current=pause
 useEffect(()=>{
  const hidden=()=>{if(document.hidden)pauseRef.current()},blur=()=>pauseRef.current(),rotation=window.matchMedia('(orientation: landscape)')
  let native=Boolean(document.fullscreenElement)
  const rotate=()=>pauseRef.current(),fullscreen=()=>{if(document.fullscreenElement)native=true;else if(native){native=false;pauseRef.current()}}
  document.addEventListener('visibilitychange',hidden);window.addEventListener('blur',blur);rotation.addEventListener('change',rotate);document.addEventListener('fullscreenchange',fullscreen)
  return()=>{document.removeEventListener('visibilitychange',hidden);window.removeEventListener('blur',blur);rotation.removeEventListener('change',rotate);document.removeEventListener('fullscreenchange',fullscreen)}
 },[])
 useEffect(()=>{if(!shake)return;const id=window.setTimeout(()=>setShake(0),260);return()=>clearTimeout(id)},[shake])
 const choose=(id:DestructionWeapon)=>{setWeapon(id);selected.current=id;g.current.lastFire=Math.min(g.current.lastFire,g.current.elapsed-10_000);sfx.current?.equip()}
 const fire=(event:ReactPointerEvent<SVGSVGElement>)=>{
  if(!running)return
  event.preventDefault()
  const svg=board.current
  if(!svg)return
  const pt=svg.createSVGPoint();pt.x=event.clientX;pt.y=event.clientY
  const matrix=svg.getScreenCTM();if(!matrix)return
  const hit=pt.matrixTransform(matrix.inverse())
  if(hit.x<0||hit.x>640||hit.y<0||hit.y>760)return
  const s=g.current,id=selected.current,w=DESTRUCTION_WEAPONS[id]
  if(s.elapsed-s.lastFire<w.cooldown)return
  s.lastFire=s.elapsed
  if(playChunk()){sfx.current??=new DestructionSfx();sfx.current.fire(id)}
  const aim=Math.atan2(hit.y-PIVOT.y,hit.x-PIVOT.x)
  s.aim=Math.max(-170,Math.min(-10,aim*180/Math.PI))
  const muzzle={x:PIVOT.x+Math.cos(aim)*96,y:PIVOT.y+Math.sin(aim)*96}
  // Each weapon has its own impact geometry: laser = column, scatter = wedge, boomerang = ricochet.
  const angleTo=(tx:number,ty:number)=>Math.atan2(ty-PIVOT.y,tx-PIVOT.x)
  const candidates=s.targets.filter(t=>{
   if(id==='laser')return Math.abs(t.x-hit.x)<=w.radius+t.radius*.3
   if(id==='scatter'){
    const diff=Math.atan2(Math.sin(angleTo(t.x,t.y)-aim),Math.cos(angleTo(t.x,t.y)-aim))
    return Math.abs(diff)<.22&&Math.hypot(t.x-hit.x,t.y-hit.y)<175+t.radius
   }
   return destructionHit(t,hit.x,hit.y,w.radius)
  })
  let hitTargets=candidates
  if(id==='boomerang'&&candidates.length){
   const first=[...candidates].sort((a,b)=>Math.hypot(a.x-hit.x,a.y-hit.y)-Math.hypot(b.x-hit.x,b.y-hit.y))[0]
   const second=s.targets.filter(t=>t.id!==first.id).sort((a,b)=>Math.hypot(a.x-first.x,a.y-first.y)-Math.hypot(b.x-first.x,b.y-first.y))[0]
   hitTargets=[first,...(second&&Math.hypot(second.x-first.x,second.y-first.y)<170?[second]:[])]
  }
  const ids=new Set(hitTargets.map(t=>t.id))
  let broken=0,earned=0,bomb=false,armour=false
  s.targets=s.targets.filter(t=>{
   if(!ids.has(t.id))return true
   if(t.kind==='bomb'){
    bomb=true;s.bombs++;s.combo=0;s.score=Math.max(0,s.score-150)
    s.popups.push({id:++s.id,x:t.x,y:t.y,text:'ACOPLE −150',color:'#ff6b5d',born:s.elapsed,big:true})
    s.debris.push({id:++s.id,x:t.x,y:t.y,vx:-120,vy:-200,angle:0,spin:-300,born:s.elapsed,layer:0,kind:'bomb',radius:t.radius,side:-1},{id:++s.id,x:t.x,y:t.y,vx:120,vy:-220,angle:0,spin:300,born:s.elapsed,layer:0,kind:'bomb',radius:t.radius,side:1})
    return false
   }
   t.hp-=w.damage;t.flash=s.elapsed
   if(t.hp>0){armour=true;s.popups.push({id:++s.id,x:t.x,y:t.y-t.radius,text:`BLINDAJE ${t.hp}`,color:'#dfe4e8',born:s.elapsed,big:false});return true}
   broken++;s.destroyed++;s.combo++;s.best=Math.max(s.best,s.combo)
   const points=destructionScore(t.kind,s.combo);earned+=points
   s.popups.push({id:++s.id,x:t.x,y:t.y,text:`+${points}`,color:t.kind==='gold'?'#ffe9a8':'#ffd27a',born:s.elapsed,big:t.kind!=='vinyl'})
   // Two halves fly apart across the shot direction, keeping the disc's own momentum.
   const across=aim+Math.PI/2,push=170
   for(const side of [-1,1] as const)s.debris.push({id:++s.id,x:t.x,y:t.y,vx:t.vx*.4+Math.cos(across)*push*side,vy:Math.min(t.vy,0)*.3-160+Math.sin(across)*push*side,angle:aim*180/Math.PI,spin:t.spinV+side*260,born:s.elapsed,layer:t.layer,kind:t.kind,radius:t.radius,side})
   return false
  })
  s.score+=earned
  s.debris=s.debris.slice(-40);s.popups=s.popups.slice(-14)
  if(bomb){setMessage('¡Has volado un altavoz! −150 y racha a cero.');setShake(Date.now());sfx.current?.bomb()}
  else if(broken){
   if(broken>1)s.popups.push({id:++s.id,x:hit.x,y:hit.y-60,text:`MULTI ×${broken}`,color:'#fff2b9',born:s.elapsed,big:true})
   setMessage(broken>1?`¡MULTIDESTRUCCIÓN ×${broken}! +${earned}`:s.combo>=15?`¡FEVER! Racha de ${s.combo}`:`¡CRACK! +${earned}`)
   sfx.current?.crack(broken)
   if(broken>1||w.damage>=2)setShake(Date.now())
  } else if(armour){setMessage('¡Tocado! El blindaje aguanta: sigue dándole.');sfx.current?.clank()}
  else {s.combo=0;setMessage('¡Fallaste! Apunta al disco.')}
  setShot({x:hit.x,y:hit.y,fromX:muzzle.x,fromY:muzzle.y,born:Date.now(),weapon:id,hits:broken})
  setFrame(f=>f+1)
 }
 const leave=()=>{setRunning(false);onBack()}
 useBackStep(true,()=>{if(menuOpen)leave();else pause()})
 const resume=()=>{requestArcadeFullscreen();setMenuOpen(false);setRunning(true)}
 const s=g.current,elapsed=s.elapsed,multiplier=Math.min(4,1+Math.floor(s.combo/5)),fever=multiplier===4&&running
 const cooldown=Math.max(0,Math.min(1,1-(elapsed-s.lastFire)/DESTRUCTION_WEAPONS[weapon].cooldown))
 const since=elapsed-s.lastFire
 const medal=s.score>=9000?'ORO':s.score>=5000?'PLATA':s.score>=2000?'BRONCE':null
 return <section className={`dn-page dn-immersive${fever?' dn-fever':''}`} aria-label="Groove Ninja Modo Destrucción" data-status={running?'playing':elapsed>=DESTRUCTION_DURATION?'over':'paused'} style={{'--dn-accent':DESTRUCTION_WEAPONS[weapon].color} as CSSProperties}>
  <header className="dn-session-top"><button type="button" onClick={leave}>← MENÚ</button><strong>DESTRUCCIÓN</strong><button type="button" onClick={pause}>ARSENAL / PAUSA</button></header>
  <div className={`dn-stage dn-stage-${weapon}`} data-current-weapon={weapon}>
   <div className="dn-hud">
    <div>PUNTUACIÓN <strong data-testid="destruction-score">{s.score.toLocaleString('es-ES')}</strong></div>
    <div className="dn-timer"><i style={{width:`${100-elapsed/DESTRUCTION_DURATION*100}%`}}/><strong>{Math.ceil((DESTRUCTION_DURATION-elapsed)/1000)}s</strong></div>
    <div className="dn-combo" data-multiplier={multiplier}>COMBO <strong>×{multiplier}</strong><small>{s.combo} {s.combo === 1 ? 'seguido' : 'seguidos'}</small></div>
   </div>
   <GameSurface ratio={640/760} className="dn-play-slot"><div ref={wrap} data-3d={threeD?'on':undefined} className={`dn-board-wrap${shake&&!reduced?' dn-shake':''}`}>
    <svg ref={board} onPointerDown={fire} viewBox="0 0 640 760" className="dn-board" role="img" aria-label="Vinilos lanzados al aire para disparar" style={{touchAction:'none'}}>
     <defs>
      <radialGradient id="dn-vignette" cx="50%" cy="45%" r="70%"><stop offset=".55" stopColor="#000" stopOpacity="0"/><stop offset="1" stopColor="#0a0503" stopOpacity=".75"/></radialGradient>
      <linearGradient id="dn-floor-fade" x1="0" y1="0" x2="0" y2="1"><stop offset=".72" stopColor="#0a0503" stopOpacity="0"/><stop offset="1" stopColor="#0a0503" stopOpacity=".9"/></linearGradient>
      <linearGradient id="dn-brass" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff1a8"/><stop offset=".45" stopColor="#d79a35"/><stop offset="1" stopColor="#7a4c13"/></linearGradient>
      <linearGradient id="dn-steel" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#e9f7ff"/><stop offset=".5" stopColor="#7ea2b4"/><stop offset="1" stopColor="#30495a"/></linearGradient>
      <clipPath id="dn-half-a"><rect x="-70" y="-70" width="140" height="70"/></clipPath>
      <clipPath id="dn-half-b"><rect x="-70" y="0" width="140" height="70"/></clipPath>
      <filter id="dn-glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>
     </defs>
     <rect width="640" height="760" fill="url(#dn-vignette)"/>
     <rect width="640" height="760" fill="url(#dn-floor-fade)"/>
     {fever&&!reduced&&<rect className="dn-fever-frame" x="6" y="6" width="628" height="748" rx="14" fill="none" stroke="#f0a64a" strokeWidth="8"/>}
     {s.targets.map(t=><g key={t.id} className={`dn-target dn-target-${t.kind}`} data-kind={t.kind} transform={`translate(${t.x} ${t.y})`}>
      {!threeD&&<ellipse cy={t.radius*.95} rx={t.radius*.85} ry={t.radius*.22} fill="#000" opacity=".35"/>}
      {t.kind!=='bomb'&&!threeD&&<circle r={t.radius+9} fill={t.kind==='gold'?'#ffd76a':t.kind==='shield'?'#cfd6dc':LABELS[t.layer]} opacity=".35" filter="url(#dn-glow)"/>}
      {threeD&&<circle className="dn-target-hitbox" r={t.radius} fill="transparent" pointerEvents="none"/>}
      {!threeD&&<g transform={`rotate(${t.spin}) scale(${t.radius/56})`}>{t.kind==='bomb'?<DnSpeaker/>:<DnVinyl layer={t.layer} kind={t.kind}/>}</g>}
      {t.kind==='shield'&&<g>{!threeD&&<circle r={t.radius+5} fill="none" stroke="url(#dn-steel)" strokeWidth="9"/>}{Array.from({length:t.maxHp},(_,i)=><circle key={i} cx={(i-(t.maxHp-1)/2)*16} cy={-t.radius-17} r="6" fill={i<t.hp?'#dfe4e8':'#3a2a20'} stroke="#0b1418" strokeWidth="2"/>)}{t.hp<t.maxHp&&<path d={`M${-t.radius*.5} ${-t.radius*.2}l${t.radius*.3} ${t.radius*.15}l-6 ${t.radius*.35}l${t.radius*.4} ${t.radius*.1}`} fill="none" stroke="#e9f7ff" strokeWidth="3"/>}</g>}
      {elapsed-t.flash<90&&<circle r={t.radius+4} fill="#fff" opacity=".7"/>}
     </g>)}
     {!threeD&&s.debris.map(d=>{const t=(elapsed-d.born)/1000,age=t/1.1,x=d.x+d.vx*t,y=d.y+d.vy*t+.5*GRAVITY*t*t
      return <g key={d.id} className="dn-debris" opacity={1-age*age} transform={`translate(${x} ${y}) rotate(${d.angle+d.spin*t}) scale(${d.radius/56})`}>
       <g clipPath={`url(#dn-half-${d.side<0?'a':'b'})`}>{d.kind==='bomb'?<DnSpeaker/>:<DnVinyl layer={d.layer} kind={d.kind}/>}</g>
       <path d="M-56 0H56" stroke="#fff3cf" strokeWidth="3" opacity={1-age}/>
      </g>})}
     {shot&&<DestructionFx key={shot.born} shot={shot} reduced={reduced}/>}
     {s.popups.map(p=>{const age=(elapsed-p.born)/900;return <text key={p.id} className="dn-popup" x={p.x} y={p.y-age*70} textAnchor="middle" fill={p.color} opacity={1-age*age} fontSize={p.big?38:30}>{p.text}</text>})}
     <g className="dn-turret" transform={`translate(${PIVOT.x} ${PIVOT.y})`} pointerEvents="none">
      <ellipse cy="20" rx="92" ry="20" fill="#000" opacity=".55"/>
      <circle r="44" fill="#14101c" stroke="url(#dn-brass)" strokeWidth="5"/>
      <circle r="44" fill="none" stroke="var(--dn-accent)" strokeWidth="5" strokeDasharray={`${(1-cooldown)*276} 276`} transform="rotate(-90)" opacity=".9"/>
      <g transform={`rotate(${s.aim+90}) translate(0 ${since<120?Math.max(0,14-since/8):0})`}>
       <image href={`/arcade/groove/weapons/${weapon}.webp`} x="-78" y="-150" width="156" height="156" preserveAspectRatio="xMidYMid meet" transform="rotate(-90 0 -72)"/>
      </g>
     </g>
    </svg>
    <DestructionWeaponPreview weapon={weapon}/>
   </div></GameSurface>
   <div className="dn-dock" role="group" aria-label="Cambiar de arma sin pausar">
    {keys.map(id=><button key={id} type="button" aria-pressed={weapon===id} aria-label={DESTRUCTION_WEAPONS[id].name} onClick={()=>choose(id)} style={{'--dn-weapon':DESTRUCTION_WEAPONS[id].color} as CSSProperties}><img src={`/arcade/groove/weapons/${id}.webp`} alt="" width="48" height="36" decoding="async"/></button>)}
   </div>
   <div className="dn-footer"><span role="status">{message}</span><span className="dn-escaped">ESCAPADOS {s.missed}</span></div>
  </div>
  {menuOpen&&<ArcadeLobby title="DESTRUCCIÓN" art="/arcade/groove/destruction-stage-warm.webp" accent={DESTRUCTION_WEAPONS[weapon].color} modesLabel="Arma de destrucción" modes={keys.map(id=>({id,name:DESTRUCTION_WEAPONS[id].name,note:DESTRUCTION_WEAPONS[id].description,image:`/arcade/groove/weapons/${id}.webp`,stat:`DAÑO ${DESTRUCTION_WEAPONS[id].damage}/3`}))} mode={weapon} onMode={id=>setWeapon(id as DestructionWeapon)} summary="60 SEGUNDOS · PUNTUACIÓN LOCAL" onBack={leave} backLabel="Volver al menú de Destrucción" backText="Menú"
   notice={elapsed>=DESTRUCTION_DURATION?<p className="menu-state dn-result">{medal&&<b className={`dn-medal dn-medal-${medal.toLowerCase()}`}>VINILO DE {medal}</b>}SESIÓN COMPLETA · {s.score.toLocaleString('es-ES')} PUNTOS <small>{s.destroyed} DISCOS ROTOS · {s.best} MEJOR RACHA · {s.missed} ESCAPADOS · {s.bombs} ACOPLES</small></p>:undefined}
   settings={<dl className="dn-stats"><div><dt>DAÑO</dt><dd>{'■'.repeat(DESTRUCTION_WEAPONS[weapon].damage)}{'□'.repeat(3-DESTRUCTION_WEAPONS[weapon].damage)}</dd></div><div><dt>ALCANCE</dt><dd>{'■'.repeat(Math.round(DESTRUCTION_WEAPONS[weapon].radius/35))}</dd></div><div><dt>CADENCIA</dt><dd>{'■'.repeat(Math.max(1,5-Math.round(DESTRUCTION_WEAPONS[weapon].cooldown/220)))}</dd></div></dl>}
   help={<div className="menu-help"><h2>HAZ TRIZAS LA CABINA.</h2><p>Los vinilos salen disparados desde la pista. Toca donde quieras disparar: cada arma tiene su alcance, daño y recarga (el aro del cañón muestra cuándo está lista).</p><p>Cambia de arma en plena partida con la barra inferior. Los <b>dorados</b> puntúan el triple. Los <b>blindados</b> aguantan varios impactos: el rayo y el guante los rompen antes. Los <b>altavoces rojos</b> son acoples: si les das, −150 y racha a cero.</p><p>Cada cinco roturas seguidas sube el multiplicador hasta ×4. Un disco que vuelve a caer rompe la racha.</p><small>Sesión local de 60 segundos, sin afectar los récords competitivos ni DANZPOINTS.</small></div>}
   action={{label:elapsed>0&&elapsed<DESTRUCTION_DURATION?'VOLVER A LA CABINA':elapsed>=DESTRUCTION_DURATION?'OTRA DESTRUCCIÓN':'EMPEZAR DESTRUCCIÓN',onClick:elapsed>0&&elapsed<DESTRUCTION_DURATION?resume:reset}}/>}
 </section>
}
function DnVinyl({layer,kind}:{layer:number;kind:DestructionKind}){
 return <g>
  <image href="/arcade/groove/vinyl-body.webp" x="-56" y="-56" width="112" height="112"/>
  {kind==='gold'&&<circle r="54" fill="none" stroke="url(#dn-brass)" strokeWidth="7"/>}
  <circle r="24" fill={kind==='gold'?'#ffd76a':kind==='shield'?'#cfd6dc':LABELS[layer]} stroke="#fff2c0" strokeOpacity=".7" strokeWidth="2"/>
  <image href="/brand/danz-flower.svg" x="-11" y="-11" width="22" height="22"/>
  <circle r="2.8" fill="#120e14"/>
  <path d="M-48-20A52 52 0 0 1 22-48" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="5" strokeLinecap="round"/>
 </g>
}
function DnSpeaker(){
 return <g>
  <rect x="-48" y="-52" width="96" height="104" rx="14" fill="#2a0f12" stroke="#ff5b4d" strokeWidth="4"/>
  <circle cy="12" r="30" fill="#130709" stroke="#c63c2b" strokeWidth="4"/><circle cy="12" r="12" fill="#ff7a52"/>
  <circle cy="-30" r="9" fill="#1b0b0d" stroke="#c63c2b" strokeWidth="3"/>
  <path d="M-40-64-30-50M40-64 30-50M0-72V-56" stroke="#ffd35c" strokeWidth="5" strokeLinecap="round"/>
  <text y="-82" textAnchor="middle" fill="#ffd35c" fontSize="20" fontWeight="900">!</text>
 </g>
}
