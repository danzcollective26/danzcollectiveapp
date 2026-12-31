import { useBackStep } from '../backStep'
import { ScoreRank } from '../ranking/Ranking'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent, type ReactNode } from 'react'
import ArcadeLobby, { type LobbyMode } from '../ArcadeLobby'
import GameSurface from '../GameSurface'
import { requestArcadeFullscreen } from '../arcadeFullscreen'
import { DROP_MUTE_KEY } from '../../feel/sounds'
import { keepTabInside, useOnlySurface } from '../menuSurface'
import { pulse } from '../../feel/haptics'
import { BOARD, CHALLENGES, STEP, clearedWaves, leaveAfter, DEFENSES, DIFFICULTIES, ENEMIES, HEADLINERS, MAPS, MAX_LEVEL, TUNE, UNLOCKS, WAVES, BRANCHES, aimDefense, canAim, unlocked, type DefenseAim, starLocked, startAfter, towerName, type DefenseLevel, canRush, comboOf, isDark, momentOf, MOMENTS, reachOf, enemyPoint, jammed, mapOf, buildDefense, callWave, upgradeDefense, createDrop, defenseStats, earlyBonus, mikeNeed, mvpOf, banned, bossOf, nightOfDay, priceOf, DAY_RULES, FEATS, ROOM_STARS, type Medal, pauseDrop, rushBonus, sellDefense, sellValue, startDrop, starsOf, stepDrop, upgradeCost, useMike, waveSummary, type Defense, type DefenseBranch, type DefenseType, type DropDifficulty, type DropEvent, type DropState, type EnemyType } from './engine'
import { createDropAudio, type DropAudio } from './audio'
import { MEDAL_NAME, goldOf, medalNote, readDays, readMedals, saveDay, saveMedals, streakOf } from './keep'
import { compareMarks, dareFromAddress, dareLink, dayOf, markOf, sayBill, sayMark, sayNight, type DropDare } from './dare'
import { forgetChallenge, shareChallenge } from '../butano/challenge'
import Board3D, { type Board3DHandle } from './Board3D'
import type { Pace } from './stage3d'
import './drop.css'
import './drop3d.css'

const TYPES: DefenseType[] = ['altavoz', 'luz', 'barrera', 'laser', 'taquilla']
const AIMS: [DefenseAim, string][] = [['primero', 'PRIMERO'], ['ultimo', 'ÚLTIMO'], ['duro', 'MÁS DURO'], ['cerca', 'CERCANO']]
/** Blender-rendered sprites (D-ART, scripts/drop-art). Each night's floor already paints its path. */
const ART = '/arcade/drop/'
/** The two unlockable defenses have no retro sprite of their own: both looks use the picture of the 3D model. */
const DEFENSE_ART: Partial<Record<DefenseType, string>> = { altavoz: 'altavoz', luz: 'estrobo', barrera: 'barrera' }
/** Two looks for the same rules: the 3D board, and the original sprites kept as the retro arcade. */
type Look = '3d' | 'retro'
const LOOK = 'danz-drop-look-v1'
function readLook(): Look { try { return localStorage.getItem(LOOK) === 'retro' ? 'retro' : '3d' } catch { return '3d' } }
/** Later arrivals have no retro sprite of their own: the picture of the 3D model stands in. The trainee is a small Segurata. */
const LATE: EnemyType[] = ['globero', 'influencer', 'vecino', 'promotor']
const enemyArt = (type: EnemyType, look: Look) => `${ART}${look === '3d' || LATE.includes(type) ? '3d/' : ''}${look === 'retro' && type === 'becario' ? 'segurata' : type}.webp`
const towerArt = (type: DefenseType, level: number, branch: DefenseBranch | undefined, look: Look) => look === '3d' || !DEFENSE_ART[type]
  ? `${ART}3d/${type}${level >= 2 && branch ? `-${level}${branch}` : ''}.webp`
  : `${ART}${DEFENSE_ART[type]}${level >= 2 && branch ? `-${Math.min(3, level)}${branch}` : ''}.webp`
const LAST_MODE = 'danz-drop-mode-v1', RECORDS = 'danz-drop-records-v1', TUTORIAL = 'danz-drop-first-tower-v1', SAVED = 'danz-drop-night-v1'
const HOW_HARD: Record<DropDifficulty, string> = { tranquila: 'Fácil', normal: 'Normal', azotea: 'Picante', lleno: 'Difícil', parking: 'Muy difícil' }
const MODE_ORDER: DropDifficulty[] = ['tranquila', 'normal', 'azotea', 'lleno', 'parking']
/** What the lobby plays: one of the rooms, or tonight's night of the day. */
type Choice = DropDifficulty | 'hoy'
const roomOpen = (id: DropDifficulty, stars: number) => stars >= (ROOM_STARS[id] ?? 0)
/** One word for each defense, for the medal list of the results. */
const SHORT: Record<DefenseType, string> = { altavoz: 'cañón', luz: 'mortero', barrera: 'ampli', laser: 'láser', taquilla: 'taquilla' }
const freshNight = (pick: Choice) => { if (pick !== 'hoy') return createDrop(pick); const today = nightOfDay(); return createDrop(today.room, today) }
/** Best night per mode in this browser: a win beats any loss, then more aforo left, then further waves. */
type DropRecord = { won: boolean; lives: number; wave: number; stars?: number; /** Furthest AFTER HOURS wave. */ after?: number }
const better = (a: DropRecord, b?: DropRecord) => !b || (a.won !== b.won ? a.won : a.won ? (a.stars ?? 0) > (b.stars ?? 0) || ((a.stars ?? 0) === (b.stars ?? 0) && a.lives > b.lives) : a.wave > b.wave)
function readRecords(): Partial<Record<DropDifficulty, DropRecord>> { try { return JSON.parse(localStorage.getItem(RECORDS) ?? '{}') ?? {} } catch { return {} } }
function readMode(): Choice { try { const saved = localStorage.getItem(LAST_MODE); return saved === 'hoy' ? 'hoy' : MODE_ORDER.find(m => m === saved && roomOpen(m, allStars(readRecords()))) ?? 'normal' } catch { return 'normal' } }
/** Stars per night: saved, half the aforo kept, and the night's own challenge. Older records (no stars stored) keep their aforo-based count. */
export const starsFor = (r: DropRecord | undefined, mode: DropDifficulty) => !r?.won ? 0 : r.stars ?? (r.lives >= DIFFICULTIES[mode].lives * .75 ? 2 : 1)
/** The switch of this game and of no other. */
const readMuted = () => { try { return localStorage.getItem(DROP_MUTE_KEY) === 'true' } catch { return false } }
/** A night in progress, or one just saved that can still go on to AFTER HOURS, survives a reload and closing the app. */
function readSaved(): DropState | null {
  try { const s = JSON.parse(localStorage.getItem(SAVED) ?? 'null') as DropState | null; if (s?.phase === 'won' && MODE_ORDER.includes(s.difficulty)) return { ...s, events: [] }; return s && (s.phase === 'paused' || s.phase === 'build' || s.phase === 'wave') && MODE_ORDER.includes(s.difficulty) ? { ...s, phase: 'paused', resumePhase: s.phase === 'paused' ? s.resumePhase : s.phase, events: [] } : null } catch { return null }
}
function writeSaved(s: DropState | null) { try { if (s) localStorage.setItem(SAVED, JSON.stringify({ ...s, events: [] })); else localStorage.removeItem(SAVED) } catch { /* Optional. */ } }
const bossName = (s: DropState) => ENEMIES[s.enemies.find(e => ENEMIES[e.type].boss)?.type ?? bossOf(s.difficulty, s.wave)].name
const lower = (t: string) => t[0].toLowerCase() + t.slice(1)
const allStars = (records: Partial<Record<DropDifficulty, DropRecord>>) => MODE_ORDER.reduce((sum, id) => sum + starsFor(records[id], id), 0)
const starText = (n: number) => '★'.repeat(n) + '☆'.repeat(3 - n)
const TABLES = ['drop-tranquila', 'drop-normal', 'drop-lleno', 'drop-azotea', 'drop-parking'] as const
const boardOf = (mode: DropDifficulty) => TABLES.find(t => t === `drop-${mode}`)
const recordLabel = (r: DropRecord | undefined, mode: DropDifficulty) => !r ? 'Sin jugar' : r.won ? `${starText(starsFor(r, mode))} · ${r.lives} de aforo${r.after ? ` · AFTER ${r.after}` : ''}` : `Hasta oleada ${r.wave}`
const ENEMY_SIZE: Record<EnemyType, number> = { waterparty: 15, guysong: 14, tentacion: 19, hippies: 12, multipasao: 16, patinetero: 15, becario: 17, globero: 15, influencer: 15, segurata: 25, vecino: 24, promotor: 24 }
/** Waddle period per type in ms: Guy Song hurries, Tentación struts, the bouncer plods. Computed per frame (no CSS animation per sprite). */
const WADDLE: Record<EnemyType, number> = { waterparty: 520, guysong: 300, tentacion: 800, hippies: 480, multipasao: 700, patinetero: 0, becario: 640, globero: 560, influencer: 620, segurata: 1100, vecino: 900, promotor: 800 }
const SPEEDS = [1, 2, 3] as const

type Floater = { id: number; x: number; y: number; text: string; kind: 'cash' | 'leak'; born: number }
/** A knocked-down gatecrasher: squash, flash and confetti where it fell (art review P1). */
type Pop = { id: number; x: number; y: number; type: EnemyType; born: number }
const CONFETTI = ['#ff6fa8', '#d9ff6b', '#2fd3e0', '#ffb627', '#ff6fa8', '#2fd3e0']

/** DROP DEFENSE: la culpa es de Mike. Tap a pad to build; tap a defense to see it, upgrade it or sell it. */
export default function DropDefense({ onBack }: { onBack: () => void }) {
  const [mode, setModeState] = useState<Choice>(readMode)
  const setMode = (id: string) => { const next: Choice = id === 'hoy' ? 'hoy' : MODE_ORDER.find(m => m === id) ?? 'normal'; setModeState(next); try { localStorage.setItem(LAST_MODE, next) } catch { /* Optional preference. */ } }
  const modeRef = useRef(mode); modeRef.current = mode
  const [records, setRecords] = useState(readRecords)
  const [newRecord, setNewRecord] = useState(false)
  const [game, setGame] = useState<DropState>(() => readSaved() ?? freshNight(readMode()))
  const state = useRef(game)
  const [selected, setSelected] = useState<DefenseType>('altavoz')
  // Empty pad under consideration: the first tap shows the reach there, the second one builds.
  const [plan, setPlan] = useState<number | null>(null)
  const total = allStars(records), have = (t: DefenseType) => game.dare ? !banned(game, t) : game.day ? !banned(game, t) : unlocked(t, total)
  const [medals, setMedals] = useState(readMedals), [won, setWon] = useState<{ type: DefenseType; medal: Medal }[]>([]), gold = useMemo(() => goldOf(medals), [medals])
  // A friend's mark that came in the link: it waits in the menu, and leaves the address so a reload does not bring it back.
  const [rival, setRival] = useState(dareFromAddress), [sent, setSent] = useState('')
  useEffect(() => { if (rival) forgetChallenge() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const [opened, setOpened] = useState<DefenseType[]>([]), [newRooms, setNewRooms] = useState<DropDifficulty[]>([])
  // Fast-forward like Bloons/Kingdom Rush. Only the clock runs faster; the engine steps stay at 50 ms.
  const [speedIndex, setSpeedIndex] = useState(0)
  const cycleSpeed = () => setSpeedIndex(i => (i + 1) % SPEEDS.length)
  const speed = useRef(1)
  speed.current = SPEEDS[speedIndex]
  const [look, setLookState] = useState<Look>(readLook), [failed3d, setFailed3d] = useState(false)
  const is3d = look === '3d' && !failed3d, shown: Look = is3d ? '3d' : 'retro', board = useRef<Board3DHandle>(null), flat = useRef(!is3d); flat.current = !is3d
  const setLook = (next: Look) => { setLookState(next); setFailed3d(false); try { localStorage.setItem(LOOK, next) } catch { /* Optional preference. */ } }
  const hudKey = useRef('')
  // Time already gone by that does not fill a whole step yet, and what the board needs to draw in between.
  const owed = useRef(0), pace = useRef<Pace>({ before: new Map(), share: 1 })
  const [muted, setMutedState] = useState(readMuted), [audio] = useState(() => createDropAudio())
  const setMuted = (v: boolean) => { try { localStorage.setItem(DROP_MUTE_KEY, String(v)) } catch { /* The button still shows the tap. */ } setMutedState(v); audio.mute(v) }
  const [reduced] = useState(() => typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches))
  // Tower sheet: tapping a built defense opens it and freezes the night while you decide.
  const [sheetPad, setSheetPad] = useState<number | null>(null)
  const sheetOpen = useRef(false); sheetOpen.current = sheetPad !== null
  const [floaters, setFloaters] = useState<Floater[]>([])
  const [pops, setPops] = useState<Pop[]>([])
  const [banner, setBanner] = useState<{ text: string; until: number } | null>(null)
  const [leakFlash, setLeakFlash] = useState(0)
  const [justBuilt, setJustBuilt] = useState<{ pad: number; at: number } | null>(null)
  const floaterId = useRef(0)
  const lastCommit = useRef(0)
  // Short notes ("Faltan…", "…montado.") fade back to the wave counter after a few seconds.
  const messageAt = useRef({ text: '', at: 0 })

  /** Juice: turn engine events into floaters, flashes, banners, sound and vibration. */
  const react = (events: DropEvent[]) => {
    if (!events.length) return
    const now = performance.now(), born: Floater[] = [], fell: Pop[] = [], cash: { x: number; y: number; amount: number }[] = []
    for (const e of events) {
      board.current?.event(e, state.current); audio.event(e)
      if (e.kind === 'kill') { if (flat.current && fell.length < 8) fell.push({ id: floaterId.current++, x: e.x, y: e.y, type: e.type, born: now }); const beside = cash.find(c => Math.hypot(c.x - e.x, c.y - e.y) < 90); if (beside) beside.amount += e.amount; else cash.push({ x: e.x, y: e.y - 30, amount: e.amount }) }
      else if (e.kind === 'leak') { setLeakFlash(now); pulse('confirm'); born.push({ id: floaterId.current++, x: mapOf(state.current).vip.x, y: mapOf(state.current).vip.y - 30, text: `−${e.bite ?? 1} AFORO`, kind: 'leak', born: now }) }
      else if (e.kind === 'boss') { setBanner({ text: `¡${bossName(state.current)}!`, until: now + 1800 }); pulse('confirm') }
      else if (e.kind === 'act') pulse('tap')
      else if (e.kind === 'wave') { const moment = momentOf(e.wave); setBanner({ text: e.wave === WAVES ? 'ÚLTIMA OLEADA' : moment ? MOMENTS[moment].name : `OLEADA ${e.wave}`, until: now + (moment ? 1900 : 1300) }) }
      else if (e.kind === 'clear') { setBanner({ text: `¡SUPERADA! +${e.bonus}`, until: now + 1300 }) }
      else if (e.kind === 'lost') { pulse('confirm') }
    }
    // People who fall together pay in one number, not in a pile of them.
    for (const c of cash.slice(0, 4)) born.push({ id: floaterId.current++, x: c.x, y: c.y, text: `+${c.amount}`, kind: 'cash', born: now })
    if (born.length) setFloaters(list => [...list.filter(f => now - f.born < 900), ...born])
    if (fell.length) setPops(list => [...list.filter(f => now - f.born < 600), ...fell])
  }
  const commit = (next: DropState, force = true) => {
    if (next === state.current) return
    state.current = next
    if (next.events?.length) react(next.events)
    const now = performance.now()
    // During the build countdown nothing moves: four renders a second are enough.
    if (!force && next.phase === 'build' && !next.events?.length && now - lastCommit.current < 250) return
    // The 3D board reads the live state by itself: React only renders when something on the bars changes.
    if (!flat.current) { const key = hudOf(next); if (!force && key === hudKey.current) return; hudKey.current = key }
    lastCommit.current = now
    // Keep the night across a reload: saved at each phase change, cleared when it ends.
    if (next.phase !== prevPhase.current) { prevPhase.current = next.phase; writeSaved(next.phase === 'ready' || next.phase === 'lost' ? null : next) }
    setGame(next)
  }
  const prevPhase = useRef(game.phase)
  const running = game.phase === 'build' || game.phase === 'wave'
  // The sound starts inside the tap, the only place where a phone lets it, and rests whenever the night does.
  useEffect(() => { audio.mute(readMuted()); return () => audio.close() }, [audio])
  useEffect(() => {
    if (running) { audio.start(); return }
    if (game.phase === 'paused') audio.hush(); else if (game.phase === 'ready') audio.stop()
    else { const id = window.setTimeout(() => audio.stop(), 16_000); return () => window.clearTimeout(id) }
  }, [audio, running, game.phase])
  const bossIn = game.enemies.some(e => ENEMIES[e.type].boss), tense = game.lives <= Math.ceil(DIFFICULTIES[game.difficulty].lives / 3)
  useEffect(() => { audio.mood({ night: game.difficulty, on: game.phase === 'wave' || game.phase === 'paused' && game.resumePhase === 'wave', wave: game.wave, boss: bossIn, tense }) }, [audio, game.difficulty, game.phase, game.resumePhase, game.wave, bossIn, tense])
  const play = () => { audio.start(); setSent(''); if (state.current.phase !== 'paused') { setNewRecord(false); setOpened([]); setNewRooms([]); setWon([]) } commit(startDrop(state.current, state.current.difficulty)); requestArcadeFullscreen() }
  const takeDare = (d: DropDare) => { setRival(null); setSent(''); setNewRecord(false); setPlan(null); setOpened([]); setNewRooms([]); setWon([]); audio.start(); const fresh: DropState = { ...createDrop(d.room, dayOf(d)), dare: d }; if (banned(fresh, selected)) setSelected('luz'); commit(startDrop(fresh)); requestArcadeFullscreen() }
  const send = async () => { const mark = markOf(state.current); if (!mark) return; const how = await shareChallenge(`DROP DEFENSE, ${sayNight(mark)}: ${sayMark(mark)}. A ver si me pasas.`, dareLink(mark, window.location.origin)); setSent(how === 'copied' ? 'Enlace copiado. Pégaselo a quien quieras.' : how === 'failed' ? 'No se ha podido compartir.' : '') }
  const start = (pick: Choice = mode) => { setSent(''); setNewRecord(false); setPlan(null); setOpened([]); setNewRooms([]); setWon([]); audio.start(); const fresh = freshNight(pick); if (banned(fresh, selected) || !fresh.day && !unlocked(selected, total)) setSelected(banned(fresh, 'altavoz') ? 'luz' : 'altavoz'); commit(startDrop(fresh)); requestArcadeFullscreen() }
  const goAfter = () => { audio.start(); commit(startAfter(state.current)); requestArcadeFullscreen() }
  /** The next room up the ladder that is already open. */
  const next = game.day || game.dare ? undefined : MODE_ORDER.slice(MODE_ORDER.indexOf(game.difficulty) + 1).find(m => roomOpen(m, total))
  const nextNight = () => { if (!next) return; setMode(next); start(next) }
  /** Leaving an AFTER HOURS night ends it with its mark: the results come first, the menu after. */
  const toMenu = () => { setSheetPad(null); const ended = leaveAfter(state.current); if (ended !== state.current) { setPlan(null); commit(ended); return } setPlan(null); setFloaters([]); setPops([]); writeSaved(null); commit(freshNight(modeRef.current)) }
  useBackStep(game.phase !== 'ready', () => { if (sheetPad !== null) setSheetPad(null); else if (running) pause(); else toMenu() })
  // Save the night once it ends; only a strictly better night counts as a new record.
  useEffect(() => {
    if (game.phase !== 'won' && game.phase !== 'lost') return
    if (game.phase === 'won') { const fresh = saveMedals(game); if (fresh.length) { setWon(fresh); setMedals(readMedals()) } }
    if (game.dare && !game.day?.key) { setNewRecord(false); return }
    if (game.day) { setNewRecord(saveDay(game.day.key, { won: game.phase === 'won', lives: game.lives, wave: game.wave })); return }
    if (game.after) {
      const survived = clearedWaves(game); if (survived <= WAVES) { setNewRecord(false); return }
      setRecords(old => {
        const mine = old[game.difficulty]; if (!mine || (mine.after ?? 0) >= survived) { setNewRecord(false); return old }
        setNewRecord(true); const next = { ...old, [game.difficulty]: { ...mine, after: survived } }; try { localStorage.setItem(RECORDS, JSON.stringify(next)) } catch { /* Optional record. */ } return next
      }); return
    }
    const result: DropRecord = { won: game.phase === 'won', lives: game.lives, wave: game.wave, stars: starsOf(game) }
    if (better(result, records[game.difficulty])) { const after = allStars({ ...records, [game.difficulty]: result }); setOpened(TYPES.filter(t => !have(t) && unlocked(t, after))); setNewRooms(MODE_ORDER.filter(m => !roomOpen(m, total) && roomOpen(m, after))) }
    setRecords(old => {
      if (!better(result, old[game.difficulty])) { setNewRecord(false); return old }
      setNewRecord(true)
      const next = { ...old, [game.difficulty]: { ...result, ...(old[game.difficulty]?.after ? { after: old[game.difficulty]!.after } : {}) } }; try { localStorage.setItem(RECORDS, JSON.stringify(next)) } catch { /* Optional record. */ } return next
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.phase, game.difficulty, game.lives, game.wave, game.after])
  const pause = () => commit(pauseDrop(state.current))

  useEffect(() => {
    if (!running) return
    let frame = 0, last = performance.now()
    const tick = (now: number) => {
      const gone = Math.min(500, now - last) * speed.current; let next = state.current; last = now
      const events: DropEvent[] = []
      // The tower sheet freezes the night: deciding an upgrade never costs aforo.
      if (!sheetOpen.current) {
        owed.current += gone
        while (owed.current >= STEP && (next.phase === 'build' || next.phase === 'wave')) {
          owed.current -= STEP
          if (owed.current < STEP) pace.current.before = new Map(next.enemies.map(e => [e.id, e.distance]))
          next = stepDrop(next, STEP); for (const d of next.defenses) if (d.shotAt === next.elapsed) audio.shot(d.type, d.level, mapOf(next).pads[d.pad].x / BOARD.w * 2 - 1); if (next.events?.length) events.push(...next.events)
        }
        pace.current.beats = audio.beats(); pace.current.share = Math.min(1, owed.current / STEP)
      }
      if (next !== state.current) commit({ ...next, events }, false)
      if (state.current.phase === 'build' || state.current.phase === 'wave') frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running])
  useEffect(() => {
    const hidden = () => { if (document.hidden) commit(pauseDrop(state.current)) }
    const blur = () => commit(pauseDrop(state.current))
    const leave = () => { const s = state.current; if (s.phase !== 'ready' && s.phase !== 'lost') writeSaved(s) }
    const key = (e: KeyboardEvent) => {
      const s = state.current
      if (s.phase === 'ready') return
      if (e.key === 'Escape') { if (sheetOpen.current) setSheetPad(null); else if (s.phase === 'build' || s.phase === 'wave') commit(pauseDrop(s)); else if (s.phase === 'paused') commit(startDrop(s)); else toMenu(); return }
      const i = ['1', '2', '3', '4', '5'].indexOf(e.key); if (i >= 0 && (s.day ? !banned(s, TYPES[i]) : unlocked(TYPES[i], allStars(readRecords())))) setSelected(TYPES[i])
      if (e.key.toLowerCase() === 'm') commit(useMike(state.current))
      if (e.key.toLowerCase() === 'n') commit(callWave(state.current))
      if (e.key.toLowerCase() === 'f') cycleSpeed()
      // Space belongs to whatever the keyboard is on; anywhere else it pauses. It never starts another night.
      if (e.code === 'Space' && !(e.target instanceof Element && e.target.matches('button:focus-visible,[role=button]:focus-visible'))) { e.preventDefault(); if (s.phase !== 'won' && s.phase !== 'lost') commit(s.phase === 'paused' ? startDrop(s) : pauseDrop(s)) }
    }
    document.addEventListener('visibilitychange', hidden); window.addEventListener('blur', blur); window.addEventListener('keydown', key); window.addEventListener('pagehide', leave)
    return () => { document.removeEventListener('visibilitychange', hidden); window.removeEventListener('blur', blur); window.removeEventListener('keydown', key); window.removeEventListener('pagehide', leave) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  // Expire floaters and banners.
  useEffect(() => {
    if (!floaters.length && !banner) return
    const id = window.setTimeout(() => { const now = performance.now(); setFloaters(list => list.filter(f => now - f.born < 900)); setBanner(b => b && b.until > now ? b : null) }, 300)
    return () => window.clearTimeout(id)
  }, [floaters, banner])

  const tap = (pad: number) => {
    const built = state.current.defenses.find(d => d.pad === pad)
    if (built) { setPlan(null); setSheetPad(pad); return }
    if (pad < 0 || plan !== pad) { setPlan(pad < 0 ? null : pad); if (pad >= 0) { pulse('tap'); audio.touch('plan') } return }
    const next = buildDefense(state.current, pad, selected)
    if (next.defenses.length > state.current.defenses.length) {
      audio.touch('build'); pulse('tap'); setPlan(null); setJustBuilt({ pad, at: performance.now() })
      try { localStorage.setItem(TUTORIAL, 'done') } catch { /* Optional. */ }
    }
    else audio.touch('no')
    commit(next)
  }
  const tapIfRunning = (pad: number) => { if (state.current.phase === 'build' || state.current.phase === 'wave') tap(pad) }
  /** Taps that miss a pad by a little (on a sprite, an enemy or the floor) go to the nearest pad within reach. */
  const boardTap = (e: ReactMouseEvent<SVGSVGElement>) => {
    if ((e.target as Element).closest?.('.drop-pad')) return
    const svg = e.currentTarget, m = svg.getScreenCTM(); if (!m) return
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
    const pads = mapOf(state.current).pads
    let best = -1, bestD = 64
    pads.forEach((p, i) => { const d = Math.hypot(p.x - pt.x, p.y - (pt.y + 20)); if (d < bestD) { bestD = d; best = i } })
    tapIfRunning(best)
  }
  const sheetTower = sheetPad === null ? undefined : game.defenses.find(d => d.pad === sheetPad)
  const upgrade = (branch: DefenseBranch) => { if (sheetPad !== null) { const next = upgradeDefense(state.current, sheetPad, branch); if (next !== state.current) { audio.touch(next.defenses.find(d => d.pad === sheetPad)?.level === MAX_LEVEL ? 'star' : 'upgrade'); pulse('tap') } commit(next) } setSheetPad(null) }
  const sell = () => { if (sheetPad !== null) { audio.touch('sell'); commit(sellDefense(state.current, sheetPad)) } setSheetPad(null) }
  const aim = (to: DefenseAim) => { if (sheetPad !== null) { pulse('tap'); commit(aimDefense(state.current, sheetPad, to)) } }
  const mikeOn = game.mikeUntil > game.elapsed
  const over = game.phase === 'won' || game.phase === 'lost'
  const level = DIFFICULTIES[game.difficulty], map = mapOf(game), need = mikeNeed(game.mikeLevel)
  const mine = over ? markOf(game) : null, dare = game.dare, gap = mine && dare ? compareMarks(mine, dare) : 0, chasing = dare?.kind === 'after' && game.phase === 'won'
  const firstTower = game.phase === 'build' && game.wave === 0 && !game.defenses.length

  if (game.phase === 'ready') {
    const today = nightOfDay(), days = readDays(), done = days[today.key], streak = streakOf(days, today.key), rule = DAY_RULES[today.rule], room = mode === 'hoy' ? today.room : mode
    const modes: LobbyMode[] = [
      { id: 'hoy', name: 'NOCHE DEL DÍA', note: rule.name, image: '/arcade/modos/drop-hoy.webp', today: true, stat: done ? done.won ? `Salvada · ${done.lives} de aforo` : `Hasta oleada ${done.wave}` : 'Sin jugar' },
      ...MODE_ORDER.map(id => ({ id, name: DIFFICULTIES[id].name, note: HOW_HARD[id], image: `/arcade/modos/drop-${id}.webp`, stat: recordLabel(records[id], id), locked: roomOpen(id, total) ? undefined : `Se abre con ${ROOM_STARS[id]} ★` })),
    ]
    const d = createDrop(room, mode === 'hoy' ? today : undefined), stars = total, all = TYPES.reduce((n, t) => n + (medals[t]?.length ?? 0), 0)
    return <ArcadeLobby title="DROP DEFENSE" art={`${ART}${is3d ? '3d/' : ''}cover.webp`} accent="#ff6fa8" modesLabel="Noche de DROP DEFENSE" modes={modes} mode={mode} onMode={setMode}
      summary={mode === 'hoy' ? `${rule.name}: ${lower(rule.note)}` : `${MAPS[room].name} · ${WAVES} oleadas · aforo ${d.lives} · caja ${d.money}`}
      event={rival ? <div className="drop-dare" role="status"><p>Te pican en {sayNight(rival)}: <b>{sayMark(rival)}</b></p><button type="button" onClick={() => takeDare(rival)}>ACEPTAR EL PIQUE</button><button type="button" aria-label="Quitar el pique" onClick={() => setRival(null)}>✕</button></div> : stars > 0 || streak > 0 ? <p className="drop-lobby-chip">{stars > 0 && `★ ${stars}/${MODE_ORDER.length * 3} estrellas`}{stars > 0 && streak > 0 && ' · '}{streak > 0 && `racha de ${streak} ${streak === 1 ? 'día' : 'días'}`}</p> : undefined}
      onBack={onBack}
      ranking={{ boards: TABLES, start: mode === 'hoy' ? undefined : boardOf(mode) }}
      action={{ label: 'JUGAR AHORA', hint: mode === 'hoy' ? 'Cambia cada día. Las cinco defensas, prestadas por hoy' : 'Clasifican las oleadas superadas en AFTER HOURS', onClick: () => start() }}
      settings={<div className="drop-lobby-settings">
        <LookPicker look={shown} onLook={setLook}/>
        <Volumes audio={audio} muted={muted} onMuted={setMuted}/>
        <p className="drop-lobby-note"><b>{MAPS[room].name}.</b> {MAPS[room].note}</p>
        {mode !== 'hoy' && <p className="drop-lobby-note">Tu récord en esta noche: <b>{recordLabel(records[mode], mode).toLowerCase()}</b>. Estrellas: salvar la noche, guardar tres cuartos del aforo y el reto de la noche: <b>{lower(CHALLENGES[mode].label)}</b>.</p>}
        <p className="drop-lobby-note"><b>MEDALLAS {all}/{TYPES.length * 3}.</b> Tres por defensa. Con las tres, esa defensa luce el pie de oro.</p>
        <ul className="drop-legend drop-legend-traits" aria-label="Defensas y medallas">{TYPES.map(t => { const open = unlocked(t, total); return <li key={t} className={open ? undefined : 'is-locked'}><img src={towerArt(t, 1, undefined, shown)} alt="" width="36" height="36"/><span><b>{DEFENSES[t].name}{open ? '' : ` · se abre con ${UNLOCKS[t]} ★`}</b>{([1, 2, 3] as Medal[]).map(m => { const got = medals[t]?.includes(m); return <span key={m} className={`drop-medal is-${m}${got ? ' is-won' : ''}`}><i aria-hidden="true"/><span className="drop-sr">{got ? 'Conseguida' : 'Pendiente'}: </span>{MEDAL_NAME[m]}: {medalNote(m, FEATS[t].label)}</span> })}</span></li> })}</ul>
        <ul className="drop-legend drop-legend-traits" aria-label="Colados">{(Object.keys(ENEMIES) as EnemyType[]).map(t => <li key={t}><img src={enemyArt(t, shown)} alt="" width="36" height="36"/><span><b>{ENEMIES[t].name}</b>{ENEMIES[t].trait}</span></li>)}</ul>
      </div>}
      help={<><h2>EL AFORO ES SAGRADO.</h2>
        <p>Los colados entran por la <b>PUERTA</b> y van a por la <b>ZONA VIP</b>. Cada uno que llega te quita uno de aforo. Si llega a cero, se acabó la noche.</p>
        <p>Elige abajo una defensa y toca una placa <b>✚</b>: verás hasta dónde llega. Tócala <b>otra vez</b> para montarla. La noche no empieza hasta que montas la primera.</p>
        <p>Toca una defensa montada para ver su alcance y sus números, mejorarla o venderla por el 70 % de lo invertido. Mientras la miras, la noche se para. Al cañón y al láser les puedes decir <b>a quién apuntan</b>: al primero, al último, al más duro o al más cercano.</p>
        <p><b>CAÑÓN BAFLE:</b> mucho daño a uno; lo mejor contra Tentación y el Segurata, pero el afro de los hippies lo amortigua. <b>MORTERO BOMBO:</b> cada golpe es una onda que daña a todos en su radio, aunque las lentejuelas se ríen de él. <b>AMPLI ALAMBRADA:</b> no daña, pero frena a todo el que pasa, menos al patinetero. Con estrellas se abren dos más: el <b>LÁSER DE PISTA</b> ({UNLOCKS.laser} ★), que atraviesa a los que pille en línea y tampoco se arruga con el Segurata, y la <b>TAQUILLA</b> ({UNLOCKS.taquilla} ★), que saca más caja de los que caen a su lado.</p>
        <p><b>Mezcla el cartel:</b> con tres tipos de defensa distintos en pista todas pegan un {Math.round(TUNE.variety * 100)} % más, y otro tanto por cada tipo de más. El mortero pega más fuerte a los que frena un ampli, y el láser a los que pasan junto a una taquilla, que además cobra en cada oleada superada.</p>
        <p>Tres oleadas tienen lo suyo: en la 7, <b>HORA PUNTA</b>, abren corriendo; en la 8, <b>APAGÓN</b>, cañones y láseres llegan menos lejos; en la 9 vienen <b>SEGURATAS EN PRÁCTICAS</b>.</p>
        <p>En la última oleada llega el jefe de la sala. <b>EL SEGURATA</b> apaga con su walkie las defensas que tiene cerca; <b>EL VECINO DEL QUINTO</b>, en LA AZOTEA, llama a quejarse y calla un rato tu defensa más cara; <b>EL PROMOTOR</b>, en EL PARKING, va metiendo a gente de su lista. En AFTER HOURS se turnan.</p>
        <p>Cada día hay una <b>NOCHE DEL DÍA</b>: una sala y una regla de la casa, iguales para todos, con las cinco defensas prestadas. Se juega las veces que quieras y salvarla cada día suma racha. LA AZOTEA se abre con {ROOM_STARS.azotea} ★ y EL PARKING con {ROOM_STARS.parking} ★.</p>
        <p>En AFTER HOURS aparecen <b>EL DE LOS GLOBOS</b>, que pierde un globo por golpe antes de notar nada, y la <b>INFLUENCER EN DIRECTO</b>, que hace correr a los que tiene cerca.</p>
        <p>Cada colado que tumbas carga a <b>MIKE</b>. Suéltalo y los manda de vuelta hacia la puerta, aturdidos y tocados. Viene una vez por oleada como mucho, y cada vez que lo usas sube de nivel y necesita más carga.</p>
        <p>Llamar la oleada antes de tiempo paga en caja los segundos que te ahorras. Cuando ya han entrado todos, puedes llamar la siguiente encima y cobrar ya el bonus, pero vienen <b>con prisa</b>: más duros y más rápidos, y peor cada vez que lo repites sin vaciar la sala.</p>
        <p>Cada defensa sube hasta el <b>nivel 4, CABEZA DE CARTEL</b>: es caro, pide {TUNE.starCrew} defensas en pista y cambia una regla. Al salvar la noche puedes seguir con lo montado en <b>AFTER HOURS</b>, sin última oleada. Cuentan las oleadas que superas, no las que llamas, y puedes plantarte cuando quieras sin perder la marca.</p>
        <details><summary>TECLADO</summary><small>Del 1 al 5 eligen defensa · N llama la siguiente oleada · M suelta a Mike · F cambia la velocidad (×1, ×2, ×3) · Espacio pausa (o pulsa el botón en el que estés) · Esc pausa o cierra.</small></details></>}/>
  }

  const nextWave = game.after ? game.wave + 1 : Math.min(WAVES, game.wave + 1)
  const rush = canRush(game), hurry = Math.min(TUNE.heatMax, (game.heat ?? 0) + 1), dark = isDark(game)
  const summary = game.phase === 'build' || rush ? waveSummary(rush ? game.wave + 1 : nextWave, game.difficulty, game.day?.rule) : null
  const preview = summary?.counts ?? []
  const bonus = rush ? rushBonus(game) : earlyBonus(game)
  const boss = game.enemies.find(e => ENEMIES[e.type].boss), mikeDone = game.phase === 'wave' && game.mikeWave === game.wave
  const noMike = game.day?.rule === 'resaca'
  if (messageAt.current.text !== game.message) messageAt.current = { text: game.message, at: game.elapsed }
  const stale = game.phase === 'wave' && game.elapsed - messageAt.current.at > 3000 && /^Faltan|^El nivel 4|montado\.|vendido|QUEJA DEL VECINO|DEL PROMOTOR|nivel \d\.$/.test(game.message)
  const shownMessage = stale ? game.after ? `AFTER HOURS · OLEADA ${game.wave}` : `OLEADA ${game.wave} DE ${WAVES}` : game.message
  const leakers = (Object.entries(game.leaks ?? {}) as [EnemyType, number][]).sort((a, b) => b[1] * ENEMIES[b[0]].bite - a[1] * ENEMIES[a[0]].bite)
  const streakNow = over && game.day ? streakOf(readDays(), game.day.key) : 0
  const mvp = over ? mvpOf(game) : null, stars = starsOf(game), challenge = CHALLENGES[game.difficulty]
  const now = performance.now()
  const flashing = now - leakFlash < 500
  return <section className={`drop-game${is3d ? ' is-3d' : ''}${flashing ? ' is-leak' : ''}${mikeOn && reduced ? ' is-mike-calm' : ''}${dark ? ' is-dark' : ''}`} aria-label="DROP DEFENSE, la culpa es de Mike" data-phase={game.phase} data-wave={game.wave} data-money={game.money} data-lives={game.lives} data-map={map.floor} data-look={shown} data-enemies={game.enemies.length} data-after={game.after ?? false}>
    <header className="drop-top">
      <h2 className="drop-sr">DROP DEFENSE · {map.name} · {level.name}</h2>
      {!running && <button type="button" className="drop-icon" onClick={toMenu} aria-label="Volver al menú de DROP DEFENSE">←</button>}
      <div className="drop-hud" aria-label="Marcador">
        <span>{game.phase === 'build' ? 'VIENE' : 'OLEADA'}<b>{game.phase === 'build' ? nextWave : Math.max(1, game.wave)}<small>/{game.after ? '∞' : WAVES}</small></b></span>
        <span>CAJA<b><i className="drop-coin" aria-hidden="true"/>{game.money}</b></span>
        <span className={flashing ? 'is-hit' : undefined}>AFORO<b className={game.lives <= Math.ceil(level.lives / 3) ? 'is-low' : undefined}>{game.lives}<small>/{level.lives}</small></b></span>
      </div>
      <div className="drop-top-actions">
        <button type="button" className="drop-icon drop-sound" aria-pressed={!muted} aria-label={muted ? 'Activar sonido' : 'Silenciar'} onClick={() => setMuted(!muted)}>{muted ? '🔇' : '🔊'}</button>
        <button type="button" className="drop-icon drop-hold" disabled={!running && game.phase !== 'paused'} onClick={() => running ? pause() : play()} aria-label={game.phase === 'paused' ? 'Seguir' : 'Pausar'}>{game.phase === 'paused' ? '▶' : 'II'}</button>
      </div>
    </header>
    {is3d ? <Board3D ref={board} live={state} game={game} view={{ focus: sheetPad ?? (justBuilt && now - justBuilt.at < 1400 ? justBuilt.pad : null), hint: firstTower, canPay: game.money >= priceOf(game, selected), gold, plan: plan === null || !running ? null : { pad: plan, type: selected } }} selected={selected} running={running} reduced={reduced}
      floaters={floaters} banner={banner && !over ? banner.text : null} mikeOn={mikeOn && game.phase === 'wave'} onPad={tapIfRunning} pace={pace} onFail={lost => { setFailed3d(true); if (lost) pause() }}/> : <GameSurface ratio={BOARD.w / BOARD.h} className="drop-board-slot">
      {/* The floor is a CSS background: one decoded bitmap the compositor keeps, not an SVG image repainted every frame. */}
      <svg className="drop-board" viewBox={`0 0 ${BOARD.w} ${BOARD.h}`} style={{ backgroundImage: `url(${ART}${map.floor}.webp)` }} onClick={boardTap} role="group" aria-label={`${map.name}: ${game.defenses.length} defensas y ${game.enemies.length} colados en pista`}>
        {map.pads.map((p, i) => {
          const d = game.defenses.find(x => x.pad === i)
          const showRange = d && (sheetPad === i || (justBuilt?.pad === i && now - justBuilt.at < 1400))
          const silent = d && game.phase === 'wave' && jammed(game, d)
          return <g key={i} className={`drop-pad${d ? ' is-built' : ''}${plan === i ? ' is-plan' : ''}${firstTower ? ' is-hint' : ''}${silent ? ' is-jammed' : ''}`} transform={`translate(${p.x} ${p.y})`} role="button" tabIndex={running ? 0 : -1}
            aria-label={d ? `${towerName(d)} nivel ${d.level}: ver, mejorar o vender` : `Placa ${i + 1}: ${plan === i ? 'confirmar y montar' : 'ver el alcance de'} ${DEFENSES[selected].name} por ${priceOf(game, selected)}`}
            onClick={() => tap(i)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(i) } }}>
            <circle r="40" className="drop-pad-hit"/>
            {d && <circle r={reachOf(game, d, defenseStats(d).range)} className={`drop-range drop-range-${d.type}${showRange ? ' is-shown' : ''}`}/>}
            {!d && plan === i && <circle r={reachOf(game, { type: selected }, defenseStats({ type: selected, level: 1 }).range)} className={`drop-range drop-plan is-shown${game.money < priceOf(game, selected) ? ' is-short' : ''}`}/>}
            {!d ? <><circle r="24" className="drop-pad-ring"/><path d="M-8 0H8M0-8V8" className="drop-pad-plus"/></> : <DefenseArt type={d.type} level={d.level} branch={d.branch} firing={!reduced && game.elapsed - d.shotAt < 160}/>}
          </g>
        })}
        {game.defenses.filter(d => d.type === 'altavoz' && d.target !== null && game.elapsed - d.shotAt < 160).flatMap(d => (d.targets ?? [d.target!]).map(id => {
          const target = game.enemies.find(e => e.id === id); if (!target) return null
          const a = map.pads[d.pad], b = enemyPoint(game, target), t = Math.min(1, (game.elapsed - d.shotAt) / 120)
          const angle = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI, x = a.x + (b.x - a.x) * t, y = a.y - 20 + (b.y - a.y + 20) * t
          return <g key={`shot-${d.pad}-${id}`} className="drop-shot" aria-hidden="true">
            {t < 1 ? <g transform={`translate(${x} ${y}) rotate(${angle})`}>{[0, 9, 18].map(o => <path key={o} d={`M${-o} -${10 - o * .2} Q${6 - o} 0 ${-o} ${10 - o * .2}`}/>)}</g>
              : <circle cx={b.x} cy={b.y - 12} r="14" className="drop-hitring"/>}
          </g>
        }))}
        {game.defenses.filter(d => d.type === 'laser' && d.target !== null && game.elapsed - d.shotAt < 160).flatMap(d => (d.targets ?? []).map(id => {
          const target = game.enemies.find(e => e.id === id); if (!target) return null
          const a = map.pads[d.pad], b = enemyPoint(game, target), l = Math.hypot(b.x - a.x, b.y - a.y) || 1, far = defenseStats(d).beam
          return <line key={`ray-${d.pad}-${id}`} x1={a.x} y1={a.y - 20} x2={a.x + (b.x - a.x) / l * far} y2={a.y - 12 + (b.y - a.y) / l * far} className={`drop-ray is-${d.branch ?? 'base'}`} aria-hidden="true"/>
        }))}
        {game.defenses.filter(d => d.type === 'barrera' && !reduced && game.elapsed - d.shotAt < 140).map(d => {
          const a = map.pads[d.pad], r = defenseStats(d).range
          return <circle key={`zap-${d.pad}-${d.shotAt}`} cx={a.x} cy={a.y} r={r} className="drop-zap" aria-hidden="true"/>
        })}
        {game.defenses.filter(d => d.type === 'luz' && !reduced && game.elapsed - d.shotAt < 260).map(d => {
          const a = map.pads[d.pad], r = defenseStats(d).range
          return <g key={`wave-${d.pad}-${d.shotAt}`} className="drop-boom" transform={`translate(${a.x} ${a.y})`} style={{ ['--r' as string]: r }} aria-hidden="true">
            <circle r={r} className="drop-boom-ring"/><circle r={r * .6} className="drop-boom-ring is-inner"/>
            {[0, 60, 120, 180, 240, 300].map(k => <path key={k} d={`M0 ${-r * .35}V${-r * .75}`} transform={`rotate(${k + 30})`} className="drop-boom-spark"/>)}
          </g>
        })}
        {game.enemies.filter(e => ENEMIES[e.type].jam).map(e => { const p = enemyPoint(game, e); return <circle key={`jam-${e.id}`} cx={p.x} cy={p.y} r={ENEMIES[e.type].jam} className="drop-jam" aria-hidden="true"/> })}
        {/* Drawn back to front so nearer gatecrashers overlap the ones behind. */}
        {[...game.enemies].sort((a, b) => Number(ENEMIES[a.type].boss ?? 0) - Number(ENEMIES[b.type].boss ?? 0) || enemyPoint(game, a).y - enemyPoint(game, b).y).map(e => {
          const p = enemyPoint(game, e), big = ENEMY_SIZE[e.type], size = big * 7.3, top = big * 0.85 - size * 0.8, head = top + size * 0.1
          // A small fixed sideways step per gatecrasher so a queue reads as a crowd, not one blob.
          const jx = ((e.id * 37) % 15) - 7, jy = ((e.id * 53) % 11) - 5
          const stunned = e.stunUntil > game.elapsed, period = WADDLE[e.type] * (e.slowUntil > game.elapsed ? 2 : 1)
          const phase = period && !stunned && !reduced ? Math.sin((game.elapsed + e.id * 90) / period * Math.PI) : 0
          const walk = stunned ? 'rotate(-10) scale(1.04 .92)' : `rotate(${(phase * 7).toFixed(1)}) translate(0 ${(-Math.abs(phase) * size * .05).toFixed(1)})`
          return <g key={e.id} transform={`translate(${p.x + jx} ${p.y + jy})`} className={`drop-enemy drop-enemy-${e.type}${stunned ? ' is-stunned' : ''}${e.slowUntil > game.elapsed ? ' is-slowed' : ''}`}>
            <ellipse cy={big * .8} rx={big} ry={big * .35} fill="#0009"/>
            {stunned && <ellipse cy={big * .8} rx={big * 1.25} ry={big * .5} className="drop-stun"/>}
            {e.slowUntil > game.elapsed && <ellipse cy={big * .8} rx={big * 1.15} ry={big * .45} className="drop-wire"/>}
            <g transform={`translate(0 ${big * .8}) ${walk} translate(0 ${-big * .8})`}><image href={enemyArt(e.type, 'retro')} x={-size / 2} y={top} width={size} height={size} opacity={stunned ? .75 : undefined}/></g>
            {e.hp < e.maxHp && !(e.cheap && e.hp > e.maxHp * .5) && <g className="drop-hp"><rect x={-big - 1} y={head - 4} width={big * 2 + 2} height="7" rx="3.5" fill="#0d0912"/><rect x={-big} y={head - 3} width={big * 2 * Math.max(0, e.hp / e.maxHp)} height="5" rx="2.5" fill={e.hp / e.maxHp > .5 ? '#d9ff6b' : e.hp / e.maxHp > .25 ? '#ffb627' : '#ff3b5c'}/></g>}
          </g>
        })}
        {boss && <g className="drop-bossbar" transform={`translate(${BOARD.w / 2 - 170} 14)`} aria-label={`${ENEMIES[boss.type].name}: ${Math.ceil(boss.hp)} de ${Math.ceil(boss.maxHp)}`} role="img">
          <rect width="340" height="26" rx="13" className="drop-bossbar-bg"/><rect x="3" y="3" width={334 * Math.max(0, boss.hp / boss.maxHp)} height="20" rx="10" className="drop-bossbar-fill"/>
          <text x="170" y="19" textAnchor="middle">{ENEMIES[boss.type].name}</text>
        </g>}
        {/* Signs go above the crowd so the doors and the VIP area stay readable. */}
        {map.doors.map((d, i) => <g key={i} className="drop-door" transform={`translate(${d.x} ${d.y})`} aria-hidden="true"><text textAnchor="middle" className="drop-sign">{map.doors.length > 1 ? `PUERTA ${i + 1}` : 'PUERTA'}</text><path d="M-8 10 L0 22 L8 10" className="drop-door-arrow"/></g>)}
        <text x={map.vip.x} y={map.vip.y} textAnchor="middle" className="drop-sign drop-sign-vip" aria-hidden="true">ZONA VIP</text>
        {pops.map(f => { const big = ENEMY_SIZE[f.type], size = big * 7.3; return <g key={f.id} transform={`translate(${f.x} ${f.y})`} className="drop-pop" aria-hidden="true">
          <g className="drop-pop-body"><image href={enemyArt(f.type, 'retro')} x={-size / 2} y={big * .85 - size * .8} width={size} height={size}/></g>
          {!reduced && <g transform={`translate(0 ${-big * 1.6})`}>{CONFETTI.map((c, k) => <rect key={k} x="-3" y="-4" width="6" height="9" rx="1.5" fill={c} className="drop-confetti" style={{ ['--a' as string]: `${k * 60 + 15}deg` }}/>)}</g>}
        </g> })}
        {floaters.map(f => <text key={f.id} x={f.x} y={f.y} textAnchor="middle" className={`drop-floater drop-floater-${f.kind}`} aria-hidden="true">{f.text}</text>)}
        {mikeOn && <g className="drop-mike-fx" pointerEvents="none" aria-hidden="true"><rect width={BOARD.w} height={BOARD.h} fill="#2fd3e0" opacity=".12"/><image href={`${ART}mike.webp`} x={BOARD.w / 2 - 190} y={BOARD.h - 420} width="380" height="380" className="drop-mike-art"/><text x={BOARD.w / 2} y="120" textAnchor="middle" className="drop-mike-text">¡MIKE LO PARA TODO!</text></g>}
        {banner && <text x={BOARD.w / 2} y={BOARD.h / 2} textAnchor="middle" className="drop-banner" aria-hidden="true">{banner.text}</text>}
      </svg>
    </GameSurface>}
    <div className="drop-ticker">
      {is3d && boss && <div className="drop-boss3d" role="img" aria-label={`${ENEMIES[boss.type].name}: ${Math.ceil(boss.hp)} de ${Math.ceil(boss.maxHp)}`}><i style={{ transform: `scaleX(${Math.max(0, boss.hp / boss.maxHp)})` }}/><b>{ENEMIES[boss.type].name}<small>{Math.ceil(Math.max(0, boss.hp / boss.maxHp) * 100)} %</small></b></div>}
      <p className="drop-message">
        <span role="status">{plan !== null && running ? game.money < priceOf(game, selected) ? `${DEFENSES[selected].name}: faltan ${priceOf(game, selected) - game.money} de caja.` : `Hasta aquí llega. Toca otra vez para montar.` : firstTower ? game.dare ? `PIQUE: supera ${sayMark(game.dare)}.` : game.day ? `${DAY_RULES[game.day.rule].name}: ${lower(DAY_RULES[game.day.rule].note)}` : 'Toca una placa ✚ para ver hasta dónde llega.' : shownMessage}</span>
        {game.phase === 'build' && !firstTower && plan === null && <span className="drop-countdown" aria-hidden="true"> · {Math.ceil((game.buildEndsAt - game.elapsed) / 1000)} s</span>}
      </p>
      {preview.length > 0 && <div className="drop-preview" aria-label={`Próxima oleada: ${preview.map(([t, n]) => `${n} ${ENEMIES[t].name}`).join(', ')}${summary?.stampede ? ', y cierra una estampida de hippies' : ''}${summary?.moment ? `. ${MOMENTS[summary.moment].name}: ${MOMENTS[summary.moment].note}` : ''}`}>
        <small>LLEGAN</small>{preview.map(([t, n]) => <span key={t} className={ENEMIES[t].boss ? 'is-boss' : undefined}><img src={enemyArt(t, shown)} alt="" width="26" height="26"/><b>{ENEMIES[t].boss ? 'JEFE' : n}</b></span>)}
        {summary?.moment ? <em className="is-moment">{MOMENTS[summary.moment].name}</em> : summary?.stampede && <em>ESTAMPIDA</em>}
      </div>}
    </div>
    <div className="drop-controls">
      <div className="drop-picker" role="group" aria-label="Defensa a montar">{TYPES.map((t, i) => !have(t) ? <button key={t} type="button" className="is-locked" disabled aria-label={game.day ? `${DEFENSES[t].name}: hoy no hay` : `${DEFENSES[t].name}: se abre con ${UNLOCKS[t]} estrellas, tienes ${total}`}><img src={towerArt(t, 1, undefined, '3d')} alt="" width="44" height="44"/><span>{game.day ? 'HOY NO' : `${UNLOCKS[t]} ★`}</span></button> : <button key={t} type="button" aria-pressed={selected === t} className={game.money < priceOf(game, t) ? 'is-short' : undefined} onClick={() => setSelected(t)}>{is3d || !DEFENSE_ART[t] ? <img src={towerArt(t, 1, undefined, '3d')} alt="" width="44" height="44"/> : <svg viewBox="-50 -72 100 100" aria-hidden="true"><DefenseArt type={t} level={0} firing={false}/></svg>}<span>{DEFENSES[t].name}<small><i className="drop-coin" aria-hidden="true"/>{priceOf(game, t)}<kbd> · {i + 1}</kbd></small></span></button>)}</div>
      <div className="drop-actions">
        <button type="button" className="drop-fast" aria-pressed={speedIndex > 0} onClick={cycleSpeed} aria-label={`Velocidad ×${SPEEDS[speedIndex]}; tocar para ×${SPEEDS[(speedIndex + 1) % SPEEDS.length]}`}>×{SPEEDS[speedIndex]}</button>
        <button type="button" className={`drop-next${rush ? ' is-rush' : ''}`} disabled={!(game.phase === 'build' || rush) || firstTower} onClick={() => commit(callWave(state.current))} aria-label={rush ? `Llamar ya la siguiente oleada: más ${bonus} de caja, pero vienen un ${Math.round(hurry * TUNE.heatHp * 100)} % más duros y un ${Math.round(hurry * TUNE.heatSpeed * 100)} % más rápidos` : bonus ? `Siguiente oleada, más ${bonus} de caja` : 'Siguiente oleada'}>{rush ? 'LLAMAR YA' : 'SIGUIENTE OLEADA'}{bonus ? <b> +{bonus}</b> : null}{rush && <small>CON PRISA ×{hurry}</small>}</button>
        <button type="button" className="drop-mike" style={{ ['--full' as string]: `${mikeDone || noMike ? 0 : Math.min(100, game.mike / need * 100)}%` }} disabled={game.phase !== 'wave' || game.mike < need || mikeDone || noMike} onClick={() => commit(useMike(state.current))}>{noMike ? 'SIN MIKE HOY' : mikeDone ? 'MIKE YA VINO' : game.mike >= need ? `MIKE NV${game.mikeLevel} LISTO ⚡` : `MIKE NV${game.mikeLevel} · ${Math.floor(game.mike)}/${need}`}</button>
      </div>
    </div>
    {sheetTower && running && <TowerSheet tower={sheetTower} money={game.money} day={game.day} look={shown} locked={starLocked(game, sheetTower)} combo={comboOf(game, sheetTower)} key={sheetTower.pad} onUpgrade={upgrade} onAim={aim} onSell={sell} onClose={() => setSheetPad(null)}/>}
    {!running && <Overlay key={over ? 'over' : 'paused'}>
      <div className="drop-card">
        <span className="drop-kicker">{map.name} · {game.dare ? `PIQUE${game.day ? `: ${DAY_RULES[game.day.rule].name}` : ''}` : game.day ? `NOCHE DEL DÍA: ${DAY_RULES[game.day.rule].name}` : level.name} · {game.after ? game.retired ? 'AFTER HOURS · TE PLANTAS' : `AFTER HOURS · OLEADA ${game.wave}` : `OLEADA ${Math.max(1, game.wave)}/${WAVES}`}</span>
        <h1>{game.phase === 'won' ? 'NOCHE SALVADA.' : game.phase === 'lost' ? game.after ? `${clearedWaves(game)} OLEADAS SUPERADAS.` : 'AFORO DESBORDADO.' : 'EN PAUSA.'}</h1>
        {game.phase === 'won' && !game.day && !game.dare && <p className="drop-stars" aria-label={`${stars} estrellas de 3`}>{starText(stars)}</p>}
        <p>{over ? `${game.kills} ${game.kills === 1 ? 'colado frenado' : 'colados frenados'} · ${game.after ? dare ? 'AFTER HOURS' : `tu récord: ${Math.max(records[game.difficulty]?.after ?? 0, clearedWaves(game))} oleadas` : `aforo ${game.lives}/${level.lives}`}${newRecord ? game.after ? ' · ¡nuevo récord!' : ' · ¡nuevo récord en esta noche!' : ''}` : `Aforo ${game.lives}/${level.lives} · caja ${game.money}. La noche espera.`}</p>
        {over && dare && mine && <div className={`drop-versus${gap > 0 ? ' is-ahead' : ''}`} role="status"><b>{gap > 0 ? '¡PIQUE GANADO!' : chasing ? 'TE FALTA EL AFTER.' : gap === 0 ? 'EMPATE.' : 'TE GANA.'}</b><span>Tú: {sayMark(mine)}</span><span>Tu colega: {sayMark(dare)}</span><small>Su cartel: {sayBill(dare)}</small></div>}
        {over && game.day?.key && <p className="drop-streak">{streakNow > 0 ? <><b>{streakNow}</b> {streakNow === 1 ? 'noche del día salvada' : 'noches del día seguidas'}</> : 'Mañana hay otra sala y otra regla. Esta puedes repetirla hasta medianoche.'}</p>}
        {game.phase !== 'paused' && !game.after && !game.day && !game.dare && <ul className="drop-goals" aria-label="Estrellas de la noche">
          <li className={game.phase === 'won' ? 'is-done' : undefined}>Salvar la noche</li>
          <li className={game.phase === 'won' && game.lives >= level.lives * .75 ? 'is-done' : undefined}>Guardar tres cuartos del aforo</li>
          <li className={game.phase === 'won' && challenge.done(game) ? 'is-done' : undefined}>Reto: {lower(challenge.label)}</li>
        </ul>}
        {over && game.after && !dare && clearedWaves(game) > WAVES && boardOf(game.difficulty) && <ScoreRank board={boardOf(game.difficulty)!} score={clearedWaves(game)} boards={TABLES}/>}
        {opened.map(t => <p key={t} className="drop-mvp drop-opened"><img src={towerArt(t, 1, undefined, shown)} alt="" width="56" height="56"/><span><small>DEFENSA NUEVA</small><b>{DEFENSES[t].name}</b> {DEFENSES[t].note}</span></p>)}
        {over && newRooms.map(m => <p key={m} className="drop-mvp drop-opened"><img src={`/arcade/modos/drop-${m}.webp`} alt="" width="56" height="40"/><span><small>SALA NUEVA</small><b>{MAPS[m].name}</b> {MAPS[m].note}</span></p>)}
        {over && won.length > 0 && <ul className="drop-won" aria-label="Medallas nuevas">{([1, 2, 3] as Medal[]).filter(m => won.some(w => w.medal === m)).map(m => <li key={m} className={`drop-medal is-${m} is-won`}><i aria-hidden="true"/><b>{MEDAL_NAME[m]}</b> {won.filter(w => w.medal === m).map(w => SHORT[w.type]).join(', ')}</li>)}</ul>}
        {over && leakers.length > 0 && <p className="drop-leaks"><small>SE TE HAN COLADO</small><span>{leakers.map(([t, n]) => <i key={t}><img src={enemyArt(t, shown)} alt={ENEMIES[t].name} width="34" height="34"/><b>{n}</b></i>)}</span><em>{ENEMIES[leakers[0][0]].name}: {lower(ENEMIES[leakers[0][0]].trait)}</em></p>}
        {mvp && <p className="drop-mvp"><img src={towerArt(mvp.type, mvp.level, mvp.branch, shown)} alt="" width="56" height="56"/><span><small>MVP DE LA NOCHE</small><b>{towerName(mvp)}</b> {Math.round(mvp.dealt ?? 0).toLocaleString('es-ES')} de daño</span></p>}
        {dare && gap > 0 && <button type="button" className="drop-play" onClick={() => void send()}>SE LA DEVUELVO</button>}
        {game.phase === 'won' && next && <button type="button" className="drop-play" onClick={nextNight}>SIGUIENTE NOCHE: {DIFFICULTIES[next].name}</button>}
        {game.phase === 'won' && !game.day && (!dare || chasing) && <button type="button" className={next ? 'drop-after' : 'drop-play'} onClick={goAfter}>SEGUIR EN AFTER HOURS<small>Sin última oleada, con todo lo montado</small></button>}
        <button type="button" className={game.phase === 'won' && !game.day && (!dare || chasing) || dare && gap > 0 ? 'drop-again' : 'drop-play'} onClick={play}>{game.phase === 'paused' ? 'SEGUIR LA NOCHE' : dare ? 'REVANCHA' : game.phase === 'won' ? 'REPETIR ESTA NOCHE' : 'OTRA NOCHE'}</button>
        {game.phase === 'paused' && <><Volumes audio={audio} muted={muted} onMuted={setMuted}/><LookPicker look={shown} onLook={setLook}/></>}
        {mine && !dare && mine.kind !== 'lost' && <button type="button" className="drop-send" onClick={() => void send()}>PICAR A UN COLEGA</button>}
        {game.phase === 'paused' && rival && <small className="drop-note">Tienes un pique esperando en el menú.</small>}
        {sent && <small className="drop-note" role="status">{sent}</small>}
        <button type="button" className="drop-menu" onClick={toMenu}>{game.phase === 'paused' ? game.after ? 'PLANTARSE Y GUARDAR LA MARCA' : 'DEJAR LA NOCHE Y VOLVER AL MENÚ' : 'CAMBIAR DE NOCHE'}</button>
        {!game.after && <small className="drop-note">{over && game.dare ? 'Un pique no da DANZPOINTS ni estrellas.' : over && game.day ? 'La noche del día no da DANZPOINTS ni estrellas.' : over ? 'Las noches no dan DANZPOINTS. La clasificación es la de AFTER HOURS.' : 'La noche se guarda en este móvil aunque cierres la app.'}</small>}
      </div>
    </Overlay>}
  </section>
}

/** Everything the bars show, as one string: while it does not change there is nothing to render. */
const hudOf = (s: DropState) => { const boss = s.enemies.find(e => ENEMIES[e.type].boss); return [s.phase, s.wave, s.money, s.lives, Math.floor(s.mike), s.mikeLevel, s.mikeUntil > s.elapsed, s.message, s.defenses.map(d => `${d.pad}${d.type}${d.level}`).join(), Math.ceil((s.buildEndsAt - s.elapsed) / 1000), Math.floor(s.elapsed / 500), canRush(s), boss && Math.ceil(boss.hp / boss.maxHp * 60)].join('|') }

/** Pause and results: nothing behind it can be reached, and the keyboard goes back to the night when it closes. */
function Overlay({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  useOnlySurface(box, '.drop-play')
  useEffect(() => { const game = box.current?.closest('.drop-game'); return () => { requestAnimationFrame(() => { if (document.activeElement === document.body) game?.querySelector<HTMLElement>('.drop-hold')?.focus({ preventScroll: true, focusVisible: false } as FocusOptions) }) } }, [])
  return <div ref={box} className="drop-overlay" role="dialog" aria-modal="true" aria-label="Menú de DROP DEFENSE" onKeyDown={e => keepTabInside(e, box.current)}>{children}</div>
}

/** Music and effects apart. Moving either one also brings the sound back if it was off. */
function Volumes({ audio, muted, onMuted }: { audio: DropAudio; muted: boolean; onMuted: (v: boolean) => void }) {
  const [now, setNow] = useState(audio.levels)
  const change = (what: 'music' | 'effects', v: number) => { if (muted) onMuted(false); if (what === 'music') audio.setMusic(v); else audio.setEffects(v); setNow(audio.levels()) }
  return <div className="drop-volumes">{([['music', 'MÚSICA'], ['effects', 'EFECTOS']] as const).map(([what, name]) => <label key={what}><span>{name}</span>
    <input type="range" min="0" max="10" step="1" value={muted ? 0 : Math.round(now[what] * 10)} onChange={e => change(what, Number(e.target.value) / 10)} onPointerUp={() => audio.sample(what)} onKeyUp={() => audio.sample(what)}/></label>)}</div>
}

function LookPicker({ look, onLook }: { look: Look; onLook: (l: Look) => void }) {
  return <div className="drop-look" role="group" aria-label="Aspecto del juego">{([['3d', 'CLUB 3D'], ['retro', 'ARCADE RETRO']] as const).map(([id, name]) => <button key={id} type="button" aria-pressed={look === id} onClick={() => onLook(id)}>{name}</button>)}</div>
}

/** What a defense does now and after the next upgrade, in numbers. */
function statLines(d: Defense, next?: Defense) {
  const a = defenseStats(d), b = next ? defenseStats(next) : undefined
  const fmt = (v: number) => (Math.round(v * 10) / 10).toLocaleString('es-ES')
  const rows: [string, string, string | undefined][] = d.type === 'barrera'
    ? [['FRENO', `${Math.round((1 - a.slow) * 100)} %`, b && `${Math.round((1 - b.slow) * 100)} %`], ['ALCANCE', fmt(a.range), b && fmt(b.range)]]
    : d.type === 'taquilla' ? [['CAJA EXTRA', `+${Math.round(a.pay * 100)} %`, b && `+${Math.round(b.pay * 100)} %`], ['ALCANCE', fmt(a.range), b && fmt(b.range)]]
    : [['DAÑO', fmt(a.damage), b && fmt(b.damage)], ['ALCANCE', fmt(a.range), b && fmt(b.range)], ['GOLPES/S', fmt(1000 / a.cooldown), b && fmt(1000 / b.cooldown)]]
  if (a.shots > 1 || (b && b.shots > 1)) rows.push(['OBJETIVOS', String(a.shots), b && String(b.shots)])
  if (a.mark || b?.mark) rows.push(['MÁS DAÑO', `+${Math.round(a.mark * 100)} %`, b && `+${Math.round(b.mark * 100)} %`])
  if (a.gate || b?.gate) rows.push(['POR OLEADA', `+${a.gate}`, b && `+${b.gate}`])
  if (a.stun || (b && b.stun)) rows.push(['ATURDE', a.stun ? `${a.stun / 1000} s` : 'no', b && (b.stun ? `${b.stun / 1000} s` : 'no')])
  if (a.zap || (b && b.zap)) rows.push(['CALAMBRE/S', a.zap ? fmt(a.zap * 1000 / TUNE.zapEvery) : '0', b && (b.zap ? fmt(b.zap * 1000 / TUNE.zapEvery) : '0')])
  return rows
}

/** Whoever asks for the numbers once keeps seeing them on the next defense. */
let sheetDetails = false
function TowerSheet({ tower, money, day, look, locked, combo, onUpgrade, onAim, onSell, onClose }: { tower: Defense; money: number; day: DropState['day']; look: Look; locked: boolean; /** The pair it is making with a neighbour, in words. */ combo: string | null; onUpgrade: (b: DefenseBranch) => void; onAim: (a: DefenseAim) => void; onSell: () => void; onClose: () => void }) {
  const cost = upgradeCost(tower, day), maxed = tower.level >= MAX_LEVEL, star = tower.level === 3
  const branches: DefenseBranch[] = tower.branch ? [tower.branch] : ['a', 'b']
  const box = useRef<HTMLDivElement>(null), [top, setTop] = useState(false), [sure, setSure] = useState(0), [details, setDetails] = useState(sheetDetails)
  // It opens where it leaves the defense in sight: below if there is room, above if not.
  useLayoutEffect(() => {
    const sheet = box.current!, pad = sheet.closest('.drop-game')?.querySelectorAll<HTMLElement>('.drop-pad')[tower.pad], spot = pad?.querySelector('.drop-pad-hit')
    const place = () => { if (!spot) return; const p = spot.getBoundingClientRect(), h = sheet.offsetHeight + 14; setTop(Math.max(0, h - (p.top - 30)) < Math.max(0, p.bottom - (window.innerHeight - h))) }
    place(); const watch = new ResizeObserver(place); watch.observe(sheet); window.addEventListener('resize', place)
    sheet.focus({ preventScroll: true })
    return () => { watch.disconnect(); window.removeEventListener('resize', place); pad?.focus({ preventScroll: true, focusVisible: false } as FocusOptions) }
  }, [tower.pad])
  const aim = AIMS.findIndex(([id]) => id === (tower.aim ?? 'primero')), next = AIMS[(aim + 1) % AIMS.length]
  return <div ref={box} tabIndex={-1} onKeyDown={e => keepTabInside(e, box.current)} className={`drop-sheet${top ? ' is-top' : ''}${details ? ' is-detailed' : ''}`} role="dialog" aria-label={`${DEFENSES[tower.type].name} nivel ${tower.level}`}>
    <header><strong>{tower.branch ? towerName(tower) : DEFENSES[tower.type].name}</strong><span>NIVEL {tower.level}/{MAX_LEVEL}{tower.type === 'taquilla' ? ` · HA SACADO ${tower.earned ?? 0}` : ''}</span><button type="button" className="drop-sheet-close" aria-label="Cerrar" onClick={onClose}>✕</button></header>
    {combo && <p className="drop-combo">{combo}</p>}
    {maxed ? <dl className="drop-stats">{statLines(tower).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      : <div className="drop-sheet-branches">{branches.map(b => {
        const up = { ...tower, level: (tower.level + 1) as DefenseLevel, branch: b }, info = (star ? HEADLINERS : BRANCHES)[tower.type][b]
        return <button key={b} type="button" className={`drop-branch-${b}${star ? ' is-star' : ''}`} disabled={money < cost || locked} onClick={() => onUpgrade(b)}>
          <span className="drop-sheet-preview"><img className={DEFENSE_ART[tower.type] ? undefined : 'is-whole'} src={towerArt(tower.type, tower.level + 1, b, look)} alt="" width="160" height="160"/></span>
          {star && <i className="drop-star-tag">CABEZA DE CARTEL</i>}<b>{info.name}</b>
          <span className="drop-sheet-cost"><i className="drop-coin" aria-hidden="true"/>{cost}{locked ? ` · pide ${TUNE.starCrew} defensas` : money < cost ? ` · faltan ${cost - money}` : ''}</span>
          <small>{info.note}</small>
          {details && <span className="drop-stats">{statLines(tower, up).map(([k, v, w]) => <span key={k}><span>{k}</span><span>{v} → <em>{w}</em></span></span>)}</span>}
        </button>
      })}</div>}
    <div className="drop-sheet-foot">
      {canAim(tower.type) && <button type="button" className="drop-aim" aria-label={`Apunta a: ${AIMS[aim][1]}. Tocar para ${next[1]}`} onClick={() => onAim(next[0])}><small>APUNTA A</small>{AIMS[aim][1]}</button>}
      {!maxed && <button type="button" className="drop-details" aria-pressed={details} onClick={() => { sheetDetails = !details; setDetails(sheetDetails) }}>NÚMEROS</button>}
      <button type="button" className={`drop-sell${sure ? ' is-sure' : ''}`} onClick={() => { const now = performance.now(); if (!sure) setSure(now); else if (now - sure > 350) onSell() }}>{sure ? '¿SEGURO? VENDER' : 'VENDER'} <i className="drop-coin" aria-hidden="true"/>+{sellValue(tower)}</button>
    </div>
  </div>
}

function DefenseArt({ type, level, firing, branch }: { type: DefenseType; level: number; firing: boolean; branch?: DefenseBranch }) {
  // Each level and branch has its own Blender render (art review P1 + owner request): the rig
  // itself grows heavier, with a glow in the branch colour, not just a ring.
  const color = branch === 'b' ? '#2fd3e0' : '#d9ff6b'
    return <g className={`drop-art drop-art-${type}${firing ? ' is-firing' : ''}${level > 1 ? ` is-lv${level}` : ''}`}>
    {firing && type === 'altavoz' && <circle r="30" className="drop-pulse"/>}
    {DEFENSE_ART[type] ? <image href={towerArt(type, level, branch, 'retro')} x="-126" y="-179" width="252" height="252"/> : <image href={towerArt(type, level, branch, '3d')} x="-78" y="-103" width="156" height="156"/>}
    <Level n={level} color={color}/>
  </g>
}

const Level = ({ n, color = '#d9ff6b' }: { n: number; color?: string }) => n < 1 ? null : <g transform="translate(0 40)" className="drop-level">{Array.from({ length: n }, (_, i) => <path key={i} d={`M${(i - (n - 1) / 2) * 13 - 6} 3 l6 -5 l6 5`} stroke={color}/>)}</g>
