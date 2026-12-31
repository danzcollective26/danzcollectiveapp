import { useBackStep } from '../backStep'
import { inRanking } from '../menuSurface'
import { ScoreRank } from '../ranking/Ranking'
import { offer } from '../ranking/ranking'
import { currentPad } from '../bafle/pad'
import { shareChallenge } from '../butano/challenge'
import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react'
import { swipeDirection, type Direction, type Point } from '../../snake'
import { requestArcadeFullscreen } from '../arcadeFullscreen'
import { createFugaAudio, type FugaAudio } from './audio'
import { challengeLink, type Challenge } from './challenge'
import { advance, bankFuga, counts, createFuga, dailyNight, dropValue, keepGoing, MAX_FUSES, multiplier, readDaily, readFuga, recordRoom, saveDaily, steer, TICK, transpose, type CrashCause, type Fuga, type FugaProgress, type Fx, type ItemKind, type Mod } from './engine'
import { shareCard } from './shareCard'
import { readSkin, unlocked } from './skins'
import { LEVEL_NAME, nextLevel, type Volumes } from './volume'
import { ROOMS, type DeviceKind } from './rooms'
import { createStage, DEVICE_COLOR, ITEM_COLOR, type Stage } from './stage3d'
import './fuga.css'

/**
 * LA FUGA · the cover, playable: you are the runaway jack and the man in the red shirt wants his
 * cable back. The record stays in this browser and gives no DANZPOINTS; the shared table is opt-in.
 */
const DEVICE_NAME: Record<DeviceKind, string> = { subs: 'GRAVES', caja: 'CAJA', sinte: 'SINTE', platos: 'PLATOS', luces: 'LUCES' }
const ITEM_NAME: Record<ItemKind, string> = { cereza: '¡SOBRECARGA!', cinta: 'CINTA: AGUANTAS UN GOLPE', birra: 'EL TÉCNICO VA TOCADO', iman: 'IMÁN' }
const CRASH_NAME: Record<CrashCause, readonly string[]> = {
  muro: ['¡CHISPAZO!', 'ESO ERA UNA PARED'], cable: ['¡CORTOCIRCUITO!', 'TE HAS PISADO EL CABLE'], tecnico: ['¡TE PILLÓ!', 'EL CABLE ERA SUYO'],
  robot: ['¡FREGADO!', 'ATROPELLO DE LIMPIEZA'], cubata: ['¡CUBATAZO!', 'AGUA Y CORRIENTE, MAL'],
}
const EVENT_NAME = { apagon: '¡APAGÓN!', tanda: '¡LLEGA LA CREW!', cubata: '¡CUBATAS AL SUELO!' } as const
const KEYS: Record<string, Direction> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' }
const PAD: readonly [Direction, string, string][] = [['left', 'Izquierda', '←'], ['up', 'Arriba', '↑'], ['down', 'Abajo', '↓'], ['right', 'Derecha', '→']]

/** Which night: a normal one, tonight's (the same for everyone) or the one a friend sends with their mark. */
export type Night = { kind: 'night'; startRoom: number } | { kind: 'daily' } | { kind: 'challenge'; rival: Challenge }
export type Hand = 'left' | 'right'

type Hud = {
  phase: Fuga['phase']; score: number; fuses: number; times: number; crew: number; room: number; loop: number; shield: boolean
  devices: { kind: DeviceKind; main?: boolean; charge: number; need: number; lit: boolean }[]; power: { kind: ItemKind; share: number } | null; dark: boolean
}
const hudOf = (g: Fuga): Hud => ({
  phase: g.phase, score: g.score, fuses: g.fuses, times: multiplier(g), crew: g.crew.length, room: g.room, loop: g.loop, shield: g.shield, dark: g.dark > 0,
  devices: g.devices.map(({ kind, main, charge, need, lit }) => ({ kind, main, charge, need, lit })),
  power: g.overload > 0 ? { kind: 'cereza', share: Math.ceil(g.overload / 7000 * 20) / 20 } : g.magnet > 0 ? { kind: 'iman', share: Math.ceil(g.magnet / 8000 * 20) / 20 } : g.beer > 0 ? { kind: 'birra', share: Math.ceil(g.beer / 8000 * 20) / 20 } : null,
})
type Pop = { id: number; x: number; y: number; text: string; tone: string }
type Banner = { id: number; title: string; line?: string; tone: 'big' | 'bad' | 'info' }

export default function JackFuga({ faces, flower, night, calm = false, hand = 'right', volumes, onVolumes, buttons, onButtons, onExit, onClassic }: {
  faces: readonly string[]; flower: string; night: Night; calm?: boolean; hand?: Hand; volumes: Volumes; onVolumes: (v: Volumes) => void
  buttons: boolean; onButtons: () => void; onExit: () => void; onClassic: () => void
}) {
  const root = useRef<HTMLDivElement>(null), host = useRef<HTMLDivElement>(null), top = useRef<HTMLDivElement>(null), bottom = useRef<HTMLDivElement>(null)
  const landscape = () => window.innerWidth > window.innerHeight
  const [tonight] = useState(dailyNight), rival = night.kind === 'challenge' ? night.rival : null, startRoom = night.kind === 'night' ? night.startRoom : 0
  // Tonight and a friend's night are played by the same rules by everyone, so the calm mode stays out of them.
  const easy = calm && night.kind === 'night', mod: Mod | null = night.kind === 'daily' ? tonight.mod.id : rival?.mod ?? null
  const deal = (from = startRoom) => { const seed = night.kind === 'daily' ? tonight.seed : rival ? rival.seed : Date.now() % 2147483646 + 1; dealt.current = seed; return createFuga(seed, from, landscape(), { calm: easy, mod }) }
  const dealt = useRef(0), game = useRef<Fuga>(null!); if (!game.current) game.current = deal()
  const stage = useRef<Stage | null>(null), audio = useRef<FugaAudio | null>(null), gesture = useRef<{ x: number; y: number; id: number } | null>(null)
  const [hud, setHud] = useState(() => hudOf(game.current)), [paused, setPaused] = useState(false), [failed, setFailed] = useState(false), [attempt, setAttempt] = useState(0)
  const [pops, setPops] = useState<Pop[]>([]), [banner, setBanner] = useState<Banner | null>(null), [flash, setFlash] = useState('')
  const [result, setResult] = useState<{ before: FugaProgress; after: FugaProgress; today: number; won: boolean } | null>(null), [note, setNote] = useState('')
  const first = useRef<FugaProgress>(null!); if (!first.current) first.current = readFuga()
  const [progress, setProgress] = useState(readFuga), [hint, setHint] = useState<string | null>(null)
  // A short count before the cable moves again: nobody should crash for pressing SEGUIR.
  const [count, setCount] = useState(0)
  useEffect(() => { if (!count || paused) return; const t = window.setTimeout(() => setCount(count - 1), 450); return () => window.clearTimeout(t) }, [count, paused])
  const live = useRef({ paused, volumes, count }); live.current = { paused, volumes, count }
  useEffect(() => { audio.current?.volume(volumes) }, [volumes])
  const ids = useRef(1), reduced = useRef(false), timers = useRef(new Set<number>())

  const later = (run: () => void, ms: number) => { const t = window.setTimeout(() => { timers.current.delete(t); run() }, ms); timers.current.add(t) }
  const say = useCallback((title: string, line: string | undefined, tone: Banner['tone'], ms = 1500) => { const id = ids.current++; setBanner({ id, title, line, tone }); later(() => setBanner(b => b?.id === id ? null : b), ms) }, [])
  const pop = (at: Point, text: string, tone: string) => { const p = stage.current?.project(at, 1.5); if (!p) return; const id = ids.current++; setPops(list => [...list.slice(-9), { id, ...p, text, tone }]); later(() => setPops(list => list.filter(q => q.id !== id)), 950) }
  const buzz = (pattern: number | number[]) => { try { if (!reduced.current) navigator.vibrate?.(pattern) } catch { /* Not every browser allows it. */ } }

  /** Keeps the marks of this night, however it ends: over, won, restarted or left from the pause. */
  const bank = (g: Fuga) => { const saved = bankFuga(g), today = night.kind === 'daily' ? readDaily(tonight.day) : 0; if (night.kind === 'daily') saveDaily(tonight.day, g.score); return { ...saved, today } }
  const board = night.kind === 'daily' ? 'jack-hoy' as const : night.kind === 'night' ? 'jack-fuga' as const : null
  const finish = (g: Fuga, won: boolean) => { const saved = bank(g); setProgress(saved.after); setNote(''); setResult({ ...saved, won }) }
  /** On the way out nobody sees the end card: the mark is offered to the table here. */
  const walkOut = () => { const g = game.current; if (g.phase === 'over' || g.phase === 'win' || g.clock < 3000) return; bank(g); if (board && counts(g) && g.score > 0) void offer({ board, score: g.score, day: night.kind === 'daily' ? tonight.day : undefined }) }
  const react = (fx: Fx, g: Fuga) => {
    const s = audio.current; stage.current?.effect(fx, g)
    if (fx.type === 'pick') { s?.pick(fx.count); pop(fx.at, `+${fx.points}`, '#d9ff3d'); buzz(10) }
    else if (fx.type === 'plug') { s?.plug(); buzz(20) }
    else if (fx.type === 'empty') pop(fx.at, 'VACÍO: TRAE GENTE', '#ffffff')
    else if (fx.type === 'charge') { s?.charge(fx.index); pop(fx.at, `+${fx.points}`, DEVICE_COLOR[g.devices[fx.device].kind]) }
    else if (fx.type === 'lit') { s?.lit(); buzz([25, 30, 50]); say(`${g.devices[fx.device].main ? 'GENERAL' : DEVICE_NAME[fx.kind]} ON`, `+${fx.points}`, 'info', 1100) }
    else if (fx.type === 'crash') { s?.crash(); buzz([70, 40, 90]); setFlash('bad'); later(() => setFlash(''), 260); const [title, line] = CRASH_NAME[fx.cause]; say(title, line, 'bad', 1100) }
    else if (fx.type === 'shield') { s?.shield(); buzz(40); pop(fx.at, 'CINTA ROTA', '#c9d2dc') }
    else if (fx.type === 'pull') { s?.pull(); buzz([30, 20, 30]); say('¡TIRÓN!', `SE SUELTAN ${fx.lost}`, 'bad', 1000) }
    else if (fx.type === 'tied') { s?.tied(); buzz([30, 30, 30, 30, 120]); say('¡LA QUE HAS LIAO!', `TÉCNICO ENREDADO +${fx.points}`, 'big', 1800) }
    else if (fx.type === 'ko') { s?.ko(); buzz(60); pop(fx.at, `¡A LA CALLE! +${fx.points}`, '#ffe03a') }
    else if (fx.type === 'item') { s?.item(); say(ITEM_NAME[fx.kind], undefined, 'info', 1200) }
    else if (fx.type === 'event') { s?.warn(); say(EVENT_NAME[fx.event], undefined, 'info', 1300) }
    else if (fx.type === 'angry') { s?.warn(); say('SE ESTÁ CABREANDO', 'EL TÉCNICO CORRE MÁS', 'bad', 1500) }
    else if (fx.type === 'room') say(ROOMS[g.room].name, g.loop ? `VUELTA ${g.loop + 1} · ${ROOMS[g.room].line}` : ROOMS[g.room].line, 'big', 2100)
    else if (fx.type === 'clear') {
      buzz([40, 30, 40, 30, 160]); say('¡DROP!', `SALA ENCENDIDA +${fx.bonus}`, 'big', 2600)
      setHint(null); setProgress(recordRoom(fx.room, fx.points, g.calm))
    }
    else if (fx.type === 'crouch') { s?.crouch(); pop(fx.at, '¡SE TIRA!', '#ff6b7a') }
    else if (fx.type === 'lunge') { s?.lunge(); buzz(25) }
    else if (fx.type === 'miss') { s?.miss(); pop(fx.at, 'AL SUELO: ¡PÍSALO!', '#ffe03a') }
    else if (fx.type === 'hide') { s?.hide(); say('SE HA ESCONDIDO', undefined, 'info', 1100) }
    else if (fx.type === 'helper') { s?.helper(); say('¡LLAMA A SU PRIMO!', undefined, 'bad', 1300) }
    else if (fx.type === 'gate') s?.gate(fx.shut)
    else if (fx.type === 'blackout') { s?.blackout(); buzz([90, 40, 160]); say('SALTAN LOS PLOMOS', 'EL GENERAL PIDE A TODA LA CREW', 'bad', 2600) }
    else if (fx.type === 'win') { s?.win(); buzz([60, 40, 60, 40, 220]); finish(g, true) }
    else if (fx.type === 'over') { s?.over(); finish(g, false) }
  }
  const reactRef = useRef(react); reactRef.current = react
  const learned = useRef(progress.learned)

  // One loop for everything: fixed 20 ms rules, then one picture per frame.
  useEffect(() => {
    if (failed || !host.current || !root.current) return
    reduced.current = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
    const view = createStage(host.current, { faces, flower, reduced: reduced.current || easy, skin: readSkin(readFuga()), onLost: () => {
      // Phones drop the graphics context under memory pressure: pause and rebuild the scene; the game itself lives in `game`.
      if (attempt >= 2) { setFailed(true); return }
      if (!['over', 'win'].includes(game.current.phase)) setPaused(true); setAttempt(attempt + 1)
    } })
    if (!view) { setFailed(true); return }
    stage.current = view; audio.current = createFugaAudio(); audio.current.volume(live.current.volumes); audio.current.play()
    let still = 0
    const fit = () => {
      // An observer can still fire between React removing the elements and this effect's cleanup.
      if (!host.current || !top.current || !bottom.current || !root.current) return
      const box = host.current!.getBoundingClientRect(), g = game.current, a = top.current!.getBoundingClientRect(), b = bottom.current!.getBoundingClientRect()
      if (landscape() !== g.w > g.h) { transpose(g); gesture.current = null; if (!['ready', 'over', 'win'].includes(g.phase)) setPaused(true) }
      const side = getComputedStyle(root.current!).getPropertyValue('--fuga-side').trim() === '1'
      still = 0
      view.resize(box.width, box.height, side ? { top: 6, bottom: 6, left: a.right - box.left + 4, right: box.right - b.left + 4 } : { top: a.bottom - box.top + 2, bottom: box.bottom - b.top + 2, left: 4, right: 4 })
    }
    fit(); const observer = new ResizeObserver(fit); observer.observe(host.current); observer.observe(top.current!); observer.observe(bottom.current!)
    let frame = 0, last = performance.now(), acc = 0, shown = '', time = 0, held = ''
    const tick = (t: number) => {
      frame = requestAnimationFrame(tick)
      // Console controllers: cross or stick to turn, START to pause, A for the big button of the card in sight.
      const pad = currentPad(), press = !pad ? '' : pad.pause ? 'pause' : pad.x > 0 ? 'right' : pad.x < 0 ? 'left' : pad.up ? 'up' : pad.down ? 'down' : pad.ok ? 'ok' : ''
      if (press !== held) {
        held = press; const card = root.current?.querySelector<HTMLButtonElement>('.fuga-veil .fuga-main')
        if (press === 'pause') { if (live.current.paused) resumeRef.current(); else pauseRef.current() }
        else if (press === 'ok') { if (card && !document.querySelector('.rank-veil')) card.click() }
        else if (press && !card) turn(press as Direction)
      }
      const dt = Math.min(.1, Math.max(0, (t - last) / 1000)), g = game.current; last = t
      const go = !live.current.paused && !live.current.count && !document.hidden
      // A paused room is a still picture: stop drawing it after a moment.
      still = go ? 0 : still + dt; if (still > 2) return
      if (go) {
        time += dt; acc += dt * 1000
        while (acc >= TICK) { advance(g); acc -= TICK; if (g.fx.length) for (const fx of g.fx.splice(0)) reactRef.current(fx, g) }
      }
      const sound = audio.current
      if (sound) {
        const h = g.snake[0], about = g.techs.filter(t => ['walk', 'crouch', 'lunge'].includes(t.state)).map(t => ({ d: Math.abs(t.x - h.x) + Math.abs(t.y - h.y), x: t.x - h.x })).sort((a, b) => a.d - b.d)[0]
        sound.tech(about && go && g.phase === 'play' ? Math.max(0, Math.min(1, 1 - (about.d - 2) / 9)) : 0, about ? about.x / 7 : 0)
      }
      sound?.state({ room: g.room, lit: g.devices.filter(d => d.lit).map(d => d.kind), drop: g.phase === 'clear' || g.phase === 'win', dark: g.dark > 0 || !go || g.phase === 'over', overload: g.overload > 0 })
      view.render(g, time, go ? dt : 0, go, go ? sound?.beats() : null)
      const next = hudOf(g), key = JSON.stringify(next); if (key !== shown) { shown = key; setHud(next) }
      if (!learned.current && g.stats.rooms === 0) setHint(g.phase !== 'play' ? null : g.crew.length === 0 ? (g.stats.crew ? 'OTRA RONDA: RECOGE A LA CREW' : 'DESLIZA Y RECOGE A LA CREW') : g.crew.length >= 2 ? 'ENTRA POR LA FLECHA Y ENCHÚFATE' : 'CUANTOS MÁS JUNTOS, MÁS PUNTOS')
      if (g.stats.rooms > 0) learned.current = true
    }
    frame = requestAnimationFrame(tick)
    if ((import.meta as { env?: { DEV?: boolean } }).env?.DEV) (window as unknown as { __jackFuga?: unknown }).__jackFuga = { get game() { return game.current }, advance, steer }
    const pending = timers.current
    return () => { cancelAnimationFrame(frame); observer.disconnect(); view.dispose(); stage.current = null; audio.current?.dispose(); audio.current = null; pending.forEach(clearTimeout); pending.clear() }
  }, [attempt, failed])

  const pause = useCallback(() => { gesture.current = null; const p = game.current.phase; if (p !== 'over' && p !== 'win') setPaused(true) }, [])
  const leave = () => { walkOut(); onExit() }
  useBackStep(true, () => { if (paused || ['over', 'win'].includes(game.current.phase)) leave(); else pause() })
  const resume = () => { requestArcadeFullscreen(); audio.current?.unlock(); audio.current?.play(); setPaused(false); setCount(game.current.phase === 'play' ? 3 : 0) }
  const pauseRef = useRef(pause), resumeRef = useRef(resume); pauseRef.current = pause; resumeRef.current = resume
  useEffect(() => { if (paused) audio.current?.stop() }, [paused])
  useEffect(() => {
    const hide = () => { if (document.hidden) pause() }
    document.addEventListener('visibilitychange', hide); window.addEventListener('blur', pause)
    return () => { document.removeEventListener('visibilitychange', hide); window.removeEventListener('blur', pause) }
  }, [pause])
  const turn = (d: Direction) => { if (!live.current.paused) { audio.current?.unlock(); steer(game.current, d) } }
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (inRanking(e)) return
      const dir = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key]
      if (dir) { e.preventDefault(); if (!e.repeat) turn(dir) }
      else if (e.key === 'Escape' || e.key === 'p' || e.key === 'P' || (e.code === 'Space' && !(e.target instanceof HTMLButtonElement))) { e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat || ['over', 'win'].includes(game.current.phase)) return; if (live.current.paused) resume(); else pause() }
    }
    window.addEventListener('keydown', down, true); return () => window.removeEventListener('keydown', down, true)
  }, [])

  const swipe = (e: PointerEvent, end = false) => {
    const from = gesture.current; if (!from || from.id !== e.pointerId) return
    const d = swipeDirection((e.clientX - from.x) * .8, (e.clientY - from.y) * .8)
    if (d) { turn(d); gesture.current = { x: e.clientX, y: e.clientY, id: e.pointerId } }
    if (end) gesture.current = null
  }
  const restart = (from = startRoom) => { walkOut(); first.current = readFuga(); game.current = deal(from); setResult(null); setBanner(null); setPops([]); resume() }
  const carryOn = () => { keepGoing(game.current); setResult(null); setBanner(null); resume() }
  const snap = async () => {
    const g = game.current; stage.current?.render(g, performance.now() / 1000, 0, false)
    const got = await shareCard({ stage: host.current?.querySelector('canvas') ?? null, score: g.score, rooms: g.stats.rooms, won: g.stats.wins > 0, room: g.room, faces })
    setNote(got === 'saved' ? 'Imagen guardada en el móvil.' : got === 'failed' ? 'No se ha podido hacer la imagen.' : '')
  }
  const dare = async () => {
    const g = game.current, got = await shareChallenge(`${g.score.toLocaleString('es-ES')} puntos en LA FUGA de Jack. Misma noche para ti: a ver si me pasas.`, challengeLink({ seed: dealt.current, score: g.score, mod }, window.location.origin))
    setNote(got === 'copied' ? 'Enlace copiado. Pégaselo a quien quieras.' : got === 'failed' ? 'No se ha podido compartir.' : '')
  }

  if (failed) return <div className="fuga fuga-failed" role="alertdialog" aria-label="LA FUGA no disponible"><h2>ESTE NAVEGADOR NO PUEDE CON EL 3D</h2><p>LA FUGA necesita WebGL. Clásico, Laberinto y Retro sí funcionan aquí.</p><button className="fuga-main" onClick={onClassic}>JUGAR CLÁSICO</button><button onClick={onExit}>VOLVER</button></div>
  const g = game.current, value = dropValue(hud.crew, hud.times), over = (hud.phase === 'over' || hud.phase === 'win') && result, prizes = over ? unlocked(first.current, progress) : []
  const beaten = over && rival ? g.score > rival.score : false, best = over ? night.kind === 'daily' ? result.today : result.before.best : 0
  return <div ref={root} className="fuga" data-phase={hud.phase} data-paused={paused} data-room={hud.room + 1} data-crew={hud.crew} data-fuses={hud.fuses} data-score={hud.score} data-flash={flash} data-dark={hud.dark} data-hand={hand}
    onPointerDown={e => { if (!e.isPrimary || gesture.current || (e.target as HTMLElement).closest('button')) return; audio.current?.unlock(); gesture.current = { x: e.clientX, y: e.clientY, id: e.pointerId } }}
    onPointerMove={e => swipe(e)} onPointerUp={e => swipe(e, true)} onPointerCancel={e => { if (gesture.current?.id === e.pointerId) gesture.current = null }}>
    <div ref={host} className="fuga-stage" role="img" aria-label={`Sala ${hud.room + 1}, ${ROOMS[hud.room].name}. ${hud.devices.filter(d => d.lit).length} de ${hud.devices.length} equipos encendidos`} />
    <div ref={top} className="fuga-top">
      <div className="fuga-line">
        <button type="button" className="fuga-pause" aria-label="Pausar" onClick={pause}><i /><i /></button>
        <div className="fuga-score"><small>SALA {hud.room + 1}/{ROOMS.length}{hud.loop > 0 && ` · V${hud.loop + 1}`}{rival && ` · A BATIR ${rival.score.toLocaleString('es-ES')}`}</small><strong key={hud.score}>{hud.score.toLocaleString('es-ES')}</strong></div>
        <span className="fuga-times" data-hot={hud.times > 1} aria-label={`Multiplicador por ${hud.times}`}>×{hud.times}</span>
        <span className="fuga-fuses" role="img" aria-label={`${hud.fuses} de ${MAX_FUSES} fusibles`}>{Array.from({ length: MAX_FUSES }, (_, i) => <i key={i} data-on={i < hud.fuses} />)}{hud.shield && <b title="Cinta">✚</b>}</span>
      </div>
      <div className="fuga-devices" data-many={hud.devices.length > 4}>{hud.devices.map((d, i) => <span key={i} data-lit={d.lit} style={{ '--c': DEVICE_COLOR[d.kind], '--p': d.lit ? 1 : d.charge / d.need } as React.CSSProperties}><b>{d.main ? 'GENERAL' : DEVICE_NAME[d.kind]}</b><small>{d.lit ? 'ON' : `${d.charge}/${d.need}`}</small></span>)}</div>
    </div>
    <div ref={bottom} className="fuga-bottom">
      {hud.power && <span className="fuga-power" style={{ '--c': ITEM_COLOR[hud.power.kind], '--p': hud.power.share } as React.CSSProperties}>{hud.power.kind === 'cereza' ? '¡A POR ÉL!' : hud.power.kind === 'iman' ? 'IMÁN' : 'TÉCNICO TOCADO'}</span>}
      {hint ? <p className="fuga-hint">{hint}</p> : <span className="fuga-cargo" data-on={hud.crew > 0} data-hot={hud.crew >= 6}>{hud.crew ? <>EN EL CABLE <b>{hud.crew}</b> · ENCHUFA <b>+{value}</b></> : 'RECOGE A LA CREW'}</span>}
      {buttons && <div className="fuga-pad" role="group" aria-label="Controles para móvil">{PAD.map(([d, name, arrow]) => <button type="button" key={d} aria-label={name} onPointerDown={e => { e.preventDefault(); turn(d) }} onClick={e => { if (e.detail === 0) turn(d) }}>{arrow}</button>)}</div>}
    </div>
    <div className="fuga-pops" aria-hidden="true">{pops.map(p => <span key={p.id} style={{ left: p.x, top: p.y, color: p.tone }}>{p.text}</span>)}</div>
    <div aria-live="polite">{banner && !over && !paused && <div key={banner.id} className="fuga-banner" data-tone={banner.tone}><strong>{banner.title}</strong>{banner.line && <span>{banner.line}</span>}</div>}</div>
    {count > 0 && !paused && <div key={`count${count}`} className="fuga-banner fuga-count" aria-hidden="true"><strong>{count}</strong></div>}
    {paused && !over && <div className="fuga-veil"><section className="fuga-card" role="dialog" aria-modal="true" aria-label="Pausa">
      <h2>EN PAUSA</h2><p>Sala {hud.room + 1} · {ROOMS[hud.room].name}{night.kind === 'daily' && ` · ${tonight.mod.name}`}</p>
      <button autoFocus type="button" className="fuga-main" onClick={resume}>SEGUIR</button>
      <div className="fuga-pair"><button type="button" onClick={() => onVolumes({ ...volumes, music: nextLevel(volumes.music) })}>MÚSICA {LEVEL_NAME[volumes.music]}</button><button type="button" onClick={() => onVolumes({ ...volumes, fx: nextLevel(volumes.fx) })}>EFECTOS {LEVEL_NAME[volumes.fx]}</button></div>
      <button type="button" aria-pressed={buttons} onClick={onButtons}>BOTONES {buttons ? 'ON' : 'OFF'}</button>
      <div className="fuga-pair"><button type="button" onClick={() => restart()}>REINICIAR</button><button type="button" onClick={leave}>SALIR AL MENÚ</button></div>
    </section></div>}
    {over && <div className="fuga-veil"><section className="fuga-card fuga-over" data-won={result.won} role="dialog" aria-modal="true" aria-label={result.won ? 'Local encendido' : 'Fin de la fuga'}>
      <img src="/arcade/jack/tecnico-head.webp" alt="" width="384" height="384" />
      <h2>{result.won ? '¡LOCAL ENCENDIDO!' : g.cause === 'tecnico' ? 'CABLE RECOGIDO' : 'SE FUE LA LUZ'}</h2>
      <strong className="fuga-total">{g.score.toLocaleString('es-ES')}</strong>
      <p>{rival ? beaten ? `¡Le has ganado por ${(g.score - rival.score).toLocaleString('es-ES')}!` : `Te faltan ${(rival.score - g.score + 1).toLocaleString('es-ES')} para pasar a tu colega`
        : g.calm ? 'Modo tranquilo: enciende salas, sin récord' : g.startRoom ? 'El récord solo cuenta desde la sala 1' : g.score > best ? night.kind === 'daily' ? '¡TU MEJOR FUGA DE HOY!' : '¡RÉCORD NUEVO!' : `${night.kind === 'daily' ? 'Tu mejor de hoy' : 'Récord'}: ${best.toLocaleString('es-ES')}`}</p>
      <dl><div><dt>Salas</dt><dd>{g.stats.rooms}</dd></div><div><dt>Crew</dt><dd>{g.stats.crew}</dd></div><div><dt>Mejor enchufe</dt><dd>{g.stats.bestDrop}</dd></div><div><dt>Líos</dt><dd>{g.stats.ties}</dd></div></dl>
      {prizes.length > 0 && <p className="fuga-prize">DESBLOQUEADO: {prizes.join(' · ')}</p>}
      {board && counts(g) && <ScoreRank board={board} score={g.score} day={night.kind === 'daily' ? tonight.day : undefined}/>}
      {result.won ? <button autoFocus type="button" className="fuga-main" onClick={carryOn}>SEGUIR LA NOCHE</button> : <button autoFocus type="button" className="fuga-main" onClick={() => restart()}>OTRA FUGA</button>}
      <div className="fuga-pair"><button type="button" onClick={() => void snap()}>COMPARTIR FOTO</button>{counts(g) && g.score > 0 && <button type="button" onClick={() => void dare()}>PICAR A UN COLEGA</button>}</div>
      <div className="fuga-pair">{!result.won && night.kind === 'night' && g.room > 0 && g.room !== startRoom && <button type="button" onClick={() => restart(g.room)}>DESDE LA SALA {g.room + 1}</button>}<button type="button" onClick={leave}>SALIR AL MENÚ</button></div>
      {note && <p role="status">{note}</p>}
    </section></div>}
  </div>
}
