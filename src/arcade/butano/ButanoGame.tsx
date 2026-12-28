import { useBackStep } from '../backStep'
import { ScoreRank } from '../ranking/Ranking'
import type { BoardId } from '../ranking/boards'
import { useEffect, useRef, useState } from 'react'
import ArcadeLobby, { type LobbyMode } from '../ArcadeLobby'
import { requestArcadeFullscreen } from '../arcadeFullscreen'
import { wantsDaily } from '../dailyBoard'
import { pulse } from '../../feel/haptics'
import { createAudio, readEffects, readMusic } from './audio'
import { CAREER, FRIENDS, PLACES } from './career'
import { challengeFromAddress, challengeLink, forgetChallenge, packChallenge, shareChallenge, type Challenge } from './challenge'
import { CREW, HOODIES, earned } from './crew'
import { dailyPlan } from './daily'
import { NO_INPUT, STEP, TUNING, careerOpen, createGame, daySeed, multiplier, heat, isKey, keysLeft, cleanRecords, recordCareer, recordRun, step, takeEvents, type Career, type Game, type Records } from './engine'
import { ROUTE, type Level } from './levels'
import { createRenderer } from './render'
import { HEART, HORNS, PALETTE, type Grid } from './sprites'
import { GAME_TITLE } from './title'
import './butano.css'

/**
 * BUTANO · dos maneras de volver a casa: la carrera (doce niveles en cuatro sitios, uno detrás de otro) y
 * las tres pantallas clásicas (fachada, patio y azotea) con vueltas cada vez más rápidas.
 * WiTzMi vuelve a casa sin llaves. Gráficos de píxel propios, estilo recreativa de los 80.
 * Práctica local: los récords se guardan en este navegador y no dan DANZPOINTS.
 */
type Mode = 'carrera' | 'casa' | 'reto'
type Hud = { score: number; hearts: number; sleep: number; horns: number; mult: number; items: number; total: number; keys: boolean; phase: Game['phase']; stage: number; loop: number; water: boolean; stars: number; bonus: number }
/** Lose and he is off again: he is never here. */
const AWAY = ['SE HA IDO A BALI', 'ESTABA EN TOKIO', 'SE VUELVE A LIMA', 'OTRO VUELO MENOS']
/** How a career level ended: `stars` 0 is a loss. */
type Outcome = { away: string; by: string; time: number; before: number; items: [number, number]; clean: boolean; /** What was just played, ready to be sent, and who it was against. */ mine: Challenge; rival: Challenge | null; level: number; stars: number; score: number; record: boolean; hoodie: string | null }
/** What is being played: how it was dealt, over which maps, which round of the career and against whose shadow. */
type Run = { seed: number; route: Level[]; day: number; round: 0 | 1; rival: Challenge | null; wait: boolean }
type Result = { score: number; loop: number; stage: number; record: boolean; board: BoardId | null; day?: number }
const MODE = 'danz-butano-mode-v1', RECORDS = 'danz-butano-records-v1', TUBE = 'danz-butano-tube-v1', CAREER_KEY = 'danz-butano-career-v1', GHOSTS = 'danz-butano-ghosts-v1', ROUND_KEY = 'danz-butano-round-v1', SECOND = 'danz-butano-career-2-v1', LEFTY = 'danz-butano-lefty-v1', HOODIE = 'danz-butano-hoodie-v1', COVER = '/arcade/butano/portada-y-las-llaves-v1.webp', SCENE = '/arcade/butano/escenario-v1.webp'
const read = <T,>(key: string, fallback: T): T => { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) as T : fallback } catch { return fallback } }
const write = (key: string, value: unknown) => { try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* Local practice: storage is optional. */ } }
/** What hit him and what to do about it, in one line. */
const ROUND: Record<string, string> = { tecnico: 'Te ha dado un disco. Salta cuando lo tengas cerca.', mike: 'Te ha dado una moneda. Salta cuando la tengas cerca.' }
const lesson = (by: string, boss: string) => ({
  zapatilla: boss === 'paloma' ? 'Te ha caído un huevo. Sal del círculo.' : 'Te ha dado la zapatilla. Sal del círculo.', maceta: 'Te ha caído una maceta. Si tiembla, corre.', paloma: 'Te ha picado una paloma. Písala desde arriba.', gato: 'Te ha pillado el bicho de cuatro patas. Sáltalo.',
  láser: 'Te ha dado el láser. Parpadea antes de encenderse.', mordisco: 'Te ha mordido la puerta. Pasa cuando se abra.', sueño: 'Te has dormido. La fuente quita sueño.',
} as Record<string, string>)[by] ?? ROUND[boss] ?? 'Te ha dado una bombona. Salta cuando la tengas cerca.'
const secs = (n: number) => `${n.toFixed(1).replace('.', ',')} s`
/** Your best run of each level: where you were ten times a second. */
const readGhosts = (): Record<string, number[]> => { const v = read<unknown>(GHOSTS, {}); return v && typeof v === 'object' ? v as Record<string, number[]> : {} }
const today = () => daySeed(new Date())
const TABLES = ['llaves-casa', 'llaves-hoy'] as const
const num = (n: number) => n.toLocaleString('es-ES')
const digits = (n: number) => String(n).padStart(6, '0')
/** A sprite as crisp SVG, for the scoreboard and the buttons. */
function Pixels({ grid, off = false }: { grid: Grid; off?: boolean }) {
  const w = Math.max(...grid.map(r => r.length))
  return <svg viewBox={`0 0 ${w} ${grid.length}`} shapeRendering="crispEdges" aria-hidden="true">{grid.flatMap((r, y) => [...r].map((c, x) => c === '.' ? null : <rect key={`${x}-${y}`} x={x} y={y} width="1.02" height="1.02" fill={off ? '#3c3048' : PALETTE[c]}/>))}</svg>
}
const Stars = ({ n }: { n: number }) => <span className="butano-stars" role="img" aria-label={`${n} de 3 estrellas`}>{[0, 1, 2].map(i => <i key={i} className={i < n ? 'is-on' : ''}>★</i>)}</span>

const readMode = (): Mode => { const m = read<string>(MODE, 'carrera'); return m === 'reto' || m === 'casa' ? m : 'carrera' }
const careerKey = (round: 0 | 1) => round ? SECOND : CAREER_KEY
const readCareer = (round: 0 | 1 = 0): Career => { const c = read<Partial<Career> | null>(careerKey(round), null), list = (v: unknown) => Array.isArray(v) ? CAREER.map((_, i) => Number(v[i]) || 0) : CAREER.map(() => 0); return { stars: list(c?.stars), best: list(c?.best), time: list(c?.time) } }
const readRecords = () => cleanRecords(read<unknown>(RECORDS, null))
const finished = (c: Career) => c.stars.filter(n => n > 0).length
const starsOf = (c: Career) => c.stars.reduce((a, b) => a + b, 0)
/** The second round opens with the first one finished. */
const readRound = (): 0 | 1 => read<number>(ROUND_KEY, 0) === 1 && finished(readCareer()) === CAREER.length ? 1 : 0
const ghostKey = (level: number, round: 0 | 1) => round ? `2-${level}` : `${level}`
/** How it went against whoever sent the challenge. */
const versus = (mine: number, theirs: number) => { const d = Math.round((theirs - mine) * 10) / 10; return d > 0 ? `LE GANAS POR ${secs(d)}` : d < 0 ? `TE GANA POR ${secs(-d)}` : 'EMPATE' }

export default function ButanoGame({ onBack }: { onBack: () => void }) {
  // Somebody sent a level: straight in, no menu.
  const [invite] = useState(() => challengeFromAddress(CAREER))
  const [mode, setModeState] = useState<Mode>(() => invite ? 'carrera' : wantsDaily() ? 'reto' : readMode())
  const [round, setRoundState] = useState(readRound)
  const [career, setCareer] = useState(() => readCareer(readRound()))
  const [pick, setPick] = useState(() => careerOpen(readCareer(readRound()), CAREER.length))
  const [sent, setSent] = useState('')
  const [hoodie, setHoodie] = useState(() => read<string>(HOODIE, 'gris'))
  const [run, setRun] = useState(0)
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const [records, setRecords] = useState<Records>(readRecords)
  const [music, setMusic] = useState(readMusic)
  const [effects, setEffects] = useState(readEffects)
  const [lefty, setLefty] = useState(() => read<boolean>(LEFTY, false) === true)
  const [tube, setTube] = useState(() => read<boolean>(TUBE, true))
  const [startAt, setStartAt] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [paused, setPaused] = useState(false)
  const [hud, setHud] = useState<Hud | null>(null)
  const [status, setStatus] = useState('')
  const [result, setResult] = useState<Result | null>(null)
  const stage = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), pad = useRef<HTMLDivElement>(null)
  const sim = useRef<Game | null>(null), keys = useRef({ ...NO_INPUT }), taps = useRef({ jump: false, horns: false }), pausedRef = useRef(false)
  const view = useRef<ReturnType<typeof createRenderer> | null>(null)
  const audio = useRef<ReturnType<typeof createAudio> | null>(null), done = useRef(0)
  const outcomeRef = useRef(false), runNow = useRef<Run>({ seed: 0, route: CAREER, day: 0, round: 0, rival: null, wait: false }), thumb = useRef<number | null>(null), jumper = useRef<number | null>(null)
  useEffect(() => { outcomeRef.current = outcome !== null }, [outcome])
  const [dir, setDir] = useState('')
  const release = () => { keys.current = { ...NO_INPUT }; taps.current = { jump: false, horns: false }; setDir(''); thumb.current = null; jumper.current = null }
  // Hoodies are earned in the first round; the second is played for its own stars.
  const first = round ? readCareer() : career, levelsDone = finished(first), starsWon = starsOf(first)
  const chosen = HOODIES.find(h => h.id === hoodie && earned(h, levelsDone, starsWon)) ?? HOODIES[0]
  const setRound = (r: 0 | 1) => { const c = readCareer(r); setRoundState(r); write(ROUND_KEY, r); setCareer(c); setPick(careerOpen(c, CAREER.length)) }
  const pause = (on: boolean) => {
    // Once the level is decided there is nothing to pause: the card is on its way.
    const phase = sim.current?.phase; if (on && (outcomeRef.current || phase === 'over' || (mode === 'carrera' && phase === 'clear'))) return
    pausedRef.current = on; setPaused(on); if (on) { release(); audio.current?.suspend() } else audio.current?.resume()
  }

  useEffect(() => { const a = createAudio(); audio.current = a; return () => { a.close(); window.clearTimeout(done.current) } }, [])
  useEffect(() => { audio.current?.setMusic(music) }, [music])
  useEffect(() => { forgetChallenge(); if (invite) start(invite.level, { rival: invite, wait: true }) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { audio.current?.setEffects(effects) }, [effects])
  useEffect(() => { write(LEFTY, lefty) }, [lefty])
  useEffect(() => { view.current?.setTube(tube); write(TUBE, tube) }, [tube])

  /** Career: the level is written down at once; the card comes after the little party. */
  const finish = (g: Game, stars: number, path: number[]) => {
    const { round: at, rival, seed } = runNow.current, level = g.stage, before = readCareer(at)
    // A challenge may be on a level you have not reached: beating it does not open the way there.
    const counts = stars > 0 && level <= careerOpen(before, CAREER.length) && (at === 0 || finished(readCareer()) === CAREER.length)
    const next = counts ? recordCareer(before, level, stars, g.score, g.levelTime, CAREER.length) : before
    if (counts) { write(careerKey(at), next); if (at === round) { setCareer(next); setPick(careerOpen(next, CAREER.length)) } }
    if (counts && (!before.time[level] || g.levelTime < before.time[level])) write(GHOSTS, { ...readGhosts(), [ghostKey(level, at)]: path })
    const won = at ? undefined : HOODIES.filter(h => !earned(h, finished(before), starsOf(before)) && earned(h, finished(next), starsOf(next))).at(-1)
    const mine: Challenge = { level, round: at, seed, time: g.levelTime, path }
    done.current = window.setTimeout(() => { pausedRef.current = true; setPaused(false); release(); setOutcome({ away: AWAY[Math.floor(Math.random() * AWAY.length)], by: g.hitBy, time: g.levelTime, before: before.time[level] ?? 0, items: [g.items.filter(Boolean).length, g.items.length], clean: g.hits === 0, mine, rival, level, stars, score: g.score, record: counts && g.score > (before.best[level] ?? 0), hoodie: won?.name ?? null }) }, stars ? 1700 : 1500)
  }

  /** The two screens-in-a-row modes: written down after every screen and on the way out, not only on losing. */
  const save = (g: Game) => {
    const day = mode === 'reto' ? runNow.current.day : null, before = readRecords(), next = recordRun(before, g, day)
    write(RECORDS, next); setRecords(next)
    return day === null ? before.best : before.daily?.day === day ? before.daily.best : 0
  }

  useEffect(() => {
    const g = sim.current, box = stage.current, el = canvas.current
    if (!playing || !g || !box || !el) return
    const reduced = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
    const screen = createRenderer(el, reduced, read<boolean>(TUBE, true), chosen.map); view.current = screen
    const fit = () => { const r = box.getBoundingClientRect(); screen.resize(r.width, r.height); still = false }
    let still = false
    fit(); const watch = new ResizeObserver(fit); watch.observe(box)
    let frame = 0, last = performance.now(), clock = 0, acc = 0, hudAt = 0, last3 = { stars: 0, bonus: 0 }, freeze = 0, jumps = 0
    const level = g.stage, path: number[] = [], now0 = runNow.current, shadow = mode !== 'carrera' ? undefined : now0.rival ? now0.rival.path : readGhosts()[ghostKey(level, now0.round)], ghost = Array.isArray(shadow) ? shadow.map(Number) : []
    // First time on a level the card waits to be read; any key or thumb sends it away.
    let reading = now0.wait ? Infinity : mode === 'carrera' && !now0.rival && !readCareer(now0.round).stars[level] ? 4.5 : 0
    const shade = () => { const i = Math.floor(g.levelTime * 10) * 2; return i + 1 < ghost.length ? { x: ghost[i], y: ghost[i + 1], flip: i > 1 && ghost[i] < ghost[i - 2] } : null }
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now
      // Paused: keep the picture on screen (the phone may have been turned) but stop its clock.
      if (pausedRef.current) { if (!still) { screen.draw(g, clock, 0, shade()); still = true } return }
      still = false; clock += dt * 1000
      if (reading > 0) {
        reading -= dt; if (taps.current.jump || taps.current.horns || keys.current.left || keys.current.right || keys.current.up || keys.current.down) { reading = 0; taps.current = { jump: false, horns: false } }
        screen.draw(g, clock, dt); return
      }
      // A knock stops the clock for a blink. Outside the engine, so the run stays the same.
      if (freeze > 0) { freeze -= dt; screen.draw(g, clock, dt, shade()); return }
      acc += dt
      while (acc >= STEP) {
        acc -= STEP
        const input = { ...keys.current, jumpPressed: taps.current.jump, hornsPressed: taps.current.horns }
        taps.current = { jump: false, horns: false }
        step(g, input)
        if (g.phase === 'play' && path.length < 2400 && g.levelTime * 10 >= path.length / 2) path.push(Math.round(g.player.x), Math.round(g.player.y))
        for (const e of takeEvents(g)) {
          screen.event(e, g, clock); audio.current?.event(e, heat(g), g.level.look)
          if (!reduced && (e.type === 'hit' || e.type === 'stomp' || e.type === 'horns')) freeze = e.type === 'hit' ? 0.07 : 0.045
          // The joke of the last level, in plain sight from the first: something keeps jingling in his pocket.
          if (mode === 'carrera' && (e.type === 'hit' || (e.type === 'jump' && ++jumps % 8 === 0))) { screen.chink(g, clock); audio.current?.chink() }
          if (e.type === 'hit') { pulse('confirm'); setStatus(`Golpe. Te quedan ${Math.max(0, g.hearts)} corazones.`) }
          else if (e.type === 'item') { pulse('tap'); setStatus(e.kind === 'llave' ? 'Llave conseguida.' : e.kind === 'cable' && g.level.goal.needsKeys ? 'Cable enchufado.' : 'Objeto recuperado.') }
          else if (e.type === 'unlock') setStatus(g.level.dark ? 'Vuelve la luz. La puerta está abierta.' : 'Tienes las cuatro llaves. La puerta está abierta.')
          else if (e.type === 'clear') { last3 = { stars: e.stars, bonus: e.bonus }; pulse('confirm'); setStatus(`Pantalla superada con ${e.stars} estrellas.`); if (mode === 'carrera') finish(g, e.stars, path); else save(g) }
          else if (e.type === 'level') setStatus(`Pantalla ${e.level.number}: ${e.level.name}. ${e.level.brief}.`)
          else if (e.type === 'over' && mode === 'carrera') finish(g, 0, path)
          else if (e.type === 'over') {
            const best = save(g)
            setResult({ score: g.score, loop: g.loop, stage: g.level.number, record: g.score > best, board: mode === 'reto' ? 'llaves-hoy' : startAt === 0 ? 'llaves-casa' : null, day: mode === 'reto' ? runNow.current.day : undefined })
            done.current = window.setTimeout(() => { setPlaying(false); release() }, 1900)
          }
        }
      }
      screen.draw(g, clock, dt, shade())
      if (now - hudAt > 90) {
        hudAt = now
        const cables = g.level.goal.needsKeys && keysLeft(g) > 0, count = g.level.items.map((it, i) => [!cables || isKey(it), g.items[i]]).filter(v => v[0])
        const next: Hud = { score: g.score, hearts: g.hearts, sleep: Math.ceil(g.sleep * 50) / 50, horns: g.horns, mult: g.time - g.comboAt > TUNING.comboWindow ? 1 : multiplier(g.combo), items: count.filter(v => v[1]).length, total: count.length, keys: cables || (g.level.goal.needsKeys && g.level.items.every(isKey)), phase: g.phase, stage: g.stage, loop: g.loop, water: g.player.water > 0, ...last3 }
        // React only hears about it when something on the scoreboard actually changed.
        setHud(prev => prev && (Object.keys(next) as (keyof Hud)[]).every(k => prev[k] === next[k]) ? prev : next)
      }
    }
    // The pixel face is hardened into bitmaps the first time each word is used, so wait for it.
    let alive = true; const begin = () => { if (alive && !frame) { last = performance.now(); frame = requestAnimationFrame(tick) } }
    const late = window.setTimeout(begin, 1200)
    void Promise.resolve(document.fonts?.load("8px 'Butano Pixel'")).catch(() => {}).then(begin)
    return () => { alive = false; window.clearTimeout(late); cancelAnimationFrame(frame); watch.disconnect(); view.current = null }
  }, [playing, mode, run])

  useEffect(() => {
    if (!playing) return
    const stop = () => { const phase = sim.current?.phase; if (phase !== 'over' && !(mode === 'carrera' && phase === 'clear')) pause(true) }
    const hide = () => { if (document.hidden) stop() }
    document.addEventListener('visibilitychange', hide); window.addEventListener('blur', stop); window.addEventListener('orientationchange', stop)
    const map: Record<string, 'left' | 'right' | 'up' | 'down'> = { arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right', arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down' }
    const jumpKeys = [' ', 'z', 'k'], hornKeys = ['x', 'l']
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase()
      if (outcomeRef.current) return
      if (k === 'escape' || k === 'p') { e.preventDefault(); pause(!pausedRef.current); return }
      if (pausedRef.current) return
      if (map[k]) { e.preventDefault(); keys.current[map[k]] = true }
      if (jumpKeys.includes(k)) { e.preventDefault(); if (!e.repeat) { keys.current.jump = true; taps.current.jump = true } }
      if (hornKeys.includes(k) && !e.repeat) { e.preventDefault(); taps.current.horns = true }
    }
    const up = (e: KeyboardEvent) => { const k = e.key.toLowerCase(); if (map[k]) keys.current[map[k]] = false; if (jumpKeys.includes(k)) keys.current.jump = false }
    window.addEventListener('keydown', down); window.addEventListener('keyup', up)
    return () => { document.removeEventListener('visibilitychange', hide); window.removeEventListener('blur', stop); window.removeEventListener('orientationchange', stop); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up) }
  }, [playing, mode])

  const start = (at = pick, how: { rival?: Challenge | null; round?: 0 | 1; wait?: boolean } = {}) => {
    window.clearTimeout(done.current); outcomeRef.current = false; setSent('')
    // A challenge is dealt exactly as its sender got it; the day's, the same for everybody.
    const rival = how.rival ?? null, day = today(), seed = rival ? rival.seed : mode === 'reto' ? day : (Math.random() * 2 ** 31) >>> 0
    const run: Run = { seed, route: mode === 'carrera' ? CAREER : mode === 'reto' ? dailyPlan(day).route : ROUTE, day, round: rival ? rival.round : how.round ?? round, rival, wait: Boolean(how.wait) }
    runNow.current = run
    sim.current = createGame(seed, mode === 'carrera' ? at : mode === 'reto' ? 0 : startAt, mode === 'carrera' ? run.round : 0, run.route)
    view.current = null; release(); setResult(null); setOutcome(null); setHud(null); pausedRef.current = false; setPaused(false); setRun(n => n + 1)
    const l = sim.current.level; setStatus(`Pantalla ${l.number}: ${l.name}. ${l.brief}.`)
    // Opened from a link there has been no tap yet: sound and full screen wait for it.
    if (!how.wait) { audio.current?.resume(); requestArcadeFullscreen() }
    setPlaying(true)
  }
  /** The same level again: against the same shadow if somebody sent it. */
  const again = (level: number) => start(level, { rival: runNow.current.rival, round: runNow.current.round })
  const challenge = async (c: Challenge) => {
    const l = CAREER[c.level], text = `Te pico en ${GAME_TITLE} Nivel ${l.number}, ${l.name}: ${secs(c.time)}. Toca el enlace y corres contra mi sombra.`
    const how = await shareChallenge(text, challengeLink(packChallenge(c, CAREER), window.location.origin))
    setSent(how === 'shared' ? 'ENVIADO' : how === 'copied' ? 'ENLACE COPIADO. A PEGARLO' : how === 'failed' ? 'NO SE HA PODIDO COPIAR' : '')
  }
  const leave = () => { const g = sim.current; if (g && playing && mode !== 'carrera' && g.phase !== 'over' && g.score) save(g); window.clearTimeout(done.current); setPlaying(false); setOutcome(null); pausedRef.current = false; setPaused(false); audio.current?.suspend(); release() }

  useBackStep(playing, () => { if (paused || outcome) leave(); else pause(true) })

  const hold = (e: React.PointerEvent) => { e.preventDefault(); try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* Synthetic pointer. */ } audio.current?.resume() }
  // One thumb per control: a second finger on the stick is ignored until the first one leaves.
  const steer = (e: React.PointerEvent) => {
    if (pausedRef.current || !pad.current || thumb.current !== e.pointerId) return
    const r = pad.current.getBoundingClientRect(), dx = (e.clientX - r.left - r.width / 2) / r.width, dy = (e.clientY - r.top - r.height / 2) / r.height, ax = Math.abs(dx), ay = Math.abs(dy), k = keys.current
    const vertical = ay > 0.13 && ay > ax * 1.2, sideways = ax > 0.08 && ax > ay * 0.55
    k.left = sideways && dx < 0; k.right = sideways && dx > 0; k.up = vertical && dy < 0; k.down = vertical && dy > 0
    setDir([k.up && 'up', k.down && 'down', k.left && 'left', k.right && 'right'].filter(Boolean).join(' '))
  }
  const centre = (e: React.PointerEvent) => { if (thumb.current !== e.pointerId) return; thumb.current = null; Object.assign(keys.current, { left: false, right: false, up: false, down: false }); setDir('') }
  const letGo = (e: React.PointerEvent) => { if (jumper.current !== e.pointerId) return; jumper.current = null; keys.current.jump = false }

  if (!playing) {
    const daily = records.daily?.day === today() ? records.daily.best : 0
    const open = careerOpen(career, CAREER.length), stars = starsOf(career), plan = dailyPlan(today())
    const modes: LobbyMode[] = [
      { id: 'carrera', name: 'CARRERA', note: 'Alguien del colectivo tiene tus llaves. Doce niveles, cada uno más bestia.', badge: '12 NIVELES', image: SCENE, stat: stars ? `${stars}/36 ★` : undefined },
      { id: 'casa', name: 'VOLVER A CASA', note: 'Fachada, patio y azotea. Al llegar, otra vuelta más rápida.', badge: '3 PANTALLAS', image: SCENE, stat: records.best ? num(records.best) : undefined },
      { id: 'reto', name: 'RETO DEL DÍA', note: `${plan.rule.name}: ${plan.rule.text} Hoy: ${plan.route.map(l => l.name).join(' · ')}.`, badge: 'CAMBIA A LAS 00:00', image: SCENE, stat: daily ? num(daily) : undefined },
    ]
    return <ArcadeLobby title={GAME_TITLE} artTitle art={COVER} accent="#ffb13d" modesLabel="Modo de juego" modes={modes} mode={mode} onMode={id => { const m: Mode = id === 'reto' || id === 'casa' ? id : 'carrera'; setModeState(m); write(MODE, m) }}
      summary={mode === 'carrera' ? `${round ? 'Otra ronda · ' : ''}Nivel ${pick + 1} · ${CAREER[pick].name}` : mode === 'reto' ? `${plan.rule.name} · Récord de hoy ${num(daily)}` : `Récord ${num(records.best)} · ${records.stars.reduce((a, b) => a + b, 0)}/9 estrellas`}
      event={result ? <p className="butano-result" role="status">{result.record ? 'NUEVO RÉCORD · ' : 'WiTzMi · '}{num(result.score)} PUNTOS · VUELTA {result.loop + 1}, PANTALLA {result.stage}{result.board && <ScoreRank board={result.board} score={result.score} day={result.day} boards={TABLES}/>}</p> : undefined}
      ranking={{ boards: TABLES, start: mode === 'reto' ? 'llaves-hoy' : 'llaves-casa' }} onBack={onBack} action={{ label: mode === 'carrera' ? `JUGAR NIVEL ${pick + 1}` : 'JUGAR AHORA', hint: 'Sin DANZPOINTS', onClick: () => start() }}
      settings={<div className="butano-settings">
        {mode === 'carrera' ? <>
          {levelsDone === CAREER.length && <div className="butano-rounds" role="group" aria-label="Ronda">{([0, 1] as const).map(r => <button key={r} type="button" aria-pressed={round === r} onClick={() => setRound(r)}>{r ? 'OTRA RONDA' : 'PRIMERA RONDA'}</button>)}</div>}
          {PLACES.map(place => <div key={place.name} className="butano-place" role="group" aria-label={place.name}><h4>{place.name}</h4><div className="butano-pick">{CAREER.slice(place.from, place.from + 3).map((l, n) => { const i = place.from + n, locked = i > open; return <button key={l.id} type="button" data-level={l.number} aria-pressed={pick === i} disabled={locked} aria-label={locked ? `Nivel ${l.number}, cerrado` : `Nivel ${l.number}, ${l.name}, ${career.stars[i]} de 3 estrellas`} onClick={() => setPick(i)}><b>{l.number}</b><span>{locked ? '¿?' : l.name}</span><Stars n={career.stars[i]}/></button> })}</div></div>)}
          <div className="butano-place" role="group" aria-label="Sudadera"><h4>SUDADERA</h4><div className="butano-hoodies">{HOODIES.map(h => { const locked = !earned(h, levelsDone, starsWon), price = h.stars ? `${h.need} ★` : `NIVEL ${h.need}`; return <button key={h.id} type="button" aria-pressed={chosen.id === h.id} disabled={locked} aria-label={locked ? `Sudadera ${h.name}: ${h.stars ? `consigue ${h.need} estrellas` : `pasa ${h.need} niveles`}` : `Sudadera ${h.name}`} onClick={() => { setHoodie(h.id); write(HOODIE, h.id) }}><i style={{ background: PALETTE[h.map.g ?? 'g'] }}/><span>{locked ? price : h.name}</span></button> })}</div></div>
        </> : <div className="butano-pick" role="group" aria-label="Empezar en">{ROUTE.map((l, i) => <button key={l.id} type="button" aria-pressed={startAt === i && mode !== 'reto'} disabled={mode === 'reto'} onClick={() => setStartAt(i)}><b>{l.number}</b><span>{l.name}</span><Stars n={records.stars[i] ?? 0}/></button>)}</div>}
        <label><input type="checkbox" checked={music} onChange={e => setMusic(e.target.checked)}/> Música (los lanzamientos caen a compás)</label>
        <label><input type="checkbox" checked={effects} onChange={e => setEffects(e.target.checked)}/> Efectos de sonido</label>
        <label><input type="checkbox" checked={lefty} onChange={e => setLefty(e.target.checked)}/> Mandos para zurdos</label>
        <label><input type="checkbox" checked={tube} onChange={e => setTube(e.target.checked)}/> Efecto tele antigua</label>
      </div>}
      help={<>
        <h2>SUBE. SALTA. NO TE DUERMAS.</h2>
        <p>WiTzMi vuelve a casa a las siete, sin llaves, y el butanero reparte a lo bruto.</p>
        <p><b>CARRERA</b>: doce niveles por el barrio, el estudio, el club y la azotea. Cada colega te manda al siguiente. Ganas sudaderas cada tres niveles y con 18, 27 y 36 estrellas. Al terminar se abre OTRA RONDA, más rápida. Y Bau está en todas partes: búscalo.</p>
        <p><b>PÍCALE</b>: al pasar un nivel puedes mandarlo por enlace. Quien lo abra corre contra tu sombra, con las mismas bombonas.</p>
        <p><b>RETO DEL DÍA</b>: tres mapas y una regla que cambian cada día, iguales para todos.</p>
        <p><b>Cruceta</b> para andar y subir escaleras. <b>SALTAR</b>: mantén pulsado para llegar más alto. En una escalera, saltar te suelta.</p>
        <p><b>Las bombonas</b> ruedan hasta la calle. Si una silba y parpadea, va a bajar por la próxima escalera.</p>
        <p><b>Toldos y colchones</b> te lanzan al piso de arriba, pero acaban rotos.</p>
        <p><b>Los toboganes y las lenguas</b> se suben andando del revés: si te paras, resbalas. <b>Las puertas</b> del mismo dibujo se comunican: ponte delante y pulsa arriba.</p>
        <p><b>Bobinas, barras, escalones y tablas</b> te suben, pero los escalones se derriten y las tablas se caen.</p>
        <p><b>La vecina</b> tira la zapatilla al círculo: no te quedes dentro. <b>A las palomas</b> se les puede saltar encima; <b>al gato</b>, no.</p>
        <p><b>Las cintas</b> te arrastran, <b>lo fregado</b> resbala y <b>los láseres</b> parpadean antes de encenderse.</p>
        <p><b>La fuente</b> te da {TUNING.water.toLocaleString('es-ES')} segundos de agua fresca: corres más y nada te para. También quita sueño.</p>
        <p><b>CUERNOS</b> se carga saltando y recogiendo cosas, y barre todo lo que tengas cerca.</p>
        <p>Tres estrellas por pantalla: llegar, recuperar todos los objetos y que no te den. En la carrera corres contra tu mejor vuelta: es la sombra azul.</p>
        <details><summary>TECLADO</summary><small>Flechas o WASD · Espacio, Z o K saltar · X o L cuernos · P o Esc pausa.</small></details>
      </>}/>
  }

  const { route, rival, round: lap, wait } = runNow.current, level = route[hud?.stage ?? sim.current?.stage ?? 0], topScore = mode === 'carrera' ? career.best[level.number - 1] : mode === 'reto' ? records.daily?.day === today() ? records.daily.best : 0 : records.best, ended = outcome && CAREER[outcome.level], unit = mode === 'carrera' ? 'NIVEL' : 'PANTALLA', ready = (hud?.horns ?? 0) >= TUNING.hornsNeed, sleep = hud?.sleep ?? 1
  return <section className={`butano-game${lefty ? ' is-lefty' : ''}`} aria-label={`Pantalla ${level.number}, ${level.name}`} onPointerUp={() => { if (!pausedRef.current) audio.current?.resume() }} data-phase={hud?.phase ?? 'intro'} data-stage={hud?.stage ?? 0} data-score={hud?.score ?? 0} data-hearts={hud?.hearts ?? TUNING.hearts}>
    <header className="butano-top">
      <button type="button" onClick={() => paused ? leave() : pause(true)} aria-label={paused ? 'Salir al menú del juego' : 'Pausar para salir'}><i className="butano-arrow is-left"/></button>
      <div className="butano-score"><small>WiTzMi</small><b>{digits(hud?.score ?? 0)}</b></div>
      <div className="butano-score is-top"><small>MEJOR</small><b>{digits(Math.max(hud?.score ?? 0, topScore))}</b></div>
      <button type="button" onClick={() => pause(!paused)} aria-label={paused ? 'Seguir' : 'Pausa'}>{paused ? <i className="butano-arrow is-right"/> : <i className="butano-bars"/>}</button>
    </header>
    <div className="butano-hud">
      <span className="butano-hearts" role="img" aria-label={`${hud?.hearts ?? 3} corazones`}>{[0, 1, 2].map(i => <Pixels key={i} grid={HEART} off={i >= (hud?.hearts ?? 3)}/>)}</span>
      <span className={`butano-sleep${sleep < 0.28 ? ' is-low' : ''}`} role="img" aria-label={`Energía ${Math.round(sleep * 100)} %`}><small>SUEÑO</small><i>{Array.from({ length: 10 }, (_, i) => <b key={i} className={sleep * 10 > i ? 'is-on' : ''}/>)}</i></span>
      <span className="butano-items"><small>{hud?.keys ?? level.goal.needsKeys ? level.dark ? 'CABLES' : 'LLAVES' : 'COSAS'}</small> <b>{hud?.items ?? 0}/{hud?.total ?? level.items.filter(it => !level.goal.needsKeys || isKey(it)).length}</b></span>
      {(hud?.mult ?? 1) > 1 && <em className="butano-mult">×{hud?.mult}</em>}
    </div>
    <p className="butano-sr" role="status" aria-live="polite">{status}</p>
    <div className="butano-stage" ref={stage} onPointerDown={() => { if (wait && hud === null) taps.current.jump = true }}>
      <canvas ref={canvas} className="butano-canvas" role="img" aria-label={`${level.name}: pisos, escaleras y quien te lanza cosas desde arriba`}/>
      {(hud?.phase ?? 'intro') === 'intro' && <div className="butano-card is-intro" key={`i${hud?.stage}-${hud?.loop}`} aria-hidden="true"><small>{unit} {level.number}{mode === 'carrera' ? lap > 0 && ' · OTRA RONDA' : (hud?.loop ?? 0) > 0 && ` · VUELTA ${(hud?.loop ?? 0) + 1}`}</small><strong>{level.name}</strong><span>{level.brief}</span>{mode === 'reto' && <span className="butano-rule">HOY: {dailyPlan(runNow.current.day).rule.name}</span>}{rival && <span className="butano-rule">TE PICAN: {secs(rival.time)}</span>}{mode === 'carrera' && (wait || (!rival && !career.stars[level.number - 1])) && <em>TOCA PARA EMPEZAR</em>}</div>}
      {hud?.phase === 'clear' && mode !== 'carrera' && <div className="butano-card" aria-hidden="true"><small>{hud.stage === ROUTE.length - 1 ? 'WiTzMi, POR FIN' : 'SUBE, WiTzMi'}</small><strong>{hud.stage === ROUTE.length - 1 ? '¡EN CASA!' : '¡BIEN!'}</strong><Stars n={hud.stars}/><span>+{num(hud.bonus)}</span></div>}
      {hud?.phase === 'over' && <div className="butano-card is-over" aria-hidden="true"><small>HOY, AL PORTAL</small><strong>FIN</strong><span>{digits(hud.score)}</span></div>}
    </div>
    <div className="butano-controls">
      <div ref={pad} className="butano-pad" data-dir={dir} role="group" aria-label="Cruceta: andar y subir escaleras" onPointerDown={e => { if (thumb.current !== null) return; thumb.current = e.pointerId; hold(e); steer(e) }} onPointerMove={e => { if (e.buttons || e.pointerType === 'touch') steer(e) }} onPointerUp={centre} onPointerCancel={centre} onLostPointerCapture={centre} onContextMenu={e => e.preventDefault()}>
        <i className="butano-arrow is-up"/><i className="butano-arrow is-left"/><i className="butano-arrow is-right"/><i className="butano-arrow is-down"/><b className="butano-stick"/>
      </div>
      <div className="butano-actions">
        <button type="button" className={`butano-horns${ready ? ' is-ready' : ''}`} aria-disabled={!ready} aria-label={ready ? 'Cuernos: listo' : `Cuernos: ${hud?.horns ?? 0} de ${TUNING.hornsNeed}`} style={{ ['--fill' as string]: (hud?.horns ?? 0) / TUNING.hornsNeed }} onPointerDown={e => { hold(e); if (!pausedRef.current) taps.current.horns = true }} onContextMenu={e => e.preventDefault()}><Pixels grid={HORNS}/></button>
        <button type="button" className="butano-jump" onPointerDown={e => { hold(e); if (!pausedRef.current) { jumper.current = e.pointerId; keys.current.jump = true; taps.current.jump = true } }} onPointerUp={letGo} onPointerCancel={letGo} onLostPointerCapture={letGo} onContextMenu={e => e.preventDefault()}>SALTAR</button>
      </div>
    </div>
    {paused && <div className="butano-overlay" role="dialog" aria-modal="true" aria-label="Pausa"><div className="butano-pause">
      <small>{unit} {level.number} · {level.name}</small><h1>EN PAUSA</h1><p className="butano-brief">{level.brief}</p>
      <button type="button" className="is-main" autoFocus onClick={() => pause(false)}>SEGUIR SUBIENDO</button>
      <button type="button" onClick={() => again(level.number - 1)}>EMPEZAR DE NUEVO</button>
      <label><input type="checkbox" checked={music} onChange={e => setMusic(e.target.checked)}/> Música</label>
      <label><input type="checkbox" checked={effects} onChange={e => setEffects(e.target.checked)}/> Efectos</label>
      <label><input type="checkbox" checked={lefty} onChange={e => setLefty(e.target.checked)}/> Mandos para zurdos</label>
      <label><input type="checkbox" checked={tube} onChange={e => setTube(e.target.checked)}/> Efecto tele antigua</label>
      <button type="button" onClick={leave}>SALIR AL MENÚ</button>
    </div></div>}
    {outcome && ended && <div className="butano-overlay" role="dialog" aria-modal="true" aria-label={outcome.stars ? 'Nivel superado' : 'Nivel perdido'}><div className="butano-outcome">
      {outcome.stars ? <>
        <small>NIVEL {ended.number} · {num(outcome.score)}{outcome.record && ' · MARCA NUEVA'}</small><Stars n={outcome.stars}/>{outcome.stars === 3 && <p className="butano-fiera">¡FIERA!</p>}
        <ul className="butano-goals"><li className="is-on">LLEGAR</li><li className={outcome.items[0] === outcome.items[1] ? 'is-on' : ''}>COSAS {outcome.items[0]}/{outcome.items[1]}</li><li className={outcome.clean ? 'is-on' : ''}>SIN GOLPES</li></ul>
        <p className="butano-time">{secs(outcome.time)}{!outcome.before ? '' : outcome.time < outcome.before ? ` · ${secs(outcome.before - outcome.time)} MENOS` : ` · TU MEJOR: ${secs(outcome.before)}`}</p>
        {outcome.rival && <p className="butano-versus" role="status">{versus(outcome.time, outcome.rival.time)}</p>}
        <div className="butano-talk"><Pixels grid={CREW[ended.friend.id]}/><p><b>{FRIENDS[ended.friend.id]}</b>{ended.line}</p></div>
        {outcome.hoodie && <p className="butano-prize">SUDADERA NUEVA: {outcome.hoodie}</p>}
        {outcome.rival ? <button type="button" className="is-main" autoFocus onClick={() => { if (outcome.rival && outcome.time < outcome.rival.time) void challenge(outcome.mine); else again(outcome.level) }}>{outcome.time < outcome.rival.time ? 'SE LA DEVUELVO' : 'REVANCHA'}</button>
          : outcome.level < CAREER.length - 1 ? <button type="button" className="is-main" autoFocus onClick={() => start(outcome.level + 1)}>A POR {FRIENDS[CAREER[outcome.level + 1].friend.id].toUpperCase()}</button>
          : <><h1>¡EN CASA!</h1><div className="butano-crew" aria-hidden="true">{CAREER.slice(0, -1).map(l => <Pixels key={l.id} grid={CREW[l.friend.id]}/>)}</div><p className="butano-sr">Todo el colectivo sale a despedirte.</p>{outcome.mine.round === 0 && <button type="button" className="is-main" autoFocus onClick={() => { setRound(1); start(0, { round: 1 }) }}>OTRA RONDA</button>}</>}
        {sent && <p className="butano-sent" role="status">{sent}</p>}
      </> : <>
        <small>NIVEL {ended.number} · {ended.name}</small><h1>{outcome.away}</h1><p className="butano-lesson">{lesson(outcome.by, ended.boss.kind)}</p><p>{ended.lose}</p>
        <button type="button" className="is-main" autoFocus onClick={() => again(outcome.level)}>OTRA VEZ</button>
      </>}
      <div className="butano-more">
        {outcome.stars > 0 && (!outcome.rival || outcome.time >= outcome.rival.time) && <button type="button" onClick={() => void challenge(outcome.mine)}>PICAR A UN COLEGA</button>}
        {outcome.stars > 0 && (!outcome.rival || outcome.time < outcome.rival.time) && <button type="button" onClick={() => again(outcome.level)}>{!outcome.rival && outcome.stars < 3 ? 'A POR LAS 3 ESTRELLAS' : 'REPETIR'}</button>}
        <button type="button" onClick={leave}>{outcome.rival ? 'A MI CARRERA' : 'MAPA'}</button>
      </div>
    </div></div>}
  </section>
}
