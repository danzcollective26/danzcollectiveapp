import SelectionReel from '../SelectionReel'
import { CUPS, UPGRADES, nextEvent, upgradeCost, type Career, type CareerOutcome, type UpgradeId } from './career'
import { TRACKS } from './engine'

export type CareerAction = { type:'cup'; cup:number } | { type:'buy'; id:UpgradeId } | { type:'quit' }

/** Career hub on the CORRER page: cup, standings, FICHAS and the workshop. */
export default function KartCareer({career,onAction}:{career:Career;onAction:(action:CareerAction)=>void}){
  const event=nextEvent(career),cup=CUPS[event.cup],track=TRACKS[event.track]
  const names=['TÚ','CREW 1','CREW 2','CREW 3'],table=event.points.map((points,id)=>({id,points})).sort((a,b)=>b.points-a.points||a.id-b.id)
  return <div className="kart-career">
    {career.active?<div className="kart-career-cup" aria-label="Copa en juego">
      <small>{cup.name} · CARRERA {event.event+1}/{event.total}</small>
      <strong>{track.name}{event.reverse?' · INVERSO':''}</strong>
      <ol className="kart-career-table" aria-label="Clasificación de la copa">{table.map(row=><li key={row.id} className={row.id===0?'is-you':''}><span>{names[row.id]}</span><b>{row.points} PT</b></li>)}</ol>
      <button type="button" className="kart-career-quit" onClick={()=>onAction({type:'quit'})}>ABANDONAR COPA</button>
    </div>:<SelectionReel compact label="Copa" choices={CUPS.map((c,i)=>i<=career.unlocked?{id:c.id,name:c.name,note:`${c.note} Premio: ${c.reward}.`,badge:career.won.includes(c.id)?'GANADA':career.podiums.includes(c.id)?'PODIO':`${c.events.length} CARRERAS`}:{id:c.id,name:c.name,note:`Sube al podio en ${CUPS[i-1].name} para abrirla.`,badge:'BLOQUEADA'})} value={cup.id} onChange={id=>{const i=CUPS.findIndex(c=>c.id===id);if(i<=career.unlocked)onAction({type:'cup',cup:i})}}/>}
    <div className="kart-career-shop" aria-label="Taller">
      <p className="kart-career-fichas">TALLER <b>{career.fichas} FICHAS</b></p>
      {UPGRADES.map(u=>{const cost=upgradeCost(career,u.id),level=career.tune[u.id];return <div key={u.id} className="kart-career-upgrade">
        <span><b>{u.name}</b><i aria-label={`Nivel ${level} de 4`}>{[0,1,2,3].map(n=><em key={n} className={n<level?'on':''}/>)}</i><small>{u.note}</small></span>
        <button type="button" disabled={cost===null||cost>career.fichas} onClick={()=>onAction({type:'buy',id:u.id})} aria-label={cost===null?`${u.name} al máximo`:`Mejorar ${u.name} por ${cost} fichas`}>{cost===null?'MÁX':`${cost}`}</button>
      </div>})}
      <small>Las fichas solo existen en el Arcade: sin DANZPOINTS ni premios reales. Las mejoras solo cuentan en el modo carrera.</small>
    </div>
  </div>
}
export function CareerResult({outcome}:{outcome:CareerOutcome}){
  return <div className="kart-career-result" role="status">
    <p><b>{outcome.place}º</b> · +{outcome.fichas} FICHAS</p>
    {outcome.done&&<p>{outcome.champion?'¡CAMPEÓN DE COPA!':`${outcome.standing}º EN LA COPA`}{outcome.reward&&<> · Premio: <b>{outcome.reward}</b></>}</p>}
    {outcome.unlockedCup&&<p>Se abre la <b>{outcome.unlockedCup}</b>.</p>}
    {outcome.done&&!outcome.champion&&outcome.standing!>3&&<p>Pasa por el taller y vuelve a intentarlo.</p>}
  </div>
}
