import { useEffect, useState, type ReactNode } from 'react'
import ArcadeLobby, { type LobbyMode } from './ArcadeLobby'
import { readGrooveRecord } from './groove'
import { readNight } from './groovenight/engine'
import { GROOVE_MUSIC_CHOICES, readGrooveMusic } from './grooveMusic'
import { requestArcadeFullscreen } from './arcadeFullscreen'

const MODES:LobbyMode[]=[{id:'night',name:'VINYL CUT',badge:'NUEVO · EN 3D',note:'Cortas con el dedo los discos que saltan, antes de que caigan. Con jefes.',icon:'cut'},{id:'scratch',name:'SCRATCH SESSION',badge:'PATRONES AL RITMO',note:'Mueves el plato hacia donde dice la flecha, justo al ritmo.',icon:'scratch'},{id:'cut',name:'ARCADE RETRO',badge:'EL VINYL CUT DE SIEMPRE',note:'El Vinyl Cut antiguo: 60 segundos y discos con número, que se cortan en orden.',icon:'retro'},{id:'destruction',name:'DESTRUCCIÓN',badge:'OCHO ARMAS · 3D',note:'Aquí no cortas, disparas: rompes ocho salas en primera persona.',icon:'aim'}]
const JACK_HELP=<><h2>QUE NO TE PILLEN.</h2><p><b>LA FUGA:</b> eres el jack de la portada. Recoge a la crew y enchúfate por la flecha de cada equipo: cuantos más lleves juntos, más puntos. Enciéndelos todos y la sala revienta.</p><p><b>EL TÉCNICO</b> tira de tu cola. Rodéalo con el cable para enredarlo o coge las cerezas y ve a por él. Tienes tres fusibles.</p><p><b>CLÁSICO:</b> sobrevive. <b>LABERINTO:</b> abre paso por doce recorridos. <b>RETO DEL DÍA:</b> la misma comida para todos hoy. <b>ARCADE RETRO:</b> el Clásico en 2D, como en los recreativos.</p><small>Desliza, usa los botones, o flechas y WASD. Los récords competitivos se gestionan desde la biblioteca.</small></>
const LAST_GROOVE_MODE='danz-arcade-lobby-groove-v1'
const GROOVE_HELP=<><h2>CORTA. MEZCLA. REPITE.</h2><p><b>VINYL CUT:</b> desliza para cortar los discos antes de que caigan. Cada disco perdido vacía la pista. Tres o más de un tajo dan premio. No cortes los acoples rojos. Cuando se llene el DROP, púlsalo.</p><p><b>ARCADE RETRO:</b> 60 segundos. Sigue el sentido de la flecha y corta los discos numerados en orden: +300 por secuencia.</p><p><b>SCRATCH:</b> mueve el plato en la dirección y el momento marcados.</p><p><b>DESTRUCCIÓN:</b> toca para disparar. Ocho salas en 3D o el arcade original de 60 segundos.</p><small>Teclado en Vinyl Cut: flechas para cortar, espacio para el DROP. En Arcade Retro: flecha para elegir sentido y 1–4 para cortar el número CUT. Práctica local sin DANZPOINTS.</small></>
export default function ArcadeLaunch({game,mode,running,onPlay,onExit,onModeChange,onDestruction,onNight,children,settings,notice,startDisabled=false,modeName,modes,onMode}:{game:'snake'|'groove';modes?:readonly LobbyMode[];onMode?:(id:string)=>void;mode?:string;modeName?:string;running:boolean;onPlay:()=>void|boolean;onExit?:()=>void;onModeChange?:(mode:'cut'|'scratch')=>void;onDestruction?:()=>void;onNight?:()=>void;children?:ReactNode;settings?:ReactNode;notice?:ReactNode;startDisabled?:boolean}){
  const [launched,setLaunched]=useState(running),[destruction,setDestruction]=useState(false),[night,setNight]=useState(false)
  useEffect(()=>{if(running)setLaunched(true)},[running])
  const groove=game==='groove'
  // The lobby replays the last setup: restore the last Groove mode once.
  useEffect(()=>{if(!groove||running)return;let saved:string|null=null;try{saved=localStorage.getItem(LAST_GROOVE_MODE)}catch{/* Optional preference. */}
    if(saved==='destruction'&&onDestruction)setDestruction(true);else if(saved==='cut'||saved==='scratch'){if(saved!==mode)onModeChange?.(saved)}else if(onNight)setNight(true)},[])
  if(launched||running)return null
  const snake=game==='snake',start=()=>{requestArcadeFullscreen();if(destruction&&onDestruction){setLaunched(true);onDestruction()}else if(night&&onNight)onNight();else if(onPlay()!==false)setLaunched(true)}
  if(groove){
    const music=readGrooveMusic(),musicName=GROOVE_MUSIC_CHOICES.find(c=>c.id===music)?.name??'ENSAYO',current=destruction?'destruction':night?'night':mode??'cut'
    const pick=(id:string)=>{try{localStorage.setItem(LAST_GROOVE_MODE,id)}catch{/* Optional preference. */}setDestruction(id==='destruction');setNight(id==='night');if(id!=='destruction'&&id!=='night')onModeChange?.(id as 'cut'|'scratch')}
    const record=(id:'cut'|'scratch')=>{const value=readGrooveRecord(id,music);return value?`Récord ${value.toLocaleString('es-ES')}`:'Sin récord'}
    const best=readNight(music).best
    const modes=MODES.filter(m=>(m.id!=='destruction'||onDestruction)&&(m.id!=='night'||onNight)).map(m=>({...m,stat:m.id==='destruction'?'8 armas':m.id==='night'?(best?`Récord ${best.toLocaleString('es-ES')}`:'Sin récord'):record(m.id as 'cut'|'scratch')}))
    const summary=current==='destruction'?'La Noche en 3D o Arcade retro':`Música: ${musicName.charAt(0)+musicName.slice(1).toLowerCase()}`
    return <ArcadeLobby title="GROOVE NINJA" startWith="night" artTitle art="/arcade/groove-ninja-approved-mobile.webp" accent="#e9b975" modesLabel="Modo de Groove Ninja" modes={modes} mode={current} onMode={pick} summary={summary} settings={children} help={GROOVE_HELP} notice={notice} onBack={onExit??(()=>{})} ranking={current==='night'?{boards:['vinyl-cut']}:current==='destruction'?{boards:['destruccion']}:undefined} action={{label:'JUGAR AHORA',hint:current==='night'||current==='destruction'?'Sin DANZPOINTS':'Récord en este navegador · sin DANZPOINTS',onClick:start,disabled:!destruction&&startDisabled}}/>
  }
  if(snake)return <ArcadeLobby title="LIAO, JACK" startWith="fuga" art="/arcade/jack-approved-mobile.webp" accent="#d9fa69" modesLabel="Modo de Snake" modes={modes} mode={mode} onMode={onMode} modeName={modeName??'CLÁSICO'} image="/arcade/jack/mode-classic-3d.webp" artTitle summary={modeName?.split(' · ')[1]?`${mode==='fuga'?'Empieza en':'Recorrido'}: ${modeName.split(' · ')[1]}`:'Gira deslizando o con botones'} settings={<>{children}{settings}<small className="lobby-note">También puedes deslizar sobre el tablero para girar.</small></>} help={JACK_HELP} notice={notice} onBack={onExit??(()=>{})} ranking={mode==='fuga'?{boards:['jack-fuga']}:undefined} action={{label:'JUGAR AHORA',hint:mode==='fuga'?'Sin DANZPOINTS':'Récord en este navegador · sin DANZPOINTS',onClick:start,disabled:startDisabled}}/>
  return null
}
