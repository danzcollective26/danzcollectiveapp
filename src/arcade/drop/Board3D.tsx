import { useEffect, useImperativeHandle, useRef, useState, type MouseEvent as ReactMouseEvent, type Ref, type RefObject } from 'react'
import { DEFENSES, ENEMIES, MAPS, towerName, type DefenseType, type DropEvent, type DropState } from './engine'
import { createDropStage, type DropStage, type Insets, type Pace, type StageView } from './stage3d'

export type Board3DHandle = { event: (e: DropEvent, game: DropState) => void }
type Label = { id: number; x: number; y: number; text: string; kind: 'cash' | 'leak' }

/**
 * The 3D board: a full-screen canvas behind the bars, with real buttons over the pads. The canvas
 * reads the live state on its own clock, so React only renders when a number on the bars changes.
 */
export default function Board3D({ ref, live, game, view, selected, running, reduced, floaters, banner, mikeOn, onPad, onFail, pace }: {
  ref: Ref<Board3DHandle>; live: RefObject<DropState>; game: DropState; view: StageView; selected: DefenseType; running: boolean; reduced: boolean
  floaters: readonly Label[]; banner: string | null; mikeOn: boolean; onPad: (pad: number) => void; /** lost: it was working and the phone took the 3D away. */ onFail: (lost: boolean) => void
  /** How far the picture is between two steps of the rules. */ pace: RefObject<Pace>
}) {
  const host = useRef<HTMLDivElement>(null), stage = useRef<DropStage | null>(null), looking = useRef(view), fail = useRef(onFail)
  looking.current = view; fail.current = onFail
  // Bumped when the camera moves (resize, turn, another night) so the buttons follow their pads.
  const [, setLayout] = useState(0), night = useRef(game.difficulty)
  const map = MAPS[game.difficulty]
  useImperativeHandle(ref, () => ({ event: (e, g) => stage.current?.event(e, g) }), [])

  useEffect(() => {
    const box = host.current; if (!box) return
    const made = createDropStage(box, { reduced, onLost: () => fail.current(true) })
    if (!made) { fail.current(false); return }
    stage.current = made
    const root = box.closest('.drop-game')!, bars = ['.drop-top', '.drop-ticker', '.drop-controls'].map(s => root.querySelector<HTMLElement>(s)).filter(b => b !== null)
    const fit = () => {
      const all = box.getBoundingClientRect(), [top, ticker, controls] = bars.map(b => b.getBoundingClientRect())
      if (!all.width || !all.height || !controls) return
      const side = controls.left > all.width * .4
      const insets: Insets = side ? { top: 8, bottom: 8, left: 8, right: all.right - controls.left + 8 } : { top: top.bottom + 4, bottom: all.bottom - Math.min(ticker.top, controls.top) + 4, left: 5, right: 5 }
      made.resize(all.width, all.height, insets); setLayout(n => n + 1)
    }
    fit(); const watch = new ResizeObserver(fit); watch.observe(box); for (const b of bars) watch.observe(b)
    let frame = 0, last = performance.now(), time = 0, still = 0
    const tick = (t: number) => {
      frame = requestAnimationFrame(tick)
      const dt = Math.min(.1, Math.max(0, (t - last) / 1000)), g = live.current; last = t
      // A paused or finished night settles for a moment and then stops drawing.
      still = g.phase === 'build' || g.phase === 'wave' ? 0 : still + dt
      if (document.hidden || still > (g.phase === 'paused' ? .3 : 2.5)) return
      time += dt; made.render(g, looking.current, time, dt, pace.current)
      if (night.current !== g.difficulty) { night.current = g.difficulty; setLayout(n => n + 1) }
    }
    frame = requestAnimationFrame(tick); made.render(live.current, looking.current, 0, 0); setLayout(n => n + 1)
    return () => { cancelAnimationFrame(frame); watch.disconnect(); made.dispose(); stage.current = null }
  }, [live, reduced, pace])

  const at = (p: { x: number; y: number }, height = 0) => stage.current?.project(p, height) ?? { x: -99, y: -99 }
  /** Taps that miss a pad by a little go to the nearest one. */
  const near = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (!running || (e.target as Element).closest('button')) return
    const box = e.currentTarget.getBoundingClientRect(), x = e.clientX - box.left, y = e.clientY - box.top; let best = -1, far = 40
    map.pads.forEach((p, i) => { for (const h of [0, .8]) { const q = at(p, h), d = Math.hypot(q.x - x, q.y - y); if (d < far) { far = d; best = i } } })
    onPad(best)
  }
  const boss = game.enemies.find(e => ENEMIES[e.type].boss)
  return <div ref={host} className="drop-stage3d" onClick={near} role="group" aria-label={`${map.name}: ${game.defenses.length} defensas y ${game.enemies.length} colados en pista`}>
    {map.pads.map((p, i) => {
      const d = game.defenses.find(x => x.pad === i), q = at(p, d ? .35 : 0)
      return <button key={i} type="button" className={`drop-pad drop-pad3d${d ? ' is-built' : ''}${view.plan?.pad === i ? ' is-plan' : ''}`} style={{ left: q.x, top: q.y }} tabIndex={running ? 0 : -1} onClick={() => onPad(i)}
        aria-label={d ? `${towerName(d)} nivel ${d.level}: ver, mejorar o vender` : `Placa ${i + 1}: ${view.plan?.pad === i ? 'confirmar y montar' : 'ver el alcance de'} ${DEFENSES[selected].name} por ${DEFENSES[selected].cost}`}><span className="drop-pad-hit"/></button>
    })}
    <div className="drop-labels" aria-hidden="true">
      {floaters.map(f => { const q = at(f, .8); return <span key={f.id} className={`drop-pop3d is-${f.kind}`} style={{ left: q.x, top: q.y }}>{f.text}</span> })}
      {mikeOn ? <strong className="drop-banner3d is-mike">¡MIKE LO PARA TODO!</strong> : banner && <strong key={banner} className="drop-banner3d">{banner}</strong>}
    </div>
    {boss && <div className="drop-boss3d" role="img" aria-label={`El Segurata: ${Math.ceil(boss.hp)} de ${Math.ceil(boss.maxHp)}`} style={{ top: topOf(host.current) }}><i style={{ transform: `scaleX(${Math.max(0, boss.hp / boss.maxHp)})` }}/><b>EL SEGURATA</b></div>}
  </div>
}
/** Just under the top bar on a phone, at the top edge when the bars are at the side. */
function topOf(box: HTMLElement | null) {
  const bar = box?.closest('.drop-game')?.querySelector('.drop-top')?.getBoundingClientRect(); if (!box || !bar) return 8
  return bar.left > box.clientWidth * .4 ? 10 : bar.bottom + 6
}
