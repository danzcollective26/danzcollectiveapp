import {useCallback,useEffect,useId,useLayoutEffect,useState} from 'react'

/** Yeppo's stretchy arms. They grow from the mascot's shoulders to real elements of the
 * page: in `block` mode the gloves cover the elements and catch the taps (a first-visit
 * joke); in `poke` mode a glove taps a card and the arm goes back. No synthetic clicks. */
type Point={x:number;y:number}
type Reach={from:Point;to:Point;box:DOMRect;side:'left'|'right'}
// Shoulders in the mascot's viewBox (174×192), see YeppoMascot.
const SHOULDERS={left:{x:76,y:92},right:{x:118,y:92}}

function shoulder(svg:Element,side:'left'|'right'):Point{
 const box=svg.getBoundingClientRect(),p=SHOULDERS[side]
 return{x:box.left+p.x/174*box.width,y:box.top+p.y/192*box.height}
}

export function pickArmTargets(limit:number,selector='.feature,.module,.passport-home-link,.arcade-choice,.danz-bottom-nav button,.desktop-nav button'):HTMLElement[]{
 const top=70,bottom=window.innerHeight-8
 const visible=Array.from(document.querySelectorAll<HTMLElement>(selector)).filter(el=>{
  if(el.closest('.yeppo,[aria-modal="true"]')||!el.getClientRects().length)return false
  const b=el.getBoundingClientRect()
  const isNav=!!el.closest('.danz-bottom-nav,.desktop-nav')
  return b.width>=(isNav?36:44)&&b.height>=(isNav?16:36)&&b.top>=(isNav?0:top)&&b.bottom<=bottom+(isNav?10:0)&&b.left>=0&&b.right<=window.innerWidth
 })
 const nav=visible.filter(el=>el.closest('.danz-bottom-nav,.desktop-nav')&&!el.classList.contains('is-active')&&el.getAttribute('aria-current')!=='page')
 const cards=visible.filter(el=>!el.closest('.danz-bottom-nav,.desktop-nav')).sort((a,b)=>{
  const mid=window.innerHeight*.45,ra=a.getBoundingClientRect(),rb=b.getBoundingClientRect()
  return Math.abs(ra.top+ra.height/2-mid)-Math.abs(rb.top+rb.height/2-mid)
 })
 const picked:HTMLElement[]=[]
 if(cards[0])picked.push(cards[0])
 if(nav.length&&picked.length<limit)picked.push(nav[Math.min(1,nav.length-1)])
 for(const el of cards.slice(1))if(picked.length<limit&&!picked.includes(el))picked.push(el)
 return picked.slice(0,limit)
}

function Glove({id,pose}:{id:string;pose:'stop'|'poke'}){
 return <svg className="yeppo-glove" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
  <defs><radialGradient id={id} cx=".4" cy=".35" r=".8"><stop stopColor="#fff"/><stop offset=".65" stopColor="#f2f1ea"/><stop offset="1" stopColor="#cfcfc4"/></radialGradient></defs>
  <g fill={`url(#${id})`} stroke="#b9e35a" strokeWidth="3" strokeLinejoin="round">
   {pose==='stop'?<>
    <rect x="16" y="6" width="8" height="24" rx="4"/><rect x="25" y="3" width="8" height="26" rx="4"/>
    <rect x="34" y="4" width="8" height="25" rx="4"/><rect x="43" y="9" width="7" height="21" rx="3.5"/>
    <path d="M6 33q2-7 9-3l3 4V24h33v14q0 18-19 20Q14 58 10 44Z"/>
   </>:<>
    <rect x="27" y="2" width="9" height="30" rx="4.5"/>
    <path d="M14 30q0-6 8-5h20q8 0 8 8v9q0 16-18 16Q12 58 12 44Z"/>
    <path d="M22 31h18M22 38h18" fill="none" strokeWidth="2"/>
   </>}
  </g>
 </svg>
}

export default function YeppoArms({mascot,targets,mode,onHandTap,shake=0,onDone}:{mascot:Element|null;targets:HTMLElement[];mode:'block'|'poke';onHandTap?:(index:number)=>void;shake?:number;onDone?:()=>void}){
 const uid=useId().replace(/:/g,'')
 const [reaches,setReaches]=useState<Reach[]>([])
 const [size,setSize]=useState({w:window.innerWidth,h:window.innerHeight})
 const measure=useCallback(()=>{
  if(!mascot||!mascot.isConnected)return setReaches([])
  const sorted=[...targets].filter(el=>el.isConnected).sort((a,b)=>a.getBoundingClientRect().top-b.getBoundingClientRect().top)
  setSize({w:window.innerWidth,h:window.innerHeight})
  setReaches(sorted.map((el,i)=>{
   const box=el.getBoundingClientRect(),side=i===0?'left':'right'
   // Big cards get the glove on their upper part so Yeppo's speech bubble never hides it.
   const to=mode==='poke'?{x:box.left+Math.min(box.width*.3,120),y:box.top+box.height*.4}:{x:box.left+box.width/2,y:box.top+Math.min(box.height/2,Math.max(34,box.height*.28))}
   return{from:shoulder(mascot,side),to,box,side}
  }))
 },[mascot,targets,mode])
 useLayoutEffect(()=>{measure()},[measure])
 useEffect(()=>{
  let frame=0
  const again=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(measure)}
  window.addEventListener('scroll',again,{passive:true,capture:true});window.addEventListener('resize',again,{passive:true})
  // The mascot itself bobs and slides in, so follow it for the first seconds.
  const follow=window.setInterval(measure,120),stop=window.setTimeout(()=>window.clearInterval(follow),2600)
  return()=>{cancelAnimationFrame(frame);window.removeEventListener('scroll',again,true);window.removeEventListener('resize',again);window.clearInterval(follow);window.clearTimeout(stop)}
 },[measure])
 useEffect(()=>{
  if(mode!=='poke')return
  for(const el of targets)el.classList.add('yeppo-poked')
  const done=window.setTimeout(()=>onDone?.(),2600)
  return()=>{window.clearTimeout(done);for(const el of targets)el.classList.remove('yeppo-poked')}
 },[mode,targets,onDone])
 if(!reaches.length)return null
 const lime=`yeppo-arm-lime-${uid}`
 return <div className={`yeppo-arms yeppo-arms-${mode}`} data-testid={`yeppo-arms-${mode}`}>
  <svg className="yeppo-arms-svg" width={size.w} height={size.h} viewBox={`0 0 ${size.w} ${size.h}`} aria-hidden="true" focusable="false">
   <defs><linearGradient id={lime} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#efffa8"/><stop offset=".5" stopColor="#d4f56a"/><stop offset="1" stopColor="#a9d84a"/></linearGradient></defs>
   {reaches.map((r,i)=>{
    const mx=(r.from.x+r.to.x)/2,my=(r.from.y+r.to.y)/2,dx=r.to.x-r.from.x,dy=r.to.y-r.from.y,len=Math.hypot(dx,dy)||1
    const sag=Math.min(70,len*.22)*(r.side==='left'?1:-1)
    const cx=mx-dy/len*sag,cy=my+dx/len*sag+Math.min(40,len*.12)
    return <path key={i} className="yeppo-arm-path" style={{animationDelay:`${i*.28}s`}} d={`M${r.from.x} ${r.from.y}Q${cx} ${cy} ${r.to.x} ${r.to.y}`} pathLength={1} fill="none" stroke={`url(#${lime})`} strokeWidth={mode==='poke'?8:10} strokeLinecap="round"/>
   })}
  </svg>
  {reaches.map((r,i)=>mode==='block'
   ?<button key={`${i}-${shake}`} type="button" className={`yeppo-arm-blocker${shake?' yeppo-arm-shake':''}`} style={{left:r.box.left,top:r.box.top,width:r.box.width,height:r.box.height,animationDelay:`${i*.28}s`}} aria-label="La mano de Yeppo tapa este botón" onClick={()=>onHandTap?.(i)}>
     <span className="yeppo-arm-hand" style={{left:r.to.x-r.box.left,top:r.to.y-r.box.top}}><Glove id={`${uid}-g${i}`} pose="stop"/></span>
    </button>
   :<span key={i} className="yeppo-arm-hand yeppo-arm-poke" style={{left:r.to.x,top:r.to.y}}><Glove id={`${uid}-g${i}`} pose="poke"/></span>)}
 </div>
}
