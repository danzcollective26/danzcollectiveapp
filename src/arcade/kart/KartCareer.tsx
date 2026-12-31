import SelectionReel from '../SelectionReel'
import { weekMissions, readMissions } from './missions'
import { CUPS, priceOf, UPGRADES, nextEvent, upgradeCost, type Career, type CareerOutcome, type UpgradeId } from './career'
import { TRACKS, RIVALS } from './engine'
import { readProgress, shopItems } from './unlocks'
import { achievements } from './achievements'

export type CareerAction = { type:'cup'; cup:number } | { type:'buy'; id:UpgradeId } | { type:'cosmetic'; key:string } | { type:'quit' }

/** Career hub on the CORRER page: cup, standings, FICHAS and the workshop. */
export default function KartCareer({career,onAction}:{career:Career;onAction:(action:CareerAction)=>void}){
  const event=nextEvent(career),cup=CUPS[event.cup],track=TRACKS[event.track]
  const progress=readProgress(),shop=shopItems(progress,career.bought),goals=achievements(career,progress),done=goals.filter(g=>g.done).length
  const names=['TÚ',...RIVALS.map(r=>r.name)],table=event.points.map((points,id)=>({id,points})).sort((a,b)=>b.points-a.points||a.id-b.id)
  return <div className="kart-career">
    {career.active?<div className="kart-career-cup" aria-label="Copa en juego">
      <small>{cup.name} · CARRERA {event.event+1}/{event.total}</small>
      <strong>{track.name}{event.reverse?' · INVERSO':''}</strong>
      <ol className="kart-career-table" aria-label="Clasificación de la copa">{table.map(row=><li key={row.id} className={row.id===0?'is-you':''}><span>{names[row.id]}</span><b>{row.points} PT</b></li>)}</ol>
      <button type="button" className="kart-career-quit" onClick={()=>onAction({type:'quit'})}>ABANDONAR COPA</button>
    </div>:<SelectionReel label="Copa" choices={CUPS.map((c,i)=>i<=career.unlocked?{id:c.id,name:c.name,note:`${c.note} Premio: ${c.reward}.`,badge:career.stars[c.id]?'★'.repeat(career.stars[c.id])+'☆'.repeat(3-career.stars[c.id]):`${c.events.length} CARRERAS`}:{id:c.id,name:c.name,note:`Queda 2.º o mejor en ${CUPS[i-1].name} para abrirla.`,badge:'BLOQUEADA'})} value={cup.id} onChange={id=>{const i=CUPS.findIndex(c=>c.id===id);if(i<=career.unlocked)onAction({type:'cup',cup:i})}}/>}
    <div className="kart-career-shop" aria-label="Taller">
      <p className="kart-career-fichas">TALLER <b>{career.fichas} FICHAS</b></p>
      {UPGRADES.map(u=>{const cost=upgradeCost(career,u.id),level=career.tune[u.id];return <div key={u.id} className="kart-career-upgrade">
        <span><b>{u.name}</b><i aria-label={`Nivel ${level} de 4`}>{[0,1,2,3].map(n=><em key={n} className={n<level?'on':''}/>)}</i><small>{u.note}</small></span>
        <button type="button" disabled={cost===null||cost>career.fichas} onClick={()=>onAction({type:'buy',id:u.id})} aria-label={cost===null?`${u.name} al máximo`:`Mejorar ${u.name} por ${cost} fichas`}>{cost===null?'MÁX':`${cost}`}</button>
      </div>})}
      {(()=>{const ms=weekMissions(),st=readMissions();return <details className="kart-career-store" open><summary>MISIONES DE LA SEMANA · {st.paid.length}/3</summary><ul className="kart-achievements">{ms.map(m=><li key={m.id} className={st.paid.includes(m.id)?'is-done':''}><b>{st.paid.includes(m.id)?'✓ ':''}{m.name}</b><small>{Math.min(m.goal,st.progress[m.id]??0)}/{m.goal} · paga {m.pay} fichas · cambian el lunes</small></li>)}</ul></details>})()}
      {shop.length>0&&<details className="kart-career-store"><summary>TIENDA · DE 300 A 900 FICHAS</summary><p>Llévate ya lo que aún no has ganado corriendo. Los trofeos de copa no se venden.</p>{shop.map(item=><div key={item.key} className="kart-career-upgrade"><span><b>{item.name}</b><small>{item.how}</small></span><button type="button" disabled={career.fichas<priceOf(item.key)} onClick={()=>onAction({type:'cosmetic',key:item.key})} aria-label={`Comprar ${item.name} por ${priceOf(item.key)} fichas`}>{priceOf(item.key)}</button></div>)}</details>}
      <details className="kart-career-store"><summary>LOGROS · {done}/{goals.length}</summary><ul className="kart-achievements">{goals.map(g=><li key={g.id} className={g.done?'is-done':''}><b>{g.done?'✓ ':''}{g.name}</b><small>{g.how}</small></li>)}</ul></details>
      <small>Las fichas solo existen en el Arcade: sin DANZPOINTS ni premios reales. Las mejoras solo cuentan en COPAS.</small>
    </div>
  </div>
}
export function CareerResult({outcome}:{outcome:CareerOutcome}){
  return <div className="kart-career-result" role="status">
    <p><b>{outcome.place}.º</b> · +{outcome.fichas} FICHAS</p>
    {outcome.done&&<p>{outcome.champion?'¡COPA GANADA!':`${outcome.standing}.º EN LA COPA`}{outcome.reward&&<> · Premio: <b>{outcome.reward}</b></>}</p>}
    {outcome.unlockedCup&&<p>Se abre la <b>{outcome.unlockedCup}</b>.</p>}
    {outcome.done&&!outcome.champion&&!outcome.unlockedCup&&outcome.standing!>2&&<p>Para abrir la siguiente copa hay que quedar 1.º o 2.º. Pasa por el taller y vuelve a intentarlo.</p>}
  </div>
}
