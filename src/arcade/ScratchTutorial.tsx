import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'

/** First-time guided practice for Scratch Session: three untimed-to-timed steps, no score, no lives. */
export const SCRATCH_TUTORIAL_KEY = 'danz-groove-scratch-tutorial-v1'
export function scratchTutorialSeen() { try { return localStorage.getItem(SCRATCH_TUTORIAL_KEY) === 'done' } catch { return true } }
export function markScratchTutorial() { try { localStorage.setItem(SCRATCH_TUTORIAL_KEY, 'done') } catch { /* Optional. */ } }

type Step = { title: string; hint: string; direction: 1 | -1; distance: number; timed: boolean }
const STEPS: Step[] = [
  { title: 'PON EL DEDO EN EL DISCO Y ARRASTRA →', hint: 'Como un DJ: sujeta el vinilo y empújalo a la derecha. Sin prisa.', direction: 1, distance: 56, timed: false },
  { title: 'AHORA ← A LA IZQUIERDA, LARGO', hint: 'La flecha larga pide más recorrido: llena la barra entera.', direction: -1, distance: 100, timed: false },
  { title: 'AL RITMO: ARRASTRA CUANDO EL ARO TOQUE EL DISCO', hint: 'El aro se cierra con el pulso. Cuando toque el borde del disco, ¡arrastra →!', direction: 1, distance: 56, timed: true },
]
const BEAT = 500, LOOP = BEAT * 3, WINDOW = 260, PLATTER = 118

export default function ScratchTutorial({ onDone, onSkip }: { onDone: () => void; onSkip: () => void }) {
  const [step, setStep] = useState(0)
  const [anchor, setAnchor] = useState<number | null>(null)
  const [pointer, setPointer] = useState(320)
  const [feedback, setFeedback] = useState('')
  const [hits, setHits] = useState(0)
  const [now, setNow] = useState(0)
  const svg = useRef<SVGSVGElement>(null)
  const pointerId = useRef<number | null>(null)
  const start = useRef(0)
  const lesson = STEPS[step]
  const finished = step >= STEPS.length
  useEffect(() => {
    if (finished || !lesson.timed) return
    let frame = 0
    start.current = performance.now()
    const tick = (time: number) => { setNow(time - start.current); frame = requestAnimationFrame(tick) }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [step, finished])
  const toX = (event: { clientX: number }) => {
    const rect = svg.current?.getBoundingClientRect()
    return rect?.width ? (event.clientX - rect.left) * 640 / rect.width : 320
  }
  const down = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (finished || pointerId.current !== null) return
    event.preventDefault(); pointerId.current = event.pointerId
    event.currentTarget.setPointerCapture(event.pointerId)
    const x = toX(event); setAnchor(x); setPointer(x)
  }
  const move = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (pointerId.current !== event.pointerId || anchor === null || finished) return
    event.preventDefault()
    const x = toX(event); setPointer(x)
    const delta = (x - anchor) * lesson.direction
    if (delta < -24) { setFeedback('AL OTRO LADO: SIGUE LA FLECHA'); setAnchor(x); return }
    if (delta < lesson.distance) return
    setAnchor(x)
    if (!lesson.timed) { setFeedback('¡ESO ES!'); setStep(step + 1); return }
    const phase = (performance.now() - start.current) % LOOP, offset = phase > LOOP / 2 ? phase - LOOP : phase
    if (Math.abs(offset) <= WINDOW) {
      const total = hits + 1; setHits(total)
      setFeedback(Math.abs(offset) <= 110 ? '¡PERFECTO!' : offset < 0 ? 'BIEN · UN PELÍN PRONTO' : 'BIEN · UN PELÍN TARDE')
      if (total >= 2) setStep(step + 1)
    } else setFeedback(offset < 0 ? 'DEMASIADO PRONTO: ESPERA AL ARO' : 'TARDE: ARRASTRA AL TOCAR EL DISCO')
  }
  const up = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (pointerId.current !== event.pointerId) return
    pointerId.current = null; setAnchor(null)
  }
  const phase = (now % LOOP) / LOOP, closing = lesson?.timed ? 1 - phase : 0
  const live = lesson?.timed && (phase * LOOP <= WINDOW || LOOP - phase * LOOP <= WINDOW)
  const movement = finished || anchor === null ? 0 : Math.max(0, Math.min(1, (pointer - anchor) * lesson.direction / lesson.distance))
  const reach = lesson?.distance > 60 ? 92 : 58
  const color = live ? '#d9ff6b' : '#ffacd1'
  return <div className="gn-tutorial" role="dialog" aria-modal="true" aria-labelledby="gn-tutorial-title">
    <header>
      <span>SCRATCH SESSION · PRÁCTICA GUIADA</span>
      <h2 id="gn-tutorial-title">{finished ? '¡YA SABES HACER SCRATCH!' : `${step + 1}/3 · ${lesson.title}`}</h2>
      <p>{finished ? 'En la sesión: lee la flecha, espera al aro y arrastra corto o largo. Las dos primeras frases son de calentamiento: no pierdes vidas.' : lesson.hint}</p>
      <ol aria-label="Progreso de la práctica">{STEPS.map((_, i) => <li key={i} data-done={i < step} data-current={i === step}/>)}</ol>
    </header>
    <svg ref={svg} viewBox="110 180 420 420" className="gn-tutorial-deck" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up} role="img" aria-label="Plato de práctica">
      <defs><radialGradient id="gn-tut-vinyl"><stop stopColor="#3a3a40"/><stop offset=".3" stopColor="#0d0d10"/><stop offset=".7" stopColor="#24242a"/><stop offset="1" stopColor="#060607"/></radialGradient></defs>
      <g transform="translate(320 330)">
        <circle r={PLATTER + 14} fill="#0b0710"/>
        <circle r={PLATTER + 6} fill="none" stroke="#c89d5c" strokeWidth="6"/>
        <g transform={`rotate(${pointer * .65})`}>
          <circle r="100" fill="url(#gn-tut-vinyl)"/>
          {[44, 58, 72, 86].map(r => <circle key={r} r={r} fill="none" stroke="#fff" strokeOpacity=".08"/>)}
          <circle r="34" fill="#ff789f"/><image href="/brand/danz-flower.svg" x="-18" y="-18" width="36" height="36"/>
          <path d="M0-95V-68" stroke="#fff4ce" strokeWidth="6" strokeLinecap="round"/>
        </g>
        {lesson?.timed && <circle r={PLATTER + 4 + closing * 120} fill="none" stroke={color} strokeWidth={live ? 9 : 6} opacity={live ? 1 : .5}/>}
        {!finished && <g transform={`scale(${lesson.direction} 1)`} pointerEvents="none">
          <path d={`M${-reach} 0H${reach - 6}M${reach - 34} -30 ${reach} 0 ${reach - 34} 30`} fill="none" stroke="#120e1b" strokeWidth="30" strokeLinecap="round" strokeLinejoin="round" opacity=".85"/>
          <path d={`M${-reach} 0H${reach - 6}M${reach - 34} -30 ${reach} 0 ${reach - 34} 30`} fill="none" stroke={color} strokeWidth="16" strokeLinecap="round" strokeLinejoin="round"/>
        </g>}
        {!finished && anchor === null && <g className="gn-scratch-hand gn-tutorial-hand" style={{ ['--gn-hand' as string]: `${lesson.direction * reach * 1.4}px` }} transform={`translate(${-lesson.direction * 58} -2)`} pointerEvents="none">
          <circle r="26" fill="#fff3db" opacity=".2"/><circle r="15" fill="#fff3db" stroke="#120e1b" strokeWidth="4"/>
        </g>}
        {finished && <text y="10" textAnchor="middle" fill="#d9ff6b" fontSize="40" fontWeight="900">✓</text>}
      </g>
      {!finished && <g transform="translate(320 490)">
        <rect x="-150" y="-6" width="300" height="14" rx="7" fill="#2a211c"/>
        <rect x="-150" y="-6" width={300 * movement} height="14" rx="7" fill={movement >= 1 ? '#d9ff6b' : '#ffacd1'}/>
        <path d="M150-12V14" stroke="#fff3db" strokeWidth="4"/>
        <text y="34" textAnchor="middle" fill="#cdbfa7" fontSize="14" fontWeight="800" letterSpacing="2">{lesson.distance > 60 ? 'RECORRIDO LARGO' : 'RECORRIDO CORTO'}{lesson.timed ? ` · ACIERTOS ${hits}/2` : ''}</text>
      </g>}
      {feedback && <text x="320" y="575" textAnchor="middle" fill={feedback.startsWith('¡') || feedback.startsWith('BIEN') ? '#d9ff6b' : '#ffb37a'} stroke="#120e1b" strokeWidth="6" paintOrder="stroke" fontSize="26" fontWeight="900">{feedback}</text>}
    </svg>
    <footer>
      <button type="button" className="outline-btn" onClick={() => { markScratchTutorial(); onSkip() }}>{finished ? 'CERRAR' : 'SALTAR PRÁCTICA'}</button>
      {finished && <button type="button" className="primary-btn" onClick={() => { markScratchTutorial(); onDone() }}>A LA CABINA <span>↗</span></button>}
    </footer>
  </div>
}
