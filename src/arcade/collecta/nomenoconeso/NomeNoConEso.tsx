import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { TRAITS } from './data/traits.ts'
import { VISUAL_CUES } from './data/cues.ts'
import { DIALOGUES } from './data/dialogues.ts'
import { ARCHETYPES } from './data/archetypes.ts'
import { PARTY_OVER_LABEL, PAUSE_LABEL } from './copy.ts'
import { DOOR_NIGHTS, FRISK_WINDOW_MS, HOTSPOTS, SCAN_MS, TROUBLE_TEXT, activeIncidents, createDoorState, reduceDoor, type DoorAction, type DoorState, type Hotspot } from './logic/door.ts'
import { HIDDEN_ITEMS } from './data/items.ts'
import { applyNightResult } from './logic/end.ts'
import { createProgression, loadProgression, saveProgression } from './logic/progression.ts'
import type { Person, ProgressionState } from './types.ts'
import DoorMap from './DoorMap'
import Avatar from './Avatar'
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

const personLine = (p: Person) => p.say ?? DIALOGUES.find(line => p.dialogueIds.includes(line.id) && line.speaker !== 'puerta')?.text ?? ''
type Guide = { step: string; text: string; focus: 'scan' | 'frisk' | 'decide' | 'alert' | null }
function guideFor(state: DoorState, incidents: number): Guide {
  const person = state.current?.person
  if (incidents) return { step: '¡LÍO!', text: 'Se está liando dentro. Toca el aviso rojo (o el lío en el plano) para mandar a seguridad.', focus: 'alert' }
  if (!person) return { step: 'ESPERA', text: 'Nadie en la puerta. Ahora llega el siguiente de la cola.', focus: null }
  if (state.scanUntilMs !== null) return { step: 'LEYENDO', text: 'Leyendo su QR…', focus: null }
  if (state.frisk && !state.frisk.done) return { step: 'CACHEO', text: 'Toca chaqueta, bolsillos, bolso o zapatos para buscar algo escondido.', focus: null }
  if (state.scan && state.scan.status !== 'valida') return { step: 'OJO', text: `Su QR no vale (${state.scan.reason.replace(/\.$/, '')}). Eso es FUERA.`, focus: 'decide' }
  if (state.frisk?.done && state.frisk.found && HIDDEN_ITEMS.find(i => i.id === state.frisk!.found)?.prohibited) return { step: 'OJO', text: 'Le has pillado algo prohibido en el cacheo. Eso es FUERA.', focus: 'decide' }
  if (person.age !== null && person.age < 18) return { step: 'OJO', text: 'Es menor de edad. Esta puerta no es para él todavía: FUERA.', focus: 'decide' }
  if (!state.scan && person.ticket.kind !== 'ninguno') return { step: 'PASO 1', text: 'Escanea su QR: así sabes si su entrada es buena, falsa o si está vetado.', focus: 'scan' }
  if (person.ticket.kind === 'ninguno') return { step: 'OJO', text: 'Viene sin entrada. Sin QR no hay after: FUERA.', focus: 'decide' }
  if (!state.frisk && person.visualCueIds.length) return { step: 'PASO 2', text: '¿Algo abulta o huele raro? Cachea. Si lo tienes claro, decide.', focus: 'frisk' }
  return { step: 'PASO 3', text: 'Decide: PASA si puede entrar · FUERA si no. Rápido y bien = puntos extra.', focus: 'decide' }
}

type Check = { label: string; mark: 'ok' | 'ko' | 'unk'; text: string }
const BAD_TRAITS = new Set(['mal-rollo', 'drama', 'grabando', 'hater'])
const GOOD_TRAITS = new Set(['buen-rollo', 'crew-de-casa', 'lista-vvip', 'conocido-danz'])
/** Papers-please style checklist: what the player knows right now about the person at the door. */
function checklist(state: DoorState): { rows: Check[]; verdict: { tone: Check['mark']; text: string } } {
  const p = state.current!.person
  const rows: Check[] = []
  rows.push(p.age === null ? { label: 'Edad', mark: 'unk', text: 'Sin DNI' } : p.age < 18 ? { label: 'Edad', mark: 'ko', text: `${p.age} · menor` } : { label: 'Edad', mark: 'ok', text: `${p.age}` })
  if (p.ticket.kind === 'ninguno') rows.push({ label: 'Entrada', mark: 'ko', text: 'Sin entrada' })
  else if (!state.scan) rows.push({ label: 'Entrada', mark: 'unk', text: `${TICKET[p.ticket.kind]} · escanea para saberlo` })
  else rows.push({ label: 'Entrada', mark: state.scan.status === 'valida' ? 'ok' : 'ko', text: state.scan.reason })
  const f = state.frisk
  if (!f || !f.done) rows.push({ label: 'Cacheo', mark: 'unk', text: p.visualCueIds.length ? 'Algo le abulta… cachea' : 'Opcional' })
  else if (f.found) { const item = HIDDEN_ITEMS.find(i => i.id === f.found); rows.push({ label: 'Cacheo', mark: item?.prohibited ? 'ko' : 'ok', text: item?.prohibited ? item.name : `${item?.name ?? ''} (no pasa nada)` }) }
  else rows.push({ label: 'Cacheo', mark: 'ok', text: 'Limpio' })
  const bad = p.traitIds.map(id => TRAITS.find(t => t.id === id)).find(t => t?.visible && BAD_TRAITS.has(t.id))
  const good = p.traitIds.some(id => GOOD_TRAITS.has(id))
  rows.push(bad ? { label: 'Actitud', mark: 'ko', text: bad.name } : good ? { label: 'Actitud', mark: 'ok', text: 'Buen rollo' } : { label: 'Actitud', mark: 'unk', text: 'Normal' })
  const ko = rows.some(r => r.mark === 'ko')
  const unknown = rows.filter(r => r.mark === 'unk' && (r.label === 'Entrada'))
  return { rows, verdict: ko ? { tone: 'ko', text: 'Algo no cuadra → FUERA' } : unknown.length ? { tone: 'unk', text: 'Te falta información: escanea' } : { tone: 'ok', text: 'Todo en orden → PASA' } }
}

const TUTORIAL = [
  { icon: '🚪', title: 'TÚ LLEVAS LA PUERTA', text: 'La gente hace cola para entrar al after. Tú decides quién PASA y quién se queda FUERA. Arriba ves la sala: lo que dejes pasar, entra ahí.' },
  { icon: '📱', title: 'COMPRUEBA ANTES DE DECIDIR', text: 'ESCANEA su QR: puede ser falso o de alguien vetado. CACHEA si algo le abulta. La lista de la ficha se va poniendo en verde (✓) o rojo (✗).' },
  { icon: '⏱️', title: 'RÁPIDO Y CON CABEZA', text: 'Si tardas, la cola se cansa y se va (mira el anillo). Si dejas pasar a quien no debes, SE LÍA DENTRO: toca el aviso rojo para mandar a seguridad.' },
] as const
const TUTORIAL_KEY = 'danz-nnc-tutorial-v1'

/** Deterministic 9×9 QR-looking pattern for the pass on the phone. */
function qrCells(id: string): boolean[] {
  let h = 0; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return Array.from({ length: 81 }, (_, i) => { const x = i % 9, y = Math.floor(i / 9); const finder = (x < 3 && y < 3) || (x > 5 && y < 3) || (x < 3 && y > 5); if (finder) return !(x % 3 === 1 && y % 3 === 1); h = (h * 1103515245 + 12345) >>> 0; return (h >>> 16) % 2 === 0 })
}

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
  const [scanSeen, setScanSeen] = useState<string | null>(null)
  const [tutorial, setTutorial] = useState<number | null>(() => { try { return localStorage.getItem(TUTORIAL_KEY) ? null : 0 } catch { return null } })
  const closeTutorial = () => { setTutorial(null); try { localStorage.setItem(TUTORIAL_KEY, '1') } catch { /* optional */ } }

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
  const guide = guideFor(state, incidentCount)
  useEffect(() => { if (incidentCount) pulse('confirm') }, [incidentCount])

  const act = useCallback((action: DoorAction) => dispatch(action), [])
  const scanKey = state.scan && state.current ? state.current.person.id : null
  useEffect(() => { if (!scanKey) return; const t = window.setTimeout(() => setScanSeen(scanKey), 2600); return () => window.clearTimeout(t) }, [scanKey])
  const showScanner = playing && state.current && (state.scanUntilMs !== null || (state.scan && scanSeen !== state.current.person.id))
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

  return (
    <section className="nnc" aria-label="NomeNoConEso, la puerta del after">
      <header className="nnc-top">
        <button type="button" className="nnc-back" onClick={() => { if (state.phase === 'puerta' || state.phase === 'pausa') act({ type: 'salir' }); onBack() }} aria-label="Volver a ARCADANZ">←</button>
        <div><p className="nnc-kicker">ARCADANZ · LA PUERTA DEL AFTER</p><h1>NOMENOCONESO</h1></div>
        <button type="button" className="nnc-help-btn" aria-label="Cómo se juega" onClick={() => { act({ type: 'pausar' }); setTutorial(0) }}>?</button>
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
        {playing && <p className={`nnc-guide focus-${guide.focus ?? 'none'}`} role="status"><b>{guide.step}</b>{guide.text}</p>}
        <div className="nnc-room">
          <DoorMap state={state} onSecurity={id => act({ type: 'seguridad', guestId: id })} />
          {incidents.length > 0 && <div className="nnc-alerts">
            {incidents.map(g => <button key={g.id} type="button" className={`nnc-alert${g.securityUntilMs !== null ? ' going' : ''}`} onClick={() => act({ type: 'seguridad', guestId: g.id })} disabled={g.securityUntilMs !== null}>
              🚨 {TROUBLE_TEXT[g.trouble!].text}<b>{g.securityUntilMs !== null ? 'SEGURIDAD EN CAMINO…' : 'MANDAR SEGURIDAD'}</b>
            </button>)}
          </div>}
        </div>
        <div className="nnc-line-wrap"><span className="nnc-line-label">COLA · {state.queue.length} esperando<small>el anillo es su paciencia</small></span>
        <ol className="nnc-line" aria-label={`Cola: ${state.queue.length} personas`}>
          {state.queue.map(w => {
            const left = Math.max(0, 1 - (now - w.arrivedAtMs) / w.patienceMs)
            return <li key={w.person.id} style={{ ['--p' as string]: `${left * 360}deg`, ['--c' as string]: TYPE_COLOR[w.person.archetypeId] ?? '#efc267' }} className={left < 0.3 ? 'angry' : ''} title={w.person.displayName}><Avatar person={w.person} size={30} accent={TYPE_COLOR[w.person.archetypeId]} /></li>
          })}
          {state.queue.length === 0 && <li className="empty">vacía</li>}
        </ol></div>

        {person && <div className="nnc-card" ref={card}>
          <div className="nnc-arrival" key={person.id}>
            <Avatar person={person} size={104} accent={TYPE_COLOR[person.archetypeId]} className="nnc-avatar" />
            <div className="nnc-bubble">
              <p className="nnc-name">{person.displayName}</p>
              <p className="nnc-type">{ARCHETYPES.find(a => a.id === person.archetypeId)?.name}</p>
              <p className="nnc-say">«{personLine(person)}»</p>
            </div>
            <div className="nnc-qr" aria-live="polite">
              {scanning ? <div className="nnc-qr-scan" style={{ ['--ms' as string]: `${SCAN_MS}ms` }}><i /></div>
                : state.scan ? <span className={`nnc-stamp ${state.scan.status}`}>{SCAN_LABEL[state.scan.status]}</span>
                : <span className="nnc-qr-idle">QR<small>sin leer</small></span>}
            </div>
          </div>
          {(() => { const c = checklist(state); return <div className="nnc-check" aria-label="Lo que sabes de esta persona">
            <ul>{c.rows.map(r => <li key={r.label} className={r.mark}><i aria-hidden="true">{r.mark === 'ok' ? '✓' : r.mark === 'ko' ? '✗' : '?'}</i><b>{r.label}</b><span>{r.text}</span></li>)}</ul>
            <p className={`nnc-check-verdict ${c.verdict.tone}`}>{c.verdict.text}</p>
          </div> })()}
          <ul className="nnc-tags">
            {person.traitIds.map(id => TRAITS.find(t => t.id === id)).filter(t => t?.visible).map(t => <li key={t!.id}>{t!.name}</li>)}
            {person.visualCueIds.map(id => VISUAL_CUES.find(c => c.id === id)).filter(Boolean).map(c => <li key={c!.id} className="cue" title={c!.hint}>{c!.label}</li>)}
          </ul>
        </div>}
        {!person && playing && <div className="nnc-card empty"><p>Nadie en la puerta. Respira.</p></div>}
        {state.lastDecision && <div key={decisions.current} className={`nnc-verdict ${state.lastDecision.correct ? 'good' : 'bad'}`} role="status">
          <b>{state.lastDecision.correct ? '✓ BIEN' : '✗ ERROR'}</b> {state.lastDecision.choice === 'pasa' ? 'Has dejado pasar a' : 'Has echado a'} {state.lastDecision.name}. {state.lastDecision.correct ? '' : state.lastDecision.why}{state.lastDecision.fast ? ' ⚡ +rápido' : ''}
          <span className="nnc-reply">«{state.lastDecision.reply}»</span>
        </div>}
        {person && <div className="nnc-tools">
            <button type="button" className={guide.focus === 'scan' ? 'is-next' : ''} onClick={() => act({ type: 'escanear' })} disabled={!playing || scanning || Boolean(state.scan) || Boolean(frisk)}>📱 ESCANEAR QR</button>
            <button type="button" className={guide.focus === 'frisk' ? 'is-next' : ''} onClick={() => act({ type: 'cachear' })} disabled={!playing || scanning || Boolean(frisk)}>✋ CACHEAR</button>
        </div>}
        <div className={`nnc-actions${guide.focus === 'decide' ? ' is-next' : ''}`}>
          <button type="button" className="nnc-out" disabled={!playing || !person || scanning} onClick={() => act({ type: 'decidir', choice: 'fuera' })}>🚫 FUERA</button>
          <button type="button" className="nnc-in" disabled={!playing || !person || scanning} onClick={() => act({ type: 'decidir', choice: 'pasa' })}>✅ PASA</button>
        </div>
      </>}

      {showScanner && state.current && <div className="nnc-overlay nnc-scanner" role="dialog" aria-modal="true" aria-label="Lector de QR" onClick={() => state.scan && setScanSeen(state.current!.person.id)}>
        <p className="nnc-kicker">LECTOR DE LA PUERTA</p>
        <div className="nnc-scan-row">
          <div className={`nnc-phone${state.scan ? ' done' : ''}`}>
            <div className="nnc-phone-screen">
              <small>DANZERS · PASE</small>
              <div className="nnc-qrcode">{qrCells(state.current.person.id).map((on, i) => <i key={i} className={on ? 'on' : ''} />)}</div>
              {state.scanUntilMs !== null && <span className="nnc-laser" style={{ ['--ms' as string]: `${SCAN_MS}ms` }} />}
            </div>
          </div>
          {state.scan ? <div className={`nnc-pass ${state.scan.status}`}>
            <p className="nnc-pass-head">PASE DANZERS</p>
            <dl>
              <div><dt>Titular</dt><dd className={state.current.person.ticket.holder && state.current.person.ticket.holder !== state.current.person.displayName ? 'ko' : ''}>{state.current.person.ticket.holder || '—'}</dd></div>
              <div><dt>Quien lo enseña</dt><dd>{state.current.person.displayName}</dd></div>
              <div><dt>Noche</dt><dd className={state.scan.status === 'falsa' && /fecha|fiesta|usado/i.test(state.scan.reason) ? 'ko' : ''}>{state.scan.status === 'falsa' && /fecha/i.test(state.scan.reason) ? 'Otra fecha' : 'Noche 1 · hoy'}</dd></div>
            </dl>
            <p className="nnc-pass-status">{SCAN_LABEL[state.scan.status]}</p>
            <p className="nnc-pass-reason">{state.scan.reason}</p>
            <button type="button" className="nnc-secondary">VOLVER A LA PUERTA</button>
          </div> : <p className="nnc-scan-wait">Apunta el lector al móvil…</p>}
        </div>
      </div>}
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
      {tutorial !== null && <div className="nnc-overlay nnc-tutorial" role="dialog" aria-modal="true" aria-label="Cómo se juega">
        <p className="nnc-tut-icon" aria-hidden="true">{TUTORIAL[tutorial].icon}</p>
        <h2>{TUTORIAL[tutorial].title}</h2>
        <p>{TUTORIAL[tutorial].text}</p>
        <div className="nnc-dots" aria-hidden="true">{TUTORIAL.map((_, i) => <i key={i} className={i === tutorial ? 'on' : ''} />)}</div>
        {tutorial < TUTORIAL.length - 1
          ? <button type="button" className="nnc-primary" onClick={() => setTutorial(tutorial + 1)}>SIGUIENTE →</button>
          : <button type="button" className="nnc-primary" onClick={closeTutorial}>¡ENTENDIDO!</button>}
        <button type="button" className="nnc-secondary" onClick={closeTutorial}>SALTAR</button>
      </div>}
    </section>
  )
}
