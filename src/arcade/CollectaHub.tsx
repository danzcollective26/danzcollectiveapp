import { useState } from 'react'
import ArcadeLobby from './ArcadeLobby'
import SelectionReel from './SelectionReel'
import type { CollectaControls } from './collectaControls'
import './collecta.css'

const MODES=[{id:'arena',name:'ARENA',badge:'CIERRE DE PISTA · 1 VS 1',note:'Discos, flightcases y tres rondas para poner orden.',image:'/arcade/collecta/stage-arena-thumb.webp',stat:'2 jugadores'},{id:'chase',name:'PERSECUCIÓN',badge:'PASA EL MARRÓN · 1 VS 1',note:'Pilla al rival. Pasa la factura. Escápate.',image:'/arcade/collecta/stage-chase-thumb.webp',stat:'2 jugadores'},{id:'solo',name:'CONTRA LA MÁQUINA',badge:'ÚLTIMO TURNO · 1 JUGADOR',note:'Tú cierras. La crew automática se resiste.',image:'/arcade/collecta/stage-cpu-thumb.webp',stat:'1 jugador'}]
const LAST_MODE='danz-arcade-lobby-collecta-v1'
const CONTROLS=[{id:'arrows',name:'FLECHAS',note:'Cuatro direcciones a tu lado.'},{id:'joystick',name:'JOYSTICK',note:'Arrastra y suelta para centrar.'}]
export default function CollectaHub({ onArena, onSolo, onChase, onBack, controls, onControls }: { onArena: () => void; onSolo: () => void; onChase: () => void; onBack: () => void; controls: CollectaControls; onControls: (value: CollectaControls) => void }) {
  const [mode,setModeState]=useState(()=>{try{const saved=localStorage.getItem(LAST_MODE);return saved==='chase'||saved==='solo'?saved:'arena'}catch{return 'arena'}})
  const setMode=(id:string)=>{setModeState(id);try{localStorage.setItem(LAST_MODE,id)}catch{/* Optional preference. */}}
  const update=(player:0|1,id:string)=>{const next:CollectaControls=[...controls];next[player]=id==='joystick'?'joystick':'arrows';onControls(next)}
  const name=(id:string)=>CONTROLS.find(c=>c.id===id)?.name.toLowerCase()??id
  const summary=mode==='solo'?`Tú solo · mando ${name(controls[0])}`:`P1 ${name(controls[0])} · P2 ${name(controls[1])} · uno a cada extremo`
  return <ArcadeLobby title="DANZ COLLECTA" artTitle eyebrow="DÍA DE COBRO / EL ENCARGADO" art="/arcade/collecta-mobile-v1.webp" accent="#efc267" modesLabel="Modo de DANZ Collecta" modes={MODES} mode={mode} onMode={setMode} summary={summary} onBack={onBack}
    action={{label:mode==='arena'?'JUGAR ARENA 1 VS 1':mode==='chase'?'JUGAR PERSECUCIÓN':'JUGAR EN SOLITARIO',hint:mode==='solo'?'Último turno · rival automático':'Uno a cada extremo · duelo local',onClick:mode==='arena'?onArena:mode==='chase'?onChase:onSolo}}
    settings={<div className="menu-controls-pickers"><SelectionReel compact label="Mando P1" choices={CONTROLS} value={controls[0]} onChange={id=>update(0,id)}/>{mode!=='solo'&&<SelectionReel compact label="Mando P2" choices={CONTROLS} value={controls[1]} onChange={id=>update(1,id)}/>}</div>}
    help={<><h2>EL CIERRE ES TUYO.</h2><p><b>ARENA:</b> abre camino con discos y escapa de tu propia onda. Gana tres rondas.</p><p><b>PERSECUCIÓN:</b> cada captura pasa la factura y suma un punto. Tienes 60 segundos.</p><p><b>ÚLTIMO TURNO:</b> las reglas de Arena, frente a la crew automática.</p><details><summary>MANDOS Y TECLADO</summary><p>En duelo, cada mando mira hacia su jugador. Arena usa casillas; Persecución admite diagonales.</p><small>P1: WASD + F · P2: flechas + L. Al girar se pausa. Práctica local; sin premios competitivos ni salas online.</small></details></>}/>
}
