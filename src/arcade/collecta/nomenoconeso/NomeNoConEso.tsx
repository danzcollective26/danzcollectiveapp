import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { TRAITS } from './data/traits.ts'
import { VISUAL_CUES } from './data/cues.ts'
import { DIALOGUES } from './data/dialogues.ts'
import { ARCHETYPES } from './data/archetypes.ts'
import { PARTY_OVER_LABEL, PAUSE_LABEL } from './copy.ts'
import { DOOR_NIGHTS, FRISK_WINDOW_MS, HOTSPOTS, SCAN_MS, TROUBLE_TEXT, activeIncidents, createDoorState, itemName, reduceDoor, type DoorAction, type DoorState, type Hotspot } from './logic/door.ts'
import { HIDDEN_ITEMS } from './data/items.ts'
import { applyNightResult } from './logic/end.ts'
import { createProgression, loadProgression, saveProgression } from './logic/progression.ts'
import type { Person, ProgressionState } from './types.ts'
import DoorMap from './DoorMap'
import { portraitFor } from './portraits.ts'
import { prefersReducedMotion } from '../../../feel/motion.ts'
import { pulse } from '../../../feel/haptics.ts'
import './nomenoconeso.css'

const CFG = DOOR_NIGHTS[0]
const TYPE_COLOR: Record<string, string> = { normal: '#8dd8c8', crew: '#efc267', escondite: '#ba9efa', vvip: '#f3f0e8', influencer: '#ff789f', hater: '#ff5d5d', cameo: '#d9ff6b' }
const TICKET = { noche: 'Pase de noche', lista: 'Lista', invitacion: 'Invitación', ninguno: 'Sin entrada' } as const
const SPOT_NAME: Record<Hotspot, string> = { chaqueta: 'Chaqueta', bolsillos: 'Bolsillos', bolso: 'Bolso', zapatos: 'Zapatos' }
const SCAN_LABEL = { valida: 'QR VÁLIDO', falsa: 'QR FALSO', 'sin-entrada': 'SIN QR', vetado: 'VETADO' } as const
const END_TEXT = {
  'vibe-cero': 'El rollo se ha ido a cero. La pista se vacía.',
  'aforo-reventado': 'Aforo reventado. Has metido más gente de la que cabe.',
  'objetivos-cumplidos': 'Noche superada. Sala llena, en paz y bailando.',
  'objetivos-fallidos': 'Se acabó la noche sin llegar a los objetivos.',
  abandonada: 'Has dejado la puerta. Esta noche no cuenta.',
} as const

const initials = (name: string) => name.split(/\s+/).filter(w => w.length > 2).slice(0, 2).map(w => w[0]!.toUpperCase()).join('') || name.slice(0, 2).toUpperCase()
const personLine = (p: Person) => DIALOGUES.find(line => p.dialogueIds.includes(line.id) && line.speaker !== 'puerta')?.text ?? ''
function storage(): Storage | null { try { return localStorage } catch { return null } }
function readProgress(): ProgressionState { const store = storage(); return store ? loadProgression(store).state : createProgression() }

function reducer(state: DoorState, action: DoorAction | { type: 'reiniciar' }): DoorState {
  return action.type === 'reiniciar' ? createDoorState(CFG.id, state.reducedMotion) : reduceDoor(state, action)
}

/** NomeNoConEso — the door of the after, in real time, with the room inside. */
export default function NomeNoConEso({ onBack }: { onBack: () => void }) {
  const [state, dispatch] = useReducer(reducer, undefined, () => createDoorState(CFG.id, prefersReducedMotion()))
  const [progress, setProgress] = useState(readProgress)
  const saved = useRef<string | null>(null)
  const card = useRef<HTMLDivElement>(null)
  const playing = state.phase === 'puerta'

  useEffect(() => {
    if (!playing) return
    // Rules tick at 10 Hz: React re-renders 6× less than per-frame; the room canvas animates on its own rAF.
    let last = performance.now()
    const timer = window.setInterval(() => { const now = performance.now(); dispatch({ type: 'tick', dtMs: now - last }); last = now }, 100)
    return () => window.clearInterval(timer)
  }, [playing])

  useEffect(() => {
    const pause = () => dispatch({ type: 'pausar' })
    const hidden = () => { if (document.hidden) pause() }
    document.addEventListener('visibilitychange', hidden); window.addEventListener('blur', pause); screen.orientation?.addEventListener?.('change', pause)
    return () => { document.removeEventListener('visibilitychange', hidden); window.removeEventListener('blur', pause); screen.orientation?.removeEventListener?.('change', pause) }
  }, [])

  // Save once per finished night.
  useEffect(() => {
    if (!state.end || saved.current === `${state.seed}:${state.end}`) return
    saved.current = `${state.seed}:${state.end}`
    const m = state.metrics
    setProgress(previous => {
      const next = applyNightResult(previous, { nightId: CFG.id, passed: state.end === 'objetivos-cumplidos', hard: state.phase === 'game-over', reason: state.end!, metrics: m, score: m.score, doorMoneyEarned: m.doorMoney, reputationDelta: m.reputation })
      const store = storage(); if (store) saveProgression(store, next)
      return next
    })
  }, [state.end, state.seed, state.phase, state.metrics])

  const decisions = useRef(0)
  useEffect(() => {
    if (!state.lastDecision) return
    decisions.current += 1
    pulse(state.lastDecision.correct ? 'tap' : 'confirm')
    if (!state.lastDecision.correct && !state.reducedMotion) card.current?.animate?.([{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(7px)' }, { transform: 'translateX(0)' }], { duration: 240 })
  }, [state.lastDecision, state.reducedMotion])
  const incidents = activeIncidents(state)
  const incidentCount = incidents.length
  useEffect(() => { if (incidentCount) pulse('confirm') }, [incidentCount])

  const act = useCallback((action: DoorAction) => dispatch(action), [])
  useEffect(() => {
    if (!playing) return
    const key = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase()
      if (e.key === 'ArrowRight' || k === 'p') act({ type: 'decidir', choice: 'pasa' })
      else if (e.key === 'ArrowLeft' || k === 'f') act({ type: 'decidir', choice: 'fuera' })
      else if (k === 'q') act({ type: 'escanear' })
      else if (k === 'c') act({ type: 'cachear' })
      else if (e.key === 'Escape') act({ type: 'pausar' })
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [playing, act])

  const m = state.metrics
  const now = state.elapsedMs
  const remaining = Math.max(0, Math.ceil((CFG.durationMs - now) / 1000))
  const person = state.current?.person ?? null
  const best = progress.bestScoreByNight[CFG.id]
  const scanning = state.scanUntilMs !== null
  const frisk = state.frisk
  const foundItem = frisk?.found ? HIDDEN_ITEMS.find(item => item.id === frisk.found) : null

  return (
    <section className="nnc" aria-label="NomeNoConEso, la puerta del after">
      <header className="nnc-top">
        <button type="button" className="nnc-back" onClick={() => { if (state.phase === 'puerta' || state.phase === 'pausa') act({ type: 'salir' }); onBack() }} aria-label="Volver a ARCADANZ">←</button>
        <div><p className="nnc-kicker">ARCADANZ · LA PUERTA DEL AFTER</p><h1>NOMENOCONESO</h1></div>
        {playing && <button type="button" className="nnc-pause" onClick={() => act({ type: 'pausar' })}>PAUSA</button>}
      </header>

      {state.phase === 'lista' ? <div className="nnc-brief">
        <DoorMap state={state} onSecurity={() => {}} />
        <p className="nnc-night">NOCHE 1 · {CFG.name.toUpperCase()}</p>
        <p>{CFG.briefing}</p>
        <ul className="nnc-goals" aria-label="Objetivos"><li>Rollo ≥ {CFG.objectives.minVibe}</li><li>Puntos ≥ {CFG.objectives.minScore}</li><li>Aforo ≤ {CFG.objectives.maxCapacity}</li></ul>
        <p className="nnc-help">📱 <b>Escanea</b> el QR: algunos son falsos o de gente vetada. ✋ <b>Cachea</b> si algo abulta. Decide rápido: la cola tiene paciencia limitada. Si dejas pasar a quien no debes, <b>se lía dentro</b>: toca el lío en el plano para mandar a seguridad.</p>
        {best !== undefined && <p className="nnc-best">Récord: {best}</p>}
        <button type="button" className="nnc-primary" onClick={() => act({ type: 'empezar', seed: (Date.now() % 2147483647) | 0 })}>ABRIR LA PUERTA →</button>
      </div> : <>
        <div className="nnc-hud" role="group" aria-label="Estado de la puerta">
          <span><small>TIEMPO</small><b>{remaining}s</b></span>
          <span><small>ROLLO</small><b>{Math.round(m.vibe)}</b><i className="nnc-meter" style={{ ['--v' as string]: `${m.vibe}%` }} /></span>
          <span className={m.capacity > m.capacityMax * 0.85 ? 'warn' : ''}><small>AFORO</small><b>{m.capacity}/{m.capacityMax}</b></span>
          <span><small>PUNTOS</small><b>{m.score}</b></span>
        </div>
        <div className="nnc-room">
          <DoorMap state={state} onSecurity={id => act({ type: 'seguridad', guestId: id })} />
          {incidents.length > 0 && <div className="nnc-alerts">
            {incidents.map(g => <button key={g.id} type="button" className={`nnc-alert${g.securityUntilMs !== null ? ' going' : ''}`} onClick={() => act({ type: 'seguridad', guestId: g.id })} disabled={g.securityUntilMs !== null}>
              🚨 {TROUBLE_TEXT[g.trouble!].text}<b>{g.securityUntilMs !== null ? 'SEGURIDAD EN CAMINO…' : 'MANDAR SEGURIDAD'}</b>
            </button>)}
          </div>}
        </div>
        <ol className="nnc-line" aria-label={`Cola: ${state.queue.length} personas`}>
          {state.queue.map(w => {
            const left = Math.max(0, 1 - (now - w.arrivedAtMs) / w.patienceMs)
            return <li key={w.person.id} style={{ ['--p' as string]: `${left * 360}deg`, ['--c' as string]: TYPE_COLOR[w.person.archetypeId] ?? '#efc267' }} className={left < 0.3 ? 'angry' : ''} title={w.person.displayName}>{portraitFor(w.person.seedId) ? <img src={portraitFor(w.person.seedId)!} alt="" width="28" height="28" /> : <span>{initials(w.person.displayName)}</span>}</li>
          })}
          {state.queue.length === 0 && <li className="empty">Cola vacía</li>}
        </ol>

        {person && <div className="nnc-card" ref={card}>
          <div className="nnc-who">
            {portraitFor(person.seedId)
              ? <img className="nnc-face nnc-face-art" src={portraitFor(person.seedId)!} alt="" width="288" height="288" style={{ ['--c' as string]: TYPE_COLOR[person.archetypeId] ?? '#efc267' }} />
              : <span className="nnc-face" style={{ ['--c' as string]: TYPE_COLOR[person.archetypeId] ?? '#efc267' }}>{initials(person.displayName)}</span>}
            <div><p className="nnc-name">{person.displayName}</p><p className="nnc-type">{ARCHETYPES.find(a => a.id === person.archetypeId)?.name}</p></div>
            <div className="nnc-qr" aria-live="polite">
              {scanning ? <div className="nnc-qr-scan" style={{ ['--ms' as string]: `${SCAN_MS}ms` }}><i /></div>
                : state.scan ? <span className={`nnc-stamp ${state.scan.status}`}>{SCAN_LABEL[state.scan.status]}</span>
                : <span className="nnc-qr-idle">QR</span>}
            </div>
          </div>
          <dl>
            <div><dt>Edad</dt><dd>{person.age === null ? 'Sin DNI' : person.age}</dd></div>
            <div><dt>Entrada</dt><dd>{TICKET[person.ticket.kind]}</dd></div>
            {state.scan && <div><dt>Lector</dt><dd className={state.scan.status === 'valida' ? 'ok' : 'ko'}>{state.scan.reason}</dd></div>}
            {frisk?.done && <div><dt>Cacheo</dt><dd className={foundItem?.prohibited ? 'ko' : 'ok'}>{itemName(frisk.found)}</dd></div>}
          </dl>
          <ul className="nnc-tags">
            {person.traitIds.map(id => TRAITS.find(t => t.id === id)).filter(t => t?.visible).map(t => <li key={t!.id}>{t!.name}</li>)}
            {person.visualCueIds.map(id => VISUAL_CUES.find(c => c.id === id)).filter(Boolean).map(c => <li key={c!.id} className="cue" title={c!.hint}>{c!.label}</li>)}
          </ul>
          <blockquote>«{personLine(person)}»</blockquote>
        </div>}
        {!person && playing && <div className="nnc-card empty"><p>Nadie en la puerta. Respira.</p></div>}
        {state.lastDecision && <p key={decisions.current} className={`nnc-verdict ${state.lastDecision.correct ? 'good' : 'bad'}`} role="status">{state.lastDecision.correct ? '✓' : '✗'} {state.lastDecision.name}: {state.lastDecision.line}</p>}
        {person && <div className="nnc-tools">
            <button type="button" onClick={() => act({ type: 'escanear' })} disabled={!playing || scanning || Boolean(state.scan) || Boolean(frisk)}>📱 ESCANEAR QR</button>
            <button type="button" onClick={() => act({ type: 'cachear' })} disabled={!playing || scanning || Boolean(frisk)}>✋ CACHEAR</button>
        </div>}
        <div className="nnc-actions">
          <button type="button" className="nnc-out" disabled={!playing || !person || scanning} onClick={() => act({ type: 'decidir', choice: 'fuera' })}>FUERA</button>
          <button type="button" className="nnc-in" disabled={!playing || !person || scanning} onClick={() => act({ type: 'decidir', choice: 'pasa' })}>PASA</button>
        </div>
      </>}

      {frisk && !frisk.done && playing && <div className="nnc-overlay nnc-frisk" role="dialog" aria-modal="true" aria-label="Cacheo">
        <h2>CACHEO</h2>
        <p>Toca donde creas que esconde algo. Cada toque cuesta tiempo.</p>
        <i className="nnc-frisk-timer" style={{ ['--ms' as string]: `${FRISK_WINDOW_MS}ms` }} />
        <div className="nnc-body">
          <svg viewBox="0 0 120 220" aria-hidden="true"><circle cx="60" cy="28" r="18" /><path d="M30 60q30-14 60 0l8 70h-14l-4 80h-16l-4-60-4 60h-16l-4-80h-14z" /></svg>
          {HOTSPOTS.map(spot => <button key={spot} type="button" className={`spot ${spot}${frisk.checked.includes(spot) ? ' checked' : ''}`} onClick={() => act({ type: 'tocar', spot })} disabled={frisk.checked.includes(spot)}>{SPOT_NAME[spot]}</button>)}
        </div>
        <button type="button" className="nnc-secondary" onClick={() => act({ type: 'cerrar-cacheo' })}>TERMINAR CACHEO</button>
      </div>}

      {state.phase === 'pausa' && <div className="nnc-overlay" role="dialog" aria-modal="true" aria-label={PAUSE_LABEL}>
        <h2>{PAUSE_LABEL}</h2>
        <button type="button" className="nnc-primary" onClick={() => act({ type: 'reanudar' })}>VOLVER A LA PUERTA</button>
        <button type="button" className="nnc-secondary" onClick={() => { act({ type: 'salir' }); onBack() }}>DEJAR LA PUERTA</button>
      </div>}

      {(state.phase === 'cierre' || state.phase === 'game-over') && state.end && <div className="nnc-overlay" role="dialog" aria-modal="true" aria-label="Fin de la noche">
        <h2>{state.end === 'objetivos-cumplidos' ? 'NOCHE SUPERADA' : PARTY_OVER_LABEL}</h2>
        <p>{END_TEXT[state.end]}</p>
        <ul className="nnc-stats">
          <li><b>{state.stats.admitted}</b> dentro</li><li><b>{state.stats.rejected}</b> fuera</li><li><b>{state.stats.fakesCaught}</b> QR falsos pillados</li>
          <li><b>{state.stats.wrong}</b> errores</li><li><b>{state.stats.incidents}</b> líos</li><li><b>{state.stats.walkouts}</b> hartos de esperar</li>
        </ul>
        <p className="nnc-score">PUNTOS {m.score}{best !== undefined ? ` · RÉCORD ${best}` : ''}</p>
        <button type="button" className="nnc-primary" onClick={() => dispatch({ type: 'reiniciar' })}>OTRA NOCHE</button>
        <button type="button" className="nnc-secondary" onClick={onBack}>VOLVER A ARCADANZ</button>
      </div>}
    </section>
  )
}
