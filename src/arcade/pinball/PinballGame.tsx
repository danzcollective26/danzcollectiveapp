import { useCallback, useEffect, useRef, useState } from 'react'
import { useBackStep } from '../backStep'
import { isBoard, type BoardId } from '../ranking/boards'
import { requestArcadeFullscreen } from '../arcadeFullscreen'
import ArcadeLobby from '../ArcadeLobby'
import type { Night } from '../../events/nights'
import { bossLeft, createPinball, cycleSkill, drain, drainExtra, hit, laneChange, launch, nudge, nudgesNow, readPinballBest, readyBall, savePinballBest, shotLights, type Call, type GameEvent, type HitKind, type PinballState } from './scoring'
import type { TableControls } from './table'
import { RANK_NAMES, TABLES, rankFor, tableById, type TableDef, type TableId } from './tables'
import { cheerOf, type CheerKind } from './cues'
import { createPinballAudio, type PinballAudio } from './audio'
import { MISSIONS_TO_OPEN, guideSeen, markProgress, missionsTowards, parseChallenge, readProgress, readSettings, saveProgress, saveSettings, setGuideSeen, tableOpen, type PinballSettings } from './settings'
import Dmd from './Dmd'
import { BOARDS_SHARED, EndSheet, NightLine, SettingsPanel, Sheet } from './PinballSheets'
import { addsUp, daysLeft, markWeekly, readWeekly, saveWeekly, weeklyGoal, weeklyProgress } from './weekly'
import './pinball.css'

const params = () => typeof window === 'undefined' ? new URLSearchParams() : new URLSearchParams(window.location.search)
/** Every table open for testing: /test or ?mesas=todas. Records stay local practice either way. */
const openAll = () => typeof window !== 'undefined' && (/^\/test\/?$/.test(window.location.pathname) || params().get('mesas') === 'todas')
/** Tables on show: the approved ones, plus the drafts while testing. */
const shownTables = () => TABLES.filter(t => !t.draft || openAll())
/** Testing only (with every table open): ?nivel=3 starts the session at that level. */
const startLevel = () => { const n = Number(params().get('nivel')); return openAll() && n >= 1 && n <= 4 ? Math.floor(n) : 1 }
const fresh = (def: TableDef, guided = false): PinballState => ({ ...createPinball(readPinballBest(def.id), def.text, def.layout.drops.count, def.missions, def.tier, def.layout.boss?.hits), level: startLevel(), guided })
const fmt = (n: number) => n.toLocaleString('es-ES')
const LAST_KEY = 'danz-pinball-last-table'
const readLast = (): TableId | null => { try { return localStorage.getItem(LAST_KEY) as TableId | null } catch { return null } }
const LIVE = ['launch', 'playing', 'tilt'] as const
const isLive = (s: PinballState) => (LIVE as readonly string[]).includes(s.phase)
/** A phone lying on its side has no room for a table that is taller than wide. */
const SIDEWAYS = '(orientation: landscape) and (max-height: 500px)'
const CHARGE_MS = 1200, STEP_MS = 600
const BUZZ: Partial<Record<GameEvent, number | number[]>> = {
  tilt: 300, multiball: [40, 40, 40, 40, 120], wizard: [40, 40, 40, 40, 120], super: [40, 40, 40, 40, 120], modeDone: [30, 40, 90], bossDown: [30, 40, 90], extraBall: [30, 40, 90], jackpot: [30, 40, 30],
  modeStart: [30, 40, 30], combo: [30, 40, 30], skill: [30, 40, 30], mini: [30, 40, 30], lock: [20, 30, 60], level: [40, 50, 80], mission: [30, 40, 30], bank: [20, 30, 20], saved: [15, 40, 15], warning: 60,
}
/** What a screen reader hears while playing: only what changes the game. */
const SPOKEN: GameEvent[] = ['ball', 'saved', 'modeStart', 'modeDone', 'multiball', 'wizard', 'tilt', 'over', 'extraBall']
/** First game: each word is explained the first time it happens. */
const LESSONS: Partial<Record<GameEvent, string>> = {
  multiball: 'MULTIBALL: tres bolas a la vez. Aguanta las que puedas y tira a las flechas blancas.',
  jackpot: 'JACKPOT: el premio de los tiros en blanco. Cada uno vale más que el anterior.',
  lockLit: 'La flecha azul guarda la bola. Con dos guardadas empieza el MULTIBALL.',
  modeStart: 'Las flechas naranjas suman para terminar el modo. Tienes un minuto.',
  saved: 'Bola salvada. Solo pasa una vez por bola, al principio.',
  warning: 'Otro empujón seguido y salta el TILT: se apagan los flippers y pierdes el bonus.',
}

type Table = { pause: (p: boolean) => void; nudge: (dx: number) => void; reset: () => void; destroy: () => void }

/** The flipper drawn on its own button: it swings when the button goes down. */
const Bat = () => <svg viewBox="0 0 64 40" aria-hidden="true"><g><path d="M12 9.5 50 14.5a5.5 5.5 0 0 1 0 11L12 30.5a10.5 10.5 0 0 1 0-21Z"/><circle cx="12.5" cy="20" r="4"/></g></svg>
const Chevron = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4 7 12l8 8"/></svg>

/** ARCADANZ PINBALL · one table per venue of the collective. Local practice, no DANZPOINTS. */
export default function PinballGame({ onBack }: { onBack: () => void }) {
  const [bests, setBests] = useState(() => Object.fromEntries(TABLES.map(t => [t.id, readPinballBest(t.id)])) as Record<TableId, number>)
  const [progress, setProgress] = useState(readProgress)
  const bestsRef = useRef(bests), progressRef = useRef(progress)
  const unlocked = (t: TableDef) => tableOpen(progress, t.id, id => bests[id] ?? 0, openAll())
  /** A friend's score to beat, from the link. It lends the table for that game without opening it. */
  const [challenge, setChallenge] = useState<{ table: TableId; score: number } | null>(() => { const m = shownTables().find(t => t.id === params().get('mesa')), score = parseChallenge(params().get('reto')); return m && score ? { table: m.id, score } : null })
  const [tableId, setTableId] = useState<TableId | null>(() => { const m = shownTables().find(t => t.id === params().get('mesa')); return m && (challenge || unlocked(m)) ? m.id : null })
  const def = tableById(tableId), defRef = useRef(def)
  const lent = tableId !== null && !unlocked(def)
  const [game, setGame] = useState<PinballState>(() => fresh(def))
  const state = useRef(game)
  /** Game time: it advances with the table, so a pause stops every countdown of the rules. */
  const clock = useRef(0)
  const calls = useRef<Call[]>([])
  /** The last big moment, for the wave of light on the table. */
  const cheer = useRef<{ kind: CheerKind; at: number } | null>(null)
  const [settings, setSettings] = useState(readSettings), prefs = useRef(settings)
  const audio = useRef<PinballAudio | null>(null)
  const sound = () => (audio.current ??= createPinballAudio(prefs.current.sound))
  /** Short haptic taps on phones that support them (Android Chrome); silent elsewhere. */
  const buzz = (ms: number | number[]) => { if (prefs.current.vibration) try { navigator.vibrate?.(ms) } catch { /* Optional. */ } }
  const changeSettings = (next: PinballSettings) => { prefs.current = next; setSettings(next); saveSettings(next); audio.current?.setMode(next.sound) }
  const [paused, setPausedState] = useState(false), pausedRef = useRef(false)
  const setPaused = (p: boolean) => { pausedRef.current = p; setPausedState(p) }
  /** 3, 2, 1 before the ball moves again. */
  const [countdown, setCountdown] = useState(0)
  /** The end sheet comes a moment after the last ball, so the display can give the bonus. */
  const [ended, setEnded] = useState(false)
  /** Record before this session, to know what is new at the end. */
  const before = useRef(0), openBefore = useRef<TableId[]>([])
  const [charge, setCharge] = useState(0)
  const [tip, setTip] = useState(''), taught = useRef(new Set<string>()), presses = useRef(0)
  const [spoken, setSpoken] = useState('')
  /** The table is not on screen yet, or could not be loaded: nothing can be launched. */
  const [loading, setLoadingState] = useState(false), loadingRef = useRef(false), [failed, setFailed] = useState(false)
  const setLoading = (on: boolean) => { loadingRef.current = on; setLoadingState(on) }
  const [lost, setLost] = useState(false)
  const host = useRef<HTMLDivElement>(null)
  const table = useRef<Table | null>(null), builtWith = useRef('')
  const controls = useRef<TableControls & { taps: { left: number; right: number } }>({ left: false, right: false, plunger: 0, tilted: false, taps: { left: 0, right: 0 } })
  const chargeStart = useRef<number | null>(null), releaseFingers = useRef(() => {}), syncFingers = useRef(() => {})
  const counting = useRef(false), heldKeys = useRef(new Set<'left' | 'right'>()), launchedAt = useRef(-1e9), touchedAt = useRef(-1e9), guideAgain = useRef(false)
  const running = isLive(game), choosing = !tableId && !running

  // ---- What is kept: record, challenge of the week and progress. Written on every ball and whenever the app is left.
  const [weekly, setWeekly] = useState(readWeekly), week = useRef(weekly)
  /** What the week already had when this session started: its shots are added on top. */
  const weekBase = useRef(0)
  const keep = (done = false) => {
    const s = state.current, id = defRef.current.id
    if (s.phase === 'ready') return
    const isOpen = tableOpen(progressRef.current, id, t => bestsRef.current[t] ?? 0, openAll())
    // A lent table keeps no record: it would open the next one without having opened itself.
    if (isOpen && s.score > (bestsRef.current[id] ?? 0)) { savePinballBest(s.score, id); bestsRef.current = { ...bestsRef.current, [id]: s.score }; setBests(bestsRef.current) }
    if (isOpen) { const next = markProgress(progressRef.current, id, s.missionsDone, t => bestsRef.current[t] ?? 0, done); if (next !== progressRef.current) { progressRef.current = next; setProgress(next); saveProgress(next) } }
    trackWeek(s, true)
  }
  /** The challenge of the week follows the session as it goes, so closing the app halfway keeps what was done. */
  const trackWeek = (s: PinballState, always = false) => {
    const id = defRef.current.id, goal = weeklyGoal(id, week.current.week), done = weeklyProgress(goal, s), amount = done && addsUp(goal) ? weekBase.current + done : done, mark = week.current.tables[id]
    // Score changes on every hit: it is written down when it counts, not on each bumper.
    if (!amount || mark?.done || amount <= (mark?.best ?? 0) || (goal.key === 'score' && amount < goal.target && !always)) return
    const next = markWeekly(week.current, id, amount); week.current = next; setWeekly(next); saveWeekly(next)
    if (next.tables[id]?.done) { calls.current.push({ event: 'mission', big: 'RETO', line: 'DE LA SEMANA: HECHO', text: 'Reto de la semana conseguido' }); audio.current?.events(['super']); cheer.current = { kind: 'super', at: clock.current }; buzz([60, 40, 60, 40, 160]) }
  }
  const commit = (next: PinballState) => {
    const prev = state.current; if (next === prev) return
    state.current = next; controls.current.tilted = next.phase === 'tilt'; setGame(next)
    if (next.events !== prev.events && next.events.length) {
      calls.current.push(...next.events)
      const lead = next.events[0], big = cheerOf(next.events); audio.current?.events(next.events.map(e => e.event))
      if (big) cheer.current = { kind: big, at: clock.current }
      const b = BUZZ[lead.event]; if (b) buzz(b)
      const say = next.events.filter(e => SPOKEN.includes(e.event)); if (say.length) setSpoken(say.map(e => e.text).join('. '))
      if (next.guided) for (const e of next.events) { const lesson = LESSONS[e.event]; if (lesson && !taught.current.has(e.event)) { taught.current.add(e.event); setTip(lesson); break } }
    }
    trackWeek(next)
    if (next.ball !== prev.ball || next.phase === 'over') keep(next.phase === 'over')
    if (next.phase === 'over') { release(); if (next.guided && !guideAgain.current) setGuideSeen(true) }
  }
  /** Everything a finger or a key was holding is let go. */
  const release = () => { releaseFingers.current(); heldKeys.current.clear(); chargeStart.current = null; setCharge(0) }

  // ---- The cabinet: built once per table and kept for the next session.
  const [flat, setFlat] = useState(false), [rebuild, setRebuild] = useState(0)
  useEffect(() => {
    if (!running || !host.current || table.current) return
    let cancelled = false; setLoading(true); setFailed(false)
    const soft = prefs.current.effects === 'soft', saver = prefs.current.saver
    void Promise.all([import('./table'), import('./fonts').then(f => f.loadTableFonts(def.id))]).then(([{ createPinballTable }]) => {
      if (cancelled || !host.current) return
      builtWith.current = `${soft}/${saver}`
      table.current = createPinballTable(host.current, {
        def, reduced: soft, saver,
        controls: () => controls.current,
        onTick: ms => { clock.current += ms },
        onReady: () => setLoading(false),
        beats: () => audio.current?.beats() ?? null,
        onHit: (kind: HitKind, index: number) => {
          if (state.current.phase === 'playing') { audio.current?.hit(kind, index); if (kind === 'sling') buzz(10); if (kind === 'pop') buzz(14); if (kind === 'saucer' || kind === 'mover' || kind === 'boss') buzz([18, 30, 18]); if (kind === 'skyramp' || kind === 'ramp' || kind === 'loop') buzz(25); if (kind === 'kickback') buzz([20, 30, 60]) }
          if (kind === 'jko' || kind === 'toplane') taught.current.add('letters')
          commit(hit(state.current, kind, clock.current, index))
        },
        onContact: (m, force, x) => audio.current?.contact(m, force, x),
        onRoll: (floor, ramp, x) => audio.current?.roll(floor, ramp, x),
        onSaucerKick: () => audio.current?.saucerKick(),
        onHeldLong: () => { calls.current.push({ event: 'warning', big: 'DISPARA', line: 'O SE SUELTA SOLA', text: 'Dispara o la bola se suelta sola' }) },
        onDrain: () => { audio.current?.drain(); if (state.current.ballSaveUntil <= clock.current) buzz(120); commit(drain(state.current, clock.current)) },
        onLaunchReady: () => { controls.current.plunger = 0 },
        onLaneRest: () => { if (state.current.phase === 'playing') { calls.current.push({ event: 'ball', big: 'MÁS FUERTE', line: 'MANTÉN LANZAR', text: '' }); commit({ ...state.current, phase: 'launch', message: 'Otra vez: mantén LANZAR un poco más.' }) } },
        view: () => {
          const s = state.current, now = clock.current, aiming = s.phase === 'launch' && !s.shootAgain, blink = Math.floor(now / 250) % 2 === 0, teach = s.guided && s.phase === 'playing' && !taught.current.has('letters')
          return {
            letters: aiming || teach ? s.jko.map((on, i) => on || ((teach || i === s.skill) && blink)) : s.jko, topLanes: aiming ? s.topLanes.map((on, i) => on || (i === s.skill && blink)) : s.topLanes, drops: s.drops,
            mode: Boolean((s.rage && s.rage.until > now) || (s.wizard && s.wizard.until > now)), superLit: s.superLit, miniLit: s.miniLit, multiplier: s.multiplier, extraBalls: s.phase === 'playing' ? s.extraBalls : 0, level: s.level, boss: bossLeft(s, now), bossMax: s.bossMax, shots: shotLights(s, now), cheer: cheer.current,
          }
        },
        onExtraDrain: () => { audio.current?.drain(); commit(drainExtra(state.current, clock.current)) },
        use3d: !flat && params().get('vista') !== '2d',
        on3dFail: () => { table.current?.destroy(); table.current = null; setFlat(true) },
        onContextLost: () => { setLost(true); if (isLive(state.current)) setPaused(true) },
        onContextBack: () => setLost(false),
      })
      table.current.pause(pausedRef.current || !isLive(state.current))
    }).catch(() => { if (cancelled) return; table.current?.destroy(); table.current = null; setLoading(false); setFailed(true); setPaused(true) })
    return () => { cancelled = true }
  }, [running, def, flat, rebuild])
  // The code and the lettering of the table come down while the lobby is on screen, so JUGAR is quick.
  const [lobbyId, setLobbyId] = useState<TableId>(() => { const last = readLast(), list = shownTables(); return (list.find(t => t.id === last && unlocked(t)) ?? list[0]).id })
  useEffect(() => { if (!choosing) return; const t = window.setTimeout(() => { void import('./table'); void import('./fonts').then(f => f.loadTableFonts(lobbyId)) }, 500); return () => window.clearTimeout(t) }, [choosing, lobbyId])
  useEffect(() => () => { table.current?.destroy(); table.current = null; audio.current?.close(); audio.current = null }, [])
  useEffect(() => { table.current?.pause(paused || !running) }, [paused, running])
  // Sound only while a ball is in play and nothing covers the table; the end of a session keeps it for its last call.
  useEffect(() => {
    if (running && !paused) sound().start()
    else if (game.phase === 'over' && !ended && !paused) return
    else audio.current?.stop()
  }, [running, paused, game.phase, ended])
  useEffect(() => { sound().scene({ table: def.id, bpm: Math.round(def.bpm * (1 + 0.04 * (game.level - 1))), level: game.level, launch: game.phase !== 'playing', mode: Boolean(game.rage), multi: game.extraBalls > 0, boss: game.phase === 'playing' && game.bossMax > 0 && game.bossHp > 0 && game.bossHp < game.bossMax, final: Boolean(game.wizard) }) }, [def, game.level, game.phase, game.rage, game.extraBalls, game.bossHp, game.bossMax, game.wizard])
  useEffect(() => { if (game.phase !== 'over') { setEnded(false); return } const t = window.setTimeout(() => setEnded(true), 2200); return () => window.clearTimeout(t) }, [game.phase])

  // ---- Pause and back
  /** Leaving with a ball in play asks first. */
  const [leaving, setLeaving] = useState(false)
  const pauseNow = useCallback(() => { counting.current = false; setLeaving(false); setCountdown(0); setPaused(true); release() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const resume = () => {
    // Started inside the tap, or an iPhone keeps it silent.
    sound().start()
    setLeaving(false)
    if (state.current.phase === 'playing') { counting.current = true; setCountdown(3) } else { setPaused(false) }
  }
  useEffect(() => {
    if (!countdown) return
    const t = window.setTimeout(() => { if (countdown > 1) setCountdown(countdown - 1); else { counting.current = false; setCountdown(0); setPaused(false); syncFingers.current(); heldKeys.current.forEach(k => press(k, true)) } }, STEP_MS)
    return () => window.clearTimeout(t)
  }, [countdown]) // eslint-disable-line react-hooks/exhaustive-deps
  const [sideways, setSideways] = useState(() => typeof window !== 'undefined' && Boolean(window.matchMedia?.(SIDEWAYS).matches))
  useEffect(() => { const m = window.matchMedia?.(SIDEWAYS); if (!m) return; const f = () => setSideways(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f) }, [])
  useEffect(() => { if (sideways && isLive(state.current)) pauseNow() }, [sideways, pauseNow])

  // ---- Controls
  const [pressed, setPressed] = useState({ left: false, right: false })
  const press = (side: 'left' | 'right', down: boolean) => {
    const c = controls.current; if (c[side] === down) return
    if (down && pausedRef.current) return
    if (down) c.taps[side]++
    if (state.current.phase === 'playing') { audio.current?.flipper(down); if (down) { buzz(8); presses.current++; commit(laneChange(state.current, side === 'left' ? -1 : 1)) } }
    c[side] = down; setPressed(p => ({ ...p, [side]: down }))
  }
  const startCharge = () => { if (state.current.phase === 'launch' && !state.current.shootAgain && !pausedRef.current && !loadingRef.current && table.current && chargeStart.current === null) { chargeStart.current = performance.now(); setCharge(0.01) } }
  const shoot = (power: number) => {
    if (!table.current || loadingRef.current) return
    launchedAt.current = performance.now(); commit(launch(state.current, clock.current)); audio.current?.launch(power)
    // At least a breath of charge, or the table takes it as no launch at all.
    controls.current.plunger = Math.max(0.02, power); setTimeout(() => { controls.current.plunger = 0 }, 80)
  }
  const releaseCharge = () => {
    if (chargeStart.current === null) return
    const power = Math.min(1, (performance.now() - chargeStart.current) / CHARGE_MS)
    chargeStart.current = null; setCharge(0)
    // Letting go while the game is paused only lets go: the ball stays on the plunger.
    if (!pausedRef.current && state.current.phase === 'launch') shoot(power)
  }
  useEffect(() => {
    if (chargeStart.current === null) return
    let frame = 0
    const tick = () => { if (chargeStart.current === null) return; setCharge(Math.min(1, (performance.now() - chargeStart.current) / CHARGE_MS)); frame = requestAnimationFrame(tick) }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [charge > 0]) // eslint-disable-line react-hooks/exhaustive-deps
  // Ball save: the ball goes back to the lane and relaunches by itself, as on a real machine.
  useEffect(() => {
    if (game.phase !== 'launch' || !game.shootAgain || paused) return
    const t = window.setTimeout(() => shoot(0.85), 900)
    return () => window.clearTimeout(t)
  }, [game.phase, game.shootAgain, paused]) // eslint-disable-line react-hooks/exhaustive-deps
  // Skill shot: the lit letter moves on while the ball waits in the lane.
  useEffect(() => {
    if (game.phase !== 'launch' || game.shootAgain || paused) return
    const t = window.setInterval(() => commit(cycleSkill(state.current)), 700)
    return () => window.clearInterval(t)
  }, [game.phase, game.shootAgain, paused]) // eslint-disable-line react-hooks/exhaustive-deps
  const doNudge = (dx: number) => { if (pausedRef.current || state.current.phase !== 'playing') return; const next = nudge(state.current, clock.current); audio.current?.nudge(); buzz(20); commit(next); if (next.phase === 'playing') table.current?.nudge(dx) }

  /** Letting go of LANZAR near its edge also clicks the button that takes its place: that click is not a push. Nor is the one a phone sends after a touch that already counted. */
  const clickNudge = (dx: number) => { if (performance.now() - Math.max(launchedAt.current, touchedAt.current) > 700) doNudge(dx) }

  useEffect(() => {
    const keys: Record<string, 'left' | 'right'> = { z: 'left', arrowleft: 'left', m: 'right', arrowright: 'right' }
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase()
      if (!isLive(state.current)) return
      if (k === 'escape') { if (!e.repeat && !pausedRef.current) pauseNow(); return }
      // In pause the keys belong to the menu; during the 3, 2, 1 a held flipper is remembered.
      if (pausedRef.current) { if (counting.current && keys[k]) { e.preventDefault(); heldKeys.current.add(keys[k]) } return }
      if (keys[k]) { e.preventDefault(); if (!e.repeat) press(keys[k], true) }
      if (k === ' ' || k === 'arrowdown') { e.preventDefault(); if (!e.repeat) startCharge() }
      if (e.repeat) return
      if (k === 'x') doNudge(-3); if (k === 'c') doNudge(0); if (k === 'b') doNudge(3)
    }
    const up = (e: KeyboardEvent) => { const k = e.key.toLowerCase(); if (keys[k]) { heldKeys.current.delete(keys[k]); press(keys[k], false) } if (k === ' ' || k === 'arrowdown') releaseCharge() }
    const leave = () => { keep(); if (isLive(state.current)) pauseNow(); audio.current?.stop() }
    const hide = () => { if (document.hidden) leave() }
    window.addEventListener('keydown', down); window.addEventListener('keyup', up)
    document.addEventListener('visibilitychange', hide); window.addEventListener('blur', leave); window.addEventListener('pagehide', leave)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); document.removeEventListener('visibilitychange', hide); window.removeEventListener('blur', leave); window.removeEventListener('pagehide', leave) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Flipper input. Touch is read with native touch events (each finger is tracked, so both flippers work at once and a
  // finger that slides keeps its flipper); mouse and pen use pointer events.
  // Owner's report 11/12: on the phone the flippers did not respond to the half-screen zones.
  const section = useRef<HTMLElement>(null)
  useEffect(() => {
    const el = section.current; if (!el) return
    const fingers = new Map<number, 'left' | 'right'>()
    const sync = () => { const v = [...fingers.values()]; press('left', v.includes('left')); press('right', v.includes('right')) }
    const ready = () => isLive(state.current) && (!pausedRef.current || counting.current)
    const sideOf = (target: EventTarget | null, x: number): 'left' | 'right' | null => {
      const t = target as HTMLElement | null, marked = t?.closest?.('[data-flip]') as HTMLElement | null
      if (marked) return marked.dataset.flip as 'left' | 'right'
      if (t?.closest?.('.pinball-stage')) return x < window.innerWidth / 2 ? 'left' : 'right'
      return null
    }
    const end = (e: TouchEvent) => {
      let handled = false
      for (const t of Array.from(e.changedTouches)) if (fingers.delete(t.identifier)) handled = true
      if (handled) { e.preventDefault(); sync() }
    }
    const start = (e: TouchEvent) => {
      if (!ready()) return
      let handled = false
      for (const t of Array.from(e.changedTouches)) {
        // A push of the table answers on contact, like the flippers; preventDefault keeps the later click from repeating it.
        const push = (t.target as HTMLElement | null)?.closest?.('[data-nudge]') as HTMLElement | null
        if (push) { touchedAt.current = performance.now(); doNudge(Number(push.dataset.nudge)); handled = true; continue }
        const side = sideOf(t.target, t.clientX); if (!side) continue
        fingers.set(t.identifier, side); handled = true
        // If the button disappears under the finger, its end only reaches the button itself.
        if (t.target && !el.contains(t.target as Node)) t.target.addEventListener('touchend', end as EventListener, { once: true })
      }
      // Fingers that are no longer on the screen are forgotten.
      const alive = new Set(Array.from(e.touches).map(t => t.identifier)); for (const id of [...fingers.keys()]) if (id >= 0 && !alive.has(id)) fingers.delete(id)
      if (handled) { e.preventDefault(); sync() }
    }
    const pdown = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || !ready()) return
      const side = sideOf(e.target, e.clientX); if (!side) return
      e.preventDefault(); fingers.set(-1 - e.pointerId, side); sync()
    }
    const pup = (e: PointerEvent) => { if (fingers.delete(-1 - e.pointerId)) sync() }
    const clear = () => { fingers.clear(); sync() }
    releaseFingers.current = clear; syncFingers.current = sync
    el.addEventListener('touchstart', start, { passive: false }); window.addEventListener('touchend', end, { passive: false }); window.addEventListener('touchcancel', end, { passive: false })
    el.addEventListener('pointerdown', pdown); window.addEventListener('pointerup', pup); window.addEventListener('pointercancel', pup); window.addEventListener('blur', clear)
    return () => {
      el.removeEventListener('touchstart', start); window.removeEventListener('touchend', end); window.removeEventListener('touchcancel', end)
      el.removeEventListener('pointerdown', pdown); window.removeEventListener('pointerup', pup); window.removeEventListener('pointercancel', pup); window.removeEventListener('blur', clear)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // ---- Sessions
  const begin = (t: TableDef) => {
    release(); calls.current.length = 0; clock.current = 0; presses.current = 0; taught.current.clear(); setTip(''); setCountdown(0); counting.current = false; setLeaving(false); setFailed(false); guideAgain.current = false; launchedAt.current = -1e9
    // The week may have changed since the app was opened.
    week.current = readWeekly(); setWeekly(week.current); weekBase.current = week.current.tables[t.id]?.best ?? 0
    before.current = bestsRef.current[t.id] ?? 0; openBefore.current = shownTables().filter(x => tableOpen(progressRef.current, x.id, id => bestsRef.current[id] ?? 0)).map(x => x.id)
    if (table.current && (defRef.current.id !== t.id || builtWith.current !== `${prefs.current.effects === 'soft'}/${prefs.current.saver}`)) { table.current.destroy(); table.current = null; setRebuild(n => n + 1) }
    defRef.current = t; setTableId(t.id)
    const next = readyBall(fresh(t, !guideSeen())); state.current = next; controls.current.tilted = false; setGame(next); setEnded(false); setPaused(false)
    table.current?.reset()
    sound().start(); requestArcadeFullscreen()
    const url = new URL(window.location.href); url.searchParams.set('mesa', t.id); window.history.replaceState(window.history.state, '', url)
  }
  const playTable = (t: TableDef) => { if (!unlocked(t)) return; try { localStorage.setItem(LAST_KEY, t.id) } catch { /* Private mode. */ } begin(t) }
  const toTables = () => {
    keep(); table.current?.destroy(); table.current = null; release(); audio.current?.stop()
    setPaused(false); setCountdown(0); counting.current = false; setLeaving(false); setFailed(false); setLoading(false); setChallenge(null); setLobbyId(id => unlocked(defRef.current) ? defRef.current.id : id); setTableId(null)
    const next = fresh(defRef.current); state.current = next; setGame(next)
    const url = new URL(window.location.href); url.searchParams.delete('mesa'); url.searchParams.delete('reto'); window.history.replaceState(window.history.state, '', url)
  }
  const askToLeave = () => { if (running && !failed && !leaving && state.current.score > 0) setLeaving(true); else toTables() }
  const step = () => { if (running && !failed && (!paused || countdown > 0)) pauseNow(); else askToLeave() }
  useBackStep(tableId !== null, step)

  // ---- First game: three short lines, each until it is done.
  useEffect(() => {
    if (!game.guided || !running) { setTip(''); return }
    if (game.phase === 'launch' && game.ball === 1 && !game.shootAgain) setTip('Mantén LANZAR y suelta.')
    else if (game.phase === 'playing' && !taught.current.has('flip')) { taught.current.add('flip'); setTip('Pulsa el botón de la pala justo cuando le llegue la bola.') }
  }, [game.guided, game.phase, game.ball, game.shootAgain, running])
  useEffect(() => {
    if (!tip || game.phase !== 'playing' || paused) return
    const t = window.setTimeout(() => {
      if (!taught.current.has('letters') && !taught.current.has('aim')) { taught.current.add('aim'); setTip(`Dale a ${def.text.letters.join('-')}: son las que parpadean.`) } else setTip('')
    }, 6000)
    return () => window.clearTimeout(t)
  }, [tip, game.phase, paused, def])

  // ---- Real nights in this venue
  const [night, setNight] = useState<{ when: 'next' | 'last'; night: Night } | null>(null)
  useEffect(() => {
    setNight(null); const venueKeys = def.venueKeys; if (!tableId || !venueKeys) return
    let on = true
    void Promise.all([import('../../events/nights'), import('../../auth/client')]).then(async ([n, { supabase }]) => {
      const got = await n.loadNights(supabase); if (!on || got.status !== 'ready') return
      const here = (x: Night) => !x.cancelled && venueKeys.some(k => (x.venue ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().includes(k))
      const next = got.upcoming.find(here), last = got.past.find(here)
      setNight(next ? { when: 'next', night: next } : last ? { when: 'last', night: last } : null)
    }).catch(() => undefined)
    return () => { on = false }
  }, [tableId, def])

  const weekCard = (t: TableDef) => {
    const goal = weeklyGoal(t.id, weekly.week), mark = weekly.tables[t.id], left = daysLeft(Date.now()), best = Math.min(goal.target, mark?.best ?? 0)
    return <div className="pinball-week" data-done={mark?.done || undefined}>
      <small>RETO DE LA SEMANA · {left === 1 ? 'ACABA HOY' : `QUEDAN ${left} DÍAS`}</small>
      <b>{goal.label}</b>
      <i aria-hidden="true"><s style={{ width: `${best / goal.target * 100}%` }}/></i>
      <span>{mark?.done ? '✓ Conseguido' : `${addsUp(goal) ? 'Entre todas tus partidas' : 'Tu mejor partida'}: ${fmt(best)} de ${fmt(goal.target)}`}{weekly.total > 0 ? ` · ${weekly.total} ${weekly.total === 1 ? 'reto ganado' : 'retos ganados'} en total` : ''}</span>
    </div>
  }
  const weekChip = (id: TableId) => { const g = weeklyGoal(id, weekly.week), m = weekly.tables[id], left = daysLeft(Date.now()); return m?.done ? '✓ Reto de la semana conseguido' : `Reto de la semana: ${g.label}${m?.best ? ` · ${fmt(Math.min(m.best, g.target))} de ${fmt(g.target)}` : ''} · ${left === 1 ? 'acaba hoy' : `${left} días`}` }
  const nextTable = shownTables().find(t => t.unlock?.table === def.id)
  const pushes = 3 - Math.min(3, nudgesNow(game, clock.current))
  const css = (n: number) => `#${n.toString(16).padStart(6, '0')}`
  const style = { ['--pb-accent' as string]: def.palette.css, ['--pb-two' as string]: css(def.palette.accent2), /* The launch button never shares the colour of the flippers. */ ['--pb-three' as string]: css(css(def.palette.accent3) === def.palette.css ? def.palette.accent2 : def.palette.accent3), ['--pb-base' as string]: css(def.palette.floor) }
  const place = [def.venue, def.city].filter(Boolean).join(' · ').toUpperCase()
  return <section ref={section} className="pinball-game" aria-label={`${def.name}, pinball`} data-phase={game.phase} data-score={game.score} data-ball={game.ball} data-table={tableId ?? ''} data-paused={paused || undefined} data-effects={settings.effects} style={style}>
    {/* One compact row (exit, score display, pause) so the table gets almost the whole screen. */}
    <header className="pinball-top">
      <button type="button" onClick={step} aria-label={running && !paused ? 'Pausar y ver opciones' : 'Volver a las mesas'}>←</button>
      <div className="pinball-dmd">
        <Dmd state={state} clock={clock} calls={calls}/>
        <div className="pinball-sr">{def.name} · {fmt(game.score)} puntos · bola {Math.min(game.ball, game.balls)} de {game.balls} · nivel {game.level} de 4 · multiplicador {game.multiplier}</div>
        <p className="pinball-message pinball-sr" role="status">{spoken}</p>
      </div>
      <button type="button" onClick={() => paused ? resume() : pauseNow()} disabled={!running || countdown > 0} aria-label={paused ? 'Seguir' : 'Pausa'}>{paused ? '▶' : 'II'}</button>
    </header>
    <div className="pinball-stage">
      <div ref={host} className="pinball-canvas" aria-hidden="true"/>
      {running && <>
        <div className="pinball-zone is-left" data-flip="left" data-pressed={pressed.left || undefined} aria-hidden="true"/>
        <div className="pinball-zone is-right" data-flip="right" data-pressed={pressed.right || undefined} aria-hidden="true"/>
      </>}
      {running && loading && !failed && <p className="pinball-loading" role="status">Encendiendo la mesa…</p>}
      {running && lost && <p className="pinball-loading" role="status">Recuperando la mesa…</p>}
      {tip && running && !paused && <p className="pinball-tip">{tip}</p>}
      {countdown > 0 && <p key={countdown} className="pinball-count" role="status">{countdown}</p>}
      {game.phase === 'over' && !ended && <p className="pinball-count is-end">FIN DE LA SESIÓN</p>}
    </div>
    {running && <div className="pinball-actions">
      <button type="button" className="pinball-flip" data-flip="left" data-pressed={pressed.left || undefined} aria-label="Flipper izquierdo"><Bat/></button>
      {game.phase === 'launch'
        ? <button type="button" className="pinball-plunger" data-charging={charge > 0 || undefined} disabled={game.shootAgain || loading || failed} onPointerDown={startCharge} onPointerUp={releaseCharge} onPointerCancel={releaseCharge}
            onKeyDown={e => { if (e.key === 'Enter' && !e.repeat) { e.preventDefault(); startCharge() } }} onKeyUp={e => { if (e.key === 'Enter') releaseCharge() }}
            onClick={e => { if (e.detail === 0 && chargeStart.current === null && state.current.phase === 'launch' && !state.current.shootAgain && !pausedRef.current) shoot(0.85) }} style={{ ['--charge' as string]: charge }}><span>LANZAR</span><small>{game.shootAgain ? 'sale sola' : 'mantén y suelta'}</small><i aria-hidden="true"/></button>
        : <div className="pinball-nudge" role="group" aria-label="Empujar la mesa">
            <button type="button" data-nudge="-2.5" onClick={() => clickNudge(-2.5)} aria-label="Empujar a la izquierda"><Chevron/></button>
            <span><b>{pushes ? 'EMPUJE' : '¡PARA!'}</b><i aria-hidden="true">{[1, 2, 3].map(n => <s key={n} data-on={n <= pushes || undefined}/>)}</i><small className="pinball-sr">{pushes ? `${pushes} antes del TILT` : 'PARA: hay TILT'}</small></span>
            <button type="button" data-nudge="2.5" onClick={() => clickNudge(2.5)} aria-label="Empujar a la derecha"><Chevron/></button>
          </div>}
      <button type="button" className="pinball-flip" data-flip="right" data-pressed={pressed.right || undefined} aria-label="Flipper derecho"><Bat/></button>
    </div>}
    {choosing && (() => {
      const choice = tableById(lobbyId)
      return <ArcadeLobby title="PINBALL" artTitle art="/arcade/twohandsjokano-cover.webp" accent={choice.palette.css}
        modesLabel="Mesa" mode={lobbyId} onMode={id => { const t = tableById(id as TableId); if (unlocked(t)) setLobbyId(t.id) }}
        modes={shownTables().map(t => {
          const open = unlocked(t), best = bests[t.id] ?? 0, r = rankFor(t, best), req = t.unlock ? tableById(t.unlock.table) : null
          return { id: t.id, name: t.name, image: `/arcade/modos/pinball-${t.id}.webp`,
            note: `${['Fácil', 'Media', 'Difícil'][t.tier]} · ${t.size.toLowerCase()}`,
            locked: open ? undefined : `Consigue ${RANK_NAMES[t.unlock!.rank]} en ${req!.name} o tres de sus misiones: llevas ${missionsTowards(progress, t.id)} de ${MISSIONS_TO_OPEN}.`,
            stat: open ? (best ? `${fmt(best)}${r >= 0 ? ` · ${RANK_NAMES[r]}` : ''}` : 'Sin récord') : undefined }
        })}
        summary={`${choice.size} · dificultad ${['suave', 'media', 'alta'][choice.tier]} · récord ${fmt(bests[choice.id] ?? 0)}`}
        event={<p className="pinball-week-chip">{weekChip(choice.id)}</p>}
        settings={<>{weekCard(choice)}<SettingsPanel value={settings} onChange={changeSettings} onGuide={() => setGuideSeen(false)}/></>}
        help={<><p>Pulsa los botones de las palas o toca la mitad izquierda o derecha de la mesa. Mantén LANZAR y suelta.</p><p>Las flechas de la mesa dicen a qué tirar: <b>naranja</b> suma para el modo, <b>azul</b> guarda la bola y <b>blanca</b> es JACKPOT.</p><p>MULTIBALL son tres bolas a la vez. TILT es pasarse empujando la mesa: pierdes esa bola.</p><p>Consigue PLATA en una mesa, o tres de sus misiones en las partidas que quieras, para abrir la siguiente. Teclado: Z / M flippers · Espacio lanzar · X C B empujar.</p><p>Cada mesa tiene un <b>reto de la semana</b>, el mismo para todo el mundo. Cambia los lunes y se suma partida a partida; si pide puntos, cuenta tu mejor partida.</p><p>La clasificación no da DANZPOINTS.</p></>}
        onBack={onBack} ranking={{ boards: BOARDS_SHARED, start: isBoard(`pinball-${choice.id}`) ? `pinball-${choice.id}` as BoardId : undefined }} action={{ label: 'JUGAR AHORA', hint: `${choice.name} · 3 bolas`, onClick: () => playTable(choice), disabled: !unlocked(choice) }} />
    })()}
    {sideways && tableId && <div className="pinball-turn" role="alert"><b>Gira el móvil</b><span>El pinball se juega en vertical.</span></div>}
    {tableId && game.phase === 'ready' && <Sheet label={def.name}>
      <span className="pinball-kicker">{place}</span>
      <h1>{def.name}.</h1>
      {challenge && <p className="pinball-end-goal">Te retan: supera <b>{fmt(challenge.score)}</b>.{lent ? ' Te dejamos la mesa para este reto.' : ''}</p>}
      <p>{def.story}</p>
      <NightLine night={night}/>
      <button type="button" className="pinball-play" onClick={() => begin(def)}>{challenge ? 'ACEPTAR EL RETO' : 'JUGAR'}</button>
      <button type="button" className="pinball-back" onClick={toTables}>VER LAS MESAS</button>
    </Sheet>}
    {tableId && running && failed && !sideways && <Sheet label="La mesa no se ha cargado">
      <span className="pinball-kicker">{def.name}</span>
      <h1>NO SE HA PODIDO CARGAR LA MESA.</h1>
      <p>Comprueba la conexión y prueba otra vez. Tu partida sigue aquí.</p>
      <button type="button" className="pinball-play" onClick={() => { setFailed(false); setPaused(false); setRebuild(n => n + 1) }}>REINTENTAR</button>
      <button type="button" className="pinball-back" onClick={toTables}>SALIR AL MENÚ</button>
    </Sheet>}
    {tableId && running && paused && !failed && !countdown && !sideways && <Sheet label="Pausa">
      <span className="pinball-kicker">{def.name} · {fmt(game.score)} · BOLA {game.ball}/{game.balls}</span>
      <h1>EN PAUSA.</h1>
      <button type="button" className="pinball-play" disabled={lost} onClick={resume}>SEGUIR LA SESIÓN</button>
      {def.missions.length > 0 && <ul className="pinball-missions" aria-label="Misiones">{def.missions.map((m, i) => <li key={m.label} data-done={game.missionsDone[i] || undefined}>{m.label}</li>)}</ul>}
      {weekCard(def)}
      <details className="pinball-more"><summary>Ajustes</summary><SettingsPanel value={settings} onChange={changeSettings} onGuide={() => { setGuideSeen(false); guideAgain.current = true }}/></details>
      <button type="button" className="pinball-back" onClick={askToLeave}>{leaving ? 'SÍ, TERMINAR LA PARTIDA Y SALIR' : 'SALIR AL MENÚ'}</button>
      {leaving && <small role="status">Tu récord se guarda en este móvil, pero la partida acaba aquí.</small>}
    </Sheet>}
    {tableId && game.phase === 'over' && ended && <EndSheet onAgain={() => begin(def)} onOpen={t => playTable(t)} onExit={toTables} info={{
      def, score: game.score, before: before.current, challenge: challenge?.table === def.id ? challenge.score : null,
      missionsLeft: def.missions.filter((_, i) => !game.missionsDone[i]).map(m => m.label.charAt(0).toLowerCase() + m.label.slice(1)),
      opened: nextTable && !openBefore.current.includes(nextTable.id) && tableOpen(progress, nextTable.id, id => bests[id] ?? 0) ? nextTable : null,
      next: nextTable && !tableOpen(progress, nextTable.id, id => bests[id] ?? 0) ? { def: nextTable, missions: missionsTowards(progress, nextTable.id) } : null,
      feat: game.wizardDone ? 'llegó al modo final' : game.counts.bosses ? `${def.text.boss} derrotad${/^LA /.test(def.text.boss ?? '') ? 'a' : 'o'}` : game.counts.multiballs ? `${game.counts.multiballs} MULTIBALL` : game.counts.ragesDone ? def.text.mode : `nivel ${game.level}`,
      lent, ranked: !openAll() && !lent && isBoard(`pinball-${def.id}`), week: weekCard(def), night: <NightLine night={night}/>,
    }}/>}
  </section>
}
