import { useEffect, useMemo, useRef, useState } from 'react'
import ArcadeLobby, { type LobbyMode } from '../ArcadeLobby'
import { requestArcadeFullscreen } from '../arcadeFullscreen'
import { useBackStep } from '../backStep'
import { wantsDaily } from '../dailyBoard'
import { keepTabInside } from '../menuSurface'
import { offer } from '../ranking/ranking'
import { pulse } from '../../feel/haptics'
import { createAudio, parseSound, SOUNDS, type Sound } from './audio'
import { EndCard, IntroCard, TABLES, type End } from './cards'
import { dareLink, dareText, readDare, starWord, verdict, type Dare } from './dare'
import { specialOf } from './daily'
import { DAYS, mark, parseDays } from './days'
import { aim, CASE, createGame, daySeed, drop, left, mult, needOf, parseRecords, pieceAt, PIECES, record, shake, STEP, step, takeEvents, win, type Event as GameEvent, type Game, type Level, type Records } from './engine'
import { allDone, FEATS, featsAfter, parseFeats, stickersOf } from './feats'
import { HudFoot, HudTop, type Hud, type Mode } from './hud'
import { num, sum } from './numbers'
import { CHANGE, COURSE } from './obstacles'
import { Album, CasePicker, DayMap, Help, ShotMap, TourMap } from './panels'
import { drawPhoto, sendsPhotos, sharePhoto } from './photo'
import { GIG_HOURS, GIG_PLACES, hourOf, NIGHT, nightAt, PLACES, placeOfDay, ZONE_PLACES, type Place } from './places'
import { lastSlot, pack, parseSlots, putSlot, SAVED, slotKey, unpack, writeSlots, type Slots } from './saved'
import { leave as leaveFor, openTill, parseSkips, TRIED, tried, TRIES, triesOf } from './skips'
import { nextShot, parseShots, SHOT_LEVELS, ZONE_LINES, zoneOf, ZONES } from './shotLevels'
import { createShots, progress, shoot, shotStars, stepShots, TONES } from './shots'
import { caseFor, parseSkin, prizeOf, type Skin } from './skins'
import { createStage, type Stage } from './stage3d'
import { STICKERS } from './stickers'
import { CHEERS, dayName, ending, gigLost, shotEnd, shotNote, soft } from './texts'
import { complete, done, GIGS, nextGig, parseTour, say, starsFor, tell, whole } from './tour'
import { ALL_GIGS, isWeek, parseWeeks, WEEKS, weekName, weekNow } from './weeks'
import './maleta.css'

/**
 * LA MALETA (27/12/2026), in the Arcade library since the owner approved it.
 * Local practice: records stay in this browser and give no DANZPOINTS.
 */
const MODES: readonly Mode[] = ['gira', 'bola', 'obstaculos', 'libre', 'dia']
type Pop = { id: number; x: number; y: number; text: string; size: number }
type Banner = { id: number; text: string; note?: string }
const LAST = { title: 'TODO DENTRO', small: '15 BOLOS · 60 NIVELES', line: 'No queda nada fuera. Yeppo apaga la luz.' }
/** Big fusions hold their breath: the rules stop for a few hundredths, the picture does not. Yeppo stops them for half a second. */
const PAUSE: Partial<Record<Level, number>> = { 3: .02, 4: .035, 5: .07, 6: .5 }
const RECORDS = 'danz-maleta-v1', OBSTACLE_RECORDS = 'danz-maleta-obstaculos-v1', SHOTS = 'danz-maleta-bola-v1', MUTED = 'danz-maleta-muted-v1', SOUND = 'danz-maleta-sonido-v1', TAUGHT = 'danz-maleta-meneo-v1', JOINED = 'danz-maleta-mano-v1', TOUR = 'danz-maleta-gira-v1', SKIN = 'danz-maleta-caja-v1', MODE = 'danz-maleta-modo-v1', WEEK = 'danz-maleta-semana-v1', DARED = 'danz-maleta-reto-v1', FINALE = 'danz-maleta-final-v1'
const get = (key: string) => { try { return localStorage.getItem(key) } catch { return null } }
const save = (key: string, value: string) => { try { localStorage.setItem(key, value); return true } catch { /* Local practice: storage is optional. */ return false } }, drop0 = (key: string) => { try { localStorage.removeItem(key) } catch { /* The same. */ } }
/** LA DE HOY can be finished on the next day, as the tables take it. */
const today = () => daySeed(new Date()), stillOpen = (day: number | null) => day === today() || day === daySeed(new Date(Date.now() - 864e5)), most = (a: readonly number[], b: readonly number[]) => a.map((n, i) => Math.max(n, b[i] ?? 0))
/** A dare arrives in the address of the page, once, and waits in this browser until it is played. */
const dared = () => readDare(new URLSearchParams(window.location.search).get('r')) ?? readDare(get(DARED)), canSave = () => save('danz-maleta-prueba', '1') && (drop0('danz-maleta-prueba'), true)
const readMode = (): Mode => { const m = get(MODE) as Mode; return dared()?.mode ?? (wantsDaily() ? 'dia' : MODES.includes(m) ? m : 'gira') }
const fire = (g: Game) => g.shots ? shoot(g) : drop(g)
/** What the panels show of a game. */
const look = (g: Game, gig: number): Hud => ({ score: g.score, next: g.next, best: g.best, shake: g.shake, danger: g.danger > .12, phase: g.phase, nextKind: g.nextKind, left: g.rules || g.shots ? left(g) : -1, goals: g.rules ? ALL_GIGS[gig].goals.map(goal => `${done(goal, g) >= whole(goal) ? '+' : ''}${tell(goal, g)}`).join() : g.shots ? [progress(g.shots, g.phase === 'won'), g.shots.queue[g.drops + 1] ?? -1].join() : '', change: CHANGE - g.drops % CHANGE, need: needOf(g), then: g.shots ? '' : [2, 3].filter(n => left(g) >= n + (g.rules ? 1 : 0)).map(n => { const p = pieceAt(g, g.drops + n); return p.kind === 'junk' ? 7 : p.level }).join() })
const IPHONE = typeof navigator !== 'undefined' && /iPhone|iPad|iPod/.test(navigator.userAgent)
const calm = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)

export default function Maleta({ onBack }: { onBack: () => void }) {
  // What this browser keeps. The refs are the truth while playing, also when storage is blocked.
  const [skips, setSkips] = useState(() => parseSkips(get(TRIED))), [stars, setStars] = useState(() => parseTour(get(TOUR), skips.gira)), [shots, setShots] = useState(() => parseShots(get(SHOTS), skips.bola)), [records, setRecords] = useState<Records>(() => parseRecords(get(RECORDS))), [hard, setHard] = useState<Records>(() => parseRecords(get(OBSTACLE_RECORDS)))
  const [weeks, setWeeks] = useState(() => parseWeeks(get(WEEK))), [days, setDays] = useState(() => parseDays(get(DAYS), records.daily)), [feats, setFeats] = useState(() => parseFeats(get(FEATS))), [dare, setDare] = useState<Dare | null>(dared), [jump, setJump] = useState(false)
  const [mode, setModeState] = useState<Mode>(readMode), [skin, setSkin] = useState(() => parseSkin(get(SKIN), stars, sum(shots))), [sound, setSound] = useState<Sound>(() => parseSound(get(SOUND), get(MUTED)))
  const [safe] = useState(canSave), owed = useRef(false), pressed = useRef({ x: -99, y: -99 }), mapAt = useRef({ t: -9999, x: 0, y: 0 }), kept = useRef({ stars, shots, records, hard, weeks, days, feats, skips }), slots = useRef<Slots>(parseSlots(get(SAVED))), skinRef = useRef(skin), dayRef = useRef(0)
  const [gig, setGig] = useState(0), [map, setMap] = useState(false), [intro, setIntro] = useState(false), [run, setRun] = useState(0), [view, setView] = useState(0), [paused, setPausedState] = useState(false), [resumed, setResumed] = useState(false), [asking, setAsking] = useState(false), [help, setHelp] = useState(false)
  const [hud, setHud] = useState<Hud | null>(null), [pops, setPops] = useState<Pop[]>([]), [banner, setBanner] = useState<Banner | null>(null), [icons, setIcons] = useState<string[]>([]), [failed, setFailed] = useState(false), [status, setStatus] = useState(''), [hint, setHint] = useState(0), [chain, setChain] = useState<{ id: number; n: number } | null>(null)
  const [end, setEnd] = useState<End | null>(null), [count, setCount] = useState(0), [photo, setPhoto] = useState(''), [flash, setFlash] = useState(0), [big, setBig] = useState(false), [shared, setShared] = useState(''), [bar, setBar] = useState(0)
  const host = useRef<HTMLDivElement>(null), root = useRef<HTMLElement>(null), card = useRef<HTMLDivElement>(null), stage = useRef<Stage | null>(null), game = useRef<Game | null>(null), audio = useRef<ReturnType<typeof createAudio> | null>(null)
  const pausedRef = useRef(false), ids = useRef(0), keys = useRef(0), seeds = useRef(0), gigRef = useRef(0), timers = useRef<number[]>([]), finger = useRef<number | null>(null), wanted = useRef(0), falls = useRef(0), lost = useRef(false), refit = useRef<() => void>(() => {}), sending = useRef(false), shot = useRef<HTMLCanvasElement | null>(null), picture = useRef<HTMLCanvasElement | null>(null), endedAt = useRef(0), where = useRef<{ place: Place | null; hour?: string }>({ place: null })
  const later = (ms: number, job: () => void) => { timers.current.push(window.setTimeout(job, ms)) }, forgetTimers = () => { timers.current.forEach(t => window.clearTimeout(t)); timers.current = [] }

  /** The dare that `g` answers: the same gig or level, or the very same pieces. */
  const against = (g: Game | null) => dare && dare.mode === mode && ('at' in dare ? dare.at === gigRef.current : g?.seed === dare.seed) ? dare : null
  /** Writes the game in progress, or forgets it when it is over. */
  const keep = () => {
    const g = game.current; if (!g) return
    // The game somebody sent you has its own place and does not take the one of yours.
    const way = mode !== 'dia' && !g.rules && !g.shots && against(g) ? 'reto' : mode, slot = pack(g, gigRef.current, mode === 'dia' ? dayRef.current : null), key = slotKey(way, gigRef.current); if (!slot && g.phase === 'playing' && !slots.current[key]) return
    const next = putSlot(slots.current, way, gigRef.current, slot && { ...slot, bar }); slots.current = next; save(SAVED, writeSlots(next))
  }
  /** Points count even if you never come back to finish. */
  const settle = (g: Game) => {
    if (g.rules || g.shots) return { before: 0, isRecord: false, better: false }
    const free = mode !== 'obstaculos', day = mode === 'dia' ? dayRef.current : null, was = free ? kept.current.records : kept.current.hard, before = day === null ? was.best : was.daily?.day === day ? was.daily.best : 0, after = record(was, g, day)
    if (free) { kept.current.records = after; setRecords(after) } else { kept.current.hard = after; setHard(after) }
    save(free ? RECORDS : OBSTACLE_RECORDS, JSON.stringify(after))
    if (day !== null) { const next = mark(kept.current.days, day, g.score); kept.current.days = next; setDays(next); save(DAYS, JSON.stringify(next)) }
    return { before: bar, isRecord: g.score > bar && (day === null || bar > 0), better: g.score > before }
  }
  /** Leaving a game halfway: its points count here and on the tables. */
  const bank = (g: Game) => {
    const better = settle(g).better || owed.current; owed.current = false
    if (!g.rules && !g.shots) { const k = kept.current; k.feats = featsAfter(k.feats, g, mode === 'obstaculos'); save(FEATS, JSON.stringify(k.feats)); setFeats(k.feats) }
    // The pieces of a dare can be rehearsed: they do not go to the table of LIBRE.
    if (better && mode !== 'obstaculos' && !(mode === 'libre' && against(g))) void offer({ board: mode === 'dia' ? 'maleta-hoy' : 'maleta-libre', score: g.score, day: mode === 'dia' ? dayRef.current : undefined })
  }
  const setPaused = (on: boolean) => {
    if (on && game.current && game.current.phase !== 'playing') return
    pausedRef.current = on; setPausedState(on); setAsking(false); setHelp(false); finger.current = null; wanted.current = 0; keys.current = 0
    if (on) { audio.current?.pause(); keep() } else { setResumed(false); audio.current?.resume() }
  }
  const wearSkin = (next: Skin) => { skinRef.current = next; setSkin(next); save(SKIN, next.id); stage.current?.setSkin(next) }
  const setMode = (next: Mode) => { setModeState(next); save(MODE, next) }
  // Callbacks that live longer than a render always reach the newest version of these.
  const live = useRef({ keep, count: settle, wearSkin, setPaused, against, back: () => false as boolean }); useEffect(() => { Object.assign(live.current, { keep, count: settle, wearSkin, setPaused, against }) })
  const attempt = (way: 'gira' | 'bola', i: number, won: boolean) => { const k = kept.current; k.skips = tried(k.skips, way, i, won); setSkips(k.skips); save(TRIED, JSON.stringify(k.skips)) }
  const worn = () => stickersOf(kept.current.shots, kept.current.stars, kept.current.feats)

  useEffect(() => { const a = createAudio(); audio.current = a; const all = timers; return () => { all.current.forEach(t => window.clearTimeout(t)); live.current.keep(); a.dispose() } }, [])
  useEffect(() => { audio.current?.set(sound); save(SOUND, sound) }, [sound])
  // Read once: reloading or coming back later is not being dared again.
  useEffect(() => { const url = new URL(window.location.href); if (url.searchParams.has('r')) { const code = url.searchParams.get('r'); if (readDare(code)) save(DARED, code!); url.searchParams.delete('r'); window.history.replaceState(window.history.state, '', url) } }, [])

  useEffect(() => {
    const box = host.current; if (!run || !box) return
    // The phone took the drawing away (memory, another app): the game waits in pause and it is drawn again. Only if it keeps happening do we say so.
    const reduced = calm(), onLost = () => { lost.current = true; live.current.setPaused(true); if (++falls.current > 3) setFailed(true); else later(300, () => setView(n => n + 1)) }
    const stageNow = createStage(box, { reduced, onLost }); if (!stageNow) { live.current.setPaused(true); setFailed(true); return }
    const v = stageNow; stage.current = v; lost.current = false; v.setSkin(skinRef.current); v.setPlace(where.current.place, where.current.hour); v.setStickers(worn()); setIcons(v.icons)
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
      stop = now.stop; where.current = { place: now.place && PLACES[now.place], hour: now.hour }; v.setPlace(where.current.place, now.hour); audio.current?.travel(where.current.place?.key ?? 0); { const next = nightAt(g.drops + NIGHT).place; if (mode === 'libre' && next) later(1200, () => v.prepare(PLACES[next])) }
      if (mode === 'libre') shout(ZONES[stop - 1], ZONE_LINES[stop - 1])
    }
    /** The end of any game: what the band, the hand and the screen do with it. */
    const finish = (won: boolean, wait: number, result: End) => {
      drop0(DARED); owed.current = false; keys.current = 0; finger.current = null; audio.current?.stop(); if (won) audio.current?.won(); else audio.current?.over(); pulse(won ? 'huge' : 'lose'); live.current.keep(); shot.current = result.photo ? v.photo() : null
      if (won) later(reduced ? 0 : 620, () => shout(result.finale ? '¡TODO DENTRO!' : '¡CIERRA!'))
      later(wait, () => {
        const prize = result.gig?.prize ?? result.shot?.prize; if (prize) live.current.wearSkin(prize)
        v.setStickers(worn()); picture.current = result.photo ? drawPhoto(shot.current, result.photo, where.current.place?.foam ?? '#6632b3') : null; setPhoto(picture.current?.toDataURL('image/jpeg', .8) ?? ''); if (picture.current) { audio.current?.shutter(); if (!reduced) setFlash(n => n + 1) }
        endedAt.current = performance.now(); setBanner(null); setShared(''); setBig(false); setEnd(result); if (result.finale) save(FINALE, '1')
        const got = result.gig?.stars ?? result.shot?.stars ?? 0; for (let i = 0; i < got; i++) later(260 + i * 170, () => audio.current?.star(i)); if (prize || result.sticker || result.finale || result.isRecord) later(300 + got * 170, () => audio.current?.prize())
      })

    }
    const ended = (g: Game, e: GameEvent) => {
      const i = gigRef.current, won = e.type === 'won', rest = left(g), k = kept.current, rival = live.current.against(g), before = worn()
      /** What comes with any end: the sticker it gives, the last page of all and the dare. */
      const extras = (got: number, next: Dare | undefined): Partial<End> => {
        const now = worn(), zone = now.findIndex((n, z) => n > before[z]), finale = allDone(k.stars, k.shots) && get(FINALE) !== '1'
        return { sticker: zone < 0 ? undefined : { zone, gold: now[zone] > 1 }, finale: finale ? { stickers: now, stars: sum(k.stars) + sum(k.shots), best: k.records.best } : undefined, dare: next, verdict: rival && got ? verdict(rival, got, rest) : undefined }
      }
      if (g.shots) {
        const got = won ? shotStars(SHOT_LEVELS[i], rest) : 0, was = sum(k.shots)
        // A level somebody dared you to play before getting there does not open the ones in between.
        const open = i <= openTill(k.shots, k.skips.bola); if (open) attempt('bola', i, won); if (won && open) { k.shots = k.shots.map((s, n) => n === i ? Math.max(s, got) : s); save(SHOTS, JSON.stringify(k.shots)); setShots(k.shots) }
        const { title, text } = shotEnd(g, i), more = extras(got, won ? { mode: 'bola', at: i, stars: got, left: rest } : undefined), ball = sum(k.shots); setStatus(won ? `Nivel ${i + 1} superado. ${got} de 3 estrellas.${more.sticker ? ` Pegatina: ${STICKERS[more.sticker.zone]}.` : ''}` : `${title}. ${text}`)
        return finish(won, won ? 1700 : 700, { score: 0, best: 0, isRecord: false, record: 0, shot: { won, stars: got, title, text, prize: caseFor(was, ball), ball, shut: !open, tries: triesOf(k.skips, 'bola', i) }, photo: more.finale ? LAST : won && (i % 10 === 9 || rival) ? { title: i % 10 === 9 ? ZONES[zoneOf(i)] : `NIVEL ${i + 1}`, small: `NIVEL ${i + 1} · ${hourOf(i)}`, line: ZONE_LINES[zoneOf(i)] } : undefined, ...more })
      }
      if (g.rules) {
        const gig = ALL_GIGS[i], week = i - GIGS.length, open = week >= 0 || i <= openTill(k.stars, k.skips.gira), got = won ? starsFor(gig, rest) : 0, prize = won && open && !k.stars[i] ? prizeOf(i) : undefined; if (open) attempt('gira', i, won)
        if (won && week >= 0) { k.weeks = k.weeks.map((s, n) => n === week ? Math.max(s, got) : s); save(WEEK, JSON.stringify(k.weeks)); setWeeks(k.weeks) }
        else if (won && open) { k.stars = k.stars.map((s, n) => n === i ? Math.max(s, got) : s); save(TOUR, JSON.stringify(k.stars)); setStars(k.stars) }
        const missing = gig.goals.filter(goal => done(goal, g) < whole(goal)), near = missing.length === 1 && (missing[0].type === 'clear' ? g.pieces.length <= missing[0].n + 1 : missing[0].type !== 'keep' && missing[0].type !== 'chain' && missing[0].n - done(missing[0], g) === 1), lack = missing[0], far = !lack || lack.type === 'keep' ? '' : ` ${soft(say(lack))}: ${lack.type === 'clear' ? `quedaban ${g.pieces.length}` : `llevabas ${done(lack, g)} de ${whole(lack)}`}.`
        const title = g.broken ? 'SE HA ROTO' : near ? 'CASI' : e.type === 'over' ? 'NO CIERRA' : 'SIN PIEZAS', spare = rest === 0 ? 'Con la última pieza.' : rest === 1 ? 'Te sobra una pieza.' : `Te sobran ${rest} piezas.`, goalStars = got === 1 ? [gig.stars[1], 'dos'] : [gig.stars[0], 'tres'], text = won ? `${spare}${got < 3 ? ` Con ${goalStars[0]} de sobra, ${goalStars[1]} estrellas.` : ''}` : `${gigLost(i, g.drops)}${far}`, more = extras(got, won ? { mode: 'gira', at: i, stars: got, left: rest } : undefined)
        setStatus(won ? `La maleta cierra. ${got} de 3 estrellas.${prize ? ` Premio: ${prize.name}.` : ''}` : `La maleta no cierra. ${text}`)
        return finish(won, won ? 2100 : e.type === 'over' ? 1500 : 700, { score: g.score, best: g.best, isRecord: false, record: 0, gig: { won, stars: got, title, text, prize, shut: !open, tries: week < 0 ? triesOf(k.skips, 'gira', i) : 0 }, photo: more.finale ? LAST : won ? { title: gig.name, small: `${week < 0 ? `BOLO ${i + 1}` : weekName(week, new Date())} · ${'★'.repeat(got)}`, line: gig.line } : undefined, ...more })
      }
      k.feats = featsAfter(k.feats, g, mode === 'obstaculos'); save(FEATS, JSON.stringify(k.feats)); setFeats(k.feats)
      const { before: bar, isRecord } = live.current.count(g), day = mode === 'dia' ? dayRef.current : undefined, more = extras(g.score, g.score ? { mode: mode as 'libre' | 'obstaculos' | 'dia', score: g.score, seed: g.seed } : undefined); setStatus(`La maleta no cierra. ${num(g.score)} puntos.${more.verdict ? ` ${more.verdict.text}.` : ''}`)
      finish(false, 1500, { rehearsed: mode === 'libre' && Boolean(rival), score: g.score, best: g.best, isRecord, record: bar, day, photo: { title: num(g.score), small: day ? `LA DE HOY · ${dayName(day)}` : mode === 'obstaculos' ? 'CON OBSTÁCULOS' : `HASTA ${PIECES[g.best].name}`, line: ending(g.best, g.score) }, ...more })
    }
    const react = (g: Game, e: GameEvent) => {
      // Nothing is printed over the lid when it is already closing.
      const a = audio.current, shut = g.phase === 'won'; if (shut && e.type === 'merge') { a?.merge(e.level, e.combo); return }
      if (e.type === 'drop') { a?.drop(); pulse('drop') }
      else if (e.type === 'hit') a?.hit(e.level, e.speed)
      else if (e.type === 'merge' || e.type === 'double') {
        const level = e.type === 'double' ? 6 : e.level, p = v.project(e.x, e.y + (level > 4 ? PIECES[level].r + .7 : 0)); if (!reduced) hold = e.type === 'double' ? .5 : PAUSE[e.level] ?? 0
        pop(p.x, p.y, `+${num(e.points)}`, level > 4 ? 56 : [26, 32, 40][Math.min(2, e.combo - 1)]); setHint(2); if (!saidJoin) { saidJoin = true; save(JOINED, '1') } setChain(e.combo > 1 ? { id: ++ids.current, n: mult(e.combo) } : null)
        if (e.type === 'double') { a?.double(); pulse('huge'); shout(g.doubles > 1 ? `¡DOBLE YEPPO ×${g.doubles}!` : '¡DOBLE YEPPO!', 'La maleta baila y te deja sitio'); setStatus('Doble Yeppo. Dos piezas menos y 500 puntos.') }
        else {
          a?.merge(e.level, e.combo); if (e.level > 2) pulse(e.level === 6 ? 'huge' : 'join'); if (e.first) setStatus(`${PIECES[e.level].name}.`)
          const yeppos = g.made[6]; if (e.level === 6) shout(yeppos < 2 ? '¡YEPPO!' : yeppos < 3 ? '¡OTRO YEPPO!' : `¡${yeppos} YEPPOS!`, yeppos < 2 ? 'Lo más grande que cabe en una maleta' : 'Júntalo con otro y salen bailando'); else if (e.first && e.level > 2) shout(`¡${PIECES[e.level].name}!`)
          else if (e.combo > 2) { const text = CHEERS[(e.combo - 3 + g.merges) % CHEERS.length]; setBanner(now => now?.note ? now : { id: ++ids.current, text }) }
        }
      } else if (e.type === 'ready') { a?.ready(); setStatus('Meneo listo.'); if (get(TAUGHT) !== '1') { save(TAUGHT, '1'); shout('¡MENEO LISTO!', 'Toca el botón y sacude la maleta') } }
      else if (e.type === 'tight') { a?.twist(); setStatus('La maleta se estrecha.'); if (e.first) shout('¡SE ESTRECHA!', 'A partir de aquí, cada vez cabe menos') }
      else if (e.type === 'shake') { a?.shake(); setStatus('Meneo.') } else if (e.type === 'blow') { a?.blow(e.n); pulse('heavy') }
      else if (e.type === 'toss') { a?.toss(); const p = v.project(e.x, e.y); pop(p.x, p.y, '¡FUERA!', 26) }
      else if (e.type === 'out' || e.type === 'break') { const p = v.project(e.x, e.y), out = e.type === 'out'; if (out) a?.out(); else a?.crack(); pulse(out ? 'tap' : 'confirm'); pop(p.x, p.y, out ? '¡FUERA!' : '¡CRAC!', 34); setStatus(out ? 'Trasto fuera.' : 'Se ha roto una pieza frágil.') }
      else if (e.type === 'twist') { const { name, text } = (g.mods?.turns ?? COURSE)[e.index]; a?.twist(); shout(name, text); setStatus(`${g.mods?.turns ? '' : 'Cambian los obstáculos: '}${name}. ${text}.`) }
      else if (e.type === 'in') { const p = v.project(e.x, 1.9); a?.into(Boolean(e.plus), g.shots?.inside.length ?? 0); pulse('join'); pop(p.x, p.y, e.plus ? '¡SUBE!' : '¡DENTRO!', e.plus ? 48 : 40); setStatus(`Dentro: ${TONES[e.tone].name}.${e.plus ? ' La caja dorada la ha subido un color.' : ''}`) }
      else if (e.type === 'lost') { const p = v.project(e.x, 1.6); a?.lost(); pulse('tap'); pop(p.x, p.y, 'FUERA', 26); setStatus('Fuera.') }
      else if (e.type === 'split') { const p = v.project(e.x, e.y + 1); a?.split(); pop(p.x, p.y, '¡DOS!', 32); setStatus('La bola se parte en dos.') }
      else if (e.type === 'join') { const p = v.project(e.x, e.y + 1.7); a?.merge(e.tone + 1 as Level, e.tone + 1); if (!reduced) hold = .06; pop(p.x, p.y, `¡${TONES[e.tone].name}!`, 38); setStatus(`Se unen: ${TONES[e.tone].name}.`) }
      else if (e.type === 'won' || e.type === 'over' || e.type === 'short') ended(g, e)
    }
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      const g = game.current, dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now
      if (!g) return
      // The end is on the table and nothing moves behind it any more: the phone rests.
      if (endedAt.current && now - endedAt.current > 2600) { if (!still) { still = true; v.render(g, 0, 0) } return }
      if (g !== playing) { playing = g; drops = g.drops; if (travels) stop = route(g).stop }
      if (pausedRef.current) { if (!still) { still = true; v.render(g, 0, 0) } return }
      still = false
      clock += dt; if (hold > 0) hold -= dt; else acc += dt
      if (keys.current) aim(g, g.handX + keys.current * dt * 9)
      // A tap a moment before the next piece is ready still counts.
      if (wanted.current > 0) { wanted.current -= dt; if (g.cooldown <= 0) { wanted.current = 0; fire(g) } }
      while (acc >= STEP) { acc -= STEP; if (g.shots) { stepShots(g); continue } step(g); if (g.rules && g.phase === 'playing' && complete(ALL_GIGS[gigRef.current], g)) win(g) }
      for (const e of takeEvents(g)) { v.effect(e); react(g, e) }
      if (g.drops !== drops && g.cooldown <= 0) { drops = g.drops; if (g.phase === 'playing') { if (travels) travel(g); live.current.keep() } }
      const alarm = g.phase !== 'playing' ? 0 : g.danger > .5 ? 2 : g.danger > .02 || g.rules && left(g) < 4 ? 1 : 0; if (alarm !== tense) { tense = alarm; audio.current?.tense(alarm) }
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
      else if (e.key === TOUR) setStars(k.stars = most(k.stars, parseTour(e.newValue, k.skips.gira))); else if (e.key === SHOTS) setShots(k.shots = most(k.shots, parseShots(e.newValue, k.skips.bola))); else if (e.key === WEEK) setWeeks(k.weeks = most(k.weeks, parseWeeks(e.newValue)))
      else if (e.key === DAYS) setDays(k.days = Object.entries(parseDays(e.newValue)).reduce((all, [d, n]) => mark(all, Number(d), n), k.days)); else if (e.key === FEATS) { const f = parseFeats(e.newValue); setFeats(k.feats = { yeppo: Math.max(k.feats.yeppo, f.yeppo), lap: Math.max(k.feats.lap, f.lap) }) }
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
    const hide = () => { if (document.hidden) { const g = game.current; if (g?.phase === 'playing' && live.current.count(g).better) owed.current = true; live.current.setPaused(true) } }, blur = () => { keys.current = 0; live.current.setPaused(true) }
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase(), g = game.current, on = e.target instanceof Element ? e.target : null; if (e.target instanceof Element && e.target.closest('.rank-veil')) return
      if (k === 'escape' || k === 'p') { e.preventDefault(); if (live.current.back()) return; setIntro(false); live.current.setPaused(!pausedRef.current); return }
      if (!g || pausedRef.current || (e.target as HTMLElement).closest?.('[role=dialog]')) return
      if (k === 'arrowleft' || k === 'a') { e.preventDefault(); keys.current = -1 } else if (k === 'arrowright' || k === 'd') { e.preventDefault(); keys.current = 1 }
      // Space on a button presses the button.
      else if ((k === ' ' && !on?.closest('button') || k === 'arrowdown') && !e.repeat) { e.preventDefault(); if (fire(g)) setHint(h => Math.max(1, h)) } else if (k === 'm' && !g.shots) shake(g)
    }
    const up = (e: KeyboardEvent) => { if (['arrowleft', 'arrowright', 'a', 'd'].includes(e.key.toLowerCase())) keys.current = 0 }
    document.addEventListener('visibilitychange', hide); window.addEventListener('pagehide', hide); window.addEventListener('blur', blur); window.addEventListener('keydown', down); window.addEventListener('keyup', up)
    return () => { document.removeEventListener('visibilitychange', hide); window.removeEventListener('pagehide', hide); window.removeEventListener('blur', blur); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up) }
  }, [run])
  // The panel over the game keeps the focus: the keyboard and a screen reader stay in it.
  const over = paused || Boolean(end) || failed
  useEffect(() => { if (over && !card.current?.contains(document.activeElement)) card.current?.querySelector<HTMLElement>('.is-main')?.focus({ preventScroll: true }); else if (!over) host.current?.focus({ preventScroll: true }) }, [over, end, help, asking, intro])

  const fresh = (i: number): Game => mode === 'bola' ? createShots(SHOT_LEVELS[i]) : mode === 'gira' ? createGame(ALL_GIGS[i].seed, ALL_GIGS[i]) : createGame(mode === 'dia' ? dayRef.current : dare?.mode === mode && 'seed' in dare ? dare.seed : (Date.now() + ++seeds.current * 7919) >>> 0, null, mode === 'obstaculos' ? COURSE : [], CHANGE, mode === 'dia' ? specialOf(dayRef.current).mods : null)
  /** `again` leaves aside the game that was waiting. */
  const start = (at?: number, again = false) => {
    forgetTimers(); owed.current = false; const redo = again, rival = dare?.mode === mode ? dare : null, day = rival?.mode === 'dia' && stillOpen(rival.seed) ? rival.seed : today()
    if (rival && at === undefined) { if ('at' in rival) at = rival.at; else if (mode !== 'dia') again = true }
    const points = rival && 'seed' in rival && mode !== 'dia' ? rival : null, kin = points ? slots.current.reto : undefined, slot = points ? rival && !redo && kin?.game.seed === points.seed ? kin : undefined : again ? undefined : at === undefined ? lastSlot(slots.current, mode) : slots.current[slotKey(mode, at)], fits = slot && (mode !== 'dia' || stillOpen(slot.day) && (!rival || slot.day === day)) && slot.gig < (mode === 'gira' ? ALL_GIGS.length : mode === 'bola' ? SHOT_LEVELS.length : 1)
    dayRef.current = fits && slot.day || day; const old = fits ? unpack(slot, fresh(slot.gig)) : null; if (!old) dayRef.current = day
    if (!old && at === undefined && (mode === 'bola' || mode === 'gira' && (stars[0] > 0 || weeks.some(Boolean)) || mode === 'dia' && !rival && !wantsDaily() && Object.keys(days).length > 0)) { mapAt.current = { t: performance.now(), ...pressed.current }; setMap(true); return }
    const i = old ? slot!.gig : at ?? 0, z = zoneOf(i), card = !old && (mode === 'gira' && !redo || mode === 'bola' && i % 10 === 0 && !kept.current.shots[i]), wait = card || Boolean(old); gigRef.current = i; setGig(i); setMap(false); setIntro(card); setResumed(Boolean(old))
    const own = mode === 'obstaculos' ? kept.current.hard : kept.current.records; setBar(old && slot?.bar !== undefined ? slot.bar : mode !== 'dia' ? own.best : kept.current.days[dayRef.current] ?? 0)
    game.current = old ?? fresh(i); keys.current = 0; wanted.current = 0; finger.current = null; falls.current = 0; endedAt.current = 0
    const night = mode === 'libre' || mode === 'obstaculos' ? nightAt(game.current.drops, mode === 'obstaculos' ? CHANGE : 0) : null, id = night ? night.place : mode === 'bola' ? ZONE_PLACES[z] : mode === 'gira' ? ALL_GIGS[i].place ?? GIG_PLACES[i] : mode === 'dia' ? placeOfDay(dayRef.current) : null; where.current = { place: id && PLACES[id], hour: mode === 'bola' ? hourOf(i) : mode === 'gira' ? ALL_GIGS[i].hour ?? GIG_HOURS[i] : night?.hour }; stage.current?.setPlace(where.current.place, where.current.hour)
    pausedRef.current = wait; setPausedState(wait); setAsking(false); setHelp(false); setBig(false); setEnd(null); setHud(old ? look(old, i) : null); setPops([]); setHint(get(JOINED) === '1' && mode !== 'bola' ? 2 : 0); setChain(null); setFailed(false)
    setBanner(old ? null : mode === 'bola' ? { id: ++ids.current, text: `NIVEL ${i + 1}`, note: shotNote(i) } : mode === 'obstaculos' ? { id: ++ids.current, text: COURSE[0].name, note: COURSE[0].text } : mode === 'dia' ? { id: ++ids.current, text: specialOf(dayRef.current).name || dayName(dayRef.current), note: specialOf(dayRef.current).text } : null)
    audio.current?.start(where.current.place?.key ?? 0); if (wait) audio.current?.pause(); requestArcadeFullscreen(); if (!run) setRun(n => n + 1); else if (failed || lost.current) setView(n => n + 1)
  }
  const go = () => { setIntro(false); setPaused(false) }
  const leave = (toMap = false) => { const g = game.current; forgetTimers(); if (g?.phase === 'playing') { bank(g); keep() } setMap(toMap); setIntro(false); audio.current?.stop(); game.current = null; pausedRef.current = false; setPausedState(false); setResumed(false); setFailed(false); setEnd(null); setRun(0) }
  /** Starting again throws the game away: it asks once. */
  const again = () => { const g = game.current; if (!asking && g && g.drops > 2) { setAsking(true); return } if (g?.phase === 'playing') bank(g); start(gig, true) }
  const redraw = () => { falls.current = 0; setFailed(false); if (game.current) setView(n => n + 1); else start(gig) }
  const share = async () => {
    const p = end?.photo; if (!p || sending.current) return
    // Where the picture cannot be sent it is shown whole, to be kept with a finger.
    if (!big && !sendsPhotos()) { setShared(''); setBig(true); return }
    sending.current = true
    const got = await sharePhoto(picture.current, end.dare && !end.finale ? dareText(end.dare, p.title) : 'LA MALETA: quince bolos, sesenta niveles y todo dentro. ¿Cuánto te cabe a ti?', end.dare && !end.finale ? dareLink(end.dare) : `${window.location.origin}/maleta`); sending.current = false; setShared(got === 'copied' ? 'ENLACE COPIADO' : got === 'failed' ? 'NO SE HA PODIDO' : got === 'shared' ? 'ENVIADO' : '')
  }
  // To LA DE HOY from the end of another game: it starts once the mode has changed.
  const bridge = () => { leave(); setDare(null); setMode('dia'); setJump(true) }
  useEffect(() => { if (jump && mode === 'dia' && !run) { setJump(false); start(0) } })
  const click = (e: React.PointerEvent) => { pressed.current = { x: e.clientX, y: e.clientY }; if (e.target instanceof Element && e.target.closest('button:not(:disabled):not(.maleta-shake)')) audio.current?.tap() }

  /** Leaves the gig or level for later and opens the next one. */
  const leaveIt = () => { const k = kept.current, way = mode as 'gira' | 'bola'; k.skips = leaveFor(k.skips, way, gig); setSkips(k.skips); save(TRIED, JSON.stringify(k.skips)); start(gig + 1) }
  const dropDare = () => { drop0(DARED); setDare(null); if (run) leave() }
  const daily = days[today()] ?? 0, ball = sum(shots), upcoming = nextGig(stars, skips.gira), fresh1 = weeks[weekNow(new Date())] ? '' : WEEKS[weekNow(new Date())].name, waiting = useMemo(() => { const s = lastSlot(slots.current, mode); return !run && s && dare?.mode !== mode && (mode !== 'dia' || stillOpen(s.day)) ? s : undefined }, [mode, run, dare])
  const half = useMemo(() => new Set(map ? Object.entries(slots.current).flatMap(([k, s]) => s && k.startsWith(`${mode}:`) ? [s.gig] : []) : []), [mode, map])
  /** One step back inside the pause. */
  const back = () => { if (big) { setBig(false); return true } if (help) { setHelp(false); return true } if (asking) { setAsking(false); return true } return false }
  useEffect(() => { live.current.back = back })
  const toMap = mode !== 'obstaculos' && mode !== 'libre' && !(mode === 'gira' && !stars[0] && !isWeek(gig))
  useBackStep(run > 0 || map, () => { if (!run) setMap(false); else if (back()) return; else if (paused || end || failed) leave(toMap); else setPaused(true) })
  const soundPicker = <div className="maleta-sounds" role="group" aria-label="Sonido">{SOUNDS.map(s => <button key={s.id} type="button" aria-pressed={sound === s.id} onClick={() => setSound(s.id)}>{s.name}</button>)}</div>
  const quiet = IPHONE && sound !== 'nada' && <small>¿No suena? Quita el modo silencio del iPhone.</small>
  // A double tap on JUGAR must not go through to the map.
  if (!run && map) return <div onPointerDownCapture={click} onClickCapture={e => { const from = mapAt.current; if (performance.now() - from.t < 450 && Math.hypot(e.clientX - from.x, e.clientY - from.y) < 40) { e.preventDefault(); e.stopPropagation() } }}>{mode === 'bola' ? <ShotMap stars={shots} left={skips.bola} half={half} onBack={() => setMap(false)} onPick={i => start(i)}/> : mode === 'dia' ? <DayMap days={days} today={today()} onBack={() => setMap(false)} onPlay={() => start(0)}/> : <TourMap stars={stars} left={skips.gira} weeks={weeks} half={half} onBack={() => setMap(false)} onPick={i => start(i)}/>}</div>
  if (!run) {
    const total = sum(stars), modes: LobbyMode[] = [
      { id: 'gira', name: 'LA GIRA', note: 'Y un bolo cada lunes', image: '/arcade/modos/maleta-gira.webp', stat: total ? `${total}/${GIGS.length * 3} ★` : undefined },
      { id: 'bola', name: 'LA BOLA', note: `${SHOT_LEVELS.length} niveles`, image: '/arcade/modos/maleta-bola.webp', stat: shots[0] ? `NIVEL ${nextShot(shots, skips.bola) + 1}` : undefined },
      { id: 'obstaculos', name: 'CON OBSTÁCULOS', note: 'Cosas en medio', image: '/arcade/modos/maleta-obstaculos.webp', stat: hard.best ? num(hard.best) : undefined },
      { id: 'libre', name: 'LIBRE', note: 'Hasta que se llene', image: '/arcade/modos/maleta-libre.webp', stat: records.best ? num(records.best) : undefined },
      { id: 'dia', name: 'LA DE HOY', note: 'Igual para todos', today: true, image: '/arcade/modos/maleta-hoy.webp', stat: daily ? num(daily) : undefined },
    ]
    const summary = waiting ? mode === 'gira' ? `Te espera a medias: ${ALL_GIGS[waiting.gig]?.name ?? ''}` : mode === 'bola' ? `Te espera a medias: nivel ${waiting.gig + 1}` : `Te espera a medias${mode === 'dia' && waiting.day !== today() ? ' la de ayer' : ''}: ${num(Number(waiting.game.score) || 0)} puntos`
      : mode === 'gira' ? stars.every(Boolean) ? fresh1 ? `Gira completa. Bolo nuevo: ${fresh1}` : 'Gira completa. Ve a por las estrellas.' : `Bolo ${upcoming + 1} de ${GIGS.length}: ${GIGS[upcoming].name}${stars[0] && fresh1 ? `. Y uno nuevo: ${fresh1}` : ''}` : mode === 'bola' ? ball === SHOT_LEVELS.length * 3 ? 'Los 60 niveles y todas las estrellas. Yeppo aplaude.' : shots.every(Boolean) ? 'Has llegado a las seis. Ve a por las estrellas.' : `Vas por el nivel ${nextShot(shots, skips.bola) + 1} de ${SHOT_LEVELS.length}` : mode === 'obstaculos' ? hard.best ? `Récord ${num(hard.best)}` : 'Aguanta todo lo que puedas.' : mode === 'dia' ? daily ? `Récord de hoy ${num(daily)}` : specialOf(today()).name ? `${dayName(today())} · ${specialOf(today()).name}. ${specialOf(today()).text}` : `${dayName(today())}. Mañana, otra maleta.` : records.best ? `Récord ${num(records.best)} · ${PIECES[records.level].name}` : 'Junta dos iguales. Que cierre.'
    // Another day: that case is gone, but today there is a new one.
    const late = dare?.mode === 'dia' && !stillOpen(dare.seed), rival = dare?.mode === mode && <div className="maleta-dare" role="status">{'at' in dare ? <>{mode === 'gira' ? ALL_GIGS[dare.at].name : `NIVEL ${dare.at + 1}`}<b>TE RETAN: {starWord(dare.stars).toUpperCase()}</b>¿A ti te cierra?</> : <><b>TE RETAN: {num(dare.score)}</b>{late ? 'Pero era la maleta de otro día. Hoy hay otra.' : 'Con las mismas piezas. ¿A ti te cierra?'}</>}<button type="button" onClick={dropDare}>JUGAR SIN RETO</button></div>
    return <div className="maleta-lobby" onPointerDownCapture={click}><ArcadeLobby title="LA MALETA" artTitle art="/arcade/maleta/portada-alpi-v1.webp" accent="#d8ff1f" modesLabel="Modo de juego" modes={modes} mode={mode} onMode={id => { setMode(MODES.includes(id as Mode) ? id as Mode : 'gira'); if (id !== dare?.mode) { drop0(DARED); setDare(null) } }} notice={rival || undefined}
      summary={summary} onBack={onBack} ranking={{ boards: TABLES, start: mode === 'dia' ? 'maleta-hoy' : 'maleta-libre' }} action={{ label: 'JUGAR AHORA', hint: 'Sin DANZPOINTS', onClick: () => start() }}
      settings={<>{soundPicker}{quiet}<h3 className="maleta-h3">TU MALETA</h3><CasePicker skin={skin} stars={stars} ball={ball} onPick={wearSkin}/><Album won={stickersOf(shots, stars, feats)}/></>} help={<Help/>}/></div>
  }

  const level = SHOT_LEVELS[mode === 'bola' ? gig : 0], order = ALL_GIGS[mode === 'gira' ? gig : 0], zone = zoneOf(gig), rival = against(game.current), rivalScore = rival && 'score' in rival ? rival.score : 0
  const point = (e: React.PointerEvent) => { const g = game.current, box = host.current; if (g && box && stage.current && !pausedRef.current) aim(g, stage.current.toCase(e.clientX - box.getBoundingClientRect().left)) }
  /** Over a panel the piece is not dropped: it is the way to change your mind. */
  const onPanel = (e: React.PointerEvent) => [...root.current?.querySelectorAll('.maleta-top>*,.maleta-foot>*') ?? []].some(o => { const r = o.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom })
  const list = mode === 'gira' ? 'VER LA GIRA' : mode === 'dia' ? 'VER EL CALENDARIO' : 'VER NIVELES', exit = <button type="button" onClick={() => leave(toMap)}>{toMap ? list : 'SALIR'}</button>
  const shareRow = photo && <button type="button" className="maleta-share" onClick={() => void share()}><img src={photo} alt="La foto de las seis: tu maleta tal como la has dejado" width="108" height="135"/><span aria-live="polite"><small>LA FOTO DE LAS SEIS</small><b>{shared || (end?.dare ? 'RETA A ALGUIEN' : 'ENVIARLA')}</b></span></button>
  const label = failed ? 'Sin dibujo' : help ? 'Cómo jugar' : intro ? mode === 'bola' ? `Zona ${zone + 1}: ${ZONES[zone]}` : `${isWeek(gig) ? soft(weekName(gig - GIGS.length, new Date())) : `Bolo ${gig + 1}`}: ${order.name}` : end ? 'Fin de la partida' : 'Pausa'
  const panel = () => {
    if (failed) return <><h1 className="is-name">NO SE VE LA MALETA</h1><p>El móvil se ha quedado sin sitio para dibujarla. Cierra alguna aplicación y vuelve a intentarlo. {safe ? 'Tu partida está guardada.' : ''}</p><button type="button" className="is-main" autoFocus onClick={redraw}>REINTENTAR</button></>
    if (help) return <><h1 className="is-name">CÓMO JUGAR</h1><div className="maleta-how"><Help only={mode}/></div><button type="button" className="is-main" autoFocus onClick={() => setHelp(false)}>ENTENDIDO</button></>
    if (intro) return <IntroCard mode={mode} i={gig} stars={mode === 'gira' ? stars[gig] ?? 0 : shots[gig]} icons={icons} go={go}/>
    if (end && big) return <><img className="maleta-print" src={photo} alt="La foto de las seis: tu maleta tal como la has dejado" width="216" height="270"/><p>Mantén el dedo en la foto para guardarla.</p><a className="maleta-save" href={photo} download="la-maleta.jpg">GUARDAR FOTO</a><button type="button" className="is-main" autoFocus onClick={() => void share()}>{shared || 'ENVIAR EL ENLACE'}</button><button type="button" onClick={() => setBig(false)}>VOLVER</button></>
    if (end) return <EndCard mode={mode} end={end} i={gig} count={count} share={shareRow} start={start} own={end.gig?.shut || end.shot?.shut ? { label: mode === 'gira' ? stars[0] ? 'IR A MI BOLO' : 'EMPIEZA TU GIRA' : shots[0] ? 'IR A MI NIVEL' : 'EMPIEZA TU CAMINO', go: () => { drop0(DARED); setDare(null); start(mode === 'gira' ? upcoming : nextShot(shots, skips.bola)) } } : undefined} skip={(end.gig ?? end.shot) && (end.gig ?? end.shot)!.tries >= TRIES ? leaveIt : undefined} free={rival && 'score' in rival && mode !== 'dia' ? dropDare : undefined} bridge={mode !== 'dia' && !daily ? bridge : undefined} repeats={mode === 'dia' || Boolean(rival)}/>
    if (asking) return <><h1 className="is-name">¿EMPEZAR OTRA VEZ?</h1><p>{mode === 'gira' || mode === 'bola' ? 'La partida que llevas se pierde.' : 'Tus puntos cuentan, pero esta maleta se vacía.'}</p><button type="button" className="is-main" autoFocus onClick={() => setAsking(false)}>NO, SIGO</button><button type="button" onClick={again}>SÍ, EMPEZAR</button></>
    return <><h1 className={resumed ? 'is-name' : undefined}>{resumed ? 'TE ESTABA ESPERANDO' : 'EN PAUSA'}</h1>{resumed && <p>{mode === 'bola' ? `Nivel ${gig + 1}` : mode === 'gira' ? order.name : `${mode === 'dia' && dayRef.current !== today() ? 'Es la de ayer. ' : ''}${num(game.current?.score ?? 0)} puntos`}. La maleta sigue como la dejaste.</p>}<button type="button" className="is-main" autoFocus onClick={() => setPaused(false)}>SEGUIR</button><div className="maleta-pair"><button type="button" onClick={again}>REPETIR</button><button type="button" onClick={() => setHelp(true)}>CÓMO JUGAR</button></div>{soundPicker}{quiet}{!safe && <small>Este navegador no deja guardar: al cerrar se pierde lo que lleves.</small>}</>
  }
  return <section ref={root} className={`maleta${hud?.danger ? ' is-danger' : ''}${mode === 'gira' && hud?.phase === 'playing' && hud.left < 4 ? ' is-last' : ''}`} aria-label="Partida de LA MALETA" data-phase={hud?.phase ?? 'playing'} data-score={hud?.score ?? 0} onPointerDownCapture={click}>
    <div ref={host} tabIndex={-1} className="maleta-stage" role="img" aria-label="Una maleta de DJ abierta con las piezas que has ido soltando"
      onPointerDown={e => { if (e.button || finger.current !== null) return; finger.current = e.pointerId; try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* Synthetic pointer. */ } point(e) }}
      onPointerMove={e => { if (finger.current === null ? e.pointerType === 'mouse' : finger.current === e.pointerId) point(e) }} onPointerCancel={e => { if (finger.current === e.pointerId) finger.current = null }}
      onPointerUp={e => { if (e.button || finger.current !== e.pointerId) return; finger.current = null; if (onPanel(e)) return; point(e); const g = game.current; if (!g || pausedRef.current) return; if (fire(g)) setHint(h => Math.max(1, h)); else if (g.phase === 'playing' && g.cooldown > 0 && g.cooldown < .3) wanted.current = .35 }} onContextMenu={e => e.preventDefault()}/>
    <HudTop mode={mode} hud={hud} icons={icons} level={level} gig={order} index={gig} bar={bar} rival={rivalScore} onPause={() => setPaused(true)}/>
    <p className="maleta-sr" role="status" aria-live="polite">{status}</p>
    <div className="maleta-fx" aria-hidden="true">{chain && <i key={chain.id} className="maleta-chain" onAnimationEnd={() => setChain(null)}>×{chain.n}</i>}{pops.map(p => <b key={p.id} style={{ left: p.x, top: p.y, fontSize: p.size }}>{p.text}</b>)}{banner && <div key={banner.id} className="maleta-banner" data-long={Boolean(banner.note) || undefined}><strong>{banner.text}</strong>{banner.note && <span>{banner.note}</span>}</div>}{hint < (mode === 'bola' ? 1 : 2) && !paused && !end && (mode !== 'bola' || !shots.some(Boolean)) && <p className="maleta-hint" data-low={mode === 'obstaculos' || mode === 'bola' || undefined} data-join={mode !== 'bola' && hint > 0 || undefined}>{mode === 'bola' ? 'Suelta la bola en la caja' : hint ? 'Júntala con su igual' : 'Arrastra y suelta'}</p>}</div>
    <HudFoot mode={mode} hud={hud} icons={icons} level={level} gig={order} index={gig} onShake={() => { const g = game.current; if (g && !pausedRef.current) shake(g); host.current?.focus({ preventScroll: true }) }}/>
    {flash > 0 && end && <i key={flash} className="maleta-flash" aria-hidden="true"/>}
    {over && <div className="maleta-over" role="dialog" aria-modal="true" aria-label={label} onKeyDown={e => keepTabInside(e, card.current)}
      // The tap that was meant for the last piece must not press what has just come up.
      onClickCapture={e => { if (end && performance.now() - endedAt.current < 500) { endedAt.current = performance.now(); e.preventDefault(); e.stopPropagation() } }}><div ref={card}>{panel()}{!help && !asking && !big && exit}</div></div>}
  </section>
}
