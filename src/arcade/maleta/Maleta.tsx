import { useEffect, useRef, useState } from 'react'
import ArcadeLobby, { type LobbyMode } from '../ArcadeLobby'
import { requestArcadeFullscreen } from '../arcadeFullscreen'
import { pulse } from '../../feel/haptics'
import { createAudio } from './audio'
import { aim, createGame, daySeed, drop, mult, parseRecords, PIECES, record, shake, SHAKE_NEED, STEP, step, takeEvents, type Game, type Level, type Records } from './engine'
import { createStage, type Stage } from './stage3d'
import './maleta.css'

/**
 * LA MALETA · playable test (27/12/2026), only linked from /test until the owner approves it.
 * Local practice: records stay in this browser and give no DANZPOINTS.
 */
type Mode = 'libre' | 'dia'
type Hud = { score: number; next: Level; best: Level; shake: number; danger: boolean; phase: Game['phase'] }
type Pop = { id: number; x: number; y: number; text: string; big: boolean }
const RECORDS = 'danz-maleta-v1', MUTED = 'danz-maleta-muted-v1', COVER = '/arcade/maleta/portada-provisional.webp'
const readRecords = () => { try { return parseRecords(localStorage.getItem(RECORDS)) } catch { return parseRecords(null) } }
const save = (key: string, value: string) => { try { localStorage.setItem(key, value) } catch { /* Local practice: storage is optional. */ } }
const today = () => daySeed(new Date())
const num = (n: number) => n.toLocaleString('es-ES', { useGrouping: true })
const CHEERS = ['¡CABE!', '¡OTRA!', '¡QUÉ ARTE!', '¡NO PARES!']
const ENDINGS: Record<Level, string> = { 0: 'Ni la chapa has metido bien.', 1: 'Un single no llena una noche.', 2: 'Con un LP ya se abre la pista.', 3: 'Hay bombo. Falta sonido.', 4: 'Con ese altavoz se queja el vecino.', 5: 'La bola ya brilla. Falta quien la mire.', 6: 'Has metido a Yeppo en una maleta. Respeto.' }

export default function Maleta({ onBack }: { onBack: () => void }) {
  const [mode, setMode] = useState<Mode>('libre'), [records, setRecords] = useState<Records>(readRecords), [muted, setMuted] = useState(() => { try { return localStorage.getItem(MUTED) === '1' } catch { return false } })
  const [run, setRun] = useState(0), [paused, setPausedState] = useState(false), [hud, setHud] = useState<Hud | null>(null), [pops, setPops] = useState<Pop[]>([]), [banner, setBanner] = useState<{ id: number; text: string; note?: string } | null>(null)
  const [icons, setIcons] = useState<string[]>([]), [failed, setFailed] = useState(false), [status, setStatus] = useState(''), [hint, setHint] = useState(true), [end, setEnd] = useState<{ score: number; best: Level; isRecord: boolean } | null>(null)
  const host = useRef<HTMLDivElement>(null), root = useRef<HTMLElement>(null), stage = useRef<Stage | null>(null), game = useRef<Game | null>(null), audio = useRef<ReturnType<typeof createAudio> | null>(null), pausedRef = useRef(false), ids = useRef(0), keys = useRef(0), seeds = useRef(0)
  const setPaused = (on: boolean) => { if (on && game.current?.phase === 'over') return; pausedRef.current = on; setPausedState(on); if (on) audio.current?.pause(); else audio.current?.resume() }

  useEffect(() => { const a = createAudio(); audio.current = a; return () => a.dispose() }, [])
  useEffect(() => { audio.current?.mute(muted); save(MUTED, muted ? '1' : '0') }, [muted])

  useEffect(() => {
    const box = host.current; if (!run || !box) return
    const reduced = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches), view = createStage(box, { reduced, onLost: () => setFailed(true) })
    if (!view) { setFailed(true); return }
    stage.current = view; setIcons(view.icons)
    const day = mode === 'dia' ? today() : null
    const fit = () => {
      const r = box.getBoundingClientRect(), at = (q: string) => root.current?.querySelector(q)?.getBoundingClientRect(), top = at('.maleta-top'), foot = at('.maleta-foot'), side = r.width > r.height * 1.15
      view.resize(r.width, r.height, side ? { top: 6, bottom: 6, left: 0, right: 0 } : { top: (top?.bottom ?? 80) - r.top + 4, bottom: r.bottom - (foot?.top ?? r.bottom - 90) + 6, left: 0, right: 0 })
    }
    fit(); const watch = new ResizeObserver(fit); watch.observe(box)
    let frame = 0, last = performance.now(), acc = 0, clock = 0, hudAt = 0
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      const g = game.current, dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now
      if (!g) return
      if (pausedRef.current) { view.render(g, 0, 0); return }
      clock += dt; acc += dt
      if (keys.current) aim(g, g.handX + keys.current * dt * 9)
      while (acc >= STEP) { acc -= STEP; step(g) }
      for (const e of takeEvents(g)) {
        view.effect(e)
        if (e.type === 'drop') { audio.current?.drop(); pulse('tap') }
        else if (e.type === 'hit') audio.current?.hit(e.level, e.speed)
        else if (e.type === 'merge' || e.type === 'double') {
          const p = view.project(e.x, e.y), big = e.type === 'double' || e.combo > 1, id = ++ids.current
          setPops(list => [...list.slice(-5), { id, x: p.x, y: p.y, text: `+${num(e.points)}${e.combo > 1 ? ` ×${mult(e.combo)}` : ''}`, big }]); window.setTimeout(() => setPops(list => list.filter(x => x.id !== id)), 900)
          if (e.type === 'double') { audio.current?.double(); pulse('confirm'); setBanner({ id, text: '¡DOBLE YEPPO!', note: 'La maleta baila y te deja sitio' }); setStatus('Doble Yeppo. Dos piezas menos y 500 puntos.') }
          else {
            audio.current?.merge(e.level, e.combo); if (e.level > 2) pulse('confirm')
            if (e.first) { audio.current?.level(e.level); setStatus(`${PIECES[e.level].name}.`) }
            if (e.first && e.level > 2) setBanner({ id, text: `¡${PIECES[e.level].name}!`, note: e.level === 6 ? 'Lo más grande que cabe en una maleta' : undefined })
            else if (e.combo > 2) setBanner({ id, text: CHEERS[(e.combo - 3) % CHEERS.length] })
          }
        } else if (e.type === 'ready') { audio.current?.ready(); setStatus('Meneo listo.') }
        else if (e.type === 'shake') { audio.current?.shake(); pulse('confirm') }
        else if (e.type === 'over') {
          audio.current?.over(); audio.current?.stop(); pulse('confirm'); keys.current = 0
          const before = readRecords(), after = record(before, g, day), best = day === null ? before.best : before.daily?.day === day ? before.daily.best : 0
          save(RECORDS, JSON.stringify(after)); setRecords(after); setStatus(`La maleta no cierra. ${num(g.score)} puntos.`)
          window.setTimeout(() => setEnd({ score: g.score, best: g.best, isRecord: g.score > best && g.score > 0 }), 1100)
        }
      }
      view.render(g, dt, audio.current?.beat(clock) ?? 0)
      if (now - hudAt > 80) { hudAt = now; const next: Hud = { score: g.score, next: g.next, best: g.best, shake: g.shake, danger: g.danger > .12, phase: g.phase }; setHud(prev => prev && (Object.keys(next) as (keyof Hud)[]).every(k => prev[k] === next[k]) ? prev : next) }
    }
    frame = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(frame); watch.disconnect(); view.dispose(); stage.current = null }
  }, [run, mode])

  useEffect(() => { if (!banner) return; const t = window.setTimeout(() => setBanner(null), 1500); return () => window.clearTimeout(t) }, [banner])
  useEffect(() => {
    if (!run) return
    const hide = () => { if (document.hidden) setPaused(true) }, blur = () => setPaused(true)
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase(), g = game.current
      if (k === 'escape' || k === 'p') { e.preventDefault(); setPaused(!pausedRef.current); return }
      if (!g || pausedRef.current || (e.target as HTMLElement).closest?.('[role=dialog]')) return
      if (k === 'arrowleft' || k === 'a') { e.preventDefault(); keys.current = -1 } else if (k === 'arrowright' || k === 'd') { e.preventDefault(); keys.current = 1 }
      else if ((k === ' ' || k === 'arrowdown') && !e.repeat) { e.preventDefault(); if (drop(g)) setHint(false) } else if (k === 'm') shake(g)
    }
    const up = (e: KeyboardEvent) => { if (['arrowleft', 'arrowright', 'a', 'd'].includes(e.key.toLowerCase())) keys.current = 0 }
    document.addEventListener('visibilitychange', hide); window.addEventListener('blur', blur); window.addEventListener('keydown', down); window.addEventListener('keyup', up)
    return () => { document.removeEventListener('visibilitychange', hide); window.removeEventListener('blur', blur); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up) }
  }, [run])

  const start = () => {
    game.current = createGame(mode === 'dia' ? today() : (Date.now() + ++seeds.current * 7919) >>> 0); keys.current = 0
    pausedRef.current = false; setPausedState(false); setEnd(null); setHud(null); setPops([]); setBanner(null); setHint(true); setFailed(false); audio.current?.start(); requestArcadeFullscreen(); if (!run || failed) setRun(n => n + 1)
  }
  const leave = () => { audio.current?.stop(); game.current = null; pausedRef.current = false; setPausedState(false); setEnd(null); setRun(0) }
  const daily = records.daily?.day === today() ? records.daily.best : 0

  if (!run) {
    const modes: LobbyMode[] = [
      { id: 'libre', name: 'MALETA LIBRE', note: 'Cada maleta sale distinta.', badge: 'SIN PRISA', image: COVER, stat: records.best ? num(records.best) : undefined },
      { id: 'dia', name: 'LA MALETA DE HOY', note: 'Las mismas piezas y en el mismo orden para todo el mundo.', badge: 'CAMBIA A LAS 00:00', image: COVER, stat: daily ? num(daily) : undefined },
    ]
    return <ArcadeLobby title="LA MALETA" eyebrow="PRUEBA JUGABLE" art={COVER} accent="#ffd45c" modesLabel="Modo de juego" modes={modes} mode={mode} onMode={id => setMode(id === 'dia' ? 'dia' : 'libre')}
      summary={mode === 'dia' ? `Récord de hoy ${num(daily)}` : records.best ? `Récord ${num(records.best)} · ${PIECES[records.level].name}` : 'Junta dos iguales. Que cierre.'}
      onBack={onBack} backLabel="Volver" action={{ label: 'HACER LA MALETA', hint: 'Práctica local, sin DANZPOINTS', onClick: start }}
      settings={<button type="button" className="outline-btn" aria-pressed={!muted} onClick={() => setMuted(!muted)}>{muted ? 'SONIDO: APAGADO' : 'SONIDO: ENCENDIDO'}</button>}
      help={<><h2>JUNTA DOS IGUALES.</h2><p>Arrastra el dedo para apuntar y suelta para dejar caer la pieza en la maleta.</p><p>Dos piezas iguales que se tocan se convierten en la siguiente: {PIECES.map(p => p.name.toLowerCase()).join(', ')}.</p><p><b>Dos Yeppos</b> juntos salen bailando y te dejan el hueco: 500 puntos.</p><p><b>MENEO</b> se carga con {SHAKE_NEED} uniones y sacude la maleta para que las piezas se recoloquen.</p><p>Si algo se queda por encima del borde, la luz se pone roja y la maleta no cierra.</p><details><summary>TECLADO</summary><small>Flechas o A y D para mover, Espacio para soltar, M para el meneo, P o Esc para la pausa.</small></details></>}/>
  }

  const ready = (hud?.shake ?? 0) >= SHAKE_NEED, best = mode === 'dia' ? daily : records.best, point = (e: React.PointerEvent) => { const g = game.current, box = host.current; if (g && box && stage.current && !pausedRef.current) aim(g, stage.current.toCase(e.clientX - box.getBoundingClientRect().left)) }
  return <section ref={root} className={`maleta${hud?.danger ? ' is-danger' : ''}`} aria-label="Partida de LA MALETA" data-phase={hud?.phase ?? 'playing'} data-score={hud?.score ?? 0}>
    <div ref={host} className="maleta-stage" role="img" aria-label="Una maleta de DJ abierta con las piezas que has ido soltando"
      onPointerDown={e => { if (e.button) return; try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* Synthetic pointer. */ } point(e) }} onPointerMove={point}
      onPointerUp={e => { if (e.button) return; point(e); const g = game.current; if (g && !pausedRef.current && drop(g)) setHint(false) }} onContextMenu={e => e.preventDefault()}/>
    <header className="maleta-top">
      <button type="button" className="maleta-icon" onClick={() => setPaused(true)} aria-label="Pausa"><i aria-hidden="true"/></button>
      <div className="maleta-score"><small>{mode === 'dia' ? 'MALETA DE HOY' : 'PUNTOS'}</small><b>{num(hud?.score ?? 0)}</b><span>Récord {num(Math.max(best, hud?.score ?? 0))}</span></div>
      <div className="maleta-next" role="img" aria-label={`Sigue: ${PIECES[hud?.next ?? 0].name}`}><small>SIGUE</small>{icons.length > 0 && <img src={icons[hud?.next ?? 0]} alt="" width="52" height="52"/>}</div>
    </header>
    <p className="maleta-sr" role="status" aria-live="polite">{status}</p>
    <div className="maleta-fx" aria-hidden="true">{pops.map(p => <b key={p.id} className={p.big ? 'is-big' : undefined} style={{ left: p.x, top: p.y }}>{p.text}</b>)}{banner && <div key={banner.id} className="maleta-banner"><strong>{banner.text}</strong>{banner.note && <span>{banner.note}</span>}</div>}{hint && !paused && <p className="maleta-hint">Arrastra para apuntar y suelta</p>}</div>
    <footer className="maleta-foot">
      <ol aria-label="De menor a mayor">{PIECES.map((p, i) => <li key={p.name} data-on={i <= Math.max(2, hud?.best ?? 0) || undefined} title={p.name}>{icons[i] && <img src={icons[i]} alt={p.name} width="34" height="34"/>}</li>)}</ol>
      <button type="button" className="maleta-shake" data-ready={ready || undefined} aria-disabled={!ready} aria-label={ready ? 'Meneo: listo' : `Meneo: ${hud?.shake ?? 0} de ${SHAKE_NEED} uniones`} style={{ ['--fill' as string]: (hud?.shake ?? 0) / SHAKE_NEED }} onClick={() => { const g = game.current; if (g && !pausedRef.current) shake(g) }}><span>MENEO</span></button>
    </footer>
    {(paused || end || failed) && <div className="maleta-over" role="dialog" aria-modal="true" aria-label={failed ? 'Sin 3D' : end ? 'Fin de la partida' : 'Pausa'}><div>
      {failed ? <><h1>ESTE MÓVIL NO ABRE EL 3D</h1><p>La prueba de LA MALETA lo necesita. Cierra otras pestañas y vuelve a intentarlo.</p><button type="button" className="is-main" autoFocus onClick={start}>REINTENTAR</button></>
        : end ? <><small>{end.isRecord ? '¡NUEVO RÉCORD!' : 'LA MALETA NO CIERRA'}</small><h1>{num(end.score)}</h1>{icons[end.best] && <img src={icons[end.best]} alt={PIECES[end.best].name} width="104" height="104"/>}<p>{ENDINGS[end.best]}</p><button type="button" className="is-main" autoFocus onClick={start}>OTRA MALETA</button></>
          : <><h1>EN PAUSA</h1><button type="button" className="is-main" autoFocus onClick={() => setPaused(false)}>SEGUIR</button><button type="button" aria-pressed={!muted} onClick={() => setMuted(!muted)}>{muted ? 'SONIDO: APAGADO' : 'SONIDO: ENCENDIDO'}</button></>}
      <button type="button" onClick={leave}>SALIR</button>
    </div></div>}
  </section>
}
