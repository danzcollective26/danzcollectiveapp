import { useEffect, useRef, useState } from 'react'
import { previewHorn, rememberHornAudio } from '../KartAudio'
import { canRecordHorn, recordHorn } from './recorder'
import { saveHorn, MAX_HORN_MS, type StoredHorn } from './store'

type Take = { id: string; bytes: ArrayBuffer; mime: string }
/** GRABA TU CLAXON: two seconds of mic, heard back before anything is kept. */
export default function HornRecorder({count,onSaved}:{count:number;onSaved:(horn:StoredHorn)=>void}){
  const [state,setState]=useState<'idle'|'recording'|'review'|'saving'>('idle'),[left,setLeft]=useState(MAX_HORN_MS),[take,setTake]=useState<Take|null>(null),[name,setName]=useState(''),[error,setError]=useState('')
  const live=useRef(true);useEffect(()=>()=>{live.current=false},[])
  if(!canRecordHorn())return <p className="kart-horn-recorder"><small>Este navegador no deja grabar audio. Elige uno de los claxons de serie.</small></p>
  const record=async()=>{
    setError('');setState('recording');setLeft(MAX_HORN_MS)
    try{const clip=await recordHorn(ms=>live.current&&setLeft(ms));if(!live.current)return
      const id=crypto.randomUUID();rememberHornAudio(id,clip.bytes);setTake({id,...clip});setState('review');previewHorn(`mic:${id}`)}
    catch(e){if(!live.current)return;setState('idle');setError(e instanceof DOMException&&e.name==='NotAllowedError'?'Sin permiso de micrófono. Puedes darlo en los ajustes del navegador.':e instanceof Error&&e.message.includes('2 segundos')?e.message:'No se ha podido grabar. Prueba otra vez.')}
  }
  const keep=async()=>{if(!take)return;setState('saving')
    try{const horn=await saveHorn({id:take.id,name:name||`MI CLAXON ${count+1}`,mime:take.mime,bytes:take.bytes});if(!live.current)return;setTake(null);setName('');setState('idle');onSaved(horn)}
    catch(e){if(live.current){setState('review');setError(e instanceof Error?e.message:'No se ha podido guardar.')}}}
  return <div className="kart-horn-recorder">
    {state==='idle'&&<><button type="button" onClick={()=>void record()}>🎙 GRABA TU CLAXON</button><small>Grabamos 2 segundos como máximo con tu micro y te lo ponemos antes de guardar. Se queda en este dispositivo y, si tienes sesión, en tu cuenta. Solo lo oyes tú y quien juegue contigo en esta pantalla.</small></>}
    {state==='recording'&&<p role="status" className="kart-horn-rec">GRABANDO… <b>{(left/1000).toFixed(1)} S</b></p>}
    {(state==='review'||state==='saving')&&take&&<>
      <label>NOMBRE<input value={name} maxLength={16} placeholder={`MI CLAXON ${count+1}`} onChange={e=>setName(e.target.value)}/></label>
      <div className="kart-horn-actions"><button type="button" onClick={()=>previewHorn(`mic:${take.id}`)}>▶ ESCUCHAR</button><button type="button" onClick={()=>void record()} disabled={state==='saving'}>REPETIR</button><button type="button" onClick={()=>void keep()} disabled={state==='saving'}>GUARDAR</button></div>
    </>}
    {error&&<p role="alert">{error}</p>}
  </div>
}
