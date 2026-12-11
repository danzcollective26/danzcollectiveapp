import { useEffect, useRef, type MouseEvent, type PointerEvent } from 'react'
import VersusJoystick from '../VersusJoystick'
import type { Axis } from './engine'

export type ClashControlKind = 'arrows' | 'joystick'
export interface PadValue { x: Axis; y: Axis }
const digital = (v: number): Axis => (v > 0.38 ? 1 : v < -0.38 ? -1 : 0)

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
    if (Math.hypot(dx, dy) < 0.22) { set({ x: 0, y: 0 }); return }
    const angle = Math.atan2(dy, dx), sector = Math.round(angle / (Math.PI / 4))
    const dirs: Array<[Axis, Axis]> = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]]
    const [x, y] = dirs[(sector + 8) % 8]
    set({ x, y })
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
  if (kind === 'joystick') return <div className="clash-stick"><VersusJoystick player={player} active={active} keyboardEnabled={false} keyboardHelp="Arrastra: izquierda/derecha para moverte, arriba para saltar, abajo para agacharte." onChange={v => onChange({ x: digital(v.x), y: digital(v.y) })} /></div>
  return <ArrowPad player={player} active={active} onChange={onChange} />
}

type Button = 'a' | 'b' | 'c' | 'low'
const LABEL: Record<Button, string> = { a: 'GOLPE', b: 'ESPECIAL', c: 'DROP', low: 'BARRIDO' }

/** Hold buttons: each owns its finger; release, cancel or losing capture lets go. */
export function ClashButtons({ player, active, onChange }: { player: 0 | 1; active: boolean; onChange: (button: Button, held: boolean) => void }) {
  const owners = useRef<Record<Button, number | null>>({ a: null, b: null, c: null, low: null })
  const change = useRef(onChange); change.current = onChange
  useEffect(() => {
    if (active) return
    for (const key of ['a', 'b', 'c', 'low'] as Button[]) { owners.current[key] = null; change.current(key, false) }
  }, [active])
  const handlers = (key: Button) => ({
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      if (!active || owners.current[key] !== null) return
      e.preventDefault(); owners.current[key] = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId)
      e.currentTarget.dataset.held = 'true'; change.current(key, true)
    },
    onPointerUp: (e: PointerEvent<HTMLButtonElement>) => release(e, key),
    onPointerCancel: (e: PointerEvent<HTMLButtonElement>) => release(e, key),
    onLostPointerCapture: (e: PointerEvent<HTMLButtonElement>) => release(e, key),
    onClick: (e: MouseEvent) => { if (!e.detail && active) { change.current(key, true); change.current(key, false) } },
    onContextMenu: (e: MouseEvent) => e.preventDefault(),
  })
  const release = (e: PointerEvent<HTMLButtonElement>, key: Button) => {
    if (owners.current[key] !== e.pointerId) return
    owners.current[key] = null; e.currentTarget.dataset.held = 'false'; change.current(key, false)
  }
  return <div className="clash-buttons" role="group" aria-label={`P${player + 1} botones`}>
    {(['c', 'low', 'b', 'a'] as Button[]).map(key => <button key={key} type="button" className={`clash-btn clash-btn-${key}`} data-player={player} disabled={!active} aria-label={`P${player + 1} ${LABEL[key]}`} {...handlers(key)}>{LABEL[key]}</button>)}
  </div>
}
