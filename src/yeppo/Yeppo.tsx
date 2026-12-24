import {useCallback,useEffect,useLayoutEffect,useRef,useState, type FormEvent} from 'react'
import {yeppoGuide,YEPPO_SUGGESTIONS,type GuideReply,type YeppoDestination} from './guide'
import {mayAppear,readLedger,writeLedger,dismissed,messageHasFacts,nextPhrase,type YeppoEvent} from './rules'
import {readYeppoEnabled,readYeppoSilencedUntil,YEPPO_PREFERENCE_EVENT} from './settings'
import YeppoFeedback from './YeppoFeedback'
import YeppoMascot,{type YeppoMood} from './YeppoMascot'
import YeppoMenu from './YeppoMenu'
import YeppoSays from './YeppoSays'
import YeppoArms,{pickArmTargets} from './YeppoArms'
import {saveYeppoPreference} from './YeppoToggle'
import {unlockYeppoVoice,yeppoBoing,yeppoGiggle,yeppoPop} from './voice'
import {askYeppoBrain,type BrainInvoke} from './brain'
import {useYeppoDrag} from './useYeppoDrag'
import {useAuth} from '../auth/AuthProvider'
import './yeppo.css'
import { haptic } from '../ui/haptics'
type Page='inicio'|'pasaporte'|'fotos'|'arcade'|'danzers'|'danzin'|'danzflor'|'danzpoints'|'cuenta'|'admin'|'tu'
type Expression=YeppoMood
type RoamMove='stroll'|'sneak'|'dash'
export type YeppoDemoRequest={id:number;move:RoamMove}
const roamMoves:readonly RoamMove[]=['stroll','sneak','dash']
const expressions:Expression[]=['neutral','smirk','wink','surprised','sleepy','eyebrow']
const NO_EVENTS:YeppoEvent[]=[]
type Welcome='off'|'wait'|'arrive'|'block'|'intro'
const TICKLE_LINES=['¡Jiji! ¡Ahí no!','¡Que me deshojo de la risa!','¡Para, para, que me salen pétalos!','¡Jajaja! ¡Eres lo peor! Otra vez.','¡Basta! Me rindo. Tú ganas, criatura.']
const BLOCK_LINES=['¡Quieto ahí! Aquí nadie toca nada sin presentarse.','¡Ja! Manos de flor, reflejos de portero.','Que no. Primero di «hola». Educación, criatura.','Vaaale, pesadete. Pasa, pasa.']
const reducedMotion=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false
const INTRO_KEY='danz-yeppo-welcome-v1'
const VISIT_KEY='danz-yeppo-visit-peek-v1'
function visitPeekAvailable(){try{return !sessionStorage.getItem(VISIT_KEY)}catch{return false}}
export const yeppoWelcomePending=()=>{try{return localStorage.getItem(INTRO_KEY)!=='done'}catch{return false}}
export const markYeppoWelcomeDone=()=>{try{localStorage.setItem(INTRO_KEY,'done')}catch{/* Private browsing may disable storage. */}}
export default function Yeppo({page,gameActive=false,events=NO_EVENTS,onNavigate,demoRequest}:{page:Page;gameActive?:boolean;events?:YeppoEvent[];onNavigate?:(page:YeppoDestination)=>void;demoRequest?:YeppoDemoRequest}){
 const {client,user}=useAuth()
 const [enabled,setEnabled]=useState(readYeppoEnabled)
 const [silencedUntil,setSilencedUntil]=useState(readYeppoSilencedUntil)
 const [now,setNow]=useState(Date.now)
 const [blockTaps,setBlockTaps]=useState(0)
 const [blockTargets,setBlockTargets]=useState<HTMLElement[]>([])
 const [pokeTargets,setPokeTargets]=useState<HTMLElement[]>([])
 const [arrivalSvg,setArrivalSvg]=useState<Element|null>(null)
 const [avatarSvg,setAvatarSvg]=useState<Element|null>(null)
 const arrivalRef=useCallback((el:HTMLDivElement|null)=>setArrivalSvg(el?.querySelector('svg')??null),[])
 const avatarRef=useCallback((el:HTMLButtonElement|null)=>setAvatarSvg(el?.querySelector('svg')??null),[])
 const endPoke=useCallback(()=>setPokeTargets([]),[])
 const [talking,setTalking]=useState(false)
 const [thinking,setThinking]=useState(false)
 const thinkTimer=useRef(0)
 useEffect(()=>()=>window.clearTimeout(thinkTimer.current),[])
 const askTicket=useRef(0)
 const [tickles,setTickles]=useState(0)
 const [tickled,setTickled]=useState(false)
 const tickleTimer=useRef(0)
 useEffect(()=>()=>window.clearTimeout(tickleTimer.current),[])
 const drag=useYeppoDrag({onPick:()=>{haptic('selection');yeppoGiggle()},onDrop:()=>{haptic('tap');yeppoBoing()}})
 // Browsers only allow sound after a tap, so the first touch on Yeppo wakes his voice.
 useEffect(()=>{
  const wake=(event:PointerEvent)=>{const el=event.target as Element|null;if(el?.closest?.('.yeppo,.yeppo-arm-blocker'))unlockYeppoVoice()}
  document.addEventListener('pointerdown',wake,true)
  return()=>document.removeEventListener('pointerdown',wake,true)
 },[])
 // Yeppo's eyes follow the finger or the mouse, then drift back to the centre.
 useEffect(()=>{
  if(!enabled||reducedMotion())return
  const root=document.documentElement
  let frame=0,back=0
  const look=(event:PointerEvent)=>{
   cancelAnimationFrame(frame)
   frame=requestAnimationFrame(()=>{
    const face=document.querySelector('.yeppo .yeppo-face-core')
    if(!face)return
    const box=face.getBoundingClientRect(),dx=event.clientX-(box.left+box.width/2),dy=event.clientY-(box.top+box.height/2)
    const len=Math.hypot(dx,dy)||1,reach=Math.min(1,len/160)
    root.style.setProperty('--yeppo-look-x',(dx/len*reach).toFixed(2))
    root.style.setProperty('--yeppo-look-y',(dy/len*reach).toFixed(2))
   })
   window.clearTimeout(back)
   back=window.setTimeout(()=>{root.style.setProperty('--yeppo-look-x','0');root.style.setProperty('--yeppo-look-y','0')},event.pointerType==='mouse'?4000:1600)
  }
  window.addEventListener('pointermove',look,{passive:true});window.addEventListener('pointerdown',look,{passive:true})
  return()=>{cancelAnimationFrame(frame);window.clearTimeout(back);window.removeEventListener('pointermove',look);window.removeEventListener('pointerdown',look);root.style.removeProperty('--yeppo-look-x');root.style.removeProperty('--yeppo-look-y')}
 },[enabled])
 const [tabVisible,setTabVisible]=useState(()=>!document.hidden)
 const [typingElsewhere,setTypingElsewhere]=useState(false)
 useEffect(()=>{
  let alive=true
  const typing=()=>{const target=document.activeElement;return target instanceof HTMLElement&&!target.closest('.yeppo')&&(target.isContentEditable||['INPUT','TEXTAREA','SELECT'].includes(target.tagName))}
  const focus=()=>{queueMicrotask(()=>{if(alive)setTypingElsewhere(typing())})}
  const visibility=()=>{setTabVisible(!document.hidden);if(document.hidden){setVisible(false);setRoaming(false);setMenu(false)}}
  focus()
  document.addEventListener('visibilitychange',visibility);document.addEventListener('focusin',focus);document.addEventListener('focusout',focus)
  return()=>{alive=false;document.removeEventListener('visibilitychange',visibility);document.removeEventListener('focusin',focus);document.removeEventListener('focusout',focus)}
 },[])
 const [chatOpen,setChatOpen]=useState(false)
 const [feedbackOpen,setFeedbackOpen]=useState(false)
 const [feedbackDraft,setFeedbackDraft]=useState<{category:'error'|'sugerencia'|'ayuda'|'yeppo';message:string}>({category:'sugerencia',message:''})
 const [question,setQuestion]=useState('')
 const [chat,setChat]=useState<Array<{from:'yeppo'|'visitor';text:string;ai?:boolean;destination?:YeppoDestination;label?:string;feedbackCategory?:'error'|'sugerencia'|'ayuda'|'yeppo';feedbackDraft?:string}>>([{from:'yeppo',text:'¡Epa! Soy Yeppo. Pregúntame por fotos, sellos, juegos o ropa. Me sé DANZ de memoria y, si mi cerebro de IA está despierto, charlamos de lo que quieras.'}])
 const [visible,setVisible]=useState(false)
 const [roaming,setRoaming]=useState(false)
 const [roamReaction,setRoamReaction]=useState(0)
 const [roamDemo,setRoamDemo]=useState(false)
 const [roamSequence,setRoamSequence]=useState(0)
 const [roamMove,setRoamMove]=useState<RoamMove>('stroll')
 const [visitPeek,setVisitPeek]=useState(()=>readYeppoEnabled()&&page==='inicio'&&!yeppoWelcomePending()&&visitPeekAvailable())
 const [line,setLine]=useState('')
 const [expression,setExpression]=useState<Expression>('smirk')
 const [menu,setMenu]=useState(false)
 const [welcome,setWelcome]=useState<Welcome>(()=>{
  return readYeppoEnabled()&&page==='inicio'&&yeppoWelcomePending()?'wait':'off'
 })
 const welcomeUsed=useRef(!yeppoWelcomePending())
 const active=useRef(0),lastActivity=useRef(Date.now()),lastTick=useRef(Date.now()),sectionAt=useRef(Date.now()),previousPage=useRef(page)
 useEffect(()=>{if(typingElsewhere){setVisible(false);setRoaming(false);setMenu(false)}},[typingElsewhere])
 const until=useRef(0)
 const roamStage=useRef<HTMLDivElement>(null)
 useEffect(()=>{if(previousPage.current!==page){previousPage.current=page;sectionAt.current=Date.now();setVisitPeek(false);setVisible(false);setRoaming(false);setMenu(false);setChatOpen(false);setPokeTargets([]);setWelcome(w=>{if(w!=='off'){welcomeUsed.current=true;markYeppoWelcomeDone()}return 'off'})}},[page])
 useEffect(()=>{if(!visitPeek)return;try{sessionStorage.setItem(VISIT_KEY,'done')}catch{}const timer=window.setTimeout(()=>setVisitPeek(false),4500);return()=>window.clearTimeout(timer)},[visitPeek])
 useEffect(()=>{
  const refresh=()=>{const next=readYeppoEnabled();setEnabled(next);setSilencedUntil(readYeppoSilencedUntil());setNow(Date.now());if(!next){setMenu(false);setPokeTargets([]);setVisible(false);setRoaming(false);setRoamDemo(false);setWelcome('off');setVisitPeek(false);setChatOpen(false);setFeedbackOpen(false)}}
  window.addEventListener(YEPPO_PREFERENCE_EVENT,refresh);window.addEventListener('storage',refresh)
  return()=>{window.removeEventListener(YEPPO_PREFERENCE_EVENT,refresh);window.removeEventListener('storage',refresh)}
 },[])
 // First visit: Yeppo waits a moment, climbs in slowly, then covers a couple of real
 // buttons with his gloves as a joke. Saying hello (or insisting) opens the short tour.
 useEffect(()=>{
  if(!enabled||gameActive||page!=='inicio')return
  if(welcome==='wait'){const t=window.setTimeout(()=>setWelcome('arrive'),1400);return()=>window.clearTimeout(t)}
  if(welcome==='arrive'){const t=window.setTimeout(()=>{
   welcomeUsed.current=true;markYeppoWelcomeDone()
   const ledger=readLedger();writeLedger({...ledger,lastAt:Date.now(),count:Math.min(5,ledger.count+1)});active.current=0
   const targets=pickArmTargets(2)
   if(targets.length){setBlockTargets(targets);setBlockTaps(0);setExpression('smirk');setWelcome('block')}else{setExpression('wink');setWelcome('intro')}
  },reducedMotion()?900:2800);return()=>window.clearTimeout(t)}
  if(welcome==='block'){const t=window.setTimeout(()=>setWelcome('intro'),25000);return()=>window.clearTimeout(t)}
 },[enabled,gameActive,page,welcome])
 useEffect(()=>{
  if(welcome!=='intro')return
  const timer=window.setTimeout(()=>setWelcome('off'),16000)
  return()=>window.clearTimeout(timer)
 },[welcome])
 useEffect(()=>{
  if(silencedUntil<=now)return
  const t=window.setTimeout(()=>setNow(Date.now()),Math.min(2**31-1,silencedUntil-now+50))
  return()=>window.clearTimeout(t)
 },[silencedUntil,now])
 useEffect(()=>{
  if(!tabVisible)return
  const activity=()=>{lastActivity.current=Date.now()}
  window.addEventListener('pointerdown',activity,{passive:true});window.addEventListener('keydown',activity)
  const interval=window.setInterval(()=>{
   const now=Date.now(),delta=Math.max(0,Math.min(1500,now-lastTick.current));lastTick.current=now
   if(document.visibilityState==='visible'&&now-lastActivity.current<90_000)active.current+=delta
   if(!enabled||welcome!=='off'||visitPeek||chatOpen||!welcomeUsed.current||visible||now<readYeppoSilencedUntil()||now<until.current||gameActive||page==='admin'||page==='cuenta'||document.hidden||typingElsewhere)return
   if(document.querySelector('[aria-modal="true"],.is-immersive,.gn-immersive,.passport-receipt,.private-gallery-viewer,.gallery-lightbox'))return
   const ledger=readLedger(now)
   if(!mayAppear(ledger,now,active.current))return
   const verified=events.find(e=>e.verified&&(!messageHasFacts(e.kind)||e.variables)&&nextPhrase(e.kind,e.variables,ledger.count))
   let category:YeppoEvent['kind']=verified?.kind??(page==='pasaporte'||page==='danzers'?'pasaporte':page==='danzflor'?'danzflor':page==='arcade'?'juego':now-sectionAt.current>150_000?'seccion':'hora')
   if(messageHasFacts(category)&&!verified)category='seccion'
   const phrase=nextPhrase(category,verified?.variables,ledger.count+Math.floor(now/60000)%9)
   if(!phrase)return
   setLine(phrase);setExpression(expressions[(ledger.count+Math.floor(now/1000))%expressions.length]);setPokeTargets(!reducedMotion()&&ledger.count%2===0?pickArmTargets(1,'.feature,.module,.passport-home-link,.arcade-choice'):[]);setRoaming(false);setRoamMove(roamMoves[ledger.count%roamMoves.length]);setRoamDemo(false);setRoamReaction(0);setVisible(true);setMenu(false)
   writeLedger({...ledger,count:ledger.count+1,lastAt:now});active.current=0
   until.current=now+5500
  },1000)
  return()=>{clearInterval(interval);window.removeEventListener('pointerdown',activity);window.removeEventListener('keydown',activity)}
 },[page,gameActive,events,enabled,visible,welcome,visitPeek,chatOpen,typingElsewhere,tabVisible])
 useEffect(()=>{if(!visible)return;const duration=roamDemo?8800:roaming?(roamMove==='sneak'?7900:roamMove==='dash'?5000:5800):roamReaction?4500:5500;const id=window.setTimeout(()=>{const ledger=readLedger();writeLedger({...ledger,dismissals:0});setVisible(false);setMenu(false)},duration);return()=>clearTimeout(id)},[visible,line,roamReaction,roamDemo,roaming,roamMove])
 // Measure the actual hand and card before painting. The crossing and the card's
 // reaction share one animation clock; no navigation or synthetic tap is fired.
 useLayoutEffect(()=>{
  if(!visible||!roaming||gameActive||chatOpen||page==='admin'||page==='cuenta')return
  const stage=roamStage.current
  const hand=stage?.querySelector<SVGElement>('.yeppo-contact-point')
  if(!stage||!hand)return
  // Respect a visitor's motion preference: keep the stationary greeting instead.
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return
  const eligible=Array.from(document.querySelectorAll<HTMLElement>('.arcade-choice,.feature,.module,.passport-home-link'))
   .filter(el=>{const box=el.getBoundingClientRect();return el.getClientRects().length>0&&box.width>70&&box.right>200&&Math.min(box.bottom,window.innerHeight-76)-Math.max(box.top,125)>48&&!el.closest('.yeppo,[aria-modal="true"]')})
  if(!eligible.length)return
  const chosen=eligible.reduce((best,el)=>{
   const b=el.getBoundingClientRect(),a=best.getBoundingClientRect()
   return Math.abs(b.top+b.height/2-window.innerHeight*.55)<Math.abs(a.top+a.height/2-window.innerHeight*.55)?el:best
  })
  stage.classList.add('yeppo-measuring-visit')
  chosen.style.setProperty('--yeppo-card-trip',getComputedStyle(stage).getPropertyValue('--yeppo-trip'))
  chosen.classList.add('yeppo-playful-tap')
  const handBox=hand.getBoundingClientRect(),card=chosen.getBoundingClientRect()
  const contactX=Math.min(window.innerWidth-24,card.right-18)
  const visibleTop=Math.max(125,card.top+15),visibleBottom=Math.min(window.innerHeight-76,card.bottom-15)
  const contactY=visibleTop+(visibleBottom-visibleTop)*.6
  stage.style.setProperty('--yeppo-contact-x',`${contactX-handBox.left-handBox.width/2}px`)
  stage.style.setProperty('--yeppo-contact-y',`${contactY-handBox.top-handBox.height/2}px`)
  stage.dataset.card=chosen.textContent?.trim().slice(0,80)
  stage.classList.remove('yeppo-measuring-visit')
  stage.classList.add('yeppo-visiting-card')
  const crossing=stage.getAnimations().find(animation=>(animation as CSSAnimation).animationName==='yeppo-card-visit')
  const reaction=chosen.getAnimations().find(animation=>(animation as CSSAnimation).animationName==='yeppo-card-reaction')
  if(crossing&&reaction&&crossing.startTime!==null)reaction.startTime=crossing.startTime
  const cancel=()=>{
   chosen.classList.remove('yeppo-playful-tap')
   chosen.style.removeProperty('--yeppo-card-trip')
   stage.classList.remove('yeppo-visiting-card')
   delete stage.dataset.card
  }
  // Scrolling or a resize invalidates viewport coordinates. End this appearance
  // instead of letting the hand touch empty space or following the visitor.
  const moved=(event:Event)=>{if(event.target instanceof Node&&stage.contains(event.target))return;cancel();setVisible(false);setRoaming(false)}
  window.addEventListener('scroll',moved,{passive:true,capture:true})
  window.addEventListener('resize',moved,{passive:true})
  return()=>{cancel();window.removeEventListener('scroll',moved,true);window.removeEventListener('resize',moved)}
 },[visible,roaming,roamDemo,gameActive,chatOpen,page,roamSequence])
 const talk=(value:string)=>{
  const phrase=value.trim().slice(0,300)
  if(!phrase)return
  const reply:GuideReply=yeppoGuide(phrase)
  const history=[...chat.slice(-5).map(m=>({from:m.from,text:m.text})),{from:'visitor' as const,text:phrase}]
  setChat(previous=>[...previous.slice(-8),{from:'visitor',text:phrase}])
  setQuestion('');setThinking(true);setExpression('eyebrow')
  haptic('selection')
  window.clearTimeout(thinkTimer.current)
  const ticket=++askTicket.current
  const beat=reducedMotion()?0:550
  const deliver=(answer:GuideReply&{ai?:boolean})=>{
   if(ticket!==askTicket.current)return
   setThinking(false)
   setChat(previous=>[...previous,{from:'yeppo',...answer}])
   setExpression(answer.feedbackCategory==='error'?'eyebrow':'wink')
   yeppoPop()
  }
  // Sections, reports and help stay on the device. Free chat may use the AI brain.
  const invoke:BrainInvoke|null=client&&user?(name,options)=>client.functions.invoke(name,options):null
  if(reply.destination||reply.feedbackCategory||!invoke){thinkTimer.current=window.setTimeout(()=>deliver(reply),beat);return}
  const started=Date.now()
  void askYeppoBrain(invoke,history).then(text=>{
   if(ticket!==askTicket.current)return
   thinkTimer.current=window.setTimeout(()=>deliver(text?{text,ai:true}:reply),Math.max(0,beat-(Date.now()-started)))
  })
 }
 const tickle=()=>{
  haptic('selection');yeppoGiggle()
  setTickled(false);window.clearTimeout(tickleTimer.current)
  requestAnimationFrame(()=>setTickled(true))
  tickleTimer.current=window.setTimeout(()=>setTickled(false),900)
  setExpression(tickles%2?'wink':'surprised')
  setChat(previous=>[...previous.slice(-8),{from:'yeppo',text:TICKLE_LINES[Math.min(tickles,TICKLE_LINES.length-1)]}])
  setTickles(n=>n>=TICKLE_LINES.length-1?0:n+1)
 }
 const submitQuestion=(event:FormEvent<HTMLFormElement>)=>{event.preventDefault();talk(question)}
 const openChat=()=>{haptic('tap');setExpression('smirk');setChatOpen(true);setVisible(false);setRoaming(false);setRoamDemo(false);setMenu(false);setPokeTargets([])}
 const closeMenu=useCallback(()=>setMenu(false),[])
 const turnOff=()=>{haptic('tap');setMenu(false);setVisible(false);void saveYeppoPreference(client,user,false)}
 const turnOn=()=>{haptic('tap');setMenu(false);void saveYeppoPreference(client,user,true)}
 const tapHand=()=>{haptic('tap');setExpression(blockTaps%2?'wink':'eyebrow');setBlockTaps(n=>n+1);if(blockTaps+1>=BLOCK_LINES.length-1)window.setTimeout(()=>setWelcome('intro'),1300)}
 const sayHello=()=>{haptic('selection');setExpression('wink');setWelcome('intro')}
 const previewWalk=useCallback((requested?:RoamMove)=>{const move=requested??roamMoves[roamSequence%roamMoves.length];setRoamMove(move);setChatOpen(false);setFeedbackOpen(false);setWelcome('off');setVisitPeek(false);setRoaming(true);setRoamDemo(true);setRoamSequence(n=>n+1);setRoamReaction(0);setLine(['Voy de paseo. No me sigas.','Shhh. No me has visto.','¡Voy, voy! ¡Que llego tarde!'][roamMoves.indexOf(move)]);setExpression('wink');setVisible(true);setMenu(false)},[roamSequence])
 const lastDemo=useRef(0)
 useEffect(()=>{if(!demoRequest||demoRequest.id<=lastDemo.current||!enabled||gameActive)return;lastDemo.current=demoRequest.id;previewWalk(demoRequest.move)},[demoRequest,enabled,gameActive,previewWalk])
 const close=()=>{writeLedger(dismissed(readLedger(),Date.now()));setVisible(false);setRoaming(false);setMenu(false);setPokeTargets([])}
 const leaveWelcome=()=>{setWelcome('off')}
 // Account forms must never be covered by an unsolicited welcome or visit (rescued from #78).
 if(gameActive||page==='admin'||page==='cuenta'||!tabVisible||(typingElsewhere&&!chatOpen))return null
 if(!enabled)return <aside className="yeppo yeppo-off" aria-label="Yeppo apagado">
   <button type="button" className="yeppo-off-bud" onClick={()=>setMenu(x=>!x)} aria-label="Yeppo está apagado. Tocar para encenderlo" aria-expanded={menu} aria-haspopup="menu"><YeppoMascot expression="sleepy"/></button>
   {menu&&<div className="yeppo-menu yeppo-options" role="menu" aria-label="Encender Yeppo"><p className="yeppo-options-title">Zzz… estoy durmiendo.</p><button type="button" role="menuitem" className="yeppo-options-talk" onClick={turnOn}>ENCENDER YEPPO</button></div>}
 </aside>
 if(welcome==='wait'&&page==='inicio')return null
 if((welcome==='arrive'||welcome==='block')&&page==='inicio')return <>
   <aside className={`yeppo yeppo-arrival yeppo-arrival-${welcome}`} aria-label="Yeppo se presenta">
     <div className="yeppo-arrival-bubble" role="status" aria-live="polite">
       <span key={`${welcome}-${blockTaps}`}><YeppoSays text={welcome==='arrive'?'Ejem… ¿se puede? Hola. Soy Yeppo.':BLOCK_LINES[Math.min(blockTaps,BLOCK_LINES.length-1)]} onTalking={setTalking}/></span>
       {welcome==='block'&&<div className="yeppo-arrival-actions"><button type="button" className="yeppo-arrival-hello" onClick={sayHello}>¡HOLA, YEPPO! 👋</button><button type="button" className="yeppo-arrival-skip" onClick={()=>setWelcome('off')}>Saltar</button></div>}
     </div>
     <div ref={arrivalRef} className="yeppo-arrival-mascot"><YeppoMascot expression={welcome==='arrive'?'smirk':expression} talking={talking}/></div>
   </aside>
   {welcome==='block'&&<YeppoArms mascot={arrivalSvg} targets={blockTargets} mode="block" onHandTap={tapHand} shake={blockTaps}/>}
 </>
 if(visitPeek&&page==='inicio'&&welcome==='off')return <aside className="yeppo yeppo-visit-peek" aria-label="Yeppo te saluda">
   <div className="yeppo-visit-line">¡Epa! Vuelves a DANZ. Yo vigilo el cotarro.</div>
   <div className="yeppo-peek-avatar"><YeppoMascot expression="wink"/><span>YEPPO</span></div>
 </aside>
 if(welcome==='intro')return <>
   <aside className="yeppo yeppo-welcome" role="region" aria-label="Yeppo te presenta DANZ">
     <div className="yeppo-welcome-copy"><small>VALE, VALE… YA TE DEJO.</small><strong>SOY YEPPO. <span>LA FLOR MÁS PESADA DE DANZ.</span></strong>
       <p>Te cuento el mapa, que luego te pierdes.</p>
       <dl><div><dt>FOTOS</dt><dd>Recuerdos de las fiestas; las privadas, con tu sello.</dd></div>
       <div><dt>PASAPORTE</dt><dd>Guarda tu asistencia y desbloquea galerías.</dd></div>
       <div><dt>ARCADANZ</dt><dd>Juegos y récords. Dale caña.</dd></div>
       <div><dt>DANZFLOR</dt><dd>Ropa y colecciones del colectivo.</dd></div></dl>
       <p>Tócame cuando quieras: hablamos, me callo un rato o me apagas.</p>
       <button className="yeppo-welcome-continue" onClick={leaveWelcome}>VALE, YEPPO. DÉJAME VIVIR ↗</button>
       <small>Tranquilo, solo hago esto una vez.</small>
     </div>
     <div className="yeppo-welcome-face"><YeppoMascot expression="wink"/><span className="yeppo-welcome-stars" aria-hidden="true">✦ ✧</span></div>
   </aside>
 </>
 const silenced=silencedUntil>now
 if(!visible&&!chatOpen)return <aside ref={drag.ref} style={drag.style} className={`yeppo yeppo-available${silenced?' yeppo-silenced':''}${menu?' yeppo-menu-open':''}${drag.dragging?' yeppo-dragging':''}${drag.moved?' yeppo-moved':''}`} aria-label="Yeppo">
   <button type="button" className="yeppo-chat-launcher" {...drag.bind} onClick={()=>{haptic('tap');setMenu(x=>!x)}} aria-label="Yeppo: hablar o silenciar" aria-expanded={menu} aria-haspopup="menu"><YeppoMascot expression={silenced?'sleepy':'smirk'} framing="bust"/>{silenced&&<span className="yeppo-zzz" aria-hidden="true">z<i>z</i><b>z</b></span>}</button>
   {menu&&<YeppoMenu onTalk={openChat} onTurnOff={turnOff} onClose={closeMenu} drag={{moved:drag.moved,goHome:drag.reset}}/>}
 </aside>
 if(chatOpen)return <aside className="yeppo yeppo-chat-shell" aria-label="Charla con Yeppo">
   <section className="yeppo-chat-dialog" role="dialog" aria-label="Hablar con Yeppo">
    <header className="yeppo-chat-header"><button type="button" className={`yeppo-chat-presence${tickled?' yeppo-tickled':''}`} key={chat.length} onClick={tickle} aria-label="Hacer cosquillas a Yeppo" title="Hazme cosquillas"><YeppoMascot expression={expression} talking={talking}/></button><span>YEPPO <small>GUÍA DE DANZ · TÓCAME LA CARA</small></span><button type="button" onClick={()=>setChatOpen(false)} aria-label="Cerrar charla con Yeppo">×</button></header>
    {feedbackOpen?<YeppoFeedback page={page==='tu'?'cuenta':page} initialCategory={feedbackDraft.category} initialMessage={feedbackDraft.message} onClose={()=>setFeedbackOpen(false)}/>:<div className="yeppo-chat-messages" role="log" aria-live="polite">{chat.map((message,i)=><div key={i} className={message.from==='yeppo'?'yeppo-chat-reply':'yeppo-chat-question'}>
      <p>{message.from==='yeppo'&&i>0&&i===chat.length-1?<YeppoSays key={i} text={message.text} onTalking={setTalking} speed={16}/>:message.text}</p>
      {message.ai&&<small className="yeppo-ai-tag" title="Respuesta generada por una IA abierta">✨ IA</small>}
      {message.destination&&<span className="yeppo-reply-point" aria-hidden="true"><YeppoMascot expression="wink" pose="point"/></span>}
      {message.destination&&onNavigate&&<button type="button" onClick={()=>{setChatOpen(false);onNavigate(message.destination!)}}>{message.label??'IR A SECCIÓN'} ↗</button>}
      {message.feedbackCategory&&<button type="button" onClick={()=>{setFeedbackDraft({category:message.feedbackCategory!,message:message.feedbackDraft??''});setFeedbackOpen(true)}}>REGISTRAR {message.feedbackCategory==='sugerencia'?'SUGERENCIA':'INCIDENCIA'} ↗</button>}
    </div>)}{thinking&&<div className="yeppo-chat-reply yeppo-chat-thinking" aria-label="Yeppo está escribiendo"><span/><span/><span/></div>}</div>}
    {!feedbackOpen&&<div className="yeppo-chat-suggestions">{YEPPO_SUGGESTIONS.map(s=><button key={s} type="button" onClick={()=>talk(s)}>{s}</button>)}</div>}
    {!feedbackOpen&&<form className="yeppo-chat-form" onSubmit={submitQuestion}><label htmlFor="yeppo-question">Pregúntale algo a Yeppo</label><div><input id="yeppo-question" value={question} maxLength={300} autoComplete="off" onChange={e=>setQuestion(e.target.value)} placeholder="Fotos, juegos, sellos…" /><button type="submit" disabled={!question.trim()}>ENVIAR</button></div></form>}
    <button type="button" className="yeppo-walk-demo-launch" onClick={()=>previewWalk()}>🌸 VER A YEPPO PASEARSE ↗</button>
    <button type="button" className="yeppo-feedback-open" onClick={()=>{setFeedbackDraft({category:'sugerencia',message:''});setFeedbackOpen(x=>!x)}}>{feedbackOpen?'VOLVER A HABLAR CON YEPPO':'¿UN PROBLEMA O UNA IDEA? CUÉNTAMELO ↗'}</button>
    <small className="yeppo-chat-disclaimer">Secciones y avisos se responden en este dispositivo; la charla libre puede usar una IA abierta (marcada ✨ IA). No escribas datos privados. Para información de fiestas, consulta la publicación oficial.</small>
   </section>
 </aside>
 if(visible&&roaming)return <aside className="yeppo yeppo-walkabout" data-testid="yeppo-walkabout" aria-label="Yeppo paseando por DANZ">
   <button type="button" className="yeppo-walkabout-close" onClick={close} aria-label="Cerrar aparición de Yeppo" title="Cerrar paseo de Yeppo">×</button>
   <div ref={roamStage} key={roamSequence} className={`yeppo-roam-stage yeppo-roam-${roamMove}${roamDemo?' yeppo-roam-demo':''}`}>
    <div className="yeppo-roam-speech"><span>{roamReaction?['¡Me has pillado, pillín!','¡Eh! ¡Cosquillas no!','¿Quieres que te cuente algo?'][((roamReaction-1)%3)]:line}</span>
     <button type="button" className="yeppo-roam-talk" onClick={openChat}>HABLAR ↗</button>
    </div>
    <button type="button" className={`yeppo-roam-mascot${roamReaction?' yeppo-roam-react':''}`} onClick={()=>{haptic('tap');setRoamReaction(n=>n+1);setExpression(n=>n==='wink'?'surprised':'wink')}} aria-label="Tocar a Yeppo para que reaccione">
      <YeppoMascot key={roamReaction} expression={roamReaction%2===0?expression:'surprised'} interacting/>
      <span>¡TÓCAME!</span>
    </button>
   </div>
  </aside>
 return <><aside className={`yeppo${pokeTargets.length?' yeppo-poking':''}`} aria-label="Yeppo, la flor de DANZ">
   <div className="yeppo-bubble"><span><YeppoSays text={line} onTalking={setTalking}/></span><button type="button" aria-label="Cerrar Yeppo" onClick={close}>×</button><button type="button" className="yeppo-bubble-talk" onClick={openChat}>PREGÚNTAME ↗</button></div>
   <button ref={avatarRef} type="button" className="yeppo-avatar" aria-label="Opciones de Yeppo" aria-expanded={menu} aria-haspopup="menu" onClick={()=>{setMenu(x=>!x);setPokeTargets([])}}><YeppoMascot expression={expression} talking={talking}/><span>YEPPO</span></button>
   {menu&&<YeppoMenu onTalk={openChat} onTurnOff={turnOff} onClose={closeMenu}/>}
 </aside>
 {pokeTargets.length>0&&!menu&&<YeppoArms mascot={avatarSvg} targets={pokeTargets} mode="poke" onDone={endPoke}/>}
 </>
}
