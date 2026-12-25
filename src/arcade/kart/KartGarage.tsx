import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { MenuTabs } from '../ArcadeMenu'
import SelectionReel, { type MenuChoice } from '../SelectionReel'
import { CABEZON_SCALE } from './bigHead'
import { CHASSIS, WHEELS, DRIVERS, KART_COLORS, LIVERIES, UNDERGLOWS, TRAILS, HORNS, SPOILERS, RIMS, driverLook, kartStats, micHornId, DEFAULT_BUILD, type KartBuild } from './garage'
import { previewHorn } from './KartAudio'
import { lockedReason, readProgress } from './unlocks'
import { customDriverId, customDriverRef } from './head/identity'
import { deleteHead, listHeads, portraitFor, type StoredHead } from './head/store'
import { deleteHorn, hornRef, listHorns, saveHorn, type StoredHorn } from './horn/store'

const HeadStudio = lazy(() => import('./head/HeadStudio'))
const HornRecorder = lazy(() => import('./horn/HornRecorder'))
const KartPreview3D = lazy(() => import('./KartPreview3D'))
const PARTS=[{id:'chassis',label:'CHASIS'},{id:'wheels',label:'RUEDAS'},{id:'rims',label:'LLANTAS'},{id:'spoiler',label:'ALERÓN'},{id:'color',label:'PINTURA'},{id:'livery',label:'VINILO'},{id:'glow',label:'NEÓN'},{id:'trail',label:'ESTELA'},{id:'horn',label:'BOCINA'},{id:'driver',label:'PILOTO'}]
const LOCKABLE=['livery','glow','spoiler','rims'],LISTS={livery:LIVERIES,glow:UNDERGLOWS,spoiler:SPOILERS,rims:RIMS,trail:TRAILS}
const PAINT_NAMES=['TAXI GOLD','LIMA CLUB','PETROL RUN','CREW ROSÉ','IVORY','CORAL']

export default function KartGarage({builds,duel,studio,onStudio,onChange}:{builds:[KartBuild,KartBuild];duel:boolean;studio:boolean;onStudio:(open:boolean)=>void;onChange:(player:0|1,build:KartBuild)=>void}){
  const [selected,setSelected]=useState<0|1>(0),[part,setPart]=useState('chassis'),[heads,setHeads]=useState<StoredHead[]>([]),[horns,setHorns]=useState<StoredHorn[]>([]),[revision,setRevision]=useState(0)
  const player=duel?selected:0,build=builds[player],stats=kartStats(build),look=driverLook(build.driver),portrait=portraitFor(build.driver)
  const update=(value:Partial<KartBuild>)=>onChange(player,{...build,...value})
  const [threeD,setThreeD]=useState(false),preview=useCallback((ok:boolean)=>setThreeD(ok),[])
  // Locked vinyls and neons can be browsed (with how to earn them) but not fitted.
  const [peek,setPeek]=useState<string|null>(null),[progress]=useState(readProgress)
  useEffect(()=>setPeek(null),[part,player])
  useEffect(()=>{let live=true;listHeads().then(found=>{
    if(!live)return
    setHeads(found)
    builds.forEach((entry,index)=>{const id=customDriverId(entry.driver);if(id&&!found.some(head=>head.id===id))onChange(index as 0|1,{...entry,driver:'crew'})})
  }).catch(()=>{if(live)setHeads([])});return()=>{live=false}},[revision,builds,onChange])
  // Recorded horns live in this device's vault; a build pointing at a deleted one falls back to the classic horn.
  useEffect(()=>{let live=true;const load=()=>listHorns().then(found=>{if(!live)return;setHorns(found)
    builds.forEach((entry,index)=>{const id=micHornId(entry.horn??'');if(id&&!found.some(h=>h.id===id))onChange(index as 0|1,{...entry,horn:'clasica'})})}).catch(()=>{if(live)setHorns([])})
    void load()
    return()=>{live=false}},[revision,builds,onChange])
  // Signed in on a new device: bring your recorded horns from your account, once per visit to the garage.
  useEffect(()=>{let live=true;void Promise.all([import('./horn/cloud'),import('../../auth/client')]).then(async([{restoreHorns},{supabase}])=>{if(supabase&&live&&await restoreHorns(supabase,await listHorns()).catch(()=>0)&&live)setRevision(n=>n+1)}).catch(()=>undefined);return()=>{live=false}},[])
  const choices:MenuChoice[]=part==='chassis'?[...CHASSIS]:part==='wheels'?[...WHEELS]:part in LISTS?LISTS[part as keyof typeof LISTS].map(c=>{const reason=LOCKABLE.includes(part)&&lockedReason(part,c.id,progress);return reason?{id:c.id,name:c.name,note:reason,badge:'BLOQUEADO'}:{...c}}):part==='horn'?[...HORNS,...horns.map(h=>({id:hornRef(h.id),name:h.name,note:h.cloudPath?'Tu claxon grabado. En este dispositivo y en tu cuenta.':'Tu claxon grabado. En este dispositivo.',badge:'MICRO'}))]:part==='driver'?[...DRIVERS.map(d=>({...d,note:'Tu piloto. Mismas reglas.'})),...heads.map(head=>({id:customDriverRef(head.id),name:head.name,note:'Tu cabezón. Solo el dibujo.'}))]:KART_COLORS.map((color,i)=>({id:color,name:PAINT_NAMES[i],note:'Solo cambia el aspecto.'}))
  if(part==='driver'&&customDriverId(build.driver)&&!choices.some(choice=>choice.id===build.driver))choices.push({id:build.driver,name:'TU CABEZÓN',note:'Tu dibujo, en este dispositivo.'})
  if(part==='color'&&!KART_COLORS.includes(build.color as typeof KART_COLORS[number]))choices.push({id:build.color,name:'COLOR LIBRE',note:'Tu pintura personalizada.'})
  const custom=customDriverId(build.driver)
  return <div className="kart-console-garage">
    {studio&&<Suspense fallback={<p role="status">Abriendo el estudio…</p>}><HeadStudio onClose={()=>onStudio(false)} onSaved={head=>{setRevision(n=>n+1);update({driver:customDriverRef(head.id)});onStudio(false)}}/></Suspense>}
    {!studio&&<>
    {duel&&<div className="kart-console-players" role="group" aria-label="Kart que personalizas">{([0,1] as const).map(id=><button key={id} type="button" aria-pressed={player===id} onClick={()=>setSelected(id)}>P{id+1}</button>)}</div>}
    <MenuTabs label="Piezas del garaje" tabs={PARTS} value={part} onChange={setPart}/>
    <SelectionReel label={PARTS.find(p=>p.id===part)!.label} choices={choices} value={peek??String(build[part as keyof KartBuild]??DEFAULT_BUILD[part as keyof KartBuild]??'')} onChange={value=>{if(LOCKABLE.includes(part)&&lockedReason(part,value,progress)){setPeek(value);return}setPeek(null);update({[part]:value} as Partial<KartBuild>);if(part==='horn')previewHorn(value as NonNullable<KartBuild['horn']>)}}>
      <div className="kart-console-preview" style={{color:build.color}} aria-label={`Kart P${player+1}`} data-cabezon={CABEZON_SCALE} data-3d={threeD}>
        <Suspense fallback={null}><KartPreview3D build={build} onReady={preview}/></Suspense>
        <svg viewBox="-16 -62 242 186" aria-hidden="true"><defs><clipPath id="cabezon-preview"><ellipse cx="107" cy="2" rx="46" ry="50"/></clipPath></defs><ellipse cx="108" cy="96" rx="79" ry="9" fill="#061820"/><g className={`kart-menu-tires wheels-${build.wheels}`} fill="#10252b" stroke="#78918a" strokeWidth="2"><rect x="37" y="48" width="24" height="32" rx="8"/><rect x="146" y="48" width="24" height="32" rx="8"/><rect x="37" y="82" width="24" height="22" rx="7"/><rect x="146" y="82" width="24" height="22" rx="7"/></g><path d={build.chassis==='sprint'?'M62 50 106 38 145 50 153 94 56 94Z':build.chassis==='hauler'?'M51 48H159V96H51Z':'M59 46Q106 32 150 46L155 95H54Z'} fill="currentColor" stroke="#c2c9a1" strokeWidth="2"/><path d="M57 90H155" stroke="#bdc8bd" strokeWidth="6"/><rect x="86" y="42" width="42" height="44" rx="14" fill={look.color}/><ellipse cx="107" cy="2" rx="50" ry="54" fill={look.helmet} stroke="#182e37" strokeWidth="4"/>{portrait&&<image href={portrait} x="58" y="-50" width="98" height="108" clipPath="url(#cabezon-preview)"/>}<path d="M78 2Q107 -16 136 2V18H78Z" fill="#112d36" opacity={portrait?0:.95}/><path d="M78 72 89 62M125 62 137 72" stroke="#e1d1a8" strokeWidth="5"/><path d="M85 74Q107 64 131 74" fill="none" stroke="#10252b" strokeWidth="5"/></svg>
      </div>
    </SelectionReel>
    {part==='driver'&&<div className="cabezon-actions"><button type="button" onClick={()=>onStudio(true)}>CREA TU CABEZÓN</button>{custom&&<button type="button" onClick={()=>{const id=custom;const cloudPath=heads.find(head=>head.id===id)?.cloudPath;void deleteHead(id).then(async()=>{if(cloudPath){const [{deleteGeneratedHead},{supabase}]=await Promise.all([import('./head/cloud'),import('../../auth/client')]);if(supabase)await deleteGeneratedHead(supabase,id,cloudPath).catch(()=>undefined)}setRevision(n=>n+1);update({driver:'crew'})})}}>BORRAR CABEZÓN</button>}</div>}
    {part==='horn'&&<Suspense fallback={null}><HornRecorder count={horns.length} onSaved={horn=>{setRevision(n=>n+1);update({horn:hornRef(horn.id)});void Promise.all([import('./horn/cloud'),import('../../auth/client')]).then(async([{uploadHorn},{supabase}])=>{if(!supabase)return;const path=await uploadHorn(supabase,horn).catch(()=>null);if(path){await saveHorn({...horn,cloudPath:path});setRevision(n=>n+1)}})}}/></Suspense>}
    {part==='horn'&&micHornId(build.horn??'')&&<div className="cabezon-actions"><button type="button" onClick={()=>{const id=micHornId(build.horn??'')!,cloudPath=horns.find(h=>h.id===id)?.cloudPath;void deleteHorn(id).then(async()=>{if(cloudPath){const [{deleteCloudHorn},{supabase}]=await Promise.all([import('./horn/cloud'),import('../../auth/client')]);if(supabase)await deleteCloudHorn(supabase,id,cloudPath).catch(()=>undefined)}update({horn:'clasica'});setRevision(n=>n+1)})}}>BORRAR ESTE CLAXON</button></div>}
    {part==='color'&&<label className="kart-console-color">COLOR LIBRE<input type="color" value={build.color} aria-label={`Color libre P${player+1}`} onChange={e=>update({color:e.target.value})}/></label>}
    <div className="kart-console-stats" aria-label="Características del kart"><span>PUNTA<b>{Math.round(stats.speed*.46)} <small>KM/H</small></b></span><span>AGARRE<b>{Math.round(stats.grip*100)}<small>%</small></b></span><span>RESISTENCIA<b>{Math.round(stats.durability*100)}<small>%</small></b></span></div>
    <details className="kart-console-details"><summary>VER TODAS LAS ESTADÍSTICAS</summary><p>Salida {Math.round(stats.acceleration/1.6*100)}% · Derrape {Math.round(stats.drift*100)}% · Neumáticos {Math.round(stats.tireDurability*100)}%</p><small>Chasis y ruedas cambian la conducción. Pintura y piloto son cosméticos. El cabezón también.</small></details>
    </>}
  </div>
}
