import { useEffect, useRef, type MouseEvent, type PointerEvent } from 'react'
import VersusJoystick from '../VersusJoystick'
import { eightWay, nearest, type PadValue } from './pad'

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

export function ClashDirection({ player, kind, active, onChange }: { player: 0 | 1; kind: ClashControlKind; active: boolean; onChange: (v: PadValue) => void }) {
  if (kind === 'joystick') return <div className="clash-stick"><VersusJoystick player={player} active={active} keyboardEnabled={false} keyboardHelp="Arrastra: izquierda/derecha para moverte, arriba para saltar, abajo para agacharte." floating onChange={v => onChange(eightWay(v.x, v.y, 0.3))} /></div>
  return <ArrowPad player={player} active={active} onChange={onChange} />
}

type Button = 'a' | 'b' | 'c'
const LABEL: Record<Button, string> = { a: 'GOLPE', b: 'ESPECIAL', c: 'DROP' }

const KEYS = ['c', 'b', 'a'] as const

/**
 * The three buttons are one surface: a touch anywhere on it, gaps included, presses the nearest one.
 * Each finger owns one button and can slide between GOLPE and ESPECIAL; DROP only answers to a tap.
 */
export function ClashButtons({ player, active, onChange }: { player: 0 | 1; active: boolean; onChange: (button: Button, held: boolean) => void }) {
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
    {KEYS.map(key => <button key={key} type="button" className={`clash-btn clash-btn-${key}`} data-player={player} disabled={!active} aria-label={`P${player + 1} ${LABEL[key]}`}>{LABEL[key]}</button>)}
  </div>
}
