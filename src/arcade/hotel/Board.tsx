import { useState, type CSSProperties } from 'react'
import { calmTimes, canNight, canTour, cityOf, decorFits, hypeTimes, orderDone, orderShare, orderText, nightNeed, nightPrize, payTimes, prizeCount, prizeReady, prizeReward, short, type Local } from './engine.ts'
import { CITIES, DECOR, DISC_BONUS, DISCS, NIGHT_BONUS, NIGHTS, PRIZES, TOUR_BONUS, type DecorId, type Disc, type NightId } from './more.ts'
import { COUNT } from './local.ts'

/** The board of the place: orders, records, scenery, prizes and the tour. */
export type Tab = 'orders' | 'nights' | 'discs' | 'decor' | 'prizes' | 'tour'
const TABS: { id: Tab; name: string }[] = [{ id: 'orders', name: 'Encargos' }, { id: 'nights', name: 'Noches' }, { id: 'discs', name: 'Discos' }, { id: 'decor', name: 'Decorar' }, { id: 'prizes', name: 'Premios' }, { id: 'tour', name: 'Gira' }]
export const Coin = () => <i className="ed-coin" aria-hidden="true" />
const percent = (n: number) => `${Math.round((n - 1) * 100)} %`

/** Sleeves drawn with a few shapes, like a two-ink print. */
export function Sleeve({ disc, owned = true }: { disc: Disc; owned?: boolean }) {
  const i = disc.ink, n = DISCS.indexOf(disc)
  return <svg className="lo-sleeve" viewBox="0 0 60 60" aria-hidden="true"><rect width="60" height="60" fill={owned ? disc.back : '#242428'} />{owned ? <g fill={i} stroke={i} transform={`rotate(${(n * 37) % 4 * 90} 30 30)`}>
    {disc.art === 0 && [22, 17, 12, 7, 2].map((r, k) => <circle key={r} cx="30" cy="30" r={r} fill={k === 4 ? i : 'none'} strokeWidth="2.4" />)}
    {disc.art === 1 && Array.from({ length: 6 }, (_, k) => <circle key={k} cx={30 + Math.cos(k * Math.PI / 3) * 14} cy={30 + Math.sin(k * Math.PI / 3) * 14} r="7" fill="none" strokeWidth="3" />)}
    {disc.art === 2 && Array.from({ length: 9 }, (_, k) => { const h = 8 + Math.abs(Math.sin(k * 1.7 + n)) * 38; return <rect key={k} x={6 + k * 5.6} y={30 - h / 2} width="3.2" height={h} stroke="none" /> })}
    {disc.art === 3 && Array.from({ length: 49 }, (_, k) => <circle key={k} cx={9 + k % 7 * 7} cy={9 + Math.floor(k / 7) * 7} r={0.6 + (k % 7) * 0.45} stroke="none" />)}
    {disc.art === 4 && <><path d="M0 60 60 0V60z" stroke="none" /><circle cx="19" cy="19" r="9" stroke="none" /></>}
    {disc.art === 5 && [10, 20, 30, 40, 50].map(y => <path key={y} d={`M4 ${y}q7-9 13 0t13 0 13 0 13 0`} fill="none" strokeWidth="3" />)}
  </g> : <text x="30" y="40" textAnchor="middle" fontSize="28" fill="#6a6a70">?</text>}</svg>
}
type Props = { g: Local; tab: Tab; onTab: (t: Tab) => void; onOrder: (k: number) => void; onDecor: (id: DecorId) => void; onPrize: (k: number) => void; onTour: () => void; onNight: (id: NightId) => void; onMove: (id: DecorId) => void }
export function Board({ g, tab, onTab, onOrder, onDecor, onPrize, onTour, onNight, onMove }: Props) {
  const [sure, setSure] = useState(false), city = cityOf(g), next = CITIES[(g.city + 1) % CITIES.length], open = g.rooms.filter(r => r.level).length
  const hot: Record<Tab, boolean> = { orders: g.orders.some(o => orderShare(g, o) >= 1), nights: canNight(g) && NIGHTS.some(n => !g.wins[n.id]), discs: false, decor: DECOR.some(d => !g.decor.includes(d.id) && decorFits(g, d.id) && d.cost <= g.loops), prizes: PRIZES.some((_, k) => prizeReady(g, k)), tour: canTour(g) }
  return <>
    <h2>Tablón</h2>
    <div className="lo-tabs" role="tablist" aria-label="Tablón">{TABS.map(t => <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={hot[t.id] ? 'is-hot' : ''} onClick={() => { setSure(false); onTab(t.id) }}>{t.name}</button>)}</div>
    {tab === 'orders' && <>{g.orders.length === 0 && <p>Los encargos llegan cuando abras Moda y cojas ritmo.</p>}{g.orders.map((o, k) => { const share = orderShare(g, o); return <div key={k} className="lo-card"><div><h3>{orderText(o)}</h3><p><Coin /> {short(o.reward)}{o.disc && <b className="lo-plus">+ un disco</b>}</p><span className="lo-meter"><u style={{ transform: `scaleX(${share})` }} /></span></div><button type="button" className="ed-main" disabled={share < 1} onClick={() => onOrder(k)}>{share < 1 ? `${short(orderDone(g, o))}/${short(o.need)}` : 'Entregar'}</button></div> })}</>}
    {tab === 'nights' && <><p>{canNight(g) ? 'Tres minutos con sus propias reglas. Si no sale, no pierdes nada.' : g.night ? 'Ya hay una en marcha.' : `Hay que recoger el local: ${Math.ceil(g.nightIn / 60)} min hasta la siguiente.`}</p>{NIGHTS.map(n => { const won = g.wins[n.id]; return <div key={n.id} className="lo-card"><div><h3>{n.name} {won > 0 && <em>superada {won === 1 ? 'una vez' : `${won} veces`}</em>}</h3><p>{n.line}</p><small>Reto: {nightNeed(g, n.id)} {n.count}. Premio: <Coin /> {short(nightPrize(g, n.id))}. {won ? 'Trofeo ya en la entrada' : `Trofeo: ${n.trophy.charAt(0).toLowerCase()}${n.trophy.slice(1)}, y todo paga un ${NIGHT_BONUS * 100} % más`}</small></div><button type="button" className="ed-main" disabled={!canNight(g)} onClick={() => onNight(n.id)} aria-label={`Empezar ${n.name}`}>Empezar</button></div> })}</>}
    {tab === 'discs' && <><p>{g.discs.length} de {DISCS.length}. Cada disco sube todo un {DISC_BONUS * 100} %. Salen de los encargos y de los paquetes de Luismi.</p><ul className="lo-discs">{DISCS.map(d => { const mine = g.discs.includes(d.id); return <li key={d.id}><Sleeve disc={d} owned={mine} /><b>{mine ? d.title : 'Por encontrar'}</b>{mine && <span>{d.by}</span>}</li> })}</ul></>}
    {tab === 'decor' && DECOR.map(d => { const mine = g.decor.includes(d.id), fits = decorFits(g, d.id); return <div key={d.id} className="lo-card"><div><h3>{d.name}</h3><p>{fits || mine ? d.line : 'Abre más salas para tener sitio'}</p></div>{mine ? <button type="button" className="lo-chip" onClick={() => onMove(d.id)} aria-label={`Mover ${d.name}`}>Mover</button> : <button type="button" className="ed-main" disabled={!fits || d.cost > g.loops} onClick={() => onDecor(d.id)} aria-label={`Comprar ${d.name} por ${short(d.cost)}`}><Coin />{short(d.cost)}</button>}</div> })}
    {tab === 'prizes' && [...PRIZES.keys()].sort((a, b) => Number(g.prizes.includes(PRIZES[a].id)) - Number(g.prizes.includes(PRIZES[b].id)) || Number(prizeReady(g, b)) - Number(prizeReady(g, a)) || a - b).map(k => { const p = PRIZES[k], n = Math.min(p.need, prizeCount(g, k)), got = g.prizes.includes(p.id); return <div key={p.id} className={`lo-card${got ? ' is-got' : ''}`}><div><h3>{p.name}</h3><p>{p.line}</p>{!got && <span className="lo-meter"><u style={{ transform: `scaleX(${n / p.need})` }} /></span>}</div>{got ? <em className="lo-done">Hecho</em> : <button type="button" className="ed-main" disabled={!prizeReady(g, k)} onClick={() => onPrize(k)} aria-label={`Recoger ${p.name}`}>{prizeReady(g, k) ? <><Coin />{short(prizeReward(g, k))}</> : `${short(n)}/${short(p.need)}`}</button>}</div> })}
    {tab === 'tour' && <>
      <div className="lo-city" style={{ '--tone': city.paper } as CSSProperties}><span>Ahora estáis en</span><strong>{city.name}</strong><p>{city.rule}. Todo paga un {percent(payTimes(g))} más, la gente aguanta un {percent(calmTimes(g))} más y el DROP se llena un {percent(hypeTimes(g))} antes.</p></div>
      <p>Al irte a {next.name} se cierra este local y empiezas otro con un {TOUR_BONUS * 100} % más de paga. {next.line}. {next.rule}. Te llevas los discos, los premios, los trofeos, tu ropa y la pintura; las salas, el equipo y la decoración se quedan.</p>
      {canTour(g) ? sure ? <div className="lo-two"><button type="button" className="ed-main" onClick={onTour}>Sí, cargar la furgoneta</button><button type="button" className="ed-link" onClick={() => setSure(false)}>Todavía no</button></div> : <button type="button" className="ed-main is-wide" onClick={() => setSure(true)}>Irse a {next.name}</button> : <button type="button" className="ed-main is-wide" disabled>Abre las {COUNT} salas ({open}/{COUNT})</button>}
    </>}
  </>
}
