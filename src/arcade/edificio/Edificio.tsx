import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { BuildingAudio } from './audio.ts'
import {
  awayEarnings, build, canTour, capacityOf, catchDisc, cheer, cityOf, collectAway, countFor, createBuilding, DROP_SECONDS, goalOf, goOnTour, incomeOf, liftIsShort, MAX_LEVEL, nextBuild, parse, priceOf,
  productionOf, rateOf, SAVE_KEY, serialize, short, startDrop, step, topFloor, tourTimes, tripTime, upgrade, type Building,
} from './engine.ts'
import { CITIES, FLOORS, MILESTONES, stageOf, TOP } from './floors.ts'
import { createStage, type Stage } from './stage.ts'
import './edificio.css'

/**
 * IDLE STUDIO · EL EDIFICIO. New version made from zero, next to the isometric one (src/arcade/idle).
 * It keeps its own save and gives no DANZPOINTS.
 */
type Mode = 1 | 10 | 'max'
type Panel = 'team' | 'tour' | 'away' | 'reset' | null
type Hud = { loops: number; income: number; hype: number; drop: number; levels: number[]; goal: ReturnType<typeof goalOf>; next: number | null; prices: number[]; counts: number[]; short: boolean; tour: boolean }
type Pop = { id: number; x: number; y: number; text: string; kind: 'coin' | 'big' | 'note' }
type Talk = { id: number; floor: number; who: string; text: string }

const MODES: Mode[] = [1, 10, 'max']
const load = () => { try { return parse(localStorage.getItem(SAVE_KEY)) } catch { return null } }
const save = (b: Building) => { try { localStorage.setItem(SAVE_KEY, serialize(b, Date.now())) } catch { /* Private mode: the game goes on without saving. */ } }
const hudOf = (b: Building, mode: Mode): Hud => {
  const counts = FLOORS.map((_, i) => b.levels[i] > 0 ? countFor(b, i, mode) : 0)
  return { loops: b.loops, income: incomeOf(b), hype: b.hype, drop: b.drop, levels: [...b.levels], goal: goalOf(b), next: nextBuild(b), counts, prices: counts.map((n, i) => n > 0 ? priceOf(b, i, n) : 0), short: liftIsShort(b), tour: canTour(b) }
}
const Coin = () => <i className="ed-coin" aria-hidden="true" />
const Arrow = () => <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true"><path d="M6 1 11 6.5H8V11H4V6.5H1z" fill="currentColor" /></svg>
const Speaker = ({ on }: { on: boolean }) => <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3.5 9.5v5H7l5 4v-13l-5 4z" fill="currentColor" />{on ? <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.3 6.3a8 8 0 0 1 0 11.4" /> : <path d="m16 9.5 5 5m0-5-5 5" />}</svg>

export default function Edificio({ onExit }: { onExit: () => void }) {
  const host = useRef<HTMLDivElement>(null), stage = useRef<Stage | null>(null), audio = useRef<BuildingAudio | null>(null), chips = useRef<(HTMLDivElement | null)[]>([]), roof = useRef<HTMLButtonElement>(null), bubble = useRef<HTMLDivElement>(null), sheet = useRef<HTMLElement>(null)
  const [first] = useState(() => { const saved = load(), b = saved?.building ?? createBuilding(), away = saved ? awayEarnings(b, (Date.now() - saved.savedAt) / 1000) : 0; return { b, away } })
  const game = useRef(first.b), mode = useRef<Mode>(1), popId = useRef(0), focused = useRef<number | null>(null), talkRef = useRef<Talk | null>(null)
  const [buy, setBuy] = useState<Mode>(1), [hud, setHud] = useState(() => hudOf(first.b, 1)), [ready, setReady] = useState(false), [failed, setFailed] = useState(false)
  const [focus, setFocus] = useState<number | null>(null), [panel, setPanel] = useState<Panel>(first.away > 0 ? 'away' : null), [away, setAway] = useState(first.away), [pops, setPops] = useState<Pop[]>([]), [talk, setTalk] = useState<Talk | null>(null), [sound, setSound] = useState(false), [banner, setBanner] = useState<{ id: number; title: string; line: string } | null>(null)
  const refresh = useCallback(() => setHud(hudOf(game.current, mode.current)), [])
  const pop = useCallback((x: number, y: number, text: string, kind: Pop['kind'] = 'coin') => { const id = ++popId.current; setPops(list => [...list.slice(-11), { id, x, y, text, kind }]); window.setTimeout(() => setPops(list => list.filter(p => p.id !== id)), 1100) }, [])
  const announce = useCallback((title: string, line: string) => { const id = ++popId.current; setBanner({ id, title, line }); window.setTimeout(() => setBanner(now => now?.id === id ? null : now), 2600) }, [])
  const look = useCallback((floor: number | null) => { focused.current = floor; setFocus(floor); stage.current?.focus(floor) }, [])

  useEffect(() => {
    const el = host.current; if (!el) return
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches, view = createStage(el, game.current, calm)
    if (!view) { setFailed(true); return }
    stage.current = view; const sounds = audio.current = new BuildingAudio()
    let frame = 0, last = performance.now(), hudAt = 0, saveAt = last, talkAt = last + 6000, sold = 0, soldAt = 0, live = true
    void view.ready.then(() => { if (live) setReady(true) })
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop)
      const b = game.current, dt = Math.min(0.25, Math.max(0, (now - last) / 1000)); last = now
      for (const e of step(b, dt)) {
        if (e.type === 'sale') sold += e.amount
        else if (e.type === 'disc') announce('¡Disco de oro!', 'Tócalo antes de que se vaya')
        else if (e.type === 'drop-end') refresh()
      }
      if (sold > 0 && now - soldAt > 260) { const p = view.place(0, 'right'); if (p.seen) pop(p.x - 14, p.y - 60, `+${short(sold)}`); sounds.coin(); sold = 0; soldAt = now }
      sounds.floors = topFloor(b) + 1; sounds.drop = b.drop > 0
      view.render(b, Math.min(0.05, dt), now)
      const crowded = focused.current !== null, floorLine = el.clientHeight - (el.clientWidth > 820 || el.clientHeight <= 480 ? 20 : 112)
      chips.current.forEach((chip, i) => { if (!chip) return; const l = view.place(i, 'left'), r = view.place(i, 'right'); chip.style.transform = `translate3d(${l.x.toFixed(1)}px,${l.y.toFixed(1)}px,0)`; chip.style.width = `${Math.max(150, r.x - l.x).toFixed(0)}px`; chip.style.visibility = l.seen && !crowded && l.y < floorLine ? 'visible' : 'hidden' })
      if (roof.current) { const p = view.place(0, 'roof'); roof.current.style.transform = `translate3d(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px,0) translate(-50%,-50%)`; roof.current.style.visibility = p.seen && !crowded && p.y > (floorLine < el.clientHeight - 100 ? 146 : 30) && p.y < floorLine ? 'visible' : 'hidden' }
      if (bubble.current && talkRef.current) { const p = view.place(talkRef.current.floor + 1, 'left'); bubble.current.style.transform = `translate3d(${(p.x + 16).toFixed(1)}px,${(p.y + (talkRef.current.floor === TOP ? -46 : 22)).toFixed(1)}px,0)`; bubble.current.style.visibility = p.seen && p.y > (el.clientWidth > 820 ? 0 : 118) ? 'visible' : 'hidden' }
      if (now - hudAt > 160) { hudAt = now; refresh() }
      if (now - saveAt > 4000) { saveAt = now; save(b) }
      if (now > talkAt) {
        talkAt = now + 11000 + Math.random() * 7000
        const open = FLOORS.map((_, i) => i).filter(i => b.levels[i] > 0 && (focused.current === null || focused.current === i) && view.place(i, 'left').seen), floor = open[Math.floor(Math.random() * open.length)]
        // Only whoever is already in the room talks.
        if (floor !== undefined) { const lines = FLOORS[floor].lines.filter((_, i) => i !== 1 || stageOf(b.levels[floor]) > 0), line = lines[Math.floor(Math.random() * lines.length)], said = { id: ++popId.current, floor, ...line }; talkRef.current = said; setTalk(said); window.setTimeout(() => { if (talkRef.current?.id === said.id) { talkRef.current = null; setTalk(null) } }, 4200) }
      }
    }
    frame = requestAnimationFrame(loop)
    const observer = new ResizeObserver(() => view.resize()); observer.observe(el)
    let hiddenAt = 0
    const visibility = () => {
      if (document.hidden) { hiddenAt = Date.now(); save(game.current); cancelAnimationFrame(frame); if (sounds.on) { sounds.stop(); setSound(false) } }
      else { cancelAnimationFrame(frame); last = performance.now(); const gone = hiddenAt ? awayEarnings(game.current, (Date.now() - hiddenAt) / 1000) : 0; hiddenAt = 0; if (gone > 0) { setAway(before => before + gone); setPanel('away') } frame = requestAnimationFrame(loop) }
    }
    const leave = () => save(game.current)
    document.addEventListener('visibilitychange', visibility); window.addEventListener('pagehide', leave)
    return () => { live = false; cancelAnimationFrame(frame); observer.disconnect(); document.removeEventListener('visibilitychange', visibility); window.removeEventListener('pagehide', leave); leave(); view.dispose(); sounds.dispose(); stage.current = null }
  }, [announce, pop, refresh])

  // The room stays clear of the sheet, whatever its height.
  useEffect(() => { const h = host.current?.clientHeight ?? 1, wide = (host.current?.clientWidth ?? 0) > 820; stage.current?.setInset(focus !== null ? wide ? 0.02 : 0.06 : wide ? 0.04 : 0.16, focus !== null && !wide ? Math.min(0.5, (sheet.current?.offsetHeight ?? 0) / h) : 0.06) }, [focus, ready])

  const doUpgrade = (floor: number) => {
    const b = game.current, before = b.levels[floor], count = countFor(b, floor, mode.current)
    if (!upgrade(b, floor, count)) return
    const after = b.levels[floor], passed = MILESTONES.find(m => before < m && after >= m), room = stageOf(after) > stageOf(before)
    stage.current?.cheer(floor)
    if (passed) { audio.current?.milestone(); stage.current?.party(floor); announce(`${FLOORS[floor].name} · nivel ${passed}`, room ? `${FLOORS[floor].extras[stageOf(after) - 1]}. ${floor ? 'Produce el doble' : 'Carga más'}` : floor ? 'Produce el doble' : 'Carga más') }
    else audio.current?.buy()
    navigator.vibrate?.(passed ? 30 : 8); refresh(); save(b)
  }
  const doBuild = () => {
    const b = game.current, floor = build(b); if (floor === null) return
    look(null); stage.current?.land(floor); window.setTimeout(() => { audio.current?.thud(); navigator.vibrate?.(45) }, 750); announce(`¡${FLOORS[floor].name} abierto!`, 'Una planta más y un sonido nuevo en la mezcla'); refresh(); save(b)
  }
  const doDrop = () => { if (!startDrop(game.current)) return; look(null); audio.current?.riser(); stage.current?.party(); announce('¡DROP!', `Todo por 4 durante ${DROP_SECONDS} segundos`); navigator.vibrate?.([30, 40, 80]); refresh() }
  const doTour = () => { const next = goOnTour(game.current); if (!next) return; game.current = next; look(null); setPanel(null); save(next); stage.current?.setCity(next.tour % CITIES.length); announce(`¡Hola, ${cityOf(next).name}!`, `Todo vale ×${tourTimes(next.tour)} para siempre`); refresh() }
  const doReset = () => { game.current = createBuilding(); save(game.current); look(null); setPanel(null); stage.current?.setCity(0); refresh() }
  const takeAway = () => { collectAway(game.current, away); setAway(0); setPanel(null); audio.current?.milestone(); refresh() }
  const toggleSound = () => { const a = audio.current; if (!a) return; if (a.on) a.stop(); else a.start(); setSound(a.on) }
  const cycle = () => { const next = MODES[(MODES.indexOf(mode.current) + 1) % 3]; mode.current = next; setBuy(next); refresh() }

  /* fingers: drag to climb the building, turn it sideways, pinch to zoom, tap to cheer */
  const touches = useRef(new Map<number, { x: number; y: number }>()), press = useRef({ x: 0, y: 0, moved: false, vy: 0, at: 0, gap: 0 })
  const at = (e: PointerEvent) => { const r = host.current!.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top } }
  const down = (e: PointerEvent) => { e.currentTarget.setPointerCapture(e.pointerId); const p = at(e); touches.current.set(e.pointerId, p); if (touches.current.size === 1) press.current = { ...p, moved: false, vy: 0, at: performance.now(), gap: 0 }; else press.current.moved = true }
  const moveTo = (e: PointerEvent) => {
    const before = touches.current.get(e.pointerId); if (!before) return
    const p = at(e), s = press.current; touches.current.set(e.pointerId, p)
    if (touches.current.size > 1) { const [a, b] = [...touches.current.values()], gap = Math.hypot(a.x - b.x, a.y - b.y); if (s.gap) stage.current?.zoom(gap / s.gap); s.gap = gap; return }
    if (!s.moved && Math.hypot(p.x - s.x, p.y - s.y) < 9) return
    if (!s.moved) { s.moved = true; if (focused.current !== null && Math.abs(p.y - s.y) > Math.abs(p.x - s.x)) look(null) }
    const now = performance.now(), dt = Math.max(1, now - s.at); s.at = now; s.vy = s.vy * 0.6 + (p.y - before.y) / dt * 1000 * 0.4; stage.current?.drag(p.x - before.x, p.y - before.y)
  }
  const up = (e: PointerEvent) => {
    const known = touches.current.delete(e.pointerId); if (!known || touches.current.size) return
    const s = press.current, p = at(e), b = game.current
    if (s.moved) { if (performance.now() - s.at < 80) stage.current?.fling(s.vy); return }
    if (e.type === 'pointercancel') return
    const hit = stage.current?.pick(p.x, p.y)
    if (!hit) { look(null); return }
    if ('disc' in hit) { const prize = catchDisc(b); if (prize) { pop(p.x, p.y, `+${short(prize)}`, 'big'); audio.current?.milestone(); stage.current?.party(Math.floor(topFloor(b) / 2)); refresh() } return }
    if (hit.floor > TOP || b.levels[hit.floor] < 1) { look(null); return }
    const amount = cheer(b, hit.floor); stage.current?.cheer(hit.floor); audio.current?.tap(); navigator.vibrate?.(6)
    pop(p.x, p.y - 12, amount ? `+${short(amount)}` : '¡Venga!', 'note'); if (focused.current !== hit.floor) look(hit.floor)
  }
  useEffect(() => { const key = (e: KeyboardEvent) => { if (e.key !== 'Escape') return; if (panel && panel !== 'away') setPanel(null); else if (focused.current !== null) look(null); else onExit() }; window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key) }, [look, onExit, panel])

  const b = game.current, city = cityOf(b), full = hud.hype >= 100, open = focus !== null ? FLOORS[focus] : null, level = focus !== null ? hud.levels[focus] : 0
  const mark = MILESTONES.find(m => m > level), from = [...MILESTONES].reverse().find(m => m <= level) ?? 1
  const gain = focus === null ? '' : focus === 0 ? `${short(capacityOf(b))} → ${short(capacityOf(b, level + hud.counts[0]))} por viaje` : `${short(rateOf(b, focus))} → ${short(rateOf(b, focus, Math.min(MAX_LEVEL, level + hud.counts[focus])))} por segundo`

  return <div className={`ed-root${hud.drop > 0 ? ' is-drop' : ''}`} role="application" aria-label="Idle Studio, El Edificio">
    <div ref={host} className="ed-view" onPointerDown={down} onPointerMove={moveTo} onPointerUp={up} onPointerCancel={up} onWheel={e => { if (e.ctrlKey) stage.current?.zoom(e.deltaY < 0 ? 1.08 : 0.93); else stage.current?.drag(0, -e.deltaY * 0.6) }} />
    <div className="ed-shade" aria-hidden="true" />

    {ready && <div className="ed-tags">
      {FLOORS.map((f, i) => hud.levels[i] > 0 && <div key={f.id} ref={el => { chips.current[i] = el }} className="ed-tag" style={{ '--tone': f.color } as CSSProperties}>
        <span className="ed-name"><b>{f.name}</b><em>{hud.levels[i]}</em></span>
        {hud.levels[i] < MAX_LEVEL && <button type="button" className={`ed-up${hud.prices[i] <= hud.loops ? ' can' : ''}`} disabled={hud.prices[i] > hud.loops} onClick={() => doUpgrade(i)} aria-label={`Mejorar ${f.name} por ${short(hud.prices[i])} Loops`}><Arrow />{short(hud.prices[i])}{hud.counts[i] > 1 && <small>×{hud.counts[i]}</small>}</button>}
      </div>)}
      {hud.next !== null && <button ref={roof} type="button" className={`ed-build${FLOORS[hud.next].build <= hud.loops ? ' can' : ''}`} style={{ '--tone': FLOORS[hud.next].color } as CSSProperties} disabled={FLOORS[hud.next].build > hud.loops} onClick={doBuild}><span>Construir <b>{FLOORS[hud.next].name}</b></span><strong><Coin />{short(FLOORS[hud.next].build)}</strong></button>}
      {talk && <div ref={bubble} key={talk.id} className="ed-talk"><p><b>{talk.who}</b> {talk.text}</p></div>}
    </div>}

    <header className="ed-top">
      <button type="button" className="ed-round" onClick={onExit} aria-label="Salir del juego">←</button>
      <div className="ed-money"><strong aria-label={`${short(hud.loops)} Loops`}><Coin />{short(hud.loops)}</strong><small>{hud.income < 10 ? hud.income.toFixed(1).replace('.', ',') : short(hud.income)} por segundo</small></div>
      <button type="button" className="ed-round" onClick={toggleSound} aria-pressed={sound} aria-label={sound ? 'Quitar música' : 'Poner música'}><Speaker on={sound} /></button>
      {!(hud.goal.floor === hud.next && hud.goal.share >= 1) && <button type="button" className="ed-goal" onClick={() => { if (hud.tour) setPanel('tour'); else if (hud.goal.floor === hud.next) { look(null); stage.current?.climb() } else if (hud.goal.floor <= TOP && hud.levels[hud.goal.floor] > 0) look(hud.goal.floor) }}><span>{hud.goal.text}</span><i style={{ transform: `scaleX(${hud.goal.share})` }} /></button>}
    </header>
    {banner && <div key={banner.id} className="ed-banner" role="status"><strong>{banner.title}</strong><span>{banner.line}</span></div>}
    {pops.map(p => <span key={p.id} className={`ed-pop is-${p.kind}`} style={{ left: p.x, top: p.y }} aria-hidden="true">{p.kind !== 'note' && <Coin />}{p.text}</span>)}

    {open && focus !== null ? <section ref={sheet} className="ed-sheet" style={{ '--tone': open.color } as CSSProperties} aria-label={open.name}>
      <button type="button" className="ed-close" onClick={() => look(null)} aria-label="Ver todo el edificio">×</button>
      <h2>{open.name}<em>Nivel {level}</em></h2>
      <p className="ed-line">{focus === 0 ? hud.short ? 'Llegan más cajas de las que caben: súbelo.' : 'El montacargas baja las cajas y la furgoneta paga.' : `Hacen ${open.product.toLowerCase()}. Toca la sala para animarles.`}</p>
      {mark ? <div className="ed-mark"><span><b>Nivel {mark}</b> {stageOf(mark) > stageOf(level) ? open.extras[stageOf(mark) - 1] : ''} {focus ? '×2' : 'más carga'}</span><i><u style={{ transform: `scaleX(${(level - from) / (mark - from)})` }} /></i></div> : null}
      {level < MAX_LEVEL ? <div className="ed-buy"><button type="button" className="ed-mode" onClick={cycle} aria-label="Cuántos niveles comprar">{buy === 'max' ? 'Máx' : `×${buy}`}</button><button type="button" className="ed-main" disabled={hud.prices[focus] > hud.loops} onClick={() => doUpgrade(focus)}><span>Mejorar{hud.counts[focus] > 1 ? ` ×${hud.counts[focus]}` : ''}<small>{gain}</small></span><strong><Coin />{short(hud.prices[focus])}</strong></button></div> : <p className="ed-line">Al máximo. Aquí ya no cabe nada más.</p>}
    </section> : <nav className="ed-bar" aria-label="Controles">
      <button type="button" className="ed-side" onClick={cycle} aria-label="Cuántos niveles comprar"><b>{buy === 'max' ? 'Máx' : `×${buy}`}</b><span>Mejorar</span></button>
      <button type="button" className={`ed-drop${full ? ' is-full' : ''}`} style={{ '--fill': hud.drop > 0 ? hud.drop / DROP_SECONDS : hud.hype / 100 } as CSSProperties} disabled={!full || hud.drop > 0} onClick={doDrop} aria-label={full ? 'Soltar el DROP' : `DROP al ${Math.floor(hud.hype)} %`}><b>DROP</b><span>{hud.drop > 0 ? `${Math.ceil(hud.drop)} s` : full ? '¡Suéltalo!' : `${Math.floor(hud.hype)} %`}</span></button>
      <button type="button" className={`ed-side${hud.tour ? ' is-hot' : ''}`} onClick={() => setPanel(hud.tour ? 'tour' : 'team')}><b>{hud.tour ? '¡Gira!' : city.name}</b><span>Edificio</span></button>
    </nav>}

    {panel && <div className="ed-over" onClick={e => { if (e.target === e.currentTarget && panel !== 'away') setPanel(null) }}><section className="ed-panel" role="dialog" aria-modal="true">
      {panel === 'away' && <><h2>Mientras no estabas</h2><p>El edificio ha seguido currando a medio gas.</p><strong className="ed-prize"><Coin />{short(away)}</strong><button type="button" className="ed-main is-wide" onClick={takeAway}>Cobrar</button></>}
      {panel === 'team' && <><button type="button" className="ed-close" onClick={() => setPanel(null)} aria-label="Cerrar">×</button><h2>{city.name}</h2><p>{city.line} {short(productionOf(b))}/s fabricados, {short(capacityOf(b) / tripTime(b))}/s que caben en el montacargas.</p>
        <ol className="ed-list">{[...FLOORS.keys()].reverse().map(i => { const f = FLOORS[i], lv = hud.levels[i]; return <li key={f.id} className={lv ? '' : 'is-shut'} style={{ '--tone': f.color } as CSSProperties}><button type="button" disabled={!lv} onClick={() => { setPanel(null); look(i) }}><b>{f.name}</b><span>{lv ? stageOf(lv) < 3 ? `Nivel ${[10, 25, 50][stageOf(lv)]}: ${f.extras[stageOf(lv) as 0 | 1 | 2]}` : 'Sala completa' : `Se construye por ${short(f.build)}`}</span><em>{lv || '–'}</em></button></li> })}</ol>
        <button type="button" className="ed-link" onClick={() => setPanel('reset')}>Empezar de cero</button><small className="ed-note">Los Loops son del juego: sin valor real ni canje.</small></>}
      {panel === 'tour' && <><button type="button" className="ed-close" onClick={() => setPanel(null)} aria-label="Cerrar">×</button><h2>De gira a {CITIES[(b.tour + 1) % CITIES.length].name}</h2><p>{CITIES[(b.tour + 1) % CITIES.length].line} Levantas un edificio nuevo desde abajo y todo vale ×{tourTimes(b.tour + 1)} para siempre.</p><button type="button" className="ed-main is-wide" onClick={doTour}>Irse de gira</button><button type="button" className="ed-link" onClick={() => setPanel(null)}>Me quedo un rato más</button></>}
      {panel === 'reset' && <><h2>¿Empezar de cero?</h2><p>Se borra este edificio y las giras. El Idle Studio de siempre no se toca.</p><button type="button" className="ed-main is-wide" onClick={() => setPanel(null)}>No, seguir</button><button type="button" className="ed-link" onClick={doReset}>Sí, borrar</button></>}
    </section></div>}
    {!ready && <div className="ed-load" role="status">{failed ? <><p>Este navegador no puede dibujar en 3D.</p><button type="button" className="ed-main" onClick={onExit}>Volver</button></> : <><img src="/brand/danz-flower.svg" alt="" width="72" height="72" /><p>Encendiendo las luces…</p></>}</div>}
  </div>
}
