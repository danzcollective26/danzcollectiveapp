import { useBackStep } from '../backStep'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import GameSurface from '../GameSurface'
import { useVersusView } from '../useVersusView'
import { worldVector } from '../versusView'
import { createKartRenderer } from './renderKart'
import { KartAudio } from './KartAudio'
import KartMinimap from './KartMinimap'
import KartController, { type Pedal } from './KartController'
import KartMenu from './KartMenu'
import Cockpit from './Cockpit'
import { cockpitSteering, effectiveCamera, isometricVector } from './camera'
import { requestArcadeFullscreen } from '../arcadeFullscreen'
import { buildKey, buildName, type KartBuild } from './garage'
import { listHeads, rememberPortrait } from './head/store'
import { DIFFICULTY_PACE, readKartPreferences, saveKartPreferences, type KartPreferences } from './preferences'
import { hapticFor, pulse } from './haptics'
import { NO_STATS, trackStats, type RaceStats } from './stats'
import { wantsDaily } from '../dailyBoard'
import { dailyChallenge, isDaily, saveDailyBest, type DailyChallenge } from './daily'
import { createRace, cpuInput, PLAIN, startRace, pauseRace, stepRace, raceOrder, withCrew, TRACKS, lapsOf, formatRaceTime, readKartBest, recordKey, saveKartBest, NO_INPUT, DISC_MAX, DRIFT_TIERS, driftTier, type Race, type KartMode, type TrackId, type KartInput, type Point } from './engine'
import '../versusControls.css'
import { recordResult } from './unlocks'
import { createGhostRecorder, crewGhost, readGhost, saveGhost } from './ghost'
import { raceCallout, tutorialHint, TUTORIAL_KEY, TUTORIAL_MS } from './callouts'
import { friendGhostFor, setFriendGhost, type FriendGhost } from './ghostShare'
import { recordMissions } from './missions'
import { createKartTally, type KartTally } from './tally'
import { CUPS, buyCosmetic, buyUpgrade, nextEvent, readCareer, recordCareerRace, saveCareer, startCup, type Career, type CareerOutcome } from './career'
import type { CareerAction } from './KartCareer'
import './kart.css'
import './kartFx.css'

const KEY_CODES:Record<string,string>={KeyW:'w',KeyA:'a',KeyS:'s',KeyD:'d',KeyF:'f',KeyL:'l',KeyB:'b',KeyO:'o',KeyE:'e',KeyI:'i',KeyH:'h',KeyK:'k'}
/** v13 MANDO: the first connected gamepad drives P1. Left stick steers, A or RT gas, B or LT brake, RB or X drift, Y item, LB boxes. */
type PadState={vector?:Point;gas:boolean;brake:boolean;drift:boolean;item:boolean;pit:boolean;start:boolean}
let padEdges={item:false,pit:false,start:false}
function readGamepad():PadState|null{
  const pads=typeof navigator!=='undefined'&&navigator.getGamepads?navigator.getGamepads():[],pad=Array.from(pads??[]).find(p=>p&&p.connected)
  if(!pad)return null
  const b=(i:number)=>Boolean(pad.buttons[i]?.pressed),x=pad.axes[0]??0,y=pad.axes[1]??0,dpadX=(b(15)?1:0)-(b(14)?1:0),dpadY=(b(13)?1:0)-(b(12)?1:0)
  const sx=Math.abs(x)>.18?x:dpadX,sy=Math.abs(y)>.18?y:dpadY,item=b(3),pit=b(4),start=b(9)
  const state={vector:sx||sy?{x:sx,y:sy}:undefined,gas:b(0)||b(7),brake:b(1)||b(6),drift:b(5)||b(2),item:item&&!padEdges.item,pit:pit&&!padEdges.pit,start:start&&!padEdges.start}
  padEdges={item,pit,start};return state
}
const mergePad=(input:KartInput,pad:PadState):KartInput=>({...input,vector:pad.vector??input.vector,throttle:pad.gas?1:input.throttle,brake:input.brake||pad.brake,drift:input.drift||pad.drift,item:input.item||pad.item,pit:input.pit||pad.pit})
const freshInputs=():[KartInput,KartInput]=>[{...NO_INPUT},{...NO_INPUT}]
const grid=(mode:KartMode,track:TrackId,prefs:KartPreferences,career?:Career):Race=>{if(mode==='career'){const c=career??readCareer(),ev=nextEvent(c);return createRace('career',ev.track,[prefs.builds[0]],ev.reverse,{tune:c.tune,cpuPace:ev.pace})}
  const race=createRace(mode,track,mode==='duel'?prefs.builds:[prefs.builds[0]],prefs.reverse);if(mode==='race'&&prefs.difficulty!=='normal')race.cpuPace=DIFFICULTY_PACE[prefs.difficulty];if(mode==='race'&&prefs.difficulty==='relajada')race.easy=true;if(!prefs.items&&race.items){race.items=false;race.boxes=undefined;race.drops=undefined;race.discs=undefined}return mode==='time'?{...race,ghost:friendGhostFor(recordKey(race))??readGhost(recordKey(race))}:race}

export default function KartMini({onBack}:{onBack:()=>void}){
  const [preferences,setPreferences]=useState(readKartPreferences),preferencesRef=useRef(preferences);preferencesRef.current=preferences
  // RETO DEL DÍA is decided when the lights go out: finishing after midnight or changing the ambience later keeps it.
  const dailyRun=useRef<DailyChallenge|null>(null)
  // v14 RECUENTO anónimo de partidas (como OPERACIÓN BAFLE): AJUSTES, CONTAR PARTIDAS lo apaga.
  const tally=useRef<KartTally|null>(null);if(tally.current===null)tally.current=createKartTally({calidad:preferences.quality,camara:preferences.camera,gas_auto:preferences.autoThrottle,ayuda:preferences.assist},preferences.tally)
  const state=useRef(grid('race','dock',preferences)),[hud,setHud]=useState<Race>(state.current)
  const [career,setCareerState]=useState(readCareer),careerRef=useRef(career),[outcome,setOutcome]=useState<CareerOutcome|null>(null)
  const setCareer=(next:Career)=>{careerRef.current=next;setCareerState(next);saveCareer(next)}
  const inputs=useRef(freshInputs()),keys=useRef(new Set<string>()),audio=useRef<KartAudio|null>(null)
  const [settingsOpen,setSettingsOpen]=useState(false),[newBest,setNewBest]=useState(false),[raceStats,setRaceStats]=useState<RaceStats|null>(null),[unlocked,setUnlocked]=useState<string[]>([]),[missionsDone,setMissionsDone]=useState<string[]>([]),[renderMode,setRenderMode]=useState('3d')
  const renderer=useRef<ReturnType<typeof createKartRenderer>|null>(null),host=useRef<HTMLDivElement>(null),panel=useRef<HTMLElement>(null)
  const callout=useRef({text:'',until:0}),release=useRef({tier:0,until:0})
  // First race on this device: short coach lines; never again once seen (or once the race is over).
  const [tutorial,setTutorial]=useState(()=>{try{return localStorage.getItem(TUTORIAL_KEY)===null}catch{return false}})
  const [ready,setReady]=useState(false),[error,setError]=useState(''),[retry,setRetry]=useState(0),[headsReady,setHeadsReady]=useState(0)
  const [studio,setStudioState]=useState(()=>new URLSearchParams(window.location.search).get('estudio')==='cabezon')
  const setStudio=(open:boolean)=>{const url=new URL(window.location.href);if(open)url.searchParams.set('estudio','cabezon');else url.searchParams.delete('estudio');try{window.history.replaceState(window.history.state,'',url)}catch{/* The screen still opens. */}setStudioState(open)}
  const [crewMs,setCrewMs]=useState<number|null>(null)
  useEffect(()=>{let live=true;setCrewMs(null);if(hud.mode==='time')void crewGhost(hud.track,Boolean(hud.reverse)).then(g=>{if(live)setCrewMs(g.ms)});return()=>{live=false}},[hud.mode,hud.track,hud.reverse])
  const [best,setBest]=useState(()=>readKartBest(recordKey({track:'dock',reverse:preferences.reverse}),preferences.builds[0]))
  const duel=hud.mode==='duel',active=hud.phase==='playing',moving=active||hud.phase==='countdown'
  const camera=effectiveCamera(preferences.camera,hud.mode),cockpit=camera==='cockpit',relative=cockpit||(camera==='chase'&&renderMode==='3d')
  // One driver with a camera on the kart: the road fills the screen and the controls sit on top. DUELO and PISTA COMPLETA keep the framed board.
  const immersive=!duel&&(cockpit||(renderMode==='3d'&&camera!=='track'))
  const nightCup=hud.mode==='career'?nextEvent(career).venue:undefined,artKey=JSON.stringify(hud.cars.map(c=>c.build))+(nightCup??preferences.venue)+headsReady
  const clear=()=>{inputs.current=freshInputs();keys.current.clear()}
  const sync=(next:Race)=>{const reset=next.phase!==state.current.phase;state.current=next;setHud(next);renderer.current?.wake(reset)
    // No run of yours on this course yet: chase LA CREW, simulated in the background.
    if(next.mode==='time'&&!next.ghost)void crewGhost(next.track,Boolean(next.reverse)).then(ghost=>{const now=state.current;if(now.mode==='time'&&!now.ghost&&now.track===next.track&&Boolean(now.reverse)===Boolean(next.reverse)){state.current={...now,ghost};setHud(state.current);renderer.current?.wake()}})}
  const pause=()=>{clear();audio.current?.pause();sync(pauseRace(state.current))}
  const landscape=useVersusView(pause),view=useRef({duel,landscape});view.current={duel,landscape}
  const play=()=>{
    clear();setSettingsOpen(false);if(state.current.phase!=='paused'){setNewBest(false);setUnlocked([]);setOutcome(null)}
    // Career: the cup decides the next race. Starting without a cup enters the latest one.
    if(state.current.mode==='career'&&state.current.phase!=='paused'){if(!careerRef.current.active)setCareer(startCup(careerRef.current,nextEvent(careerRef.current).cup));state.current=grid('career',state.current.track,preferencesRef.current,careerRef.current)}
    if(preferencesRef.current.sound){try{audio.current??=new KartAudio();audio.current.start();audio.current.warm(state.current.cars.map(c=>c.build.horn))}catch{setPreferences(v=>({...v,sound:false}))}}
    sync(startRace(state.current));panel.current?.focus({preventScroll:true})
    requestArcadeFullscreen()
  }
  // REINICIAR: the same race again from the grid (a career race is not counted until it ends).
  const restart=()=>{clear();sync(grid(state.current.mode,state.current.track,preferencesRef.current,careerRef.current));play()}
  const exit=()=>{pause();if(document.fullscreenElement===panel.current)void document.exitFullscreen().catch(()=>{});onBack()}
  const honk=(id:0|1)=>{const car=state.current.cars[id];if(car&&preferencesRef.current.sound&&state.current.phase==='playing')audio.current?.horn(car.build.horn)}
  useBackStep(moving,pause)
  const actions=useRef({pause,exit,honk});actions.current={pause,exit,honk}
  const choose=(mode:KartMode,track:TrackId)=>{clear();sync(grid(mode,track,preferencesRef.current,careerRef.current));setBest(readKartBest(recordKey({track,reverse:preferencesRef.current.reverse}),preferencesRef.current.builds[0]))}
  // A friend's ghost (by code) takes over CONTRARRELOJ on its own circuit and direction, for this session only.
  // The friend's direction is borrowed, not kept: dropping the ghost puts your own SENTIDO back.
  const stats=useRef<RaceStats>(NO_STATS)
  const ownReverse=useRef<boolean|null>(null)
  const setReverse=(reverse:boolean)=>{if(reverse!==preferencesRef.current.reverse){const next={...preferencesRef.current,reverse};preferencesRef.current=next;setPreferences(next)}}
  const friend=(f:FriendGhost|null)=>{setFriendGhost(f)
    if(!f){if(ownReverse.current!==null){setReverse(ownReverse.current);ownReverse.current=null}choose('time',state.current.track);return}
    const reverse=f.course.endsWith('-r'),track=f.course.replace(/-r$/,'') as TrackId
    if(ownReverse.current===null)ownReverse.current=preferencesRef.current.reverse
    setReverse(reverse)
    choose('time',track)}
  // RETO DEL DÍA: today's circuit, direction and time of day in CONTRARRELOJ.
  const daily=()=>{const d=dailyChallenge();setReverse(d.reverse);if(preferencesRef.current.venue!==d.venue){const next={...preferencesRef.current,venue:d.venue};preferencesRef.current=next;setPreferences(next)}choose('time',d.track)}
  useEffect(()=>{if(wantsDaily())daily()},[])
  const configure=(player:0|1,build:KartBuild)=>{
    const builds:[KartBuild,KartBuild]=[...preferencesRef.current.builds];builds[player]=build
    const next={...preferencesRef.current,builds};preferencesRef.current=next;setPreferences(next)
    clear();sync(grid(state.current.mode,state.current.track,next,careerRef.current));setBest(readKartBest(recordKey(state.current),builds[0]))
  }
  const onCareer=(action:CareerAction)=>{
    const c=careerRef.current
    // A cosmetic bought in the shop changes nothing on track: no new grid needed.
    if(action.type==='cosmetic'){const next=buyCosmetic(c,action.key);if(next!==c)setCareer(next);return}
    const next=action.type==='cup'?startCup(c,action.cup):action.type==='buy'?buyUpgrade(c,action.id):{...c,active:null}
    if(next!==c){setCareer(next);clear();sync(grid('career',state.current.track,preferencesRef.current,next))}
  }
  useEffect(()=>{saveKartPreferences(preferences);renderer.current?.wake()},[preferences])
  // v14 MANDO EN LOS MENÚS: cruceta o stick para moverse, A para pulsar, B para volver. In a race the pad already drives.
  useEffect(()=>{
    if(moving||typeof navigator==='undefined'||!navigator.getGamepads)return
    let raf=0,held=new Set<string>(),wait=0
    const loop=()=>{raf=requestAnimationFrame(loop);const pad=Array.from(navigator.getGamepads()).find(Boolean);if(!pad)return
      const now=performance.now(),y=pad.axes[1]??0,x=pad.axes[0]??0,pressed=(i:number)=>Boolean(pad.buttons[i]?.pressed)
      const down=pressed(13)||y>.6||pressed(15)||x>.6,up=pressed(12)||y<-.6||pressed(14)||x<-.6,state={a:pressed(0),b:pressed(1),move:down?'down':up?'up':''}
      const menu=host.current?.closest('.kart-game')?.querySelector<HTMLElement>('.arcade-console-menu');if(!menu)return
      if(state.move&&now>wait){wait=now+180;const all=Array.from(menu.querySelectorAll<HTMLElement>('button:not([disabled]),summary,[tabindex="0"]')).filter(el=>el.offsetParent!==null&&!el.closest('[inert]'));const sheet=menu.querySelector('.lobby-sheet'),list=sheet?all.filter(el=>sheet.contains(el)):all
        const at=list.indexOf(document.activeElement as HTMLElement),next=list[(at+(state.move==='down'?1:-1)+list.length)%list.length];next?.focus()}
      if(state.a&&!held.has('a'))(document.activeElement as HTMLElement|null)?.click()
      if(state.b&&!held.has('b'))menu.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))
      held=new Set(Object.entries({a:state.a,b:state.b}).filter(([,v])=>v).map(([k])=>k))}
    raf=requestAnimationFrame(loop);return()=>cancelAnimationFrame(raf)
  },[moving])
  // v15 SALA DE ESPERA: menus have their own music. Browsers only let sound start after a touch, so the first tap
  // anywhere in the menu starts it; after a race PODIO keeps playing over the results until the next countdown.
  useEffect(()=>{
    if(moving)return
    const want=()=>preferencesRef.current.sound&&preferencesRef.current.music&&!document.hidden
    const go=()=>{if(!want()||['countdown','playing'].includes(state.current.phase))return;try{audio.current??=new KartAudio();audio.current.musicOn=true;audio.current.setLevels(preferencesRef.current.levels);if(!audio.current.loungePlaying)audio.current.lounge(state.current.phase==='finished'?'podium':'menu')}catch{/* no audio here */}}
    const stop=()=>{if(!want()&&audio.current?.loungePlaying)audio.current.pause()}
    document.addEventListener('pointerdown',go,true);document.addEventListener('keydown',go,true);document.addEventListener('click',stop)
    if(audio.current&&state.current.phase!=='paused')go()
    return()=>{document.removeEventListener('pointerdown',go,true);document.removeEventListener('keydown',go,true);document.removeEventListener('click',stop)}
  },[moving])
  useEffect(()=>{let live=true;listHeads().then(heads=>{if(!live)return;for(const head of heads)rememberPortrait(head.id,head.png);setHeadsReady(1)}).catch(()=>{if(live)setHeadsReady(1)});return()=>{live=false}},[])
  useEffect(()=>{
    const parent=host.current;if(!parent)return
    let alive=true,booted=false,publish=0,recorded=false,counted=false;const recorder=createGhostRecorder();setReady(false);setError('')
    const timeout=window.setTimeout(()=>{if(alive&&!booted)setError('La parrilla no se ha podido abrir. Vuelve a cargarla.')},8000)
    try{renderer.current=createKartRenderer(parent,()=>state.current,dt=>{
      if(!alive)return
      const pad=readGamepad();if(pad?.start&&state.current.phase==='playing'){actions.current.pause();return}
      const control=inputs.current.map((raw,id)=>{
        const input=id===0&&pad?mergePad(raw,pad):raw
        const turn=(keys.current.has(id===0?'d':'ArrowRight')?1:0)-(keys.current.has(id===0?'a':'ArrowLeft')?1:0)
        // At the wheel and in PERSECUCIÓN (3D) the stick steers left/right, because the view turns with the kart.
        const cam=effectiveCamera(preferencesRef.current.camera,state.current.mode),firstPerson=cam==='cockpit'||(cam==='chase'&&parent.dataset.renderMode!=='2d')
        const vector=firstPerson?undefined:input.vector&&(view.current.duel?worldVector(input.vector,id as 0|1,view.current.landscape):cam==='follow'&&parent.dataset.renderMode!=='2d'?isometricVector(input.vector):input.vector)
        const own=firstPerson?cockpitSteering(input.vector,turn):turn
        // v14 AYUDA AL VOLANTE: a gentle pull towards the crew's line, weaker the harder you steer yourself.
        const helped=id===0&&!view.current.duel&&preferencesRef.current.assist&&vector===undefined&&state.current.phase==='playing'?Math.max(-1,Math.min(1,own+cpuInput(state.current,state.current.cars[0],PLAIN).turn*.45*(1-Math.abs(own)*.6))):own
        return {...input,vector,turn:helped,throttle:(preferencesRef.current.autoThrottle&&state.current.phase!=='countdown')||input.throttle===1||keys.current.has(id===0?'w':'ArrowUp')?1:0,drift:input.drift||keys.current.has(id===0?'f':'l'),brake:input.brake||keys.current.has(id===0?'s':'ArrowDown')}
      })
      const previous=state.current,next=stepRace(previous,control,dt);state.current=next
      if(preferencesRef.current.tally){if(next.phase==='playing')tally.current?.frame(dt/1000);const where={render:parent.dataset.renderMode??'3d',razon_2d:parent.dataset.compatibleReason??'',dificultad:next.mode==='race'?preferencesRef.current.difficulty:''};if(previous.phase==='countdown'&&next.phase==='playing')tally.current?.mark('empieza',next,where);if(previous.phase!=='finished'&&next.phase==='finished')tally.current?.mark('termina',next,where)}
      if(preferencesRef.current.vibration){const p=hapticFor(previous,next);if(p!==null)pulse(p)}
      stats.current=trackStats(stats.current,previous,next);if(next.phase==='finished'&&previous.phase!=='finished')setRaceStats(stats.current)
      // Edge presses (boxes, item) live until a physics step has read them: a frame with no step keeps them.
      if(next.elapsed!==previous.elapsed||next.phase!=='playing')inputs.current.forEach(input=>{input.pit=false;input.item=false})
      // One short line at a time: CHARCOS and items always, overtakes only when the last line has gone.
      const call=raceCallout(previous,next);if(call&&(call.includes('CHARCO')||call.includes('ONDA')||call.startsWith('TIENES')||next.elapsed>callout.current.until+600))callout.current={text:call,until:next.elapsed+2200}
      const was=previous.cars[0],is=next.cars[0];if(was?.drifting&&!is.drifting&&is.boosting>was.boosting)release.current={tier:driftTier(was.charge),until:next.elapsed+900}
      if(next.phase==='countdown'){release.current={tier:0,until:0}}
      if(next.phase==='countdown')callout.current={text:'',until:0}
      publish+=dt;if(audio.current){audio.current.musicOn=preferencesRef.current.music;audio.current.setLevels(preferencesRef.current.levels)}audio.current?.tick(next,preferencesRef.current.sound)
      if(next.phase==='finished'&&!recorded&&next.mode==='time'&&next.cars[0].finishedAt!==null){recorded=true;{const d=dailyRun.current;if(d)saveDailyBest(d.key,next.cars[0].finishedAt)}if(saveKartBest(recordKey(next),next.cars[0].finishedAt,next.cars[0].build)){setBest(next.cars[0].finishedAt);setNewBest(true)}
        recorder.sample(next);if(saveGhost(recordKey(next),recorder.finish(next.cars[0].finishedAt,next.cars[0].build.color)))state.current={...state.current,ghost:friendGhostFor(recordKey(next))??readGhost(recordKey(next))}}
      if(next.mode==='time'&&next.phase==='playing')recorder.sample(next)
      if(next.phase==='countdown'){{const d=dailyChallenge();dailyRun.current=isDaily(d,next,preferencesRef.current.venue)?d:null}recorded=false;counted=false;recorder.reset();stats.current=NO_STATS}
      // Results unlock garage cosmetics (local only, no DANZPOINTS).
      const finish=next.cars[0].finishedAt
      // v14 MISIONES: every finished race counts for this week's three; a completed one pays its fichas at once.
      if(next.phase==='finished'&&!counted&&next.mode!=='duel'){const order=raceOrder(next),m=recordMissions({stats:stats.current,place:withCrew(next.mode)?order.findIndex(c=>c.id===0)+1:null,crew:withCrew(next.mode),clean:next.cars[0].impacts===0,finished:finish!==null});if(m.done.length){setCareer({...careerRef.current,fichas:careerRef.current.fichas+m.fichas});setMissionsDone(m.done.map(x=>`${x.name.toUpperCase()} (+${x.pay})`))}else setMissionsDone([])}
      if(next.phase==='finished'&&!counted&&next.mode==='career'){
        counted=true;const order=raceOrder(next).map(c=>c.id),result=recordCareerRace(careerRef.current,order)
        setCareer(result.career);setOutcome(result.outcome);const names=recordResult({course:recordKey(next),won:order[0]===0});if(names.length)setUnlocked(names)
      }
      if(next.phase==='finished'&&!counted&&finish!==null){
        counted=true;const course=recordKey(next)
        if(next.mode==='time')void crewGhost(next.track,Boolean(next.reverse)).then(crew=>{const names=recordResult({course,beatCrew:finish<crew.ms});if(alive&&names.length)setUnlocked(names)})
        else{const names=recordResult({course,won:withCrew(next.mode)&&raceOrder(next)[0].id===0});if(names.length)setUnlocked(names)}
      }
      if(next!==previous&&(publish>=80||next.phase!==previous.phase)){publish=0;setHud(next)}
    },()=>{booted=true;window.clearTimeout(timeout);if(alive){setReady(true);setRenderMode(parent.dataset.renderMode??'3d')}},()=>{const p=preferencesRef.current,v=state.current.mode==='career'?nextEvent(careerRef.current).venue:undefined;return v?{...p,venue:v}:p})}catch{setError('No se ha podido cargar la parrilla. Prueba otra vez.')}
    return()=>{if(preferencesRef.current.tally&&['playing','paused'].includes(state.current.phase)&&state.current.elapsed>0)tally.current?.mark('abandona',state.current,{render:parent.dataset.renderMode??'3d'});alive=false;window.clearTimeout(timeout);renderer.current?.destroy();renderer.current=null;clear()}
  },[hud.track,hud.reverse,hud.mode,retry,preferences.quality,artKey])
  useEffect(()=>{
    const previous=document.body.style.overflow,element=panel.current;document.body.style.overflow='hidden';let native=Boolean(document.fullscreenElement)
    const hidden=()=>{if(document.hidden)actions.current.pause()},blur=()=>actions.current.pause()
    const fullscreen=()=>{if(document.fullscreenElement)native=true;else if(native){native=false;actions.current.pause()}}
    const key=(e:KeyboardEvent,down:boolean)=>{
      if((e.target as HTMLElement)?.closest('input,select,textarea')||e.defaultPrevented)return
      // Escape pauses (like Android Back); leaving is a choice in the pause menu.
      if(e.key==='Escape'&&down){actions.current.pause();return}
      // Physical key positions, so AZERTY and QWERTZ keyboards drive with the same WASD shape.
      const k=KEY_CODES[e.code]??(e.key.length===1?e.key.toLowerCase():e.key)
      if((k==='b'||k==='o')&&down&&!e.repeat){e.preventDefault();inputs.current[k==='b'?0:1].pit=true;return}
      if((k==='e'||k==='i')&&down&&!e.repeat){e.preventDefault();inputs.current[k==='e'?0:1].item=true;return}
      if((k==='h'||k==='k')&&down&&!e.repeat){e.preventDefault();actions.current.honk(k==='h'?0:1);return}
      if(!['a','d','w','s','f','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','l'].includes(k))return
      e.preventDefault();if(down)keys.current.add(k);else keys.current.delete(k)
    }
    const down=(e:KeyboardEvent)=>key(e,true),up=(e:KeyboardEvent)=>key(e,false)
    window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',blur)
    document.addEventListener('visibilitychange',hidden);document.addEventListener('fullscreenchange',fullscreen)
    return()=>{document.body.style.overflow=previous;window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',hidden);document.removeEventListener('fullscreenchange',fullscreen);audio.current?.destroy();audio.current=null;if(document.fullscreenElement===element)void document.exitFullscreen().catch(()=>{})}
  },[])
  const hold=(id:0|1,key:Pedal,value:boolean)=>{inputs.current[id]={...inputs.current[id],[key]:key==='throttle'?(value?1:0):value}}
  const order=raceOrder(hud),position=order.findIndex(c=>c.id===0)+1,p1=hud.cars[0]
  const controller=(id:0|1)=><KartController car={hud.cars[id]} laps={lapsOf(hud)} active={moving} automatic={preferences.autoThrottle} firstPerson={relative} onVector={v=>{inputs.current[id]={...inputs.current[id],vector:v}}} onHold={(key,held)=>hold(id,key,held)} onPit={()=>{inputs.current[id].pit=true}} onItem={()=>{inputs.current[id].item=true}} onHorn={()=>honk(id)}/>
  const lastLapBanner=p1.laps===lapsOf(hud)-1&&p1.finishedAt===null&&hud.elapsed-p1.lapAt<1800
  const tutorialText=tutorial&&hud.phase==='playing'&&!duel?tutorialHint(hud.elapsed,{items:Boolean(hud.items),relative,auto:preferences.autoThrottle}):null
  useEffect(()=>{if(tutorial&&(hud.phase==='finished'||(hud.phase==='playing'&&hud.elapsed>=TUTORIAL_MS))){setTutorial(false);try{localStorage.setItem(TUTORIAL_KEY,'1')}catch{/* shown again next time */}}},[tutorial,hud.phase,hud.elapsed])
  const serviceText=p1.tow>0?`GRÚA EN ${Math.ceil(p1.tow/1000)} S`:p1.service>0?`REPARANDO · ${Math.ceil(p1.service/1000)} S`:p1.pit!==null?'ASISTENCIA EN BOXES':p1.pitRequested?'BOXES EN LA PRÓXIMA ENTRADA':''
  return <section ref={panel} tabIndex={-1} className={`kart-game${duel?' kart-duel':' kart-solo'}${cockpit?' kart-first-person':''}${immersive?' kart-immersive':''}`} aria-label="DANZPORTER" data-calm={preferences.calm||undefined} data-big-text={preferences.bigText||undefined} data-camera={camera} data-phase={hud.phase} data-mode={hud.mode} data-track={hud.track} data-elapsed={Math.floor(hud.elapsed)} data-p1={`${p1.x.toFixed(1)},${p1.y.toFixed(1)}`} data-laps={p1.laps} data-drifting={p1.drifting} data-render-mode={renderMode} data-health={p1.health.toFixed(3)} data-speed={p1.speed.toFixed(1)} data-pit={p1.pit===null?'none':p1.service>0?'repair':'lane'} data-build={buildKey(p1.build)}>
    <header className="kart-top" aria-hidden={!moving}><button type="button" onClick={exit} aria-label="Salir de DANZPORTER">{immersive?'←':'← Juegos'}</button><div><strong>DANZ<em>PORTER</em></strong><small>COLLECTIVE RACING DEPARTMENT</small></div><button type="button" aria-label="Ajustes del kart" onClick={()=>{pause();setSettingsOpen(true)}}>···</button><button type="button" disabled={!moving&&hud.phase!=='paused'} aria-label={hud.phase==='paused'?'REANUDAR':'PAUSAR'} onClick={()=>hud.phase==='paused'?play():pause()}>{immersive?<i className="kart-pause-icon" aria-hidden="true"/>:hud.phase==='paused'?'REANUDAR':'PAUSAR'}</button></header>
    <div className="kart-hud" aria-hidden={!moving}><span>VUELTA <b>{Math.min(lapsOf(hud),p1.laps+1)}/{lapsOf(hud)}</b></span><strong>{formatRaceTime(hud.elapsed)}</strong><span>{hud.mode==='time'?'RÉCORD':'POSICIÓN'} <b>{hud.mode==='time'?formatRaceTime(best):<>{position}<i>/{hud.cars.length}</i></>}</b></span></div>
    <div className="kart-layout" aria-hidden={!moving}>{duel&&controller(1)}<GameSurface ratio={1000/720} className={`kart-board-slot${renderMode==='3d'||cockpit?' kart-board-3d':''}`}><div className="kart-board" ref={host} role="img" aria-label={`Circuito ${TRACKS[hud.track].name}${hud.reverse?' en sentido inverso':''}, ${hud.cars.length} karts`} data-ready={ready}/>
      {moving&&camera!=='track'&&!duel&&(renderMode==='3d'||cockpit)&&<KartMinimap race={hud}/>}
      {moving&&cockpit&&<Cockpit car={p1}/>}
      {/* Kart v2: speed streaks, boost glow and drift sparks for the solo driver. Visual only. */}
      {active&&!duel&&<div className="kart-fx" aria-hidden="true" data-boost={p1.boosting>0||undefined} data-drift={p1.drifting||undefined} data-tier={p1.drifting?driftTier(p1.charge):undefined} data-draft={(p1.draft??0)>.35||undefined} data-waved={p1.waved!==undefined&&hud.elapsed-p1.waved<500||undefined} style={{'--v':Math.max(0,Math.min(1,p1.speed*.46/90))} as CSSProperties}/>}
      {active&&immersive&&p1.drifting&&<div className="kart-drift-meter" aria-hidden="true" data-tier={driftTier(p1.charge)}><i style={{transform:`scaleX(${p1.charge})`}}/>{DRIFT_TIERS.slice(0,2).map(t=><b key={t} style={{left:`${t*100}%`}}/>)}</div>}
      {active&&immersive&&p1.drifting&&driftTier(p1.charge)>0&&<span className="kart-drift-tier" aria-hidden="true" data-tier={driftTier(p1.charge)}>{'›'.repeat(driftTier(p1.charge))}</span>}
      {active&&immersive&&hud.discs&&<div className="kart-discs" key={`d${p1.discs??0}`} data-full={(p1.discs??0)>=DISC_MAX||undefined} aria-label={`Vinilos: ${p1.discs??0} de ${DISC_MAX}`}><i aria-hidden="true"/><b>{p1.discs??0}</b></div>}
      {active&&immersive&&release.current.until>hud.elapsed&&<div className="kart-pop" key={release.current.until} data-tier={release.current.tier} aria-hidden="true">{['','¡TURBO!','¡SÚPER TURBO!','¡MEGA TURBO!'][release.current.tier]}</div>}
      {active&&<><div className="kart-speed"><strong>{Math.round(p1.speed*.46)}</strong><small>KM/H</small>{p1.boosting>0&&<b>IMPULSO</b>}</div>{serviceText&&<div className="kart-service-banner" role="status">{serviceText}</div>}{p1.health<.35&&!serviceText&&<div className="kart-service-banner damaged">KART DAÑADO · PIDE BOXES</div>}</>}
      {hud.phase==='countdown'&&<div className="kart-countdown" role="status">{Math.max(1,Math.ceil(hud.countdown/1000))}<small>{preferences.autoThrottle?'AL VERDE, SALIMOS.':'PISA GAS JUSTO ANTES DEL VERDE.'}</small></div>}
      {hud.phase==='playing'&&hud.elapsed<1600&&p1.launch&&!(p1.launch==='early'&&preferences.autoThrottle)&&<div className={`kart-launch is-${p1.launch}`} role="status">{p1.launch==='perfect'?'¡SALIDA PERFECTA!':'DEMASIADO PRONTO'}</div>}
      {hud.phase==='playing'&&lastLapBanner&&<div className="kart-launch is-final" role="status">ÚLTIMA VUELTA</div>}
      {tutorialText?<div className="kart-callout kart-tutorial" role="status">{tutorialText}</div>:hud.phase==='playing'&&!lastLapBanner&&callout.current.until>hud.elapsed&&<div className="kart-callout" role="status">{callout.current.text}</div>}
    </GameSurface>{controller(0)}</div>
    <footer className="kart-foot" aria-hidden={!moving}>{hud.mode==='time'?`CONTRARRELOJ · ${buildName(p1.build)}`:hud.mode==='career'?`COPAS · ${CUPS[nextEvent(career).cup].name}`:'CARRERA LOCAL · SIN DANZPOINTS'}<span>GAS acelera · FRENO detiene · DERRAPE también da gas · BOXES repara</span></footer>
    {!moving&&<KartMenu missionsDone={missionsDone} daily={dailyRun.current} race={hud} prefs={preferences} ready={ready} error={error} renderMode={renderMode} newBest={newBest} unlocked={unlocked} career={career} outcome={outcome} onCareer={onCareer} showSettings={settingsOpen} studio={studio} onPlay={play} onExit={exit} onRetry={()=>setRetry(n=>n+1)} onChoose={choose} onRestart={restart} onDaily={daily} stats={raceStats} onBuild={configure} onPreferences={change=>{clear();if(change.sound===false)audio.current?.pause();const next={...preferencesRef.current,...change};preferencesRef.current=next;setPreferences(next);// Paused: never wipe the race in progress; the change applies to the next one.
      if(('reverse' in change||'items' in change||'difficulty' in change)&&hud.phase!=='paused')choose(hud.mode,hud.track)}} onReset={()=>choose(hud.mode,hud.track)} onStudio={setStudio} onFriend={friend} medals={{crewMs,best}}/>}
  </section>
}
