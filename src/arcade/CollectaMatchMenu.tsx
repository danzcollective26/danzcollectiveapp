import { useState } from 'react'
import ArcadeMenu from './ArcadeMenu'
import type { PlayerStats } from './arena/engine'
import { bodyOf, type CollectaLook } from './arena/crew'
import { readStyle } from './arena/style'
import { hasWebGL } from './arena/loadStage'
import CollectaCast from './CollectaCast'

/** Daily challenge: share the result with the system sheet, or copy it where sharing is not available. */
function ShareButton({text}:{text:string}){
  const [note,setNote]=useState('')
  const share=()=>{
    const nav=navigator as Navigator&{share?:(data:{text:string})=>Promise<void>}
    if(nav.share){void nav.share({text}).catch(()=>{});return}
    void navigator.clipboard?.writeText(text).then(()=>setNote('Copiado. Pégalo donde quieras.'),()=>setNote(text))
  }
  return <span className="collecta-share"><button type="button" onClick={share}>COMPARTIR RESULTADO</button>{note&&<small role="status">{note}</small>}</span>
}

export default function CollectaMatchMenu({game,title,phase,action,disabled,error,onPlay,onBack,score,solo=false,stats,result,objective,stage,share,look,winner=null,wins=3}:{look?:CollectaLook;winner?:number|'draw'|null;wins?:number;game:'arena'|'chase';title:string;phase:string;action:string;disabled:boolean;error:string;onPlay:()=>void;onBack:()=>void;score:string;solo?:boolean;stats?:PlayerStats[];result?:string;objective?:string;stage?:string;share?:string}){
  const [page,setPage]=useState('play'),[solid]=useState(()=>readStyle()==='3d'&&hasWebGL())
  return <ArcadeMenu title={game==='chase'?(solo?'COLLECTA / PERSECUCIÓN SOLO':'COLLECTA / PERSECUCIÓN'):solo?'COLLECTA / SOLO':'COLLECTA / ARENA'} eyebrow={phase==='paused'?'PAUSA DE CIERRE':phase.includes('over')?'PARTY OVER / CUENTAS CERRADAS':'DANZ COLLECTA / DÍA DE COBRO'} art="/arcade/collecta-mobile-v1.webp" accent="#efc267" tabs={[{id:'play',label:phase==='paused'?'REANUDAR':'PARTIDA'},{id:'help',label:'CÓMO JUGAR'}]} page={page} onPage={setPage} onBack={onBack} backLabel={game==='arena'?'Salir de Arena DANZ':'Salir de Persecución'} action={{label:action,onClick:onPlay,disabled}} footer={solo?'PRÁCTICA LOCAL · CREW AUTOMÁTICA':'UNO A CADA EXTREMO · DUELO LOCAL'}>
    {page==='play'&&<div className="collecta-match-card">{solid&&look?<CollectaCast cast={([0,1] as const).map(id=>({skin:bodyOf(look,id),color:look.colors[id],dance:look.dance[id],mood:winner===id?'win' as const:winner===null||winner==='draw'?'idle' as const:'lose' as const}))}/>:<div className="console-mode-icon" aria-hidden="true">{game==='chase'?'↔':'◎'}</div>}<h2>{title}</h2><strong>{score}</strong>{stage&&<small className="collecta-match-stage">PISTA · {stage}</small>}{result&&<b className="collecta-match-result">{result}</b>}{share&&<ShareButton text={share}/>}{objective&&<small className="collecta-match-objective">{objective}</small>}{stats&&<table className="collecta-stats"><caption>ESTADÍSTICAS DE LA NOCHE</caption><thead><tr><th/>{stats.map((_,i)=><th key={i}>{i===0?'P1':i===1?(solo?'CREW':'P2'):`CREW ${i+1}`}</th>)}</tr></thead><tbody>{([['Discos','discs'],['Flightcases','crates'],['Mejoras','pickups'],['Cadena máx.','chain'],['Vueltas desde la grada','revenges']] as const).map(([label,key])=><tr key={key}><th>{label}</th>{stats.map((st,i)=><td key={i}>{st[key]}</td>)}</tr>)}</tbody></table>}<p>{error||(game==='chase'?'Pilla. Pasa la factura. Escápate.':solo?'Tú pones orden. La crew pone el caos.':'Despeja flightcases. Escapa de tu propia onda.')}</p></div>}
    {page==='help'&&<div className="menu-help"><h2>{game==='chase'?'PASA EL MARRÓN.':'CIERRE DE PISTA.'}</h2><p>{game==='chase'?'Cada captura suma un punto y cambia quién persigue. Usa SPRINT para sorprender. '+(solo?'En PASA EL MARRÓN contra la máquina, gana quien menos tiempo lleve la factura en 60 segundos.':'Gana quien más veces pase la factura en 60 segundos.'):'Suelta discos, rompe flightcases y escapa de las cadenas. Tu propia onda también te alcanza. '+(wins===1?'Gana una ronda.':`Gana ${wins} rondas.`)}</p><p>{solo?'Un mando P1. Rival automático con las mismas reglas.':'Cada jugador controla desde su extremo, con flechas o joystick.'}</p><small>{solo?`Flechas o WASD · F ${game==='chase'?'sprint':'disco'}.`:'P1: WASD + F · P2: flechas + L.'} Al girar se pausa. Práctica local sin premios competitivos.</small></div>}
  </ArcadeMenu>
}
