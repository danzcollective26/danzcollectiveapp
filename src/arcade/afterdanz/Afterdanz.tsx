import { useEffect, useRef, useState, type CSSProperties } from 'react'
import ArcadeLobby from '../ArcadeLobby'
import { CARDS, FACTIONS, LEADERS, RARITY_NAME, type CardDef, type Faction } from './cards.ts'
import { apply, attackTargets, bloomSlots, canDrop, canPlay, cardOf, dropAt, ecoMax, life, MUDO_ROUNDS, needsTarget, playCost, power, sameTarget, createGame, type Action, type GameEvent, type Mode, type Side, type State, type Target, type Unit } from './engine.ts'
import { aiTurn, type Level } from './ai.ts'
import './afterdanz.css'

const ME: Side = 0, AI: Side = 1
const SETUP_KEY = 'danz-afterdanz-setup-v1'
type Setup = { faction: Faction; mode: Mode; level: Level }
function readSetup(): Setup {
  try {
    const raw = JSON.parse(localStorage.getItem(SETUP_KEY) ?? '{}') as Partial<Setup>
    return { faction: raw.faction === 'flor' ? 'flor' : 'graves', mode: raw.mode === 'batalla' ? 'batalla' : 'escaramuza', level: raw.level === 'dificil' ? 'dificil' : 'normal' }
  } catch { return { faction: 'graves', mode: 'escaramuza', level: 'normal' } }
}
const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

type Selection = null | { kind: 'hand'; index: number; aiming?: boolean } | { kind: 'unit'; slot: number } | { kind: 'inspect'; card: string; unit?: Unit }

// Iconos de carta (arte provisional): un símbolo por carta, dibujado a mano en SVG.
const ICON: Record<string, string> = {
  speaker: 'M6 2h12v20H6zM12 7.5a1.5 1.5 0 1 0 0 .01M12 11a4 4 0 1 0 0 8a4 4 0 1 0 0-8m0 2.5a1.5 1.5 0 1 1 0 3a1.5 1.5 0 1 1 0-3',
  fist: 'M7 10V6a1.5 1.5 0 0 1 3 0v3V5a1.5 1.5 0 0 1 3 0v4V6a1.5 1.5 0 0 1 3 0v4a1.5 1.5 0 0 1 3 0v4c0 4-3 7-7 7h-1c-3 0-5-2-5-5v-3a1.5 1.5 0 0 1 1-1.4',
  drum: 'M4 8c0-2 3.6-3 8-3s8 1 8 3v8c0 2-3.6 3-8 3s-8-1-8-3zM4 8c0 2 3.6 3 8 3s8-1 8-3M9 4 6 1M15 4l3-3',
  hammer: 'M3 7l6-5 4 4-2 2 9 9-3 3-9-9-2 2z',
  wall: 'M2 5h20v14H2zM2 12h20M8 5v7M16 5v7M5 12v7M12 12v7M19 12v7',
  wave: 'M2 12c2-6 4-6 6 0s4 6 6 0 4-6 6 0M2 18c2-4 4-4 6 0s4 4 6 0 4-4 6 0M2 6c2-4 4-4 6 0s4 4 6 0 4-4 6 0',
  bolt: 'M13 2 4 14h7l-1 8 9-12h-7z',
  crowd: 'M7 8a2.5 2.5 0 1 0 0-.01M17 8a2.5 2.5 0 1 0 0-.01M12 6a2.5 2.5 0 1 0 0-.01M2 20c0-4 2-7 5-7s5 3 5 7M12 20c0-4 2-7 5-7s5 3 5 7M7 20c0-5 2-9 5-9s5 4 5 9',
  vinyl: 'M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20m0 7a3 3 0 1 1 0 6a3 3 0 1 1 0-6m0 2.2a.8.8 0 1 0 0 1.6',
  seed: 'M12 3c5 4 6 9 3 13s-6 4-6 4-3 0-6-4 0-9 6-13zM12 8v10',
  sprout: 'M12 22V11M12 13C12 7 7 5 3 6c0 5 4 8 9 7M12 11c0-5 4-8 9-8 0 6-4 9-9 8',
  flower: 'M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6M12 2c2 2 2 5 0 7-2-2-2-5 0-7M12 22c-2-2-2-5 0-7 2 2 2 5 0 7M2 12c2-2 5-2 7 0-2 2-5 2-7 0M22 12c-2 2-5 2-7 0 2-2 5-2 7 0',
  leaf: 'M4 20C4 9 10 4 21 3c-1 11-6 17-17 17zM4 20 14 10',
  vine: 'M6 22c0-6 12-6 12-12S6 4 6 2M9 7c2 0 3-1 3-3M15 15c-2 0-3 1-3 3M10 14c-2-1-4 0-4 2',
  spore: 'M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8M4 5a1.5 1.5 0 1 0 0 .01M19 4a1.5 1.5 0 1 0 0 .01M20 18a1.5 1.5 0 1 0 0 .01M5 19a1.5 1.5 0 1 0 0 .01M12 2v3M12 19v3M2 12h3M19 12h3',
  bee: 'M12 7a5 4 0 1 0 0 10a5 4 0 1 0 0-10M8 9 4 5M16 9l4-4M10 8v8M14 8v8',
  shield: 'M12 2 4 5v6c0 6 4 9 8 11 4-2 8-5 8-11V5z',
  drop: 'M12 2C8 8 5 11 5 15a7 7 0 0 0 14 0c0-4-3-7-7-13z',
  rain: 'M6 14a4 4 0 0 1 1-8 6 6 0 0 1 11 2 3 3 0 0 1 0 6zM8 17l-1 3M12 17l-1 3M16 17l-1 3',
}
const CARD_ICON: Record<string, string> = {
  'chaval-pogo': 'crowd', 'pinchadiscos-foso': 'vinyl', perforadora: 'bolt', tamborilera: 'drum', 'bajista-errante': 'wave', martilladora: 'hammer', 'muro-altavoces': 'wall',
  kikazo: 'fist', 'subgrave-gigante': 'speaker', tamborra: 'drum', feedback: 'bolt', 'tambor-guerra': 'drum', 'mosh-pit': 'crowd', 'ola-expansiva': 'wave', 'pared-graves': 'speaker',
  'semilla-bajo': 'seed', 'brote-ritmico': 'sprout', 'flor-drop': 'flower', jardinera: 'leaf', 'espora-errante': 'spore', polinizador: 'bee', petalo: 'flower', enredadera: 'vine',
  'yedra-disco': 'vinyl', 'guardian-invernadero': 'shield', fotosintesis: 'leaf', 'lluvia-polen': 'rain', raices: 'vine', semillero: 'seed', 'esporas-venenosas': 'spore',
}

/** Arte de carta provisional: escena de facción + símbolo de la carta. */
function CardArt({ card }: { card: CardDef }) {
  const f = FACTIONS[card.faction]
  const seed = [...card.id].reduce((a, ch) => a + ch.charCodeAt(0), 0)
  const icon = ICON[CARD_ICON[card.id] ?? (card.faction === 'graves' ? 'speaker' : 'flower')]
  return <svg className="aw-art-svg" viewBox="0 0 100 80" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <radialGradient id={`g-${card.id}`} cx="50%" cy="45%" r="70%"><stop offset="0" stopColor={f.color} stopOpacity=".6"/><stop offset=".55" stopColor={f.dark}/><stop offset="1" stopColor="#07050a"/></radialGradient>
      <filter id={`b-${card.id}`}><feGaussianBlur stdDeviation="2.2"/></filter>
    </defs>
    <rect width="100" height="80" fill={`url(#g-${card.id})`}/>
    {card.faction === 'graves'
      ? [12, 20, 28, 36, 44].map((r, i) => <circle key={r} cx="50" cy="40" r={r} fill="none" stroke={f.color} strokeOpacity={0.42 - i * 0.07} strokeWidth={i === 0 ? 2.5 : 1.2}/>)
      : [0, 45, 90, 135].map((a, i) => <ellipse key={a} cx="50" cy="40" rx="9" ry="32" transform={`rotate(${a + (seed % 30)} 50 40)`} fill={i % 2 ? '#ff3fa4' : f.color} fillOpacity=".16" stroke={f.color} strokeOpacity=".4"/>)}
    <path d="M0 80 L0 66 L8 62 L14 68 L22 58 L30 64 L38 60 L46 70 L56 61 L64 66 L72 57 L80 65 L90 60 L100 67 L100 80Z" fill="#06040a" opacity=".85"/>
    <g transform="translate(32 22) scale(1.5)" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={icon} stroke={card.hero ? '#ffd36b' : f.color} strokeWidth="2.6" filter={`url(#b-${card.id})`} opacity=".9"/>
      <path d={icon} stroke="#fff" strokeWidth="1.5"/>
    </g>
  </svg>
}

function MiniCard({ id, s, side, onClick, selected, playable }: { id: string; s: State; side: Side; onClick?: () => void; selected?: boolean; playable?: boolean }) {
  const c = cardOf(id), f = FACTIONS[c.faction]
  const cost = playCost(s, side, id)
  return <button type="button" className={`aw-card aw-r-${c.rarity}${c.hero ? ' is-hero' : ''}${selected ? ' is-selected' : ''}${playable ? ' is-playable' : ''}`} style={{ '--fc': f.color, '--fd': f.dark } as CSSProperties} onClick={onClick} aria-label={`${c.name}, coste ${cost}${c.type === 'superviviente' ? `, ${c.attack} de fuerza y ${c.health} de aguante` : ', táctica'}. ${c.text}`}>
    <span className="aw-card-cost">{cost}</span>
    <span className="aw-card-art"><CardArt card={c}/></span>
    <span className="aw-card-name">{c.name}</span>
    {c.type === 'superviviente' ? <span className="aw-card-stats"><b>{c.attack}</b><b>{c.health}</b></span> : <span className="aw-card-kind">TÁCTICA</span>}
  </button>
}

function BigCard({ id, unit }: { id: string; unit?: Unit }) {
  const c = cardOf(id), f = FACTIONS[c.faction]
  return <div className={`aw-big aw-r-${c.rarity}${c.hero ? ' is-hero' : ''}`} style={{ '--fc': f.color, '--fd': f.dark } as CSSProperties}>
    <div className="aw-big-top"><span className="aw-big-cost">{c.cost}</span><div><h3>{c.name}</h3><p>{c.type === 'superviviente' ? (c.hero ? 'Héroe' : 'Superviviente') : 'Táctica'} · {f.name}</p></div></div>
    <div className="aw-big-art"><CardArt card={c}/></div>
    <p className="aw-big-text">{c.text || 'Sin habilidad: solo pega fuerte.'}</p>
    {c.flavor && <p className="aw-big-flavor">«{c.flavor.replace(/^«|»$/g, '')}»</p>}
    <div className="aw-big-foot"><span>{RARITY_NAME[c.rarity]} · LUF</span>{c.type === 'superviviente' && <span className="aw-big-stats"><b>{unit ? power(unit) : c.attack}</b> / <b>{unit ? life(unit) : c.health}</b></span>}</div>
  </div>
}

function UnitSlot({ unit, side, s, state, onClick }: { unit: Unit | null; side: Side; slot: number; s: State; state: 'none' | 'target' | 'ready' | 'selected' | 'hit'; onClick: () => void }) {
  if (!unit) return <button type="button" className={`aw-slot is-empty${state === 'target' ? ' is-target' : ''}`} onClick={onClick} aria-label="Hueco libre" disabled={state !== 'target'}/>
  const c = cardOf(unit.card), f = FACTIONS[c.faction], k = c.keywords ?? []
  const hurt = unit.damage > 0, buffed = unit.tempAttack > 0 || unit.attack > (c.attack ?? 0)
  return <button type="button" className={`aw-slot aw-r-${c.rarity}${c.hero ? ' is-hero' : ''} is-${state}${unit.frozen ? ' is-frozen' : ''}${unit.summonedThisTurn && !unit.canAttack ? ' is-new' : ''}`} style={{ '--fc': f.color, '--fd': f.dark } as CSSProperties} onClick={onClick}
    aria-label={`${c.name}: ${power(unit)} de fuerza, ${life(unit)} de aguante${k.length ? `, ${k.join(', ')}` : ''}${side === s.turn && unit.canAttack ? ', puede atacar' : ''}`}>
    <span className="aw-slot-art"><CardArt card={c}/></span>
    <span className="aw-slot-name">{c.name}</span>
    {k.includes('guardia') && <span className="aw-slot-guard" aria-hidden="true">⛨</span>}
    <span className={`aw-slot-atk${buffed ? ' is-up' : ''}`}>{power(unit)}</span>
    <span className={`aw-slot-hp${hurt ? ' is-hurt' : ''}`}>{life(unit)}</span>
  </button>
}

function LeaderBar({ s, side, mine, targetable, onTarget, flash, onDrop }: { s: State; side: Side; mine: boolean; targetable: boolean; onTarget: () => void; flash: boolean; onDrop?: () => void }) {
  const p = s.players[side], L = LEADERS[p.faction], f = FACTIONS[p.faction]
  const at = dropAt(s), ready = canDrop(s, side)
  return <div className={`aw-leader${mine ? ' is-mine' : ' is-rival'}${targetable ? ' is-target' : ''}${flash ? ' is-hit' : ''}`} style={{ '--fc': f.color, '--fd': f.dark } as CSSProperties}>
    <button type="button" className="aw-leader-face" onClick={onTarget} disabled={!targetable} aria-label={`${L.name}, refugio con ${p.refuge} de aguante${targetable ? '. Toca para atacar el refugio' : ''}`}>
      <img src={L.art} alt="" width="120" height="160"/>
      <span className="aw-leader-hp">{p.refuge}</span>
    </button>
    <div className="aw-leader-info">
      <strong>{L.name}</strong>
      <div className="aw-ritmo" aria-label={`Ritmo ${p.ritmo} de ${at}`}>{Array.from({ length: at }, (_, i) => <i key={i} className={i < p.ritmo ? 'on' : ''}/>)}</div>
      <small>{mine ? <>Eco <b>{p.eco}</b>/{ecoMax(p)} · vinilos {p.vinyls} · mazo {p.deck.length}</> : <>Mano {p.hand.length} · Eco {ecoMax(p)} · mazo {p.deck.length}{p.dropUsed ? ' · Drop usado' : ''}</>}</small>
    </div>
    {mine && <button type="button" className={`aw-drop-btn${ready ? ' is-ready' : ''}`} disabled={!ready} onClick={onDrop} aria-label={ready ? `Lanzar el Drop: ${L.dropName}` : `Drop: ${L.dropName}. Ritmo ${p.ritmo} de ${at}${p.dropUsed ? ', ya usado' : ''}`}>
      <span>DROP</span><small>{p.dropUsed ? 'USADO' : ready ? L.dropName : `${p.ritmo}/${at}`}</small>
    </button>}
  </div>
}

export default function Afterdanz({ onBack }: { onBack: () => void }) {
  const [setup, setSetup] = useState<Setup>(readSetup)
  const [game, setGame] = useState<State | null>(null)
  const [sel, setSel] = useState<Selection>(null)
  const [busy, setBusy] = useState(false)
  const [banner, setBanner] = useState<null | { side: Side; name: string; art: string }>(null)
  const [hits, setHits] = useState<string[]>([])
  const [toast, setToast] = useState('')
  const timers = useRef<number[]>([])
  const hidden = useRef(false)

  useEffect(() => { try { localStorage.setItem(SETUP_KEY, JSON.stringify(setup)) } catch { /* Opcional. */ } }, [setup])
  useEffect(() => {
    const vis = () => { hidden.current = document.hidden }
    document.addEventListener('visibilitychange', vis)
    return () => { document.removeEventListener('visibilitychange', vis); timers.current.forEach(t => window.clearTimeout(t)) }
  }, [])
  const later = (fn: () => void, ms: number) => { const id = window.setTimeout(function run() { if (hidden.current) { timers.current.push(window.setTimeout(run, 400)); return } fn() }, ms); timers.current.push(id) }

  const showEvents = (state: State) => {
    const events: GameEvent[] = state.events
    const keys: string[] = []
    for (const e of events) {
      if (e.kind === 'refuge') keys.push(`refuge-${e.side}`)
      if (e.kind === 'attack' && e.to.kind === 'unit') keys.push(`unit-${e.to.side}-${e.to.slot}`)
      if (e.kind === 'destroy') keys.push(`unit-${e.side}-${e.slot}`)
      if (e.kind === 'drop') { const L = LEADERS[state.players[e.side].faction]; setBanner({ side: e.side, name: e.name, art: L.art }); later(() => setBanner(null), reduced() ? 700 : 1500) }
      if (e.kind === 'mudo') setToast(e.text)
      if (e.kind === 'pinchar' && e.side === AI) setToast('El rival pincha un vinilo')
      if (e.kind === 'play' && e.side === AI) setToast(`El rival juega ${cardOf(e.card).name}`)
    }
    if (keys.length) { setHits(keys); later(() => setHits([]), 450) }
    try { if (keys.length && navigator.vibrate) navigator.vibrate(18) } catch { /* Opcional. */ }
  }

  const start = () => {
    const rival: Faction = setup.faction === 'graves' ? 'flor' : 'graves'
    const s = createGame([setup.faction, rival], setup.mode)
    setGame(s); setSel(null); setBusy(false); setToast('Tu turno. Toca una carta para jugarla o pincharla.')
  }

  const act = (a: Action) => {
    if (!game || busy) return
    const next = apply(game, a)
    if (next === game) return
    setSel(null)
    setGame(next)
    showEvents(next)
    if (next.winner === null && next.turn === AI) runAi(next)
  }

  const runAi = (s: State) => {
    setBusy(true)
    const steps = aiTurn(s, setup.level)
    const gap = reduced() ? 350 : 750
    steps.forEach((step, i) => later(() => {
      setGame(step); showEvents(step)
      if (i === steps.length - 1) { setBusy(false); if (step.winner === null) setToast('Tu turno.') }
    }, 500 + i * gap))
  }

  const L = LEADERS[setup.faction]
  if (!game) {
    const modes = (['graves', 'flor'] as Faction[]).map(f => ({ id: f, name: FACTIONS[f].name.toUpperCase(), note: `Líder: ${LEADERS[f].name}. ${f === 'graves' ? 'Fuerza bruta y ataques rápidos.' : 'Crecer, florecer y curar.'}`, image: LEADERS[f].art, badge: f === 'graves' ? 'AGRESIVO' : 'RESISTENTE' }))
    return <ArcadeLobby title="AFTERDANZ" eyebrow="PROTOTIPO · JUEGO DE CARTAS" art={L.art} accent={FACTIONS[setup.faction].color} modesLabel="Tu facción" modes={modes} mode={setup.faction} onMode={id => setSetup(v => ({ ...v, faction: id as Faction }))}
      summary={`${FACTIONS[setup.faction].name} contra ${FACTIONS[setup.faction === 'graves' ? 'flor' : 'graves'].name} · ${setup.mode === 'batalla' ? 'Batalla, unos 10 min' : 'Escaramuza, unos 4 min'}`}
      onBack={onBack}
      action={{ label: 'EMPEZAR LA NOCHE', hint: 'Prototipo local contra la máquina · arte provisional', onClick: start }}
      settings={<div className="aw-lobby-settings">
        <fieldset><legend>Partida</legend>
          {(['escaramuza', 'batalla'] as Mode[]).map(m => <button key={m} type="button" aria-pressed={setup.mode === m} onClick={() => setSetup(v => ({ ...v, mode: m }))}><b>{m === 'escaramuza' ? 'ESCARAMUZA' : 'BATALLA'}</b><small>{m === 'escaramuza' ? 'Mazo de 25, refugio de 12, empiezas con 3 de Eco. Unos 4 minutos.' : 'Mazo de 40, refugio de 20, reglas completas. Unos 10 minutos.'}</small></button>)}
        </fieldset>
        <fieldset><legend>Rival</legend>
          {(['normal', 'dificil'] as Level[]).map(l => <button key={l} type="button" aria-pressed={setup.level === l} onClick={() => setSetup(v => ({ ...v, level: l }))}><b>{l === 'normal' ? 'NORMAL' : 'DIFÍCIL'}</b><small>{l === 'normal' ? 'A veces duda.' : 'Siempre elige la mejor jugada que ve.'}</small></button>)}
        </fieldset>
        <p className="aw-lobby-leader"><b>{L.name}.</b> {L.passive} <b>Drop · {L.dropName}:</b> {L.dropText}</p>
      </div>}
      help={<><h2>LA ÚLTIMA FIESTA ROMPIÓ EL MUNDO.</h2>
        <p>Defiende tu <b>refugio</b>. Gana quien deje el refugio rival a cero.</p>
        <p><b>Eco:</b> sube 1 cada turno. Las cartas cuestan Eco (el número de arriba).</p>
        <p><b>Pinchar:</b> una vez por turno puedes convertir una carta de tu mano en vinilo. Ganas 1 de Eco ahora y en todos los turnos siguientes.</p>
        <p><b>Pista:</b> tus supervivientes atacan desde el turno siguiente. Toca uno y después su objetivo: un superviviente rival, su refugio o el Mudo. Si el rival tiene <b>Guardia</b> ⛨, hay que atacarla primero.</p>
        <p><b>Drop:</b> cada carta que juegas suma 1 de Ritmo y cada rival que destruyes, 2. Con el medidor lleno, lanza la habilidad definitiva de tu Líder.</p>
        <p><b>Marea del Silencio:</b> en las rondas {MUDO_ROUNDS.slice(0, 3).join(', ')} llega un Mudo que, al final de la ronda, ataca a quien tenga más supervivientes.</p>
        <p><b>Florecer:</b> las cartas de la Flor que florecen se juegan encima de su forma anterior y atacan al momento.</p></>}/>
  }

  const s = game
  const me = s.players[ME]
  const myTurn = s.turn === ME && !busy && s.winner === null
  const selCard = sel?.kind === 'hand' ? me.hand[sel.index] : null
  const need = selCard ? needsTarget(selCard) : null
  const bloom = selCard && cardOf(selCard).from ? bloomSlots(s, ME, selCard) : []
  const attackFrom = sel?.kind === 'unit' ? sel.slot : null
  const attackList = attackFrom !== null ? attackTargets(s, ME, attackFrom) : []
  const isAttackTarget = (t: Target) => attackList.some(x => sameTarget(x, t))
  const hasTarget = need === 'enemyUnit' ? s.players[AI].board.some(Boolean) : need === 'ally' ? me.board.some(Boolean) : bloom.length > 1
  const choosingTarget = sel?.kind === 'hand' && !!sel.aiming && hasTarget

  const tapUnit = (side: Side, slot: number) => {
    const u = s.players[side].board[slot]
    const t: Target = { kind: 'unit', side, slot }
    if (attackFrom !== null && isAttackTarget(t)) { act({ type: 'attack', slot: attackFrom, target: t }); return }
    if (choosingTarget && selCard) {
      if (need === 'enemyUnit' && side === AI && u) { act({ type: 'play', hand: (sel as { index: number }).index, target: t }); return }
      if (need === 'ally' && side === ME && u) { act({ type: 'play', hand: (sel as { index: number }).index, target: t }); return }
      if (!need && bloom.includes(slot) && side === ME) { act({ type: 'play', hand: (sel as { index: number }).index, slot }); return }
    }
    if (side === ME && u && myTurn && u.canAttack && attackTargets(s, ME, slot).length) { setSel(attackFrom === slot ? null : { kind: 'unit', slot }); return }
    if (u) setSel({ kind: 'inspect', card: u.card, unit: u })
  }
  const slotState = (side: Side, slot: number): 'none' | 'target' | 'ready' | 'selected' | 'hit' => {
    if (hits.includes(`unit-${side}-${slot}`)) return 'hit'
    const u = s.players[side].board[slot]
    if (attackFrom === slot && side === ME) return 'selected'
    if (attackFrom !== null && isAttackTarget({ kind: 'unit', side, slot })) return 'target'
    if (choosingTarget && u && ((need === 'enemyUnit' && side === AI) || (need === 'ally' && side === ME))) return 'target'
    if (choosingTarget && !need && side === ME && bloom.includes(slot)) return 'target'
    if (side === ME && u && myTurn && u.canAttack && attackTargets(s, ME, slot).length) return 'ready'
    return 'none'
  }
  const playSelected = () => {
    if (sel?.kind !== 'hand' || !selCard) return
    if (hasTarget) { setSel({ ...sel, aiming: true }); return }
    act({ type: 'play', hand: sel.index })
  }
  const nextMudo = MUDO_ROUNDS.find(r => r > s.round || (r === s.round && !s.mudo))
  const rivalHit = hits.includes(`refuge-${AI}`), myHit = hits.includes(`refuge-${ME}`)
  const youWon = s.winner === ME

  return <section className={`aw-game${s.turn === AI ? ' is-rival-turn' : ''}`} aria-label="Afterdanz, partida">
    <header className="aw-hud">
      <button type="button" className="aw-back" onClick={() => { timers.current.forEach(t => window.clearTimeout(t)); setGame(null); setBusy(false) }} aria-label="Salir al menú de Afterdanz">‹</button>
      <span className="aw-round">RONDA {s.round}{nextMudo ? ` · Mudo en ronda ${nextMudo}` : ''}</span>
      <span className={`aw-turn${s.turn === ME ? ' is-mine' : ''}`}>{s.winner !== null ? 'FIN' : s.turn === ME ? 'TU TURNO' : 'TURNO RIVAL'}</span>
    </header>

    <LeaderBar s={s} side={AI} mine={false} targetable={attackFrom !== null && isAttackTarget({ kind: 'refuge', side: AI })} onTarget={() => attackFrom !== null && act({ type: 'attack', slot: attackFrom, target: { kind: 'refuge', side: AI } })} flash={rivalHit}/>

    <div className="aw-board is-rival" aria-label="Pista rival">{s.players[AI].board.map((u, i) => <UnitSlot key={i} unit={u} side={AI} slot={i} s={s} state={slotState(AI, i)} onClick={() => tapUnit(AI, i)}/>)}</div>

    <div className="aw-middle">
      {s.mudo ? <button type="button" className={`aw-mudo${attackFrom !== null && isAttackTarget({ kind: 'mudo' }) ? ' is-target' : ''}`} onClick={() => attackFrom !== null && isAttackTarget({ kind: 'mudo' }) && act({ type: 'attack', slot: attackFrom, target: { kind: 'mudo' } })} aria-label={`Mudo: ${s.mudo.attack} de fuerza, ${s.mudo.health - s.mudo.damage} de aguante`}>
        <span>MUDO</span><b>{s.mudo.attack}</b><b>{s.mudo.health - s.mudo.damage}</b></button> : <span className="aw-fog" aria-hidden="true"/>}
      <p className="aw-toast" role="status" aria-live="polite">{toast}</p>
    </div>

    <div className="aw-board is-mine" aria-label="Tu pista">{me.board.map((u, i) => <UnitSlot key={i} unit={u} side={ME} slot={i} s={s} state={slotState(ME, i)} onClick={() => tapUnit(ME, i)}/>)}</div>

    <LeaderBar s={s} side={ME} mine targetable={false} onTarget={() => undefined} flash={myHit} onDrop={() => myTurn && act({ type: 'drop' })}/>

    <div className="aw-hand" aria-label="Tu mano">
      {me.hand.map((id, i) => <MiniCard key={`${id}-${i}`} id={id} s={s} side={ME} selected={sel?.kind === 'hand' && sel.index === i} playable={myTurn && canPlay(s, ME, i)} onClick={() => setSel(sel?.kind === 'hand' && sel.index === i ? null : { kind: 'hand', index: i })}/>)}
      {!me.hand.length && <p className="aw-hand-empty">Sin cartas en la mano.</p>}
    </div>

    <div className="aw-actions">
      <button type="button" className="aw-end" disabled={!myTurn} onClick={() => act({ type: 'end' })}>FIN DE TURNO</button>
    </div>

    {(sel?.kind === 'hand' || sel?.kind === 'inspect') && !choosingTarget && <div className="aw-sheet" role="dialog" aria-label="Carta">
      <button type="button" className="aw-sheet-close" onClick={() => setSel(null)} aria-label="Cerrar">×</button>
      <BigCard id={sel.kind === 'hand' ? me.hand[sel.index] : sel.card} unit={sel.kind === 'inspect' ? sel.unit : undefined}/>
      {sel.kind === 'hand' && <div className="aw-sheet-actions">
        <button type="button" className="aw-play" disabled={!myTurn || !canPlay(s, ME, sel.index)} onClick={playSelected}>JUGAR · {playCost(s, ME, me.hand[sel.index])} ECO</button>
        <button type="button" className="aw-pinchar" disabled={!myTurn || me.pinchoThisTurn} onClick={() => act({ type: 'pinchar', hand: sel.index })}>PINCHAR · +1 ECO</button>
        {!canPlay(s, ME, sel.index) && myTurn && <small>{playCost(s, ME, me.hand[sel.index]) > me.eco ? 'Te falta Eco.' : cardOf(me.hand[sel.index]).from ? `Necesitas ${CARDS[cardOf(me.hand[sel.index]).from!].name} en tu pista.` : 'Ahora no tiene dónde ir.'}</small>}
      </div>}
    </div>}
    {choosingTarget && <div className="aw-targeting" role="status"><span>{need === 'ally' ? 'Elige uno de tus supervivientes' : need === 'enemyUnit' ? 'Elige un superviviente rival' : 'Elige qué superviviente florece'}</span><button type="button" onClick={() => setSel(null)}>CANCELAR</button></div>}
    {attackFrom !== null && <div className="aw-targeting" role="status"><span>Elige a quién atacar</span><button type="button" onClick={() => setSel(null)}>CANCELAR</button></div>}

    {banner && <div className={`aw-drop-banner${banner.side === ME ? ' is-mine' : ''}`} aria-live="assertive"><img src={banner.art} alt="" width="600" height="800"/><div><small>DROP</small><strong>{banner.name}</strong></div></div>}

    {s.winner !== null && <div className="aw-end-screen" role="dialog" aria-label="Fin de la partida">
      <img src={LEADERS[s.players[s.winner].faction].art} alt="" width="600" height="800"/>
      <div><small>{youWon ? 'VICTORIA' : 'DERROTA'}</small><strong>{youWon ? 'Tu refugio sigue en pie.' : 'Cayó tu refugio.'}</strong>
        <p>«{LEADERS[s.players[s.winner].faction].quote}»</p>
        <button type="button" className="aw-play" onClick={start}>OTRA NOCHE</button>
        <button type="button" onClick={() => setGame(null)}>MENÚ</button></div>
    </div>}
  </section>
}

