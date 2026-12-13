import { useEffect, useState, type ReactNode } from 'react'
import ArcadeMenu from './ArcadeMenu'
import SelectionReel from './SelectionReel'
import ArcadeLobby from './ArcadeLobby'
import { readGrooveRecord } from './groove'
import { GROOVE_MUSIC_CHOICES, readGrooveMusic } from './grooveMusic'
import { requestArcadeFullscreen } from './arcadeFullscreen'

const MODES=[{id:'cut',name:'VINYL CUT',badge:'CORTES AL VUELO',note:'Desliza, corta y encadena vinilos.',image:'/arcade/groove-ninja-cover-v1.webp'},{id:'scratch',name:'SCRATCH SESSION',badge:'PATRONES AL RITMO',note:'Lee la flecha y clava el gesto en el pulso.',image:'/arcade/groove-ninja-approved-mobile.webp'},{id:'destruction',name:'DESTRUCCIÓN',badge:'OCHO ARMAS',note:'Apunta a los discos. Haz trizas la cabina.',image:'/arcade/groove/booth-3d.webp'}]
const LAST_GROOVE_MODE='danz-arcade-lobby-groove-v1'
const GROOVE_HELP=<><h2>CORTA. MEZCLA. REPITE.</h2><p><b>VINYL CUT:</b> desliza sobre los discos. Sigue el sentido de la flecha. Corta los discos numerados en orden: +300 por secuencia.</p><p><b>SCRATCH:</b> mueve el plato en la dirección y el momento marcados.</p><p><b>DESTRUCCIÓN:</b> elige arma y toca los vinilos para disparar.</p><small>Teclado: flecha para elegir sentido y 1–4 para cortar el número CUT. Práctica local sin DANZPOINTS.</small></>
const TABS=[{id:'play',label:'JUGAR'},{id:'settings',label:'AJUSTES'},{id:'help',label:'CÓMO JUGAR'}]
export default function ArcadeLaunch({game,mode,running,onPlay,onExit,onModeChange,onDestruction,children,settings,notice,startDisabled=false}:{game:'snake'|'groove';mode?:string;running:boolean;onPlay:()=>void|boolean;onExit?:()=>void;onModeChange?:(mode:'cut'|'scratch')=>void;onDestruction?:()=>void;children?:ReactNode;settings?:ReactNode;notice?:ReactNode;startDisabled?:boolean}){
  const [launched,setLaunched]=useState(running),[page,setPage]=useState('play'),[destruction,setDestruction]=useState(false)
  useEffect(()=>{if(running)setLaunched(true)},[running])
  const groove=game==='groove'
  // The lobby replays the last setup: restore the last Groove mode once.
  useEffect(()=>{if(!groove||running)return;let saved:string|null=null;try{saved=localStorage.getItem(LAST_GROOVE_MODE)}catch{/* Optional preference. */}
    if(saved==='destruction'&&onDestruction)setDestruction(true);else if((saved==='cut'||saved==='scratch')&&saved!==mode)onModeChange?.(saved)},[])
  if(launched||running)return null
  const snake=game==='snake',start=()=>{requestArcadeFullscreen();if(destruction&&onDestruction){setLaunched(true);onDestruction()}else if(onPlay()!==false)setLaunched(true)}
  if(groove){
    const music=readGrooveMusic(),musicName=GROOVE_MUSIC_CHOICES.find(c=>c.id===music)?.name??'ENSAYO',current=destruction?'destruction':mode??'cut'
    const pick=(id:string)=>{try{localStorage.setItem(LAST_GROOVE_MODE,id)}catch{/* Optional preference. */}setDestruction(id==='destruction');if(id!=='destruction')onModeChange?.(id as 'cut'|'scratch')}
    const record=(id:'cut'|'scratch')=>{const value=readGrooveRecord(id,music);return value?`Récord ${value.toLocaleString('es-ES')}`:'Sin récord'}
    const modes=(onDestruction?MODES:MODES.slice(0,2)).map(m=>({...m,stat:m.id==='destruction'?'8 armas':record(m.id as 'cut'|'scratch')}))
    const summary=current==='destruction'?'Ocho armas · sin récord local':`${record(current as 'cut'|'scratch')} · Música: ${musicName.charAt(0)+musicName.slice(1).toLowerCase()}`
    return <ArcadeLobby title="GROOVE NINJA" eyebrow="DANZ / ANALOG SESSIONS" art="/arcade/groove-ninja-approved-mobile.webp" accent="#e9b975" modesLabel="Modo de Groove Ninja" modes={modes} mode={current} onMode={pick} summary={summary} settings={children} help={GROOVE_HELP} notice={notice} onBack={onExit??(()=>{})} action={{label:'JUGAR AHORA',hint:'60 segundos · la cabina es tuya',onClick:start,disabled:!destruction&&startDisabled}}/>
  }
  return <ArcadeMenu title={snake?'LIAO, JACK':'GROOVE NINJA'} eyebrow={snake?'LA QUE HAS LIAO / EL CABLE NO PERDONA':'DANZ / ANALOG SESSIONS'} art={snake?'/arcade/jack-approved-mobile.webp':'/arcade/groove-ninja-approved-mobile.webp'} accent={snake?'#d9fa69':'#e9b975'} tabs={TABS} page={page} onPage={setPage} onBack={onExit??(()=>{})} action={{label:'JUGAR AHORA',onClick:start,disabled:!destruction&&startDisabled}} footer={snake?'PRACTICA A TU RITMO':'60 SEGUNDOS · LA CABINA ES TUYA'}>
    {page==='play'&&(snake?<div className="menu-setup-stack">{children}</div>:<SelectionReel label="Modo de Groove Ninja" choices={onDestruction?MODES:MODES.slice(0,2)} value={destruction?'destruction':mode??'cut'} onChange={id=>{setDestruction(id==='destruction');if(id!=='destruction')onModeChange?.(id as 'cut'|'scratch')}}><div className="console-mode-icon">{destruction?'✹':mode==='scratch'?'↔':'◎'}</div></SelectionReel>)}
    {page==='settings'&&<div className="menu-settings">{snake?settings:children}{snake&&<small>También puedes deslizar sobre el tablero para girar.</small>}</div>}
    {notice}
    {page==='help'&&<div className="menu-help"><h2>{snake?'QUE NO TE PILLEN.':'CORTA. MEZCLA. REPITE.'}</h2>{snake?<><p>Recoge las caras de la crew, haz crecer el cable y esquiva paredes y tu propia cola.</p><p><b>CLÁSICO:</b> sobrevive. <b>LABERINTO:</b> abre paso por doce recorridos.</p><small>Flechas o WASD, botones o gestos. Los récords competitivos se gestionan desde la biblioteca.</small></>:<><p><b>VINYL CUT:</b> desliza sobre los discos. Sigue el sentido de la flecha. Corta los discos numerados en orden: +300 por secuencia.</p><p><b>SCRATCH:</b> mueve el plato en la dirección y el momento marcados.</p><p><b>DESTRUCCIÓN:</b> elige arma y toca los vinilos para disparar.</p><small>Teclado: flecha para elegir sentido y 1–4 para cortar el número CUT. Funky Fiesta y WTHIMH, o ensayo sin conexión, en AJUSTES. Práctica local sin DANZPOINTS; las preferencias de estilo están en ajustes de la sesión.</small></>}</div>}
  </ArcadeMenu>
}
