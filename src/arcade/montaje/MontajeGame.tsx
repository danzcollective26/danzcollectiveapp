import { useEffect, useRef, useState } from 'react'
import ArcadeLobby, { type LobbyMode } from '../ArcadeLobby'
import { requestArcadeFullscreen } from '../arcadeFullscreen'
import { pulse } from '../../feel/haptics'
import { createAudio, readMusic } from './audio'
import { NIGHT, NO_INPUT, STEP, TUNING, createGame, daySeed, multiplier, recordRun, emptyRecords, step, takeEvents, type Game, type Records } from './engine'
import { createRenderer } from './render'
import './montaje.css'

/**
 * MONTAJE · prueba jugable (pantalla 1, EL ANDAMIO). Sube el andamio con LUISMÍSIL, salta lo que
 * BAULDOZER suelta rampa abajo y llega a la cabina antes de que abran las puertas. Al llegar empieza
 * otra vuelta más rápida. Práctica local: récords y fantasma en este navegador, sin DANZPOINTS.
 */
type Mode = 'noche' | 'reto'
const MODE_KEY = 'danz-montaje-mode-v1', RECORDS_KEY = 'danz-montaje-records-v1', GHOST_KEY = 'danz-montaje-ghost-v1', SEEN_KEY = 'danz-montaje-seen-v1'
const ART = '/arcade/montaje/portada-provisional.webp'
type Ghost = { time: number; samples: number[] }
type Hud = { score: number; lives: number; loop: number; doors: number; mult: number; drop: number; wrench: boolean; phase: Game['phase']; message: string; screen: number; sockets: [number, number] | null }
type Result = { score: number; loop: number; record: boolean; daily: boolean }

function read<T>(key: string, fallback: T): T { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) as T : fallback } catch { return fallback } }
function write(key: string, value: unknown) { try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* Local practice: storage is optional. */ } }
const today = () => daySeed(new Date())
const time = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
const hudOf = (g: Game, message: string): Hud => ({ score: g.score, lives: g.lives, loop: g.loop, doors: g.doors, mult: multiplier(g.time - g.lastScoreAt > 6 ? 0 : g.streak), drop: g.drop, wrench: g.player.wrench > 0, phase: g.phase, message, screen: g.level.number, sockets: g.sockets.length ? [g.sockets.filter(Boolean).length, g.sockets.length] : null })

export default function MontajeGame({ onBack }: { onBack: () => void }) {
  const [mode, setModeState] = useState<Mode>(() => read<string>(MODE_KEY, 'noche') === 'reto' ? 'reto' : 'noche')
  const [records, setRecords] = useState<Records>(() => ({ ...emptyRecords(), ...read<Partial<Records>>(RECORDS_KEY, {}) }))
  const [ghost, setGhost] = useState<Ghost | null>(() => read<Ghost | null>(GHOST_KEY, null))
  const [music, setMusic] = useState(readMusic)
  const [showGhost, setShowGhost] = useState(true)
  const [startAt, setStartAt] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [paused, setPaused] = useState(false)
  const [hud, setHud] = useState<Hud | null>(null)
  const [result, setResult] = useState<Result | null>(null)
  const [firstRun, setFirstRun] = useState(() => !read<boolean>(SEEN_KEY, false))
  const stage = useRef<HTMLDivElement>(null), canvasRef = useRef<HTMLCanvasElement>(null)
  const sim = useRef<Game | null>(null)
  const input = useRef({ ...NO_INPUT })
  const edges = useRef({ jump: false, drop: false })
  const pausedRef = useRef(false)
  const audio = useRef<ReturnType<typeof createAudio> | null>(null)
  const reduced = typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  pausedRef.current = paused

  const setMode = (id: string) => { const m: Mode = id === 'reto' ? 'reto' : 'noche'; setModeState(m); write(MODE_KEY, m) }
  const releaseAll = () => { input.current = { ...NO_INPUT }; edges.current = { jump: false, drop: false } }

  useEffect(() => { audio.current = createAudio(); return () => audio.current?.close() }, [])
  useEffect(() => { audio.current?.setMusic(music) }, [music])

  // Game loop: fixed 120 Hz steps, one render per animation frame.
  useEffect(() => {
    if (!playing || !canvasRef.current || !stage.current || !sim.current) return
    const g = sim.current, day = mode === 'reto' ? today() : null
    const renderer = createRenderer(canvasRef.current, reduced)
    const fit = () => { const box = stage.current!.getBoundingClientRect(); renderer.resize(box.width, box.height) }
    fit()
    const observer = new ResizeObserver(fit); observer.observe(stage.current)
    const samples: number[] = []
    let sampleClock = 0, frame = 0, last = performance.now(), acc = 0, lastHud = 0, message = ''
    const ghostSamples = showGhost && mode === 'noche' ? ghost?.samples ?? null : null
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      const dt = Math.min(0.05, (now - last) / 1000); last = now
      if (!pausedRef.current && g.phase !== 'over') {
        acc += dt
        let n = 0
        while (acc >= STEP && n < 8) {
          const inp = { ...input.current, jumpPressed: edges.current.jump, dropPressed: edges.current.drop }
          edges.current.jump = false; edges.current.drop = false
          const loopBefore = g.loop, stageBefore = g.stage
          step(g, inp, STEP)
          if (g.loop === 0 && g.stage === 0 && g.phase === 'play') { sampleClock += STEP; if (sampleClock >= 0.1) { sampleClock -= 0.1; samples.push(Math.round(g.player.x * 10) / 10, Math.round(g.player.y * 10) / 10) } }
          for (const e of takeEvents(g)) {
            renderer.event(e, g, now)
            audio.current?.event(e, g.loop)
            if (e.type === 'die') { message = e.cause === 'doors' ? '¡HAN ABIERTO LAS PUERTAS!' : e.cause === 'fall' ? 'DEMASIADA ALTURA' : '¡TE HA DADO!'; if (!reduced) pulse('confirm') }
            if (e.type === 'clear') {
              message = g.level.goal >= 0 ? `ARRIBA. PUERTAS +${e.bonus}` : `¡ESCENARIO ENCENDIDO! +${e.bonus}`
              if (loopBefore === 0 && stageBefore === 0 && mode === 'noche' && (!ghost || g.time < ghost.time)) { const next = { time: g.time, samples: samples.slice() }; write(GHOST_KEY, next); setGhost(next) }
            }
            if (e.type === 'pickup') { message = 'LLAVE: 8 s rompiendo cajas. Sin saltar ni escaleras.'; pulse('tap') }
            if (e.type === 'drop') message = '¡PICADO!'
            if (e.type === 'stage') message = `PANTALLA ${e.level.number} · ${e.level.name}${e.level.goal < 0 ? ': ENCHUFA LAS 5 TOMAS' : ''}${g.loop > 0 && g.stage === 0 ? ` · VUELTA ${g.loop + 1}` : ''}`
            if (e.type === 'life') message = '+1 VIDA'
            if (e.type === 'over') finish(g, day)
          }
          if (g.loop !== loopBefore) samples.length = 0
          acc -= STEP; n++
        }
        if (n === 8) acc = 0
      }
      renderer.draw(g, now, dt, ghostSamples)
      if (now - lastHud > 120) { lastHud = now; setHud(hudOf(g, message)) }
    }
    frame = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(frame); observer.disconnect() }
  }, [playing])

  function finish(g: Game, day: number | null) {
    const before = read<Partial<Records>>(RECORDS_KEY, {}), base = { ...emptyRecords(), ...before }
    const next = recordRun(base, g, day)
    write(RECORDS_KEY, next); setRecords(next)
    setResult({ score: g.score, loop: g.loop, record: g.score > base.best, daily: day !== null })
    setTimeout(() => { setPlaying(false); releaseAll() }, 1400)
  }

  // Pause when the page hides, the window loses focus or the phone turns; release every control.
  useEffect(() => {
    const stop = () => { if (sim.current && sim.current.phase !== 'over' && playing) setPaused(true); releaseAll() }
    const hide = () => { if (document.hidden) stop() }
    document.addEventListener('visibilitychange', hide); window.addEventListener('blur', stop); window.addEventListener('orientationchange', stop)
    return () => { document.removeEventListener('visibilitychange', hide); window.removeEventListener('blur', stop); window.removeEventListener('orientationchange', stop) }
  }, [playing])
  useEffect(() => { if (paused) releaseAll() }, [paused])

  useEffect(() => {
    if (!playing) return
    const map: Record<string, 'left' | 'right' | 'up' | 'down'> = { arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right', arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down' }
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase()
      if (k === 'escape' || k === 'p') { e.preventDefault(); setPaused(p => !p); return }
      if (pausedRef.current) return
      if (map[k]) { e.preventDefault(); input.current[map[k]] = true }
      if ((k === ' ' || k === 'z' || k === 'k') && !e.repeat) { e.preventDefault(); input.current.jump = true; edges.current.jump = true; audio.current?.resume() }
      if ((k === 'x' || k === 'shift' || k === 'l') && !e.repeat) { e.preventDefault(); edges.current.drop = true }
    }
    const up = (e: KeyboardEvent) => { const k = e.key.toLowerCase(); if (map[k]) input.current[map[k]] = false; if (k === ' ' || k === 'z' || k === 'k') input.current.jump = false }
    window.addEventListener('keydown', down); window.addEventListener('keyup', up)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up) }
  }, [playing])

  const start = () => {
    const seed = mode === 'reto' ? today() : (Math.random() * 2 ** 31) >>> 0
    sim.current = createGame(seed, NIGHT[mode === 'reto' ? 0 : startAt])
    releaseAll(); setResult(null); setPaused(false); setHud(hudOf(sim.current, firstRun ? 'Salta lo que rueda. Sube por escaleras enteras.' : ''))
    if (firstRun) { setFirstRun(false); write(SEEN_KEY, true) }
    audio.current?.resume(); requestArcadeFullscreen(); setPlaying(true)
  }

  // D-pad: one pad for the left thumb; sliding between directions works without lifting.
  const padRef = useRef<HTMLDivElement>(null)
  const [padDir, setPadDir] = useState('')
  const readPad = (e: React.PointerEvent) => {
    const box = padRef.current!.getBoundingClientRect()
    const dx = e.clientX - (box.left + box.width / 2), dy = e.clientY - (box.top + box.height / 2), dead = box.width * 0.12
    const i = input.current
    i.left = dx < -dead; i.right = dx > dead
    // Up and down win only when the thumb is clearly vertical, so walking never climbs by accident.
    i.up = dy < -dead && Math.abs(dy) > Math.abs(dx) * 0.6; i.down = dy > dead && Math.abs(dy) > Math.abs(dx) * 0.6
    setPadDir(`${i.up ? 'up ' : ''}${i.down ? 'down ' : ''}${i.left ? 'left' : ''}${i.right ? 'right' : ''}`.trim())
  }
  const padEnd = () => { Object.assign(input.current, { left: false, right: false, up: false, down: false }); setPadDir('') }
  const capture = (e: React.PointerEvent) => { e.preventDefault(); try { (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId) } catch { /* Synthetic pointer. */ } }

  const dailyBest = records.daily?.day === today() ? records.daily.best : 0
  if (!playing) {
    const modes: LobbyMode[] = [
      { id: 'noche', name: 'NOCHE DE MONTAJE', note: 'EL ANDAMIO y LA CABINA, y otra vuelta más rápida. Juega contra tu fantasma.', badge: 'PANTALLAS 1 Y 4', image: ART, stat: records.best ? `${records.best.toLocaleString('es-ES')}` : undefined },
      { id: 'reto', name: 'RETO DEL DÍA', note: 'Los mismos lanzamientos para todo el mundo hoy.', badge: 'CAMBIA A LAS 00:00', image: ART, stat: dailyBest ? `${dailyBest.toLocaleString('es-ES')}` : undefined },
    ]
    return <ArcadeLobby title="MONTAJE" eyebrow="PUERTAS A LAS 23:00 / PLATAFORMAS" art={ART} accent="#ffb627" modesLabel="Modo de MONTAJE" modes={modes} mode={mode} onMode={setMode}
      summary={mode === 'reto' ? `Reto de hoy · récord ${dailyBest.toLocaleString('es-ES')}` : `Récord ${records.best.toLocaleString('es-ES')} · mejor vuelta ${records.loop + 1}${ghost ? ` · fantasma ${time(ghost.time)}` : ''}`}
      event={result ? <p className="montaje-result">{result.record ? 'NUEVO RÉCORD · ' : ''}{result.score.toLocaleString('es-ES')} PUNTOS · VUELTA {result.loop + 1}</p> : undefined}
      onBack={onBack}
      action={{ label: result ? 'OTRA NOCHE' : 'A MONTAR', hint: 'Prueba jugable · práctica local, sin DANZPOINTS', onClick: start }}
      settings={<div className="montaje-settings">
        <label><input type="checkbox" checked={music} onChange={e => setMusic(e.target.checked)}/> Música (sigue el ritmo de los lanzamientos)</label>
        <div className="montaje-start" role="group" aria-label="Empezar en">{NIGHT.map((l, i) => <button key={l.id} type="button" aria-pressed={startAt === i} disabled={mode === 'reto'} onClick={() => setStartAt(i)}>PANTALLA {l.number}<small>{l.name}</small></button>)}</div>
        <label><input type="checkbox" checked={showGhost} onChange={e => setShowGhost(e.target.checked)}/> Fantasma de tu mejor subida (vuelta 1, modo noche)</label>
        <p>Prueba jugable: pantallas 1 (EL ANDAMIO) y 4 (LA CABINA) de 4. Las pantallas 2 y 3 están diseñadas, sin programar. Arte provisional; caras de TEKNO K.O.</p>
      </div>}
      help={<><h2>LLEGA A LA CABINA.</h2>
        <p>BAULDOZER va con prisa y suelta flight cases y bobinas rampa abajo. Sube con LUISMÍSIL hasta la cabina antes de que abran las puertas.</p>
        <p><b>Salta</b> lo que rueda: 100 puntos, 300 si saltas dos. Cada tres saltos seguidos sube el multiplicador (hasta ×4). Pasar rozando da un extra.</p>
        <p>Las cajas que <b>brillan en verde</b> van a bajar por la escalera que tienen delante. Las escaleras con <b>✕</b> están rotas: no llegan arriba.</p>
        <p>BAULDOZER suelta en el golpe del bombo; el golpe de antes se prepara (<b>¡VA!</b>).</p>
        <p>La <b>llave de carraca</b> rompe lo que tienes delante durante 8 s, pero no deja saltar ni subir escaleras. <b>PICADO</b> se carga saltando: limpia tu piso y los de al lado.</p>
        <p><b>LA CABINA</b>: BAULDOZER pisa fuerte (<b>¡PUM!</b>) y se suelta el foco que tienes encima; su sombra avisa. Las chispas salen del cuadro y te persiguen. Enchufa las <b>5 tomas</b> para encender el escenario.</p>
        <p>No te tires desde un borde: más de medio piso de caída cuesta una vida. El contador de PUERTAS es el bonus: si llega a cero, abren con el escenario sin montar.</p>
        <details><summary>TECLADO</summary><small>Flechas o WASD · Espacio, Z o K saltar (mantén para más altura) · X o L picado · P o Esc pausa.</small></details></>}/>
  }

  const h = hud
  return <section className="montaje-game" aria-label={`MONTAJE, pantalla ${h?.screen ?? 1}`} data-phase={h?.phase ?? 'play'} data-score={h?.score ?? 0} data-loop={h?.loop ?? 0} data-lives={h?.lives ?? TUNING.lives}>
    <header className="montaje-top">
      <button type="button" onClick={() => { setPlaying(false); releaseAll() }} aria-label="Salir al menú de MONTAJE">← MENÚ</button>
      <div className="montaje-score"><b>{(h?.score ?? 0).toLocaleString('es-ES')}</b>{h && h.mult > 1 && <em>×{h.mult}</em>}</div>
      <button type="button" onClick={() => setPaused(p => !p)}>{paused ? 'SEGUIR' : 'PAUSA'}</button>
    </header>
    <div className="montaje-hud" aria-hidden="true">
      <span>{h?.sockets ? <>TOMAS <b>{h.sockets[0]}/{h.sockets[1]}</b></> : <>VUELTA <b>{(h?.loop ?? 0) + 1}</b></>}</span>
      <span className={(h?.doors ?? 5000) <= 1000 ? 'is-low' : ''}>PUERTAS <b>{h?.doors ?? 5000}</b></span>
      <span className="montaje-lives">{'♥'.repeat(Math.max(0, h?.lives ?? 3))}</span>
    </div>
    <p className="montaje-sr" role="status" aria-live="polite">{h?.message}</p>
    <div className="montaje-stage" ref={stage}>
      <canvas ref={canvasRef} className="montaje-canvas" role="img" aria-label="El escenario a medio montar: plataformas de truss, escaleras y BAULDOZER arriba"/>
      {h?.message && <p className="montaje-banner" key={h.message}>{h.message}</p>}
    </div>
    <div className="montaje-controls">
      <div ref={padRef} className="montaje-pad" data-dir={padDir} role="group" aria-label="Cruceta: andar y escaleras"
        onPointerDown={e => { capture(e); audio.current?.resume(); if (!paused) readPad(e) }} onPointerMove={e => { if (e.buttons || e.pointerType === 'touch') { if (!paused) readPad(e) } }}
        onPointerUp={padEnd} onPointerCancel={padEnd} onLostPointerCapture={padEnd} onContextMenu={e => e.preventDefault()}>
        <span className="is-up">▲</span><span className="is-left">◀</span><span className="is-right">▶</span><span className="is-down">▼</span>
      </div>
      <div className="montaje-actions">
        <button type="button" className="montaje-drop" disabled={(h?.drop ?? 0) < TUNING.dropNeed} style={{ ['--fill' as string]: (h?.drop ?? 0) / TUNING.dropNeed }}
          onPointerDown={e => { capture(e); if (!paused) edges.current.drop = true }} onContextMenu={e => e.preventDefault()}>PICADO</button>
        <button type="button" className={`montaje-jump${h?.wrench ? ' is-locked' : ''}`} aria-label="Saltar"
          onPointerDown={e => { capture(e); audio.current?.resume(); if (!paused) { input.current.jump = true; edges.current.jump = true } }}
          onPointerUp={() => { input.current.jump = false }} onPointerCancel={() => { input.current.jump = false }} onLostPointerCapture={() => { input.current.jump = false }} onContextMenu={e => e.preventDefault()}>
          {h?.wrench ? 'LLAVE' : 'SALTAR'}</button>
      </div>
    </div>
    {paused && <div className="montaje-overlay" role="dialog" aria-label="Pausa">
      <div className="montaje-card">
        <span>MONTAJE · PAUSA</span>
        <h1>EN PAUSA.</h1>
        <p>Los controles se sueltan al pausar.</p>
        <button type="button" className="montaje-play" onClick={() => setPaused(false)}>SEGUIR MONTANDO</button>
        <button type="button" onClick={() => { setPaused(false); setPlaying(false); releaseAll() }}>SALIR AL MENÚ</button>
      </div>
    </div>}
  </section>
}
