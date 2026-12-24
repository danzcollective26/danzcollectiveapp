import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {readYeppoSound,setYeppoSound} from './voice'
import {YEPPO_SILENCE_OPTIONS,formatYeppoTime,readYeppoSilencedUntil,silenceYeppoUntil,wakeYeppo} from './settings'

/** What a tap on Yeppo offers: talk, a short silence or switching him off. */
export default function YeppoMenu({onTalk,onTurnOff,onClose,drag}:{onTalk:()=>void;onTurnOff:()=>void;onClose:()=>void;drag?:{moved:boolean;goHome:()=>void}}){
 const [sound,setSound]=useState(readYeppoSound)
 const [silencedUntil,setSilencedUntil]=useState(readYeppoSilencedUntil)
 const [confirmOff,setConfirmOff]=useState(false)
 const [said,setSaid]=useState('')
 const first=useRef<HTMLButtonElement>(null)
 const box=useRef<HTMLDivElement>(null)
 // When Yeppo has been dragged near an edge, nudge the menu back on screen.
 useLayoutEffect(()=>{
  const el=box.current;if(!el)return
  el.style.translate='';el.style.left='';el.style.right=''
  const m=8
  // Not enough room on his left: open on his right instead of covering him.
  if(el.getBoundingClientRect().left<m){el.style.right='auto';el.style.left='calc(100% + 8px)'}
  const r=el.getBoundingClientRect()
  const dx=r.left<m?m-r.left:r.right>innerWidth-m?innerWidth-m-r.right:0
  const dy=r.top<m?m-r.top:r.bottom>innerHeight-m?innerHeight-m-r.bottom:0
  if(dx||dy)el.style.translate=`${Math.round(dx)}px ${Math.round(dy)}px`
 })
 useEffect(()=>{first.current?.focus({preventScroll:true})},[])
 useEffect(()=>{
  const key=(event:KeyboardEvent)=>{if(event.key==='Escape')onClose()}
  window.addEventListener('keydown',key)
  return()=>window.removeEventListener('keydown',key)
 },[onClose])
 const silenced=silencedUntil>Date.now()
 const silence=(until:number,label:string)=>{silenceYeppoUntil(until);setSilencedUntil(until);setSaid(label==='Hasta mañana'?'Vale, hasta mañana. Ni pío.':`Vale. Me callo ${label}. Ni pío.`);window.setTimeout(onClose,1400)}
 return <div ref={box} className="yeppo-menu yeppo-options" role="menu" aria-label="Opciones de Yeppo">
  {said?<p className="yeppo-options-said" role="status">{said}</p>:confirmOff?<>
   <p className="yeppo-options-title">¿Seguro? Me iré a dormir y no volveré a asomarme.</p>
   <button ref={first} type="button" role="menuitem" className="yeppo-options-danger" onClick={onTurnOff}>SÍ, APAGAR YEPPO</button>
   <button type="button" role="menuitem" onClick={()=>setConfirmOff(false)}>NO, QUÉDATE</button>
  </>:<>
   <button ref={first} type="button" role="menuitem" className="yeppo-options-talk" onClick={onTalk}>HABLAR CON YEPPO</button>
   {silenced?<>
    <p className="yeppo-options-title">Callado hasta las {formatYeppoTime(silencedUntil)}</p>
    <button type="button" role="menuitem" onClick={()=>{wakeYeppo();setSilencedUntil(0);setSaid('¡Ya estoy aquí otra vez!');window.setTimeout(onClose,1200)}}>DESPERTAR YA</button>
   </>:<>
    <p className="yeppo-options-title">Silenciar</p>
    <div className="yeppo-options-times">{YEPPO_SILENCE_OPTIONS.map(option=><button key={option.id} type="button" role="menuitem" onClick={()=>silence(option.until(Date.now()),option.label)}>{option.label}</button>)}</div>
   </>}
   <div className="yeppo-options-row">
    <button type="button" role="menuitemcheckbox" aria-checked={sound} className="yeppo-options-sound" onClick={()=>{const next=!sound;setYeppoSound(next);setSound(next)}}>{sound?'🔊 VOZ: SÍ':'🔇 VOZ: NO'}</button>
    {drag?.moved&&<button type="button" role="menuitem" onClick={()=>{drag.goHome();onClose()}}>↘ A MI SITIO</button>}
   </div>
   {drag&&!drag.moved&&<p className="yeppo-options-hint">Truco: arrástrame a donde no moleste.</p>}
   <button type="button" role="menuitem" className="yeppo-options-off" onClick={()=>setConfirmOff(true)}>APAGAR YEPPO</button>
  </>}
 </div>
}
