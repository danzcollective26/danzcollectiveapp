import { useEffect, useMemo, useRef, useState } from 'react'
import ArcadeLobby, { type LobbyMode } from '../ArcadeLobby'
import { requestArcadeFullscreen } from '../arcadeFullscreen'
import { useBackStep } from '../backStep'
import { wantsDaily } from '../dailyBoard'
import { keepTabInside } from '../menuSurface'
import { ScoreRank } from '../ranking/Ranking'
import { offer } from '../ranking/ranking'
import { pulse } from '../../feel/haptics'
import { createAudio, parseSound, SOUNDS, type Sound } from './audio'
import { aim, CASE, createGame, daySeed, drop, left, mult, parseRecords, PIECES, record, shake, SHAKE_NEED, STEP, step, takeEvents, win, type Event as GameEvent, type Game, type Kind, type Level, type Records } from './engine'
import { CHANGE, OBSTACLES } from './obstacles'
import { BALLS, CaseIcon, CasePicker, EFFECTS, GoalIcon, Help, ShotGoals, ShotMap, Stars, Sticker, stickersOf, TourMap } from './panels'
import { drawPhoto, sharePhoto, type Photo } from './photo'
import { GIG_HOURS, GIG_PLACES, hourOf, nightAt, PLACES, placeOfDay, ZONE_PLACES, type Place } from './places'
import { lastSlot, pack, parseSlots, putSlot, SAVED, slotKey, unpack, writeSlots, type Slots } from './saved'
import { nextShot, parseShots, SHOT_LEVELS, ZONE_LINES, ZONE_NEWS, zoneOf, ZONES } from './shotLevels'
import { createShots, effectOf, HEAVY, progress, shoot, shotStars, stepShots, toneOf, TONES, WILD } from './shots'
import { caseFor, parseSkin, prizeOf, type Skin } from './skins'
import { createStage, type Stage } from './stage3d'
import { STICKERS } from './stickers'
import { CHEERS, dayName, ending, shotEnd, shotNote } from './texts'
import { complete, dealt, done, GIGS, nextGig, parseTour, say, starsFor } from './tour'
import './maleta.css'

/**
 * LA MALETA (27/12/2026), in the Arcade library since the owner approved it.
 * Local practice: records stay in this browser and give no DANZPOINTS.
 */
type Mode = 'gira' | 'bola' | 'obstaculos' | 'libre' | 'dia'
const MODES: readonly Mode[] = ['gira', 'bola', 'obstaculos', 'libre', 'dia']
type Hud = { score: number; next: Level; best: Level; shake: number; danger: boolean; phase: Game['phase']; nextKind: Kind; left: number; goals: string; change: number }
type End = { score: number; best: Level; isRecord: boolean; record: number; /** AAAAMMDD of LA MALETA DE HOY. */ day?: number; photo?: Photo; shot?: { won: boolean; stars: number; title: string; text: string; sticker?: { zone: number; gold: boolean }; prize?: Skin }; gig?: { won: boolean; stars: number; text: string; prize?: Skin } }
type Pop = { id: number; x: number; y: number; text: string; size: number }
type Banner = { id: number; text: string; note?: string }
/** Big fusions hold their breath: the rules stop for a few hundredths, the picture does not. Yeppo stops them for half a second. */
const PAUSE: Partial<Record<Level, number>> = { 3: .02, 4: .035, 5: .07, 6: .5 }
const TABLES = ['maleta-libre', 'maleta-hoy'] as const
const RECORDS = 'danz-maleta-v1', OBSTACLE_RECORDS = 'danz-maleta-obstaculos-v1', SHOTS = 'danz-maleta-bola-v1', MUTED = 'danz-maleta-muted-v1', SOUND = 'danz-maleta-sonido-v1', TAUGHT = 'danz-maleta-meneo-v1', JOINED = 'danz-maleta-mano-v1', TOUR = 'danz-maleta-gira-v1', SKIN = 'danz-maleta-caja-v1', MODE = 'danz-maleta-modo-v1'
const get = (key: string) => { try { return localStorage.getItem(key) } catch { return null } }
const save = (key: string, value: string) => { try { localStorage.setItem(key, value) } catch { /* Local practice: storage is optional. */ } }
/** LA DE HOY can be finished on the next day, as the tables take it. */
const today = () => daySeed(new Date()), stillOpen = (day: number | null) => day === today() || day === daySeed(new Date(Date.now() - 864e5)), most = (a: readonly number[], b: readonly number[]) => a.map((n, i) => Math.max(n, b[i] ?? 0)), sum = (list: readonly number[]) => list.reduce((a, b) => a + b, 0)
const readMode = (): Mode => { const m = get(MODE) as Mode; return wantsDaily() ? 'dia' : MODES.includes(m) ? m : 'gira' }
const fire = (g: Game) => g.shots ? shoot(g) : drop(g)
/** What the panels show of a game. */
const look = (g: Game, gig: number): Hud => ({ score: g.score, next: g.next, best: g.best, shake: g.shake, danger: g.danger > .12, phase: g.phase, nextKind: g.nextKind, left: g.rules || g.shots ? left(g) : -1, goals: g.rules ? GIGS[gig].goals.map(goal => done(goal, g)).join() : g.shots ? [progress(g.shots, g.phase === 'won'), g.shots.queue[g.drops + 1] ?? -1].join() : '', change: CHANGE - g.drops % CHANGE })
const num = (n: number) => n.toLocaleString('es-ES', { useGrouping: true })
const calm = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
const ballName = (code: number) => `${TONES[toneOf(code)].name.toLowerCase()}${effectOf(code) ? effectOf(code) === HEAVY ? ' de hierro' : ' doble' : ''}`

export default function Maleta({ onBack }: { onBack: () => void }) {
  // What this browser keeps. The refs are the truth while playing, also when storage is blocked.
  const [stars, setStars] = useState(() => parseTour(get(TOUR))), [shots, setShots] = useState(() => parseShots(get(SHOTS))), [records, setRecords] = useState<Records>(() => parseRecords(get(RECORDS))), [hard, setHard] = useState<Records>(() => parseRecords(get(OBSTACLE_RECORDS)))
  const [mode, setModeState] = useState<Mode>(readMode), [skin, setSkin] = useState(() => parseSkin(get(SKIN), stars, sum(shots))), [sound, setSound] = useState<Sound>(() => parseSound(get(SOUND), get(MUTED)))
  const kept = useRef({ stars, shots, records, hard }), slots = useRef<Slots>(parseSlots(get(SAVED))), skinRef = useRef(skin), dayRef = useRef(0)
  const [gig, setGig] = useState(0), [map, setMap] = useState(false), [intro, setIntro] = useState(false), [run, setRun] = useState(0), [view, setView] = useState(0), [paused, setPausedState] = useState(false), [resumed, setResumed] = useState(false), [asking, setAsking] = useState(false), [help, setHelp] = useState(false)
  const [hud, setHud] = useState<Hud | null>(null), [pops, setPops] = useState<Pop[]>([]), [banner, setBanner] = useState<Banner | null>(null), [icons, setIcons] = useState<string[]>([]), [failed, setFailed] = useState(false), [status, setStatus] = useState(''), [hint, setHint] = useState(0), [chain, setChain] = useState<{ id: number; n: number } | null>(null)
  const [end, setEnd] = useState<End | null>(null), [count, setCount] = useState(0), [photo, setPhoto] = useState(''), [flash, setFlash] = useState(0), [shared, setShared] = useState(''), [bar, setBar] = useState(0)
  const host = useRef<HTMLDivElement>(null), root = useRef<HTMLElement>(null), card = useRef<HTMLDivElement>(null), stage = useRef<Stage | null>(null), game = useRef<Game | null>(null), audio = useRef<ReturnType<typeof createAudio> | null>(null)
  const pausedRef = useRef(false), ids = useRef(0), keys = useRef(0), seeds = useRef(0), gigRef = useRef(0), timers = useRef<number[]>([]), finger = useRef<number | null>(null), wanted = useRef(0), falls = useRef(0), lost = useRef(false), refit = useRef<() => void>(() => {}), sending = useRef(false), shot = useRef<HTMLCanvasElement | null>(null), picture = useRef<HTMLCanvasElement | null>(null), endedAt = useRef(0), where = useRef<{ place: Place | null; hour?: string }>({ place: null })
  const later = (ms: number, job: () => void) => { timers.current.push(window.setTimeout(job, ms)) }, forgetTimers = () => { timers.current.forEach(t => window.clearTimeout(t)); timers.current = [] }

  /** Writes the game in progress, or forgets it when it is over. */
  const keep = () => {
    const g = game.current; if (!g) return
    const slot = pack(g, gigRef.current, mode === 'dia' ? dayRef.current : null), key = slotKey(mode, gigRef.current); if (!slot && g.phase === 'playing' && !slots.current[key]) return
    const next = putSlot(slots.current, mode, gigRef.current, slot && { ...slot, bar }); slots.current = next; save(SAVED, writeSlots(next))
  }
  /** Points count even if you never come back to finish. */
  const settle = (g: Game) => {
    if (g.rules || g.shots) return { before: 0, isRecord: false, better: false }
    const free = mode !== 'obstaculos', day = mode === 'dia' ? dayRef.current : null, was = free ? kept.current.records : kept.current.hard, before = day === null ? was.best : was.daily?.day === day ? was.daily.best : 0, after = record(was, g, day)
    if (free) { kept.current.records = after; setRecords(after) } else { kept.current.hard = after; setHard(after) }
    save(free ? RECORDS : OBSTACLE_RECORDS, JSON.stringify(after)); return { before: bar, isRecord: g.score > bar && (day === null || bar > 0), better: g.score > before }
  }
  /** Leaving a game halfway: its points count here and on the tables. */
  const bank = (g: Game) => { if (settle(g).better && mode !== 'obstaculos') void offer({ board: mode === 'dia' ? 'maleta-hoy' : 'maleta-libre', score: g.score, day: mode === 'dia' ? dayRef.current : undefined }) }
  const setPaused = (on: boolean) => {
    if (on && game.current && game.current.phase !== 'playing') return
    pausedRef.current = on; setPausedState(on); setAsking(false); setHelp(false); finger.current = null; wanted.current = 0; keys.current = 0
    if (on) { audio.current?.pause(); keep() } else { setResumed(false); audio.current?.resume() }
  }
  const wearSkin = (next: Skin) => { skinRef.current = next; setSkin(next); save(SKIN, next.id); stage.current?.setSkin(next) }
  const setMode = (next: Mode) => { setModeState(next); save(MODE, next) }
  // Callbacks that live longer than a render always reach the newest version of these.
  const live = useRef({ keep, count: settle, wearSkin, setPaused }); useEffect(() => { live.current = { keep, count: settle, wearSkin, setPaused } })

  useEffect(() => { const a = createAudio(); audio.current = a; const all = timers; return () => { all.current.forEach(t => window.clearTimeout(t)); live.current.keep(); a.dispose() } }, [])
  useEffect(() => { audio.current?.set(sound); save(SOUND, sound) }, [sound])

  useEffect(() => {
    const box = host.current; if (!run || !box) return
    // The phone took the drawing away (memory, another app): the game waits in pause and it is drawn again. Only if it keeps happening do we say so.
    const reduced = calm(), onLost = () => { lost.current = true; live.current.setPaused(true); if (++falls.current > 3) setFailed(true); else later(300, () => setView(n => n + 1)) }
    const stageNow = createStage(box, { reduced, onLost }); if (!stageNow) { live.current.setPaused(true); setFailed(true); return }
    const v = stageNow; stage.current = v; lost.current = false; v.setSkin(skinRef.current); v.setPlace(where.current.place, where.current.hour); v.setStickers(stickersOf(kept.current.shots)); setIcons(v.icons)
    const fit = () => {
      const r = box.getBoundingClientRect(), at = (q: string) => root.current?.querySelector(q)?.getBoundingClientRect(), top = at('.maleta-top'), foot = at('.maleta-foot'), side = r.width > r.height * 1.15
      v.resize(r.width, r.height, side ? { top: 6, bottom: 6, left: 0, right: 0 } : { top: (top?.bottom ?? 80) - r.top + 4, bottom: r.bottom - (foot?.top ?? r.bottom - 90) + 6, left: 0, right: 0 })
      root.current?.style.setProperty('--lid', `${Math.round(Math.max(side ? 24 : (top?.bottom ?? 80) - r.top + 58, v.project(CASE.w / 2, CASE.h + 4.4).y))}px`)
    }
    let still = false; fit(); refit.current = () => { still = false; fit() }; const watch = new ResizeObserver(() => { still = false; fit() }); watch.observe(box)
    const pop = (x: number, y: number, text: string, size: number) => { const id = ++ids.current; setPops(list => [...list.slice(-5), { id, x, y, text, size }]); window.setTimeout(() => setPops(list => list.filter(o => o.id !== id)), 900) }
    const shout = (text: string, note?: string) => setBanner({ id: ++ids.current, text, note })
    let hold = 0, tense = 0, frame = 0, last = performance.now(), acc = 0, clock = 0, hudAt = 0, saidJoin = get(JOINED) === '1', drops = game.current?.drops ?? 0, playing = game.current

    // LIBRE and CON OBSTÁCULOS travel through the night while you play.
    const travels = mode === 'libre' || mode === 'obstaculos', route = (g: Game) => nightAt(g.drops, mode === 'obstaculos' ? CHANGE : 0); let stop = game.current && travels ? route(game.current).stop : 0
    const travel = (g: Game) => {
      const now = route(g); if (now.stop === stop) return
      stop = now.stop; where.current = { place: now.place && PLACES[now.place], hour: now.hour }; v.setPlace(where.current.place, now.hour); audio.current?.travel(where.current.place?.key ?? 0)
      if (mode === 'libre') shout(ZONES[stop - 1], ZONE_LINES[stop - 1])
    }
    /** The end of any game: what the band, the hand and the screen do with it. */
    const finish = (won: boolean, wait: number, result: End) => {
      keys.current = 0; finger.current = null; audio.current?.stop(); if (won) audio.current?.won(); else audio.current?.over(); pulse('confirm'); live.current.keep(); shot.current = result.photo ? v.photo() : null
      if (won) later(reduced ? 0 : 620, () => shout('¡CIERRA!'))
      later(wait, () => {
        const prize = result.gig?.prize ?? result.shot?.prize; if (prize) live.current.wearSkin(prize)
        v.setStickers(stickersOf(kept.current.shots)); picture.current = result.photo ? drawPhoto(shot.current, result.photo, where.current.place?.foam ?? '#6632b3') : null; setPhoto(picture.current?.toDataURL('image/jpeg', .8) ?? ''); if (picture.current) { audio.current?.shutter(); if (!reduced) setFlash(n => n + 1) }
        endedAt.current = performance.now(); setBanner(null); setShared(''); setEnd(result)
        const got = result.gig?.stars ?? result.shot?.stars ?? 0; for (let i = 0; i < got; i++) later(260 + i * 170, () => audio.current?.star(i)); if (prize || result.shot?.sticker || result.isRecord) later(300 + got * 170, () => audio.current?.prize())
      })

    }
    const ended = (g: Game, e: GameEvent) => {
      const i = gigRef.current, won = e.type === 'won', rest = left(g)
      if (g.shots) {
        const got = won ? shotStars(SHOT_LEVELS[i], rest) : 0, before = kept.current.shots, was = stickersOf(before)[zoneOf(i)]; let sticker: { zone: number; gold: boolean } | undefined, prize: Skin | undefined
        if (won) { const next = before.map((s, n) => n === i ? Math.max(s, got) : s), now = stickersOf(next)[zoneOf(i)]; kept.current.shots = next; save(SHOTS, JSON.stringify(next)); setShots(next); if (now > was) sticker = { zone: zoneOf(i), gold: now > 1 }; prize = caseFor(sum(before), sum(next)) }
        const { title, text } = shotEnd(g, i); setStatus(won ? `Nivel ${i + 1} superado. ${got} de 3 estrellas.${sticker ? ` Pegatina: ${STICKERS[sticker.zone]}.` : ''}` : `${title}. ${text}`)
        return finish(won, won ? 1700 : 700, { score: 0, best: 0, isRecord: false, record: 0, shot: { won, stars: got, title, text, sticker, prize }, photo: won && i % 10 === 9 ? { title: ZONES[zoneOf(i)], small: `NIVEL ${i + 1} · ${hourOf(i)}`, line: ZONE_LINES[zoneOf(i)] } : undefined })
      }
      if (g.rules) {
        const got = won ? starsFor(GIGS[i], rest) : 0, prize = won && !kept.current.stars[i] ? prizeOf(i) : undefined
        if (won) { const next = kept.current.stars.map((s, n) => n === i ? Math.max(s, got) : s); kept.current.stars = next; save(TOUR, JSON.stringify(next)); setStars(next) }
        const missing = GIGS[i].goals.find(goal => done(goal, g) < goal.n), text = won ? rest === 0 ? 'Con la última pieza.' : rest === 1 ? 'Te sobra una pieza.' : `Te sobran ${rest} piezas.` : missing ? `${say(missing)}: llevabas ${done(missing, g)} de ${missing.n}.` : ''
        setStatus(won ? `La maleta cierra. ${got} de 3 estrellas.${prize ? ` Premio: ${prize.name}.` : ''}` : `La maleta no cierra. ${text}`)
        return finish(won, won ? 2100 : e.type === 'over' ? 1500 : 700, { score: g.score, best: g.best, isRecord: false, record: 0, gig: { won, stars: got, text, prize }, photo: won ? { title: GIGS[i].name, small: `BOLO ${i + 1} · ${'★'.repeat(got)}`, line: GIGS[i].line } : undefined })
      }
      const { before, isRecord } = live.current.count(g), day = mode === 'dia' ? dayRef.current : undefined; setStatus(`La maleta no cierra. ${num(g.score)} puntos.`)
      finish(false, 1500, { score: g.score, best: g.best, isRecord, record: before, day, photo: { title: num(g.score), small: day ? `LA DE HOY · ${dayName(day)}` : mode === 'obstaculos' ? 'CON OBSTÁCULOS' : `HASTA ${PIECES[g.best].name}`, line: ending(g.best, g.score), today: Boolean(day) } })
    }
    const react = (g: Game, e: GameEvent) => {
      const a = audio.current
      if (e.type === 'drop') { a?.drop(); pulse('tap') }
      else if (e.type === 'hit') a?.hit(e.level, e.speed)
      else if (e.type === 'merge' || e.type === 'double') {
        const level = e.type === 'double' ? 6 : e.level, p = v.project(e.x, e.y + (level > 4 ? PIECES[level].r + .7 : 0)); if (!reduced) hold = e.type === 'double' ? .5 : PAUSE[e.level] ?? 0
        pop(p.x, p.y, `+${num(e.points)}`, level > 4 ? 56 : [26, 32, 40][Math.min(2, e.combo - 1)]); setHint(2); if (!saidJoin) { saidJoin = true; save(JOINED, '1') } setChain(e.combo > 1 ? { id: ++ids.current, n: mult(e.combo) } : null)
        if (e.type === 'double') { a?.double(); pulse('confirm'); shout(g.doubles > 1 ? `¡DOBLE YEPPO ×${g.doubles}!` : '¡DOBLE YEPPO!', 'La maleta baila y te deja sitio'); setStatus('Doble Yeppo. Dos piezas menos y 500 puntos.') }
        else {
          a?.merge(e.level, e.combo); if (e.level > 2) pulse('confirm'); if (e.first) setStatus(`${PIECES[e.level].name}.`)
          const yeppos = g.made[6]; if (e.level === 6) shout(yeppos < 2 ? '¡YEPPO!' : yeppos < 3 ? '¡OTRO YEPPO!' : `¡${yeppos} YEPPOS!`, yeppos < 2 ? 'Lo más grande que cabe en una maleta' : 'Júntalo con otro y salen bailando'); else if (e.first && e.level > 2) shout(`¡${PIECES[e.level].name}!`)
          else if (e.combo > 2) { const text = CHEERS[(e.combo - 3 + g.merges) % CHEERS.length]; setBanner(now => now?.note ? now : { id: ++ids.current, text }) }
        }
      } else if (e.type === 'ready') { a?.ready(); setStatus('Meneo listo.'); if (get(TAUGHT) !== '1') { save(TAUGHT, '1'); shout('¡MENEO LISTO!', 'Toca el botón y sacude la maleta') } }
      else if (e.type === 'tight') { a?.twist(); setStatus('La maleta se estrecha.'); if (e.first) shout('¡SE ESTRECHA!', 'A partir de aquí, cada vez cabe menos') }
      else if (e.type === 'shake') { a?.shake(); setStatus('Meneo.') } else if (e.type === 'blow') { a?.blow(e.n); pulse('confirm') }
      else if (e.type === 'toss') { a?.toss(); const p = v.project(e.x, e.y); pop(p.x, p.y, '¡FUERA!', 26) }
      else if (e.type === 'out' || e.type === 'break') { const p = v.project(e.x, e.y), out = e.type === 'out'; if (out) a?.out(); else a?.crack(); pulse(out ? 'tap' : 'confirm'); pop(p.x, p.y, out ? '¡FUERA!' : '¡CRAC!', 34); setStatus(out ? 'Trasto fuera.' : 'Se ha roto una pieza frágil.') }
      else if (e.type === 'twist') { const { name, text } = OBSTACLES[e.index]; a?.twist(); shout(name, text); setStatus(`Cambian los obstáculos: ${name}. ${text}.`) }
      else if (e.type === 'in') { const p = v.project(e.x, 1.9); a?.into(Boolean(e.plus), g.shots?.inside.length ?? 0); pulse('confirm'); pop(p.x, p.y, e.plus ? '¡SUBE!' : '¡DENTRO!', e.plus ? 48 : 40); setStatus(`Dentro: ${TONES[e.tone].name}.${e.plus ? ' La caja dorada la ha subido un color.' : ''}`) }
      else if (e.type === 'lost') { const p = v.project(e.x, 1.6); a?.lost(); pulse('tap'); pop(p.x, p.y, 'FUERA', 26); setStatus('Fuera.') }
      else if (e.type === 'split') { const p = v.project(e.x, e.y + 1); a?.split(); pop(p.x, p.y, '¡DOS!', 32); setStatus('La bola se parte en dos.') }
      else if (e.type === 'join') { const p = v.project(e.x, e.y + 1.7); a?.merge(e.tone + 1 as Level, e.tone + 1); if (!reduced) hold = .06; pop(p.x, p.y, `¡${TONES[e.tone].name}!`, 38); setStatus(`Se unen: ${TONES[e.tone].name}.`) }
      else if (e.type === 'won' || e.type === 'over' || e.type === 'short') ended(g, e)
    }
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      const g = game.current, dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now
      if (!g) return
      if (g !== playing) { playing = g; drops = g.drops; if (travels) stop = route(g).stop }
      if (pausedRef.current) { if (!still) { still = true; v.render(g, 0, 0) } return }
      still = false
      clock += dt; if (hold > 0) hold -= dt; else acc += dt
      if (keys.current) aim(g, g.handX + keys.current * dt * 9)
      // A tap a moment before the next piece is ready still counts.
      if (wanted.current > 0) { wanted.current -= dt; if (g.cooldown <= 0) { wanted.current = 0; fire(g) } }
      while (acc >= STEP) { acc -= STEP; if (g.shots) { stepShots(g); continue } step(g); if (g.rules && g.phase === 'playing' && complete(GIGS[gigRef.current], g)) win(g) }
      for (const e of takeEvents(g)) { v.effect(e); react(g, e) }
      if (g.drops !== drops && g.cooldown <= 0) { drops = g.drops; if (g.phase === 'playing') { if (travels) travel(g); live.current.keep() } }
      const alarm = g.phase !== 'playing' || g.danger < .02 ? 0 : g.danger > .5 ? 2 : 1; if (alarm !== tense) { tense = alarm; audio.current?.tense(alarm) }
      v.render(g, dt, audio.current?.beat(clock) ?? 0)
      if (now - hudAt > 80) {
        hudAt = now; audio.current?.level(g.shots ? Math.min(6, 1 + zoneOf(gigRef.current) * .6 + g.shots.inside.length | 0) : Math.min(6, Math.max(g.best, g.pieces.length / 6 | 0)))
        const next = look(g, gigRef.current); setHud(prev => prev && (Object.keys(next) as (keyof Hud)[]).every(k => prev[k] === next[k]) ? prev : next)
      }
    }
    frame = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(frame); watch.disconnect(); v.dispose(); stage.current = null }
  }, [run, mode, view])

  // The strips grow once their pictures are in, and not every level has one: the case makes room again.
  useEffect(() => { if (!run) return; const watch = new ResizeObserver(() => refit.current()); root.current?.querySelectorAll('.maleta-top,.maleta-foot').forEach(o => watch.observe(o)); return () => watch.disconnect() }, [run, mode, gig])
  // The game open in another tab: what is won there is kept here too.
  useEffect(() => {
    const other = (e: StorageEvent) => {
      const k = kept.current; if (e.newValue === null) return
      if (e.key === SAVED) slots.current = parseSlots(e.newValue)
      else if (e.key === TOUR) setStars(k.stars = most(k.stars, parseTour(e.newValue))); else if (e.key === SHOTS) setShots(k.shots = most(k.shots, parseShots(e.newValue)))
      else if (e.key === RECORDS || e.key === OBSTACLE_RECORDS) {
        const own = e.key === RECORDS ? k.records : k.hard, next = parseRecords(e.newValue), daily = !own.daily || next.daily && (next.daily.day > own.daily.day || next.daily.day === own.daily.day && next.daily.best > own.daily.best) ? next.daily : own.daily, both: Records = { best: Math.max(own.best, next.best), level: Math.max(own.level, next.level) as Level, daily }
        if (e.key === RECORDS) setRecords(k.records = both); else setHard(k.hard = both)
      }
    }
    window.addEventListener('storage', other); return () => window.removeEventListener('storage', other)
  }, [])
  useEffect(() => { void document.fonts?.load("40px 'LM Display'", 'LA MALETA').catch(() => {}) }, [])
  useEffect(() => {
    if (!end) return
    if (calm()) { setCount(end.score); return }
    let frame = 0; const from = performance.now(), tick = (now: number) => { const k = Math.min(1, (now - from) / 650); setCount(Math.round(end.score * (1 - (1 - k) ** 3))); if (k < 1) frame = requestAnimationFrame(tick) }
    frame = requestAnimationFrame(tick); return () => cancelAnimationFrame(frame)
  }, [end])
  // The opening notice waits for the first frame: on a slow phone it would be gone before the case shows. One with a line to read stays longer.
  const shown = !!hud
  useEffect(() => { if (!banner || !shown || paused) return; const t = window.setTimeout(() => setBanner(null), banner.note ? 2900 : 1400); return () => window.clearTimeout(t) }, [banner, shown, paused])
  useEffect(() => {
    if (!run) return
    const hide = () => { if (document.hidden) { const g = game.current; if (g?.phase === 'playing') live.current.count(g); live.current.setPaused(true) } }, blur = () => { keys.current = 0; live.current.setPaused(true) }
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase(), g = game.current; if (e.target instanceof Element && e.target.closest('.rank-veil')) return
      if (k === 'escape' || k === 'p') { e.preventDefault(); setIntro(false); live.current.setPaused(!pausedRef.current); return }
      if (!g || pausedRef.current || (e.target as HTMLElement).closest?.('[role=dialog]')) return
      if (k === 'arrowleft' || k === 'a') { e.preventDefault(); keys.current = -1 } else if (k === 'arrowright' || k === 'd') { e.preventDefault(); keys.current = 1 }
      else if ((k === ' ' || k === 'arrowdown') && !e.repeat) { e.preventDefault(); if (fire(g)) setHint(h => Math.max(1, h)) } else if (k === 'm' && !g.shots) shake(g)
    }
    const up = (e: KeyboardEvent) => { if (['arrowleft', 'arrowright', 'a', 'd'].includes(e.key.toLowerCase())) keys.current = 0 }
    document.addEventListener('visibilitychange', hide); window.addEventListener('pagehide', hide); window.addEventListener('blur', blur); window.addEventListener('keydown', down); window.addEventListener('keyup', up)
    return () => { document.removeEventListener('visibilitychange', hide); window.removeEventListener('pagehide', hide); window.removeEventListener('blur', blur); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up) }
  }, [run])
  // The panel over the game keeps the focus: the keyboard and a screen reader stay in it.
  const over = paused || Boolean(end) || failed
  useEffect(() => { if (over && !card.current?.contains(document.activeElement)) card.current?.querySelector<HTMLElement>('.is-main')?.focus({ preventScroll: true }) }, [over, end, help, asking, intro])

  const fresh = (i: number): Game => mode === 'bola' ? createShots(SHOT_LEVELS[i]) : mode === 'gira' ? createGame(GIGS[i].seed, GIGS[i]) : createGame(mode === 'dia' ? dayRef.current : (Date.now() + ++seeds.current * 7919) >>> 0, null, mode === 'obstaculos' ? OBSTACLES : [], CHANGE)
  /** `again` leaves aside the game that was waiting. */
  const start = (at?: number, again = false) => {
    forgetTimers(); const levels = mode === 'gira' || mode === 'bola', slot = again ? undefined : at === undefined ? lastSlot(slots.current, mode) : slots.current[slotKey(mode, at)], fits = slot && (mode !== 'dia' || stillOpen(slot.day)) && slot.gig < (mode === 'gira' ? GIGS.length : mode === 'bola' ? SHOT_LEVELS.length : 1)
    dayRef.current = fits && slot.day || today(); const old = fits ? unpack(slot, fresh(slot.gig)) : null; if (!old) dayRef.current = today()
    if (!old && levels && at === undefined && (mode === 'bola' || stars[0] > 0)) { setMap(true); return }
    const i = old ? slot!.gig : at ?? 0, z = zoneOf(i), card = !old && (mode === 'gira' || mode === 'bola' && i % 10 === 0 && !kept.current.shots[i]), wait = card || Boolean(old); gigRef.current = i; setGig(i); setMap(false); setIntro(card); setResumed(Boolean(old))
    const own = mode === 'obstaculos' ? kept.current.hard : kept.current.records; setBar(old && slot?.bar !== undefined ? slot.bar : mode !== 'dia' ? own.best : own.daily?.day === dayRef.current ? own.daily.best : 0)
    game.current = old ?? fresh(i); keys.current = 0; wanted.current = 0; finger.current = null; falls.current = 0
    const night = mode === 'libre' || mode === 'obstaculos' ? nightAt(game.current.drops, mode === 'obstaculos' ? CHANGE : 0) : null, id = night ? night.place : mode === 'bola' ? ZONE_PLACES[z] : mode === 'gira' ? GIG_PLACES[i] : mode === 'dia' ? placeOfDay(dayRef.current) : null; where.current = { place: id && PLACES[id], hour: mode === 'bola' ? hourOf(i) : mode === 'gira' ? GIG_HOURS[i] : night?.hour }; stage.current?.setPlace(where.current.place, where.current.hour)
    pausedRef.current = wait; setPausedState(wait); setAsking(false); setHelp(false); setEnd(null); setHud(old ? look(old, i) : null); setPops([]); setHint(get(JOINED) === '1' && mode !== 'bola' ? 2 : 0); setChain(null); setFailed(false)
    setBanner(old ? null : mode === 'bola' ? { id: ++ids.current, text: `NIVEL ${i + 1}`, note: shotNote(i) } : mode === 'obstaculos' ? { id: ++ids.current, text: OBSTACLES[0].name, note: OBSTACLES[0].text } : mode === 'dia' ? { id: ++ids.current, text: dayName(dayRef.current), note: 'La misma maleta para todo el mundo' } : null)
    audio.current?.start(where.current.place?.key ?? 0); if (wait) audio.current?.pause(); requestArcadeFullscreen(); if (!run) setRun(n => n + 1); else if (failed || lost.current) setView(n => n + 1)
  }
  const go = () => { setIntro(false); setPaused(false) }
  const leave = (toMap = false) => { const g = game.current; forgetTimers(); if (g?.phase === 'playing') { bank(g); keep() } setMap(toMap); setIntro(false); audio.current?.stop(); game.current = null; pausedRef.current = false; setPausedState(false); setResumed(false); setFailed(false); setEnd(null); setRun(0) }
  /** Starting again throws the game away: it asks once. */
  const again = () => { const g = game.current; if (!asking && g && g.drops > 2) { setAsking(true); return } if (g?.phase === 'playing') bank(g); start(gig, true) }
  const redraw = () => { falls.current = 0; setFailed(false); if (game.current) setView(n => n + 1); else start(gig) }
  const share = async () => { const p = end?.photo; if (!p || sending.current) return; sending.current = true; const text = end?.gig || end?.shot ? `${p.title}: la maleta me ha cerrado. ¿A ti te cierra?` : `${p.title} puntos en LA MALETA${p.today ? ' DE HOY' : ''}. ¿A ti te cierra?`, got = await sharePhoto(picture.current, text, Boolean(p.today)); sending.current = false; setShared(got === 'copied' ? 'ENLACE COPIADO' : got === 'failed' ? 'NO SE HA PODIDO' : got === 'shared' ? 'ENVIADA' : '') }
  const click = (e: React.PointerEvent) => { if (e.target instanceof Element && e.target.closest('button:not(:disabled):not(.maleta-shake)')) audio.current?.tap() }

  const daily = records.daily?.day === today() ? records.daily.best : 0, ball = sum(shots), upcoming = nextGig(stars), waiting = useMemo(() => { const s = lastSlot(slots.current, mode); return !run && s && (mode !== 'dia' || stillOpen(s.day)) ? s : undefined }, [mode, run])
  const half = useMemo(() => new Set(map ? Object.entries(slots.current).flatMap(([k, s]) => s && k.startsWith(`${mode}:`) ? [s.gig] : []) : []), [mode, map])
  useBackStep(run > 0 || map, () => { if (!run) setMap(false); else if (help) setHelp(false); else if (paused || end || failed) leave(); else setPaused(true) })
  const soundPicker = <div className="maleta-sounds" role="group" aria-label="Sonido">{SOUNDS.map(s => <button key={s.id} type="button" aria-pressed={sound === s.id} onClick={() => setSound(s.id)}>{s.name}</button>)}</div>
  if (!run && map) return <div onPointerDownCapture={click}>{mode === 'bola' ? <ShotMap stars={shots} half={half} onBack={() => setMap(false)} onPick={i => start(i)}/> : <TourMap stars={stars} half={half} ball={ball} skin={skin} onSkin={wearSkin} onBack={() => setMap(false)} onPick={i => start(i)}/>}</div>
  if (!run) {
    const total = sum(stars), modes: LobbyMode[] = [
      { id: 'gira', name: 'LA GIRA', note: `${GIGS.length} bolos`, image: '/arcade/modos/maleta-gira.webp', stat: total ? `${total}/${GIGS.length * 3} ★` : undefined },
      { id: 'bola', name: 'LA BOLA', note: `${SHOT_LEVELS.length} niveles`, image: '/arcade/modos/maleta-bola.webp', stat: shots[0] ? `NIVEL ${nextShot(shots) + 1}` : undefined },
      { id: 'obstaculos', name: 'CON OBSTÁCULOS', note: 'Cosas en medio', image: '/arcade/modos/maleta-obstaculos.webp', stat: hard.best ? num(hard.best) : undefined },
      { id: 'libre', name: 'LIBRE', note: 'Hasta que se llene', image: '/arcade/modos/maleta-libre.webp', stat: records.best ? num(records.best) : undefined },
      { id: 'dia', name: 'LA DE HOY', note: 'Igual para todos', today: true, image: '/arcade/modos/maleta-hoy.webp', stat: daily ? num(daily) : undefined },
    ]
    const summary = waiting ? mode === 'gira' ? `Te espera a medias: ${GIGS[waiting.gig]?.name ?? ''}` : mode === 'bola' ? `Te espera a medias: nivel ${waiting.gig + 1}` : `Te espera a medias${mode === 'dia' && waiting.day !== today() ? ' la de ayer' : ''}: ${num(Number(waiting.game.score) || 0)} puntos`
      : mode === 'gira' ? stars.every(Boolean) ? 'Gira completa. Ve a por las estrellas.' : `Bolo ${upcoming + 1} de ${GIGS.length}: ${GIGS[upcoming].name}` : mode === 'bola' ? ball === SHOT_LEVELS.length * 3 ? 'Los 60 niveles y todas las estrellas. Yeppo aplaude.' : shots.every(Boolean) ? 'Has llegado a las seis. Ve a por las estrellas.' : `Vas por el nivel ${nextShot(shots) + 1} de ${SHOT_LEVELS.length}` : mode === 'obstaculos' ? hard.best ? `Récord ${num(hard.best)}` : 'Aguanta todo lo que puedas.' : mode === 'dia' ? daily ? `Récord de hoy ${num(daily)}` : `${dayName(today())}. Mañana, otra maleta.` : records.best ? `Récord ${num(records.best)} · ${PIECES[records.level].name}` : 'Junta dos iguales. Que cierre.'
    return <div className="maleta-lobby" onPointerDownCapture={click}><ArcadeLobby title="LA MALETA" artTitle art="/arcade/maleta/portada-alpi-v1.webp" accent="#d8ff1f" modesLabel="Modo de juego" modes={modes} mode={mode} onMode={id => setMode(MODES.includes(id as Mode) ? id as Mode : 'gira')}
      summary={summary} onBack={onBack} ranking={{ boards: TABLES, start: mode === 'dia' ? 'maleta-hoy' : 'maleta-libre' }} action={{ label: 'JUGAR AHORA', hint: 'Sin DANZPOINTS', onClick: () => start() }}
      settings={<>{soundPicker}<CasePicker skin={skin} stars={stars} ball={ball} onPick={wearSkin}/></>} help={<Help/>}/></div>
  }

  const nextBall = hud ? Number(hud.goals.split(',')[1] ?? -1) : SHOT_LEVELS[gig]?.queue[1] ?? -1, level = SHOT_LEVELS[mode === 'bola' ? gig : 0], codes = new Set(level.queue.map(effectOf)), joins = !level.ask || level.ask.type === 'set', zone = zoneOf(gig)
  const ready = (hud?.shake ?? 0) >= SHAKE_NEED
  const point = (e: React.PointerEvent) => { const g = game.current, box = host.current; if (g && box && stage.current && !pausedRef.current) aim(g, stage.current.toCase(e.clientX - box.getBoundingClientRect().left)) }
  /** Over a panel the piece is not dropped: it is the way to change your mind. */
  const onPanel = (e: React.PointerEvent) => [...root.current?.querySelectorAll('.maleta-top>*,.maleta-foot>*') ?? []].some(o => { const r = o.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom })
  const list = mode === 'gira' ? 'VER LA GIRA' : 'VER NIVELES', toMap = mode === 'bola' || mode === 'gira' && stars[0] > 0, exit = <button type="button" onClick={() => leave(toMap)}>{toMap ? list : 'SALIR'}</button>
  const shareRow = photo && <button type="button" className="maleta-share" onClick={() => void share()}><img src={photo} alt="La foto de las seis: tu maleta tal como la has dejado" width="108" height="135"/><span aria-live="polite"><small>LA FOTO DE LAS SEIS</small><b>{shared || 'ENVIARLA'}</b></span></button>
  const prizeRow = (prize?: Skin) => prize && <div className="maleta-prize is-won"><CaseIcon skin={prize}/><span><small>PREMIO</small><b>{prize.name}</b><em>Ya la llevas puesta.</em></span></div>
  const label = failed ? 'Sin dibujo' : help ? 'Cómo jugar' : intro ? mode === 'bola' ? `Zona ${zone + 1}: ${ZONES[zone]}` : `Bolo ${gig + 1}: ${GIGS[gig].name}` : end ? 'Fin de la partida' : 'Pausa'
  const panel = () => {
    if (failed) return <><h1 className="is-name">NO SE VE LA MALETA</h1><p>El móvil se ha quedado sin sitio para dibujarla. Cierra alguna aplicación y vuelve a intentarlo. Tu partida está guardada.</p><button type="button" className="is-main" autoFocus onClick={redraw}>REINTENTAR</button></>
    if (help) return <><h1 className="is-name">CÓMO JUGAR</h1><div className="maleta-how"><Help only={mode}/></div><button type="button" className="is-main" autoFocus onClick={() => setHelp(false)}>ENTENDIDO</button></>
    if (intro && mode === 'bola') return <><small>{hourOf(gig)}</small><h1 className="is-name">{ZONES[zone]}</h1><p>{ZONE_LINES[zone]}</p><p className="maleta-news"><b>{ZONE_NEWS[zone].title}</b> {ZONE_NEWS[zone].text}</p><div className="maleta-prize"><Sticker zone={zone} gold={false}/><span><small>PREMIO</small><b>{STICKERS[zone]}</b><em>Al pasar sus diez niveles.</em></span></div><button type="button" className="is-main" autoFocus onClick={go}>VAMOS</button></>
    if (intro) return <><small>BOLO {gig + 1}</small><h1 className="is-name">{GIGS[gig].name}</h1><p>{GIGS[gig].line}</p><ul className="maleta-ask">{GIGS[gig].goals.map(goal => <li key={say(goal)}><GoalIcon goal={goal} icons={icons}/><b>{say(goal)}</b></li>)}</ul><p><b>Con {GIGS[gig].pieces} piezas.</b>{dealt(GIGS[gig]) && ' Las que te tocan hechas no cuentan.'}</p>{!stars[gig] && prizeOf(gig) && <div className="maleta-prize"><CaseIcon skin={prizeOf(gig)!}/><span><small>PREMIO</small><b>{prizeOf(gig)!.name}</b></span></div>}{GIGS[gig].news && <p className="maleta-news"><b>{GIGS[gig].news?.title}</b> {GIGS[gig].news?.text}</p>}<button type="button" className="is-main" autoFocus onClick={go}>VAMOS</button></>
    if (end?.shot) return <><small>NIVEL {gig + 1}</small>{end.shot.won ? <Stars n={end.shot.stars}/> : <h1 className="is-name">{end.shot.title}</h1>}<p>{end.shot.won && gig === SHOT_LEVELS.length - 1 ? 'Son las seis. No queda caja que se te resista.' : end.shot.text}</p>
      {end.shot.sticker && <div className="maleta-prize is-won"><Sticker {...end.shot.sticker}/><span><small>{end.shot.sticker.gold ? 'PEGATINA DORADA' : 'PEGATINA'}</small><b>{STICKERS[end.shot.sticker.zone]}</b><em>Ya está en tu maleta.</em></span></div>}{prizeRow(end.shot.prize)}{shareRow}
      {end.shot.won && gig < SHOT_LEVELS.length - 1 ? <><button type="button" className="is-main" autoFocus onClick={() => start(gig + 1)}>SIGUIENTE NIVEL</button><button type="button" onClick={() => start(gig, true)}>REPETIR</button></> : <button type="button" className="is-main" autoFocus onClick={() => start(gig, true)}>OTRA VEZ</button>}</>
    if (end?.gig) return <><small>{end.gig.won ? 'LA MALETA CIERRA' : 'LA MALETA NO CIERRA'}</small>{end.gig.won ? <Stars n={end.gig.stars}/> : <h1 className="is-name">CASI</h1>}<p>{end.gig.won && gig === GIGS.length - 1 ? 'Gira terminada. Yeppo quiere otra.' : end.gig.text}</p>{prizeRow(end.gig.prize)}{shareRow}
      {end.gig.won && gig < GIGS.length - 1 ? <><button type="button" className="is-main" autoFocus onClick={() => start(gig + 1)}>SIGUIENTE BOLO</button><button type="button" onClick={() => start(gig, true)}>REPETIR</button></> : <button type="button" className="is-main" autoFocus onClick={() => start(gig, true)}>OTRA VEZ</button>}</>
    if (end) return <><small>{end.isRecord ? '¡NUEVO RÉCORD!' : end.day ? `LA DE HOY · ${dayName(end.day)}` : 'LA MALETA NO CIERRA'}</small><h1 aria-label={num(end.score)}>{num(count)}</h1><p>{ending(end.best, end.score)}{!end.isRecord && end.record > end.score && <><br/>A {num(end.record - end.score)} de tu récord.</>}{end.day && <><br/><b>Mañana, otra maleta.</b></>}</p>{shareRow}{mode !== 'obstaculos' && <ScoreRank board={mode === 'dia' ? 'maleta-hoy' : 'maleta-libre'} score={end.score} day={mode === 'dia' ? end.day : undefined} boards={TABLES}/>}<button type="button" className="is-main" autoFocus onClick={() => start(0, true)}>{end.day ? 'OTRO INTENTO' : 'OTRA MALETA'}</button></>
    if (asking) return <><h1 className="is-name">¿EMPEZAR OTRA VEZ?</h1><p>La partida que llevas se pierde.</p><button type="button" className="is-main" autoFocus onClick={() => setAsking(false)}>NO, SIGO</button><button type="button" onClick={again}>SÍ, EMPEZAR</button></>
    return <><h1 className={resumed ? 'is-name' : undefined}>{resumed ? 'TE ESTABA ESPERANDO' : 'EN PAUSA'}</h1>{resumed && <p>{mode === 'bola' ? `Nivel ${gig + 1}` : mode === 'gira' ? GIGS[gig].name : `${mode === 'dia' && dayRef.current !== today() ? 'Es la de ayer. ' : ''}${num(game.current?.score ?? 0)} puntos`}. La maleta sigue como la dejaste.</p>}<button type="button" className="is-main" autoFocus onClick={() => setPaused(false)}>SEGUIR</button><div className="maleta-pair"><button type="button" onClick={again}>REPETIR</button><button type="button" onClick={() => setHelp(true)}>CÓMO JUGAR</button></div>{soundPicker}</>
  }
  return <section ref={root} className={`maleta${hud?.danger ? ' is-danger' : ''}`} aria-label="Partida de LA MALETA" data-phase={hud?.phase ?? 'playing'} data-score={hud?.score ?? 0} onPointerDownCapture={click}>
    <div ref={host} className="maleta-stage" role="img" aria-label="Una maleta de DJ abierta con las piezas que has ido soltando"
      onPointerDown={e => { if (e.button || finger.current !== null) return; finger.current = e.pointerId; try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* Synthetic pointer. */ } point(e) }}
      onPointerMove={e => { if (finger.current === null ? e.pointerType === 'mouse' : finger.current === e.pointerId) point(e) }} onPointerCancel={e => { if (finger.current === e.pointerId) finger.current = null }}
      onPointerUp={e => { if (e.button || finger.current !== e.pointerId) return; finger.current = null; if (onPanel(e)) return; point(e); const g = game.current; if (!g || pausedRef.current) return; if (fire(g)) setHint(h => Math.max(1, h)); else if (g.phase === 'playing' && g.cooldown > 0 && g.cooldown < .3) wanted.current = .35 }} onContextMenu={e => e.preventDefault()}/>
    <header className="maleta-top">
      <button type="button" className="maleta-icon" onClick={() => setPaused(true)} aria-label="Pausa"><i aria-hidden="true"/></button>
      <div className="maleta-score">{mode === 'bola' ? <><b key={hud?.left} data-few={(hud?.left ?? 9) <= 1 || undefined}>{hud?.left ?? level.queue.length}</b><span>NIVEL {gig + 1}</span></> : mode === 'gira' ? <><b key={hud?.left} data-few={(hud?.left ?? 9) <= 3 || undefined}>{hud?.left ?? GIGS[gig].pieces}</b><span>PIEZAS</span></> : <><b key={hud?.score ?? 0}>{num(hud?.score ?? 0)}</b>{bar > 0 && (hud?.score ?? 0) > bar ? <span className="is-new">¡RÉCORD!</span> : bar > 0 && <span>{mode === 'dia' ? 'HOY' : 'RÉCORD'} {num(bar)}</span>}</>}{mode === 'obstaculos' && <span className="maleta-change">CAMBIA EN {hud?.change ?? CHANGE}</span>}</div>
      {mode === 'gira' && <ul className="maleta-goals" aria-label="Encargo">{GIGS[gig].goals.map((goal, i) => { const got = Number(hud?.goals.split(',')[i] || 0); return <li key={say(goal)} data-done={got >= goal.n || undefined} aria-label={`${say(goal)}: ${got} de ${goal.n}`}><GoalIcon goal={goal} icons={icons}/>{goal.type !== 'chain' && <b key={got}>{got}/{goal.n}</b>}</li> })}</ul>}
      {mode === 'bola' ? <><ShotGoals level={level} at={hud?.goals.split(',')[0] ?? ''} icons={icons} label={ballName(level.goal)}/><div className="maleta-next" role="img" aria-label={nextBall < 0 ? 'No quedan más' : `Sigue: bola ${ballName(nextBall)}`}><small>SIGUE</small>{icons[BALLS] && (nextBall < 0 ? <em>FIN</em> : <div key={hud?.left}><img src={icons[BALLS + toneOf(nextBall)]} alt="" width="48" height="48"/>{effectOf(nextBall) > 0 && <img src={icons[EFFECTS + (effectOf(nextBall) === HEAVY ? 0 : 1)]} alt="" width="48" height="48"/>}</div>)}</div></> : <div className="maleta-next" role="img" aria-label={hud?.left === 1 || hud?.left === 0 ? 'No quedan más' : `Sigue: ${hud?.nextKind === 'junk' ? 'TRASTO' : PIECES[hud?.next ?? 0].name}${hud?.nextKind === 'glass' ? ' frágil' : ''}`}><small>SIGUE</small>{icons.length > 0 && (hud?.left === 1 || hud?.left === 0 ? <em>FIN</em> : <div key={`${hud?.next}${hud?.nextKind}`}><img src={icons[hud?.nextKind === 'junk' ? 7 : hud?.next ?? 0]} alt="" width="48" height="48"/>{hud?.nextKind === 'glass' && <img src={icons[8]} alt="" width="48" height="48"/>}</div>)}</div>}
    </header>
    <p className="maleta-sr" role="status" aria-live="polite">{status}</p>
    <div className="maleta-fx" aria-hidden="true">{chain && <i key={chain.id} className="maleta-chain" onAnimationEnd={() => setChain(null)}>×{chain.n}</i>}{pops.map(p => <b key={p.id} style={{ left: p.x, top: p.y, fontSize: p.size }}>{p.text}</b>)}{banner && <div key={banner.id} className="maleta-banner" data-long={Boolean(banner.note) || undefined}><strong>{banner.text}</strong>{banner.note && <span>{banner.note}</span>}</div>}{hint < (mode === 'bola' ? 1 : 2) && !paused && !end && (mode !== 'bola' || gig === 0) && <p className="maleta-hint" data-low={mode === 'obstaculos' || mode === 'bola' || undefined}>{mode === 'bola' ? 'Suelta la bola en la caja' : hint ? 'Júntala con su igual' : 'Arrastra y suelta'}</p>}</div>
    {mode === 'bola' && gig > 2 && (level.ask?.type !== 'row' && level.ask?.type !== 'gold' || codes.size > 1) && <footer className="maleta-foot is-balls"><ol aria-label="Cómo se unen">{joins && <li className="is-pair" data-on><small>DOS<br/>IGUALES</small></li>}{joins && TONES.slice(0, Math.min(WILD, level.goal + (level.ask ? 2 : 1))).map((t, i) => <li key={t.name} data-on data-best={(level.ask?.type === 'set' ? level.ask.tones.includes(i) : i === level.goal) || undefined}>{icons[BALLS] && <img src={icons[BALLS + i]} alt={i ? `Dos bolas de la anterior hacen una ${t.name.toLowerCase()}` : t.name} width="40" height="40"/>}</li>)}{joins && level.queue.includes(WILD) && <li className="is-wild" data-on>{icons[BALLS] && <img src={icons[BALLS + WILD]} alt="" width="40" height="40"/>}<small>CON<br/>TODAS</small></li>}{[HEAVY, 20].filter(c => codes.has(c)).map(c => <li key={c} className="is-wild" data-on>{icons[EFFECTS] && <img src={icons[EFFECTS + (c === HEAVY ? 0 : 1)]} alt="" width="40" height="40"/>}<small>{c === HEAVY ? <>PESA<br/>MUCHO</> : <>SE PARTE<br/>EN DOS</>}</small></li>)}</ol></footer>}
    {mode !== 'bola' && <footer className="maleta-foot">
      <ol aria-label="De menor a mayor">{PIECES.map((p, i) => <li key={p.name} data-on={i <= Math.max(2, hud?.best ?? 0) || undefined} data-best={i === (hud?.best ?? 0) || undefined} title={p.name} style={{ ['--s' as string]: `${28 + i * 2}px` }}>{icons[i] && <img src={icons[i]} alt={p.name} width="40" height="40"/>}</li>)}</ol>
      {(mode !== 'gira' || GIGS[gig].pieces > SHAKE_NEED) && <button type="button" className="maleta-shake" data-ready={ready || undefined} aria-disabled={!ready} aria-label={ready ? 'Meneo: listo' : `Meneo: ${hud?.shake ?? 0} de ${SHAKE_NEED} uniones`} style={{ ['--fill' as string]: (hud?.shake ?? 0) / SHAKE_NEED }} onClick={() => { const g = game.current; if (g && !pausedRef.current) shake(g) }}><span>MENEO{!ready && <small>{hud?.shake ?? 0}/{SHAKE_NEED}</small>}</span></button>}
    </footer>}
    {flash > 0 && end && <i key={flash} className="maleta-flash" aria-hidden="true"/>}
    {over && <div className="maleta-over" role="dialog" aria-modal="true" aria-label={label} onKeyDown={e => keepTabInside(e, card.current)}
      // The tap that was meant for the last piece must not press what has just come up.
      onClickCapture={e => { if (end && performance.now() - endedAt.current < 500) { endedAt.current = performance.now(); e.preventDefault(); e.stopPropagation() } }}><div ref={card}>{panel()}{!help && !asking && exit}</div></div>}
  </section>
}
