import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'

/** First-time guided practice for Scratch Session (dance-pad swipes): two free swipes, then two on time. No score, no lives. */
export const SCRATCH_TUTORIAL_KEY = 'danz-groove-scratch-tutorial-v2'
export function scratchTutorialSeen() { try { return localStorage.getItem(SCRATCH_TUTORIAL_KEY) === 'done' } catch { return true } }
export function markScratchTutorial() { try { localStorage.setItem(SCRATCH_TUTORIAL_KEY, 'done') } catch { /* Optional. */ } }

type Dir = 'left' | 'down' | 'up' | 'right'
type Step = { title: string; hint: string; dir: Dir; timed: boolean }
const STEPS: Step[] = [
  { title: 'DESLIZA → A LA DERECHA', hint: 'En cualquier parte de la pantalla: un trazo rápido hacia la derecha, como un corte.', dir: 'right', timed: false },
  { title: 'AHORA ↑ HACIA ARRIBA', hint: 'Mismo gesto, hacia arriba. No hace falta girar ningún plato.', dir: 'up', timed: false },
  { title: 'AL RITMO: DESLIZA ← CUANDO LA FLECHA TOQUE LA MARCA', hint: 'La flecha sube con el pulso. Cuando llegue a su marca, ¡desliza a la izquierda!', dir: 'left', timed: true },
]
const ROT: Record<Dir, number> = { up: 0, right: 90, down: 180, left: 270 }
const NAME: Record<Dir, string> = { left: 'IZQUIERDA', down: 'ABAJO', up: 'ARRIBA', right: 'DERECHA' }
const LOOP = 1500, WINDOW = 260, RECEPTOR = 110, SPEED = .2
const ARROW = 'M0-40L36-4H16V38H-16V-4H-36Z'

function Arrow({ dir, fill, ghost = false, size = 1 }: { dir: Dir; fill: string; ghost?: boolean; size?: number }) {
  return <g transform={`rotate(${ROT[dir]}) scale(${size})`}>
    {ghost ? <path d={ARROW} fill="#2a1206" fillOpacity=".55" stroke={fill} strokeWidth="5" strokeLinejoin="round"/>
      : <><path d={ARROW} fill="#2a1206" stroke="#2a1206" strokeWidth="12" strokeLinejoin="round" transform="translate(0 4)"/><path d={ARROW} fill={fill} stroke="#2a1206" strokeWidth="6" strokeLinejoin="round"/></>}
  </g>
}

export default function ScratchTutorial({ onDone, onSkip }: { onDone: () => void; onSkip: () => void }) {
  const [step, setStep] = useState(0)
  const [feedback, setFeedback] = useState('')
  const [hits, setHits] = useState(0)
  const [now, setNow] = useState(0)
  const svg = useRef<SVGSVGElement>(null)
  const gesture = useRef<{ id: number; x: number; y: number } | null>(null)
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
  const toPoint = (event: { clientX: number; clientY: number }) => {
    const rect = svg.current?.getBoundingClientRect()
    return rect?.width ? { x: (event.clientX - rect.left) * 420 / rect.width, y: (event.clientY - rect.top) * 420 / rect.height } : { x: 0, y: 0 }
  }
  const swipe = (dir: Dir) => {
    if (dir !== lesson.dir) { setFeedback(`ESA ERA ${NAME[dir]}: SIGUE LA FLECHA`); return }
    if (!lesson.timed) { setFeedback('¡ESO ES!'); setStep(step + 1); return }
    // The arrow reaches the marker at phase 0 of every loop.
    const phase = (performance.now() - start.current) % LOOP, offset = phase > LOOP / 2 ? phase - LOOP : phase
    if (Math.abs(offset) <= WINDOW) {
      const total = hits + 1; setHits(total)
      setFeedback(Math.abs(offset) <= 110 ? '¡PERFECTO!' : offset < 0 ? 'BIEN · UN PELÍN PRONTO' : 'BIEN · UN PELÍN TARDE')
      if (total >= 2) setStep(step + 1)
    } else setFeedback(offset < 0 ? 'PRONTO: ESPERA A LA MARCA' : 'TARDE: DESLIZA AL TOCAR LA MARCA')
  }
  const down = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (finished || gesture.current) return
    event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId)
    gesture.current = { id: event.pointerId, ...toPoint(event) }
  }
  const move = (event: ReactPointerEvent<SVGSVGElement>) => {
    const active = gesture.current
    if (!active || active.id !== event.pointerId || finished) return
    event.preventDefault()
    const p = toPoint(event), dx = p.x - active.x, dy = p.y - active.y
    if (Math.hypot(dx, dy) < 34) return
    active.x = p.x; active.y = p.y
    swipe(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'))
  }
  const up = (event: ReactPointerEvent<SVGSVGElement>) => { if (gesture.current?.id === event.pointerId) gesture.current = null }
  const phase = now % LOOP
  const lead = phase === 0 ? 0 : LOOP - phase
  const live = lesson?.timed && (phase <= WINDOW || LOOP - phase <= WINDOW)
  const noteY = RECEPTOR + lead * SPEED
  return <div className="gn-tutorial" role="dialog" aria-modal="true" aria-labelledby="gn-tutorial-title">
    <header>
      <span>SCRATCH SESSION · PRÁCTICA GUIADA</span>
      <h2 id="gn-tutorial-title">{finished ? '¡YA SABES BAILAR LAS FLECHAS!' : `${step + 1}/3 · ${lesson.title}`}</h2>
      <p>{finished ? 'En la sesión: mira qué flecha llega a su marca y desliza en esa dirección. Las dos primeras frases son de calentamiento: no pierdes vidas.' : lesson.hint}</p>
      <ol aria-label="Progreso de la práctica">{STEPS.map((_, i) => <li key={i} data-done={i < step} data-current={i === step}/>)}</ol>
    </header>
    <svg ref={svg} viewBox="0 0 420 420" className="gn-tutorial-deck" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up} role="img" aria-label="Tapete de práctica">
      {!finished && lesson.timed && <>
        <g transform={`translate(210 ${RECEPTOR})`}><circle r="50" fill="#2a1206" opacity=".35"/><Arrow dir={lesson.dir} fill={live ? '#ffd23f' : '#f3d9b0'} ghost/></g>
        {noteY < 440 && <g transform={`translate(210 ${noteY})`}><Arrow dir={lesson.dir} fill="#e39a2e"/></g>}
        <text x="210" y="400" textAnchor="middle" fill="#e0bf92" fontSize="15" fontWeight="900" letterSpacing="2">ACIERTOS {hits}/2</text>
      </>}
      {!finished && !lesson.timed && <g transform="translate(210 200)">
        <Arrow dir={lesson.dir} fill="#e39a2e" size={1.6}/>
        <g className="gn-tutorial-hand" style={{ ['--gn-hand-x' as string]: `${lesson.dir === 'right' ? 90 : lesson.dir === 'left' ? -90 : 0}px`, ['--gn-hand-y' as string]: `${lesson.dir === 'up' ? -90 : lesson.dir === 'down' ? 90 : 0}px` }} pointerEvents="none">
          <circle r="26" fill="#fff3db" opacity=".2"/><circle r="15" fill="#fff3db" stroke="#2a1206" strokeWidth="4"/>
        </g>
      </g>}
      {finished && <text x="210" y="225" textAnchor="middle" fill="#ffd27a" fontSize="64" fontWeight="900">✓</text>}
      {feedback && <text x="210" y="330" textAnchor="middle" fill={feedback.startsWith('¡') || feedback.startsWith('BIEN') ? '#ffd23f' : '#ffb37a'} stroke="#2a1206" strokeWidth="6" paintOrder="stroke" fontSize="19" fontWeight="900">{feedback}</text>}
    </svg>
    <footer>
      <button type="button" className="outline-btn" onClick={() => { markScratchTutorial(); onSkip() }}>{finished ? 'CERRAR' : 'SALTAR PRÁCTICA'}</button>
      {finished && <button type="button" className="primary-btn" onClick={() => { markScratchTutorial(); onDone() }}>A LA CABINA <span>↗</span></button>}
    </footer>
  </div>
}
