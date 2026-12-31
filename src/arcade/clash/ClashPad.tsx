import { useEffect, useRef, type MouseEvent, type PointerEvent } from 'react'
import { nameOf, type Hands } from './pads'
import { STICK_RUN, eightWay, nearest, stickWay, type PadValue } from './pad'

export type { PadValue }

export type ClashControlKind = 'arrows' | 'joystick'
/**
 * Eight-way arrow pad: one captured finger slides between arrows, so diagonals
 * (crouch-block, jump-in) work without lifting. Releases to neutral.
 */
function ArrowPad({ player, active, onChange }: { player: 0 | 1; active: boolean; onChange: (v: PadValue) => void }) {
  const owner = useRef<number | null>(null), el = useRef<HTMLDivElement>(null)
  const change = useRef(onChange); change.current = onChange
  const set = (v: PadValue) => { el.current?.setAttribute('data-dir', `${v.x},${v.y}`); change.current(v) }
  const reset = () => { owner.current = null; set({ x: 0, y: 0 }) }
  const resetRef = useRef(reset); resetRef.current = reset
  useEffect(() => { if (!active) resetRef.current() }, [active])
  useEffect(() => () => resetRef.current(), [])
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (owner.current !== e.pointerId) return
    e.preventDefault()
    const r = e.currentTarget.getBoundingClientRect()
    const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2), dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2)
    set(eightWay(dx, dy, 0.22))
  }
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (!active || owner.current !== null) return
    e.preventDefault(); owner.current = e.pointerId
    e.currentTarget.setPointerCapture(e.pointerId); move(e)
  }
  const up = (e: PointerEvent<HTMLDivElement>) => { if (owner.current === e.pointerId) reset() }
  return <div ref={el} className="clash-arrows" role="group" aria-label={`P${player + 1} flechas: desliza el dedo en ocho direcciones`} data-dir="0,0"
    onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up}>
    <span className="up">▲</span><span className="right">▶</span><span className="down">▼</span><span className="left">◀</span>
  </div>
}

/** Travel of the stick, and how far the thumb can go before the base comes along, in drawing units. */
const REACH = 38, LEASH = REACH * 1.36
/**
 * A real stick: it comes up under the thumb wherever it lands, leans as far as the thumb does and, if
 * the thumb wanders off, the base follows it. Walking, jumping and crouching blend by angle; pushing it
 * to the edge forwards runs.
 */
function Stick({ player, active, onChange }: { player: 0 | 1; active: boolean; onChange: (v: PadValue) => void }) {
  const box = useRef<HTMLButtonElement>(null), base = useRef<SVGGElement>(null), ball = useRef<SVGGElement>(null), arm = useRef<SVGLineElement>(null)
  const owner = useRef<number | null>(null), centre = useRef({ x: 0, y: 0 }), way = useRef<PadValue>({ x: 0, y: 0 }), out = useRef(false)
  const change = useRef(onChange); change.current = onChange
  const put = (x: number, y: number) => {
    const far = Math.max(1, Math.hypot(x, y) / REACH), at = [x / far, y / far].map(v => v.toFixed(1))
    ball.current?.setAttribute('transform', `translate(${at[0]} ${at[1]})`); arm.current?.setAttribute('x2', at[0]); arm.current?.setAttribute('y2', at[1])
    base.current?.setAttribute('transform', `translate(${centre.current.x.toFixed(1)} ${centre.current.y.toFixed(1)})`)
  }
  const tell = (v: PadValue) => { way.current = v; box.current?.setAttribute('data-dir', `${v.x},${v.y}`); change.current(v) }
  const reset = () => { owner.current = null; out.current = false; centre.current = { x: 0, y: 0 }; put(0, 0); box.current?.setAttribute('data-engaged', 'false'); tell({ x: 0, y: 0 }) }
  const resetRef = useRef(reset); resetRef.current = reset
  useEffect(() => { if (!active) resetRef.current() }, [active])
  useEffect(() => () => resetRef.current(), [])
  const point = (e: PointerEvent<HTMLButtonElement>) => { const r = e.currentTarget.getBoundingClientRect(), k = 128 / r.width; return { x: (e.clientX - r.left - r.width / 2) * k, y: (e.clientY - r.top - r.height / 2) * k } }
  const move = (e: PointerEvent<HTMLButtonElement>) => {
    if (owner.current !== e.pointerId) return
    e.preventDefault()
    const p = point(e), c = centre.current, far = Math.hypot(p.x - c.x, p.y - c.y)
    // Once it has run there is nothing further out: the base stays close, so turning back to block is a short trip.
    const leash = out.current ? REACH : LEASH
    if (far > leash) { const k = 1 - leash / far; c.x += (p.x - c.x) * k; c.y += (p.y - c.y) * k }
    const dx = (p.x - c.x) / REACH, dy = (p.y - c.y) / REACH, v = stickWay(dx, dy, way.current), past = Math.hypot(dx, dy) >= STICK_RUN
    const run = past && !out.current && v.x !== 0 && v.y === 0
    if (past) out.current = true; else if (Math.hypot(dx, dy) < 0.7) out.current = false
    put(dx * REACH, dy * REACH)
    if (run || v.x !== way.current.x || v.y !== way.current.y) tell(run ? { ...v, run } : v)
  }
  const down = (e: PointerEvent<HTMLButtonElement>) => {
    if (!active || owner.current !== null || (e.pointerType === 'mouse' && e.button !== 0)) return
    e.preventDefault(); owner.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId)
    // The base comes up under the thumb, so landing high or low never jumps or crouches. Sideways, on the drawing, it only
    // gives a little: tapping one side still takes a step, and tapping it twice dashes.
    const p = point(e), side = Math.abs(p.x), give = Math.hypot(p.x, p.y) > 60 ? 1 : Math.min(1, 22 / Math.max(1, side))
    centre.current = { x: p.x * give, y: p.y }; e.currentTarget.setAttribute('data-engaged', 'true'); move(e)
  }
  const up = (e: PointerEvent<HTMLButtonElement>) => { if (owner.current === e.pointerId) reset() }
  return <div className="clash-stick"><button ref={box} type="button" className="clash-lever" disabled={!active} data-engaged="false" data-dir="0,0" aria-label={`P${player + 1} Joystick`}
    onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up} onContextMenu={(e: MouseEvent) => e.preventDefault()}>
    <svg viewBox="-64 -64 128 128" aria-hidden="true"><g ref={base}>
      <circle r="60" className="lever-plate" /><circle r="46" className="lever-rim" /><circle r="15" className="lever-hole" />
      <line ref={arm} x1="0" y1="0" x2="0" y2="0" className="lever-arm" />
      <g ref={ball}><circle cy="5" r="27" className="lever-shade" /><circle r="26" className="lever-ball" /><ellipse cx="-8" cy="-10" rx="9" ry="6" className="lever-shine" /></g>
    </g></svg><i className="left" aria-hidden="true">◀</i><i className="right" aria-hidden="true">▶</i>
  </button></div>
}

export function ClashDirection({ player, kind, active, hands, onChange }: { player: 0 | 1; kind: ClashControlKind; active: boolean; hands: Hands; onChange: (v: PadValue) => void }) {
  const Kind = kind === 'joystick' ? Stick : ArrowPad
  return <div className="clash-way"><Kind player={player} active={active} onChange={onChange} />{hands === 'keys' && <span className="clash-way-keys" aria-hidden="true">{(player ? ['↑', '←', '↓', '→'] : ['W', 'A', 'S', 'D']).map(k => <kbd key={k}>{k}</kbd>)}</span>}</div>
}

type Button = 'a' | 'b' | 'c'
const LABEL: Record<Button, string> = { a: 'GOLPE', b: 'ESPECIAL', c: 'DROP' }

const KEYS = ['c', 'b', 'a'] as const

/**
 * The three buttons are one surface: a touch anywhere on it, gaps included, presses the nearest one.
 * Each finger owns one button and can slide between GOLPE and ESPECIAL; DROP only answers to a tap.
 */
export function ClashButtons({ player, active, hands, onChange }: { player: 0 | 1; active: boolean; /** With keys or a pad, each button says its own. */ hands: Hands; onChange: (button: Button, held: boolean) => void }) {
  const fingers = useRef(new Map<number, Button>()), box = useRef<HTMLDivElement>(null)
  const change = useRef(onChange); change.current = onChange
  const element = (key: Button) => box.current!.querySelector<HTMLElement>(`.clash-btn-${key}`)!
  const held = (key: Button) => [...fingers.current.values()].includes(key)
  const show = (key: Button, on: boolean) => { if (box.current) element(key).dataset.held = String(on); change.current(key, on) }
  useEffect(() => {
    if (active) return
    fingers.current.clear()
    for (const key of KEYS) show(key, false)
  }, [active])
  const drop = (id: number) => {
    const key = fingers.current.get(id); if (!key) return
    fingers.current.delete(id); if (!held(key)) show(key, false)
  }
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (!active || fingers.current.has(e.pointerId) || (e.pointerType === 'mouse' && e.button !== 0)) return
    e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId)
    const { key } = nearest(KEYS.map(key => { const r = element(key).getBoundingClientRect(); return { key, x: r.left + r.width / 2, y: r.top + r.height / 2 } }), e.clientX, e.clientY)
    fingers.current.set(e.pointerId, key); show(key, true)
  }
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const from = fingers.current.get(e.pointerId); if (!from || from === 'c') return
    const to = from === 'a' ? 'b' : 'a', r = element(to).getBoundingClientRect()
    // Right inside the other one, not just closer to it: a thumb that rolls must not change the move.
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return
    fingers.current.set(e.pointerId, to); if (!held(from)) show(from, false); show(to, true)
  }
  const up = (e: PointerEvent<HTMLDivElement>) => drop(e.pointerId)
  return <div ref={box} className="clash-buttons" role="group" aria-label={`P${player + 1} botones`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up} onContextMenu={(e: MouseEvent) => e.preventDefault()}>
    {KEYS.map(key => <button key={key} type="button" className={`clash-btn clash-btn-${key}`} data-player={player} disabled={!active} aria-label={`P${player + 1} ${LABEL[key]}`}>{LABEL[key]}{hands !== 'touch' && <kbd>{nameOf(hands, player, key)}</kbd>}</button>)}
  </div>
}
