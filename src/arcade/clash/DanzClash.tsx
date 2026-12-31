import { useBackStep } from '../backStep'
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { wantsDaily } from '../dailyBoard'
import { invitedRoom } from '../invite'
import { turnText } from '../turno'
import { requestArcadeFullscreen } from '../arcadeFullscreen'
import { createClashAudio, type ClashAudio, type Tap } from './audio'
import { dropAlive, fightOf } from './music'
import { createCpu, cpuInput, dummyInput, levelName, DIFFICULTY_LABEL, LEVEL, type Cpu, type Difficulty, type DummyMode } from './ai'
import { FIRST_SIGN, HYPE_MAX, NO_INPUT, ROUNDS_TO_WIN, ROUND_FRAMES, createClash, type Axis, type ClashEvent, type ClashInput, type ClashState, type PlayerId } from './engine'
import { FIGHTERS, FIGHTER_IDS, ROSTER, fighterArt, fighterFace, type FighterDef } from './fighters'
import { ARCADE_KEY, ARCADE_STEPS, PATIENCE, arcadeLadder, arcadeResult, climbOf, easeRung, rungLevel, parseArcade, type ArcadeSave, type Rung } from './arcade'
import { DAILY_KEY, RULES, dailyFor, dailyResult, dailyStars, dailyView, dayAfter, dayKey, nextSeal, parseDaily, sealOf, shareDaily, startDailyRound, type Daily, type DailySave } from './daily'
import { ENDINGS } from './endings'
import { KEYS, anyPad, merge, padInput } from './pads'
import { MOVED, focusFirst, press, surface, useMenuPad } from './menuPad'
import { lingering, type Trail } from './pad'
import { ClashCombo } from './ClashCombo'
import { keepTabInside } from '../menuSurface'
import { talkOf } from './rivals'
import { ClashHud, createHud } from './ClashHud'
import { ClashPodium } from './ClashPodium'
import { Player, advance, cutIntro, dareOf, decodeTape, finale, forgetTape, framesOf, homeLink, invitedLevel, invitedTape, markOf, newTape, record as recordFrame, replayLink, startAt, tapeOf, type Dare, type DareLevel, type Finale, type Tape } from './replay'
import { useClashShare, type ShareJob } from './useClashShare'
import { CLASS_KEY, classOf, parseClasses, resumeAt } from './classes'
import { ClashRoll, Crown } from './ClashRoll'
import { STARS, rollOf } from './roll'
import { FIRST_LESSON, TRIALS, trackTrial, wantsAttack, type TrialRun } from './trials'
import { newTally, tallyUp, tipFor } from './help'
import { ClashMoves } from './ClashMoves'
import { ClashClub, ClubBrief, Stars } from './ClashClub'
import { CLUB_KEY, LINES, cardOf, countFeats, dress, nearMiss, newFeats, parseClub, signCard, starsOf, trialsOf, type ClubSave, type Wear } from './club'
import ArcadeLobby, { type LobbyMode } from '../ArcadeLobby'
import { loadCrowd } from './pictures'
import type { ClashStageName } from './scenery'
import type { ClashStage, ClashStageHooks } from './show'
import { ClashOnline, ClashReturn, ClashSignal, canWait } from './ClashOnline'
import ClashNight from './ClashNight'
import { savedSeat, type ClashRoom, type RoomView } from './room'
import { ClashButtons, ClashDirection, type ClashControlKind, type PadValue } from './ClashPad'
import { canVibrate, createFeel } from './feel'
import { DEFAULT_PAD, ClashSettingRows, ClashSettings, parsePad, type PadSetup, type SettingsProps } from './ClashSettings'
import './clash.css'
import './clashMenu.css'

type Mode = 'arcade' | 'daily' | 'cpu' | 'versus' | 'online' | 'training'
type FighterId = FighterDef['id']
interface Setup { mode: Mode; difficulty: Difficulty; fighters: [FighterId, FighterId]; controls: [ClashControlKind, ClashControlKind]; dummy: DummyMode; /** What APRENDE teaches: the lessons for everybody, or those of your fighter. */ course: 'base' | 'suya'; muted: boolean; pad: PadSetup; stage: ClashStageName; /** 3D place, or the pixelated arcade look. */ look: '3d' | 'retro'; /** Which stick this choice of controls was made with. */ stick: 2 }
/** What is on right now: the menu choice, or the rung of the arcade ladder. */
interface Bout { fighters: Setup['fighters']; /** From 0 to 2, on the scale of the CPU. */ level: number; stage: ClashStageName; look: Setup['look']; /** The first fight ever is a lesson. */ lesson: boolean; rung: Rung | null; step: number; daily: Daily | null; /** The K.O. of a friend to beat. */ dare?: Dare; /** Not a fight but the replay of one, from frame `cue`. */ film?: { tape: Tape; cue: number } }
interface Held { x: Axis; y: Axis; /** Frames left of the two taps that start a run. */ run: number; a: boolean; b: boolean; c: boolean }

const SETUP_KEY = 'danz-clash-setup-v1'
const RECORD_KEY = 'danz-clash-record-v1'
const LESSON_KEY = 'danz-clash-lesson-v1'
const DEFAULT_SETUP: Setup = { mode: 'arcade', difficulty: 'normal', fighters: ['chicharro', 'roncero'], controls: ['joystick', 'joystick'], dummy: 'quieto', course: 'base', muted: false, pad: DEFAULT_PAD, stage: 'pista', look: '3d', stick: 2 }
const POSTERS: (LobbyMode & { id: Mode })[] = [
  { id: 'arcade', name: 'ARCADE', note: 'Escalera hasta el jefe', image: '/arcade/modos/tekno-arcade-2.webp', at: '14% 50%' },
  { id: 'daily', name: 'EL DE HOY', note: 'Igual para todos', image: '/arcade/modos/tekno-hoy-2.webp', today: true },
  { id: 'cpu', name: 'CONTRA LA IA', note: 'Eliges tú el rival', image: '/arcade/modos/tekno-ia-2.webp' },
  { id: 'training', name: 'APRENDE', note: 'Los golpes, sin perder', image: '/arcade/modos/tekno-aprende-2.webp' },
]
const MODE_LABEL: Record<Mode, string> = { arcade: 'ARCADE', daily: 'EL DE HOY', cpu: 'CONTRA LA IA', versus: 'DUELO LOCAL', online: 'ONLINE', training: 'APRENDE' }

const HELP = <ul>
    <li><b>Mover</b> izquierda/derecha · <b>arriba</b> salta · <b>abajo</b> agacha.</li>
    <li><b>Bloquear:</b> mantén hacia atrás. Los barridos se bloquean agachado; los ataques en salto, de pie. Los agarres no se bloquean.</li>
    <li><b>GOLPE</b> rápido · adelante+GOLPE fuerte (o agarre si estás pegado) · abajo+GOLPE barrido.</li>
    <li><b>ESPECIAL</b> · adelante+ESPECIAL segundo especial · abajo+ESPECIAL tumba a quien salta. A unos no les pueden dar mientras sube; otros aguantan un golpe.</li>
    <li><b>¡CORTE!</b> Pulsa atrás justo antes de recibir el golpe: el rival se queda abierto y puedes castigar.</li>
    <li><b>Combo:</b> si aciertas GOLPE, sigue con adelante+GOLPE, después ESPECIAL y remata con DROP.</li>
    <li><b>Repetir no vale:</b> el mismo golpe seguido, o los mismos dos o tres dando vueltas, sale más lento y pega menos. A partir de DURO, el rival se aprende tu serie. Bloquear siempre rompe tu guardia (barra azul).</li>
    <li><b>Dos toques</b> adelante o atrás para correr o esquivar. Con el JOYSTICK también corres empujándolo a tope hacia delante. Si te agarran, pulsa GOLPE a la vez para soltarte.</li>
    <li><b>En el suelo:</b> un toque atrás rueda lejos y un toque abajo espera un poco más.</li>
    <li><b>AL RITMO:</b> desde el segundo golpe seguido con el bombo, pegas un 12 % más y llenas el doble de HYPE.</li>
    <li><b>REMATE A COMPÁS:</b> acierta un golpe fuerte o un barrido y pulsa GOLPE una sola vez, justo con el siguiente bombo. Levanta al rival y pega más; a destiempo no sale.</li>
    <li><b>DROP:</b> con la barra de HYPE llena, el súper de tu personaje.</li>
    <li>Teclado: P1 WASD + F/G/H · P2 flechas + K/L/Ñ · Esc pausa.</li>
    <li>Con un mando: cruceta o palanca para moverte, A golpe, B especial, los de arriba DROP y START pausa. También maneja los menús.</li>
  </ul>
const SOFTER: Record<Difficulty, Difficulty> = { facil: 'facil', normal: 'facil', duro: 'normal', dificil: 'duro' }
const LEVELS_OF_DARE = ['facil', 'normal', 'duro', 'dificil'] as const
const DUMMY_LABEL: Record<DummyMode, string> = { quieto: 'SE QUEDA QUIETO', bloquea: 'BLOQUEA TODO', ataca: 'ATACA DESPACIO' }
const DUMMY_SHORT: Record<DummyMode, string> = { quieto: 'QUIETO', bloquea: 'BLOQUEA', ataca: 'ATACA' }
const STAGES: Record<ClashStageName, [string, string]> = {
  pista: ['LA NOCHE', 'Noche DANZ: cabina, focos y público al ritmo.'],
  estudio: ['EL ESTUDIO', 'El estudio: música, moda e impresión 3D.'],
  puerta: ['LA PUERTA', 'La cola del club bajo la lluvia. Aquí espera el jefe.'],
}

export function parseClashSetup(raw: string | null): Setup {
  try {
    const v = JSON.parse(raw ?? 'null') as Partial<Setup> | null
    if (!v || typeof v !== 'object') return DEFAULT_SETUP
    const fighter = (id: unknown, fallback: FighterId) => (FIGHTER_IDS as string[]).includes(id as string) ? id as FighterId : fallback
    // The new stick replaces the arrows everybody had before it existed; choosing arrows afterwards is respected.
    const control = (c: unknown): ClashControlKind => c === 'arrows' && v.stick === 2 ? 'arrows' : 'joystick'
    return {
      mode: v.mode === 'daily' || v.mode === 'versus' || v.mode === 'online' || v.mode === 'training' || v.mode === 'cpu' ? v.mode : 'arcade',
      difficulty: v.difficulty === 'facil' || v.difficulty === 'duro' || v.difficulty === 'dificil' ? v.difficulty : 'normal',
      fighters: [fighter(v.fighters?.[0], 'chicharro'), fighter(v.fighters?.[1], 'roncero')],
      controls: [control(v.controls?.[0]), control(v.controls?.[1])],
      dummy: v.dummy === 'bloquea' || v.dummy === 'ataca' ? v.dummy : 'quieto',
      course: v.course === 'suya' ? 'suya' : 'base',
      muted: v.muted === true,
      pad: parsePad(v.pad),
      stage: v.stage === 'estudio' || v.stage === 'puerta' ? v.stage : 'pista',
      look: v.look === 'retro' ? 'retro' : '3d',
      stick: 2,
    }
  } catch { return DEFAULT_SETUP }
}
const readSetup = () => { try { return parseClashSetup(localStorage.getItem(SETUP_KEY)) } catch { return DEFAULT_SETUP } }
/** Playing with a friend starts from its own button, so the menu always opens on a mode for one. */
const startSetup = (): Setup => { const s = readSetup(); return s.mode === 'online' || s.mode === 'versus' ? { ...s, mode: 'arcade' } : s }
const readArcade = () => { try { return parseArcade(localStorage.getItem(ARCADE_KEY)) } catch { return parseArcade(null) } }
const readClub = () => { try { return parseClub(localStorage.getItem(CLUB_KEY)) } catch { return parseClub(null) } }
const keepClub = (save: ClubSave) => { try { localStorage.setItem(CLUB_KEY, JSON.stringify(save)) } catch { /* The card stays in memory. */ } }
const readDaily = () => { try { return parseDaily(localStorage.getItem(DAILY_KEY)) } catch { return parseDaily(null) } }
const readClasses = () => { try { return parseClasses(localStorage.getItem(CLASS_KEY)) } catch { return {} } }
const readRecord = (): { wins: number; losses: number } => { try { const v = JSON.parse(localStorage.getItem(RECORD_KEY) ?? 'null'); return { wins: Number(v?.wins) || 0, losses: Number(v?.losses) || 0 } } catch { return { wins: 0, losses: 0 } } }

/** Nobody who has already fought gets the lesson. */
const isFirstTime = () => { try { return localStorage.getItem(LESSON_KEY) === null && [ARCADE_KEY, DAILY_KEY, RECORD_KEY].every(k => localStorage.getItem(k) === null) } catch { return false } }
const lockLandscape = () => { try { void (window.screen.orientation as unknown as { lock?: (o: string) => Promise<void> })?.lock?.('landscape')?.catch(() => undefined) } catch { /* Orientation lock is optional. */ } }
/** `line`: what your fighter says instead, if you earned it. */
const verdict = (winner: PlayerId | 'draw', s: ClashState, line?: string) => {
  if (winner === 'draw') return '«Nadie cierra la pista hoy.»'
  const { def } = s.fighters[winner]
  return `«${line ?? talkOf(def, s.fighters[winner ? 0 : 1].def).win}»`
}
const continues = (n: number) => n === 0 ? 'ninguna continuación' : n === 1 ? '1 continuación' : `${n} continuaciones`
const emptyHeld = (): Held => ({ x: 0, y: 0, run: 0, a: false, b: false, c: false })
const clampAxis = (v: number): Axis => (v > 0 ? 1 : v < 0 ? -1 : 0)

/** Out, in, out, in: what the engine takes for a run. */
const RUN_TAPS = 4
/** Fingers that were still hitting do not choose for you when the result comes up, in ms. */
const RESULT_WAIT = 450
/** Where a button is part of a menu and not of the fight, and the ones that go back. */
const MENUS = '.arcade-lobby,.clash-menu,.clash-overlay,.clash-club,.clash-ending,.clash-visit', BACK = '.clash-back,.arcade-menu-back,.clash-done,.lobby-done,.lobby-close,.clash-leave'
const levelsOf = ({ pad }: Setup) => ({ music: pad.music / 100, sfx: pad.sfx / 100 })
/** How long the VS card stays, in ms. */
const CARD_MS = 2700
/** Seconds of the last round shown before the final blow. */
const CUE = 7 * 60
const wantsNight = () => { try { return new URLSearchParams(window.location.search).get('pantalla') === 'grande' } catch { return false } }
const readVisit = (): Finale | 'old' | 'broken' | null => {
  const code = invitedTape(); if (!code) return null
  const sent = decodeTape(code); return sent === 'old' ? 'old' : (sent && finale(sent)) || 'broken'
}

export default function DanzClash({ onBack }: { onBack: () => void }) {
  const [setup, setSetup] = useState<Setup>(() => wantsDaily() ? { ...readSetup(), mode: 'daily' } : invitedRoom() || savedSeat() ? { ...readSetup(), mode: 'online' } : startSetup())
  /** The room with a friend, and what it says right now. */
  const room = useRef<ClashRoom | null>(null), [online, setOnline] = useState<RoomView | null>(null)
  /** The cover, the fighter select of the chosen mode (and the room with a friend), the fight and the big screen. */
  const [screen, setScreen] = useState<'lobby' | 'menu' | 'fight' | 'night'>(() => wantsNight() ? 'night' : setup.mode === 'online' ? 'menu' : 'lobby')
  const [picking, setPicking] = useState<PlayerId>(0)
  const [paused, setPaused] = useState(false)
  const [broken, setBroken] = useState(false)
  /** How much of the fight has arrived, from 0 to 1. */
  const [loaded, setLoaded] = useState(0)
  const [result, setResult] = useState<{ winner: PlayerId | 'draw'; text: string; tip: string } | null>(null)
  const [record, setRecord] = useState(readRecord)
  const [arcade, setArcade] = useState(readArcade)
  const [daily, setDaily] = useState(readDaily)
  /** The card of each fighter, the trials passed in the last fight, and the card on screen. */
  const [club, setClub] = useState(readClub), clubRef = useRef(club); clubRef.current = club
  const [news, setNews] = useState<number[]>([]), [badge, setBadge] = useState(false), feats = useRef(newFeats())
  /** Fighter whose ending is on screen. */
  const [ending, setEnding] = useState<FighterId | null>(null)
  /** The fight being played, button by button, and the one on screen when it is a replay. */
  const tape = useRef<Tape | null>(null), film = useRef<Player | null>(null)
  /** A replay that came in a link, or why it cannot be seen. */
  const [last, setLast] = useState<Finale | null>(null)
  /** Where to go back when your own replay ends. */
  const before = useRef<{ bout: Bout; result: { winner: PlayerId | 'draw'; text: string; tip: string } } | null>(null)
  const [visit, setVisit] = useState<Finale | 'old' | 'broken' | null>(readVisit)
  /** How hard it will be to beat what came in the link. */
  const [visitLevel] = useState(invitedLevel)
  /** LA LISTA DEL CLUB, or the card of one of them opened from it. */
  const [list, setList] = useState<true | FighterId | null>(null)
  const [classes, setClasses] = useState(readClasses)
  const [near, setNear] = useState<string | null>(null)
  const [bout, setBout] = useState<Bout | null>(null)
  const boutRef = useRef<Bout | null>(null)
  const [trial, setTrial] = useState<TrialRun>({ index: 0, lit: 0 })
  const trialRef = useRef(trial)
  const [matchId, setMatchId] = useState(0), [skipped, setSkipped] = useState(-1)
  const [reduced] = useState(() => typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches))
  const stage = useRef<HTMLDivElement>(null)
  const hud = useRef<HTMLDivElement>(null)
  const state = useRef<ClashState | null>(null)
  const cpu = useRef<Cpu | null>(null)
  const touch = useRef<[Held, Held]>([emptyHeld(), emptyHeld()])
  const keys = useRef(new Set<string>())
  // Taps shorter than one frame still count: presses latch until the next engine step reads them.
  const latched = useRef<[Set<'a' | 'b' | 'c'>, Set<'a' | 'b' | 'c'>]>([new Set(), new Set()])
  const pausedRef = useRef(false)
  const menuUp = useRef(false); menuUp.current = paused
  /** 3, 2, 1 before the first blow and after a pause. */
  const [count, setCount] = useState(0), counting = useRef(0)
  const [panel, setPanel] = useState<'settings' | 'moves' | null>(null), panelRef = useRef(panel); panelRef.current = panel
  /** When the result came up: for an instant it ignores the fingers that were still hitting. */
  const ended = useRef(0)
  const trails = useRef<[Trail, Trail]>([{ x: 0, y: 0, left: 0 }, { x: 0, y: 0, left: 0 }])
  const tally = useRef(newTally())
  /** Losses in a row against the machine at this level. */
  const [falls, setFalls] = useState(0)
  /** Day of the challenge on screen; after midnight the menu says so before changing the fight. */
  const [day, setDay] = useState(() => dayKey(new Date())), [newDay, setNewDay] = useState(false)
  const settled = useRef(false)
  /** When the VS card of this fight came up. */
  const opened = useRef(0)
  const [feel] = useState(() => createFeel())
  const audio = useRef<ClashAudio | null>(null)
  const setupRef = useRef(setup); setupRef.current = setup

  useEffect(() => { try { localStorage.setItem(SETUP_KEY, JSON.stringify(setup)) } catch { /* Setup stays in memory. */ } }, [setup])
  useEffect(() => { audio.current?.setMuted(setup.muted); audio.current?.setLag(setup.pad.lag); audio.current?.setLevels(levelsOf(setup)) }, [setup])
  /** Made at the first tap: browsers do not allow it before. */
  const listen = useCallback(() => {
    if (!audio.current) { const now = setupRef.current; audio.current = createClashAudio(); audio.current.setMuted(now.muted); audio.current.setLag(now.pad.lag); audio.current.setLevels(levelsOf(now)) }
    audio.current.resume(); return audio.current
  }, [])
  useEffect(() => () => { audio.current?.close(); audio.current = null }, [])

  const releaseAll = useCallback(() => { touch.current = [emptyHeld(), emptyHeld()]; keys.current.clear(); latched.current[0].clear(); latched.current[1].clear() }, [])
  const pause = useCallback(() => {
    if (!state.current || state.current.phase === 'over') return
    window.clearInterval(counting.current); counting.current = 0; setCount(0)
    // Online the fight goes on: this only opens the panel to leave.
    pausedRef.current = setupRef.current.mode !== 'online'; setPaused(true); releaseAll()
  }, [releaseAll])
  const stopCount = () => { window.clearInterval(counting.current); counting.current = 0; setCount(0) }
  /** How far the way in has got: the VS card, the count, or already fighting. */
  const entry = useRef<'card' | 'count' | 'done'>('done')
  /** Everything stands still for 3, 2, 1. Starting it again starts from 3. */
  const countDown = () => {
    stopCount(); pausedRef.current = true; setCount(3)
    let left = 3
    const beep = () => audio.current?.count(left)
    beep()
    counting.current = window.setInterval(() => {
      left -= 1; setCount(left); beep()
      if (left > 0) return
      stopCount(); pausedRef.current = false; if (entry.current === 'count') entry.current = 'done'
    }, 500)
  }
  const resume = () => {
    setPaused(false); setPanel(null); audio.current?.resume()
    if (setupRef.current.mode === 'online') { pausedRef.current = false; return }
    countDown()
  }
  useEffect(() => () => window.clearInterval(counting.current), [])

  const inputFor = (player: PlayerId): ClashInput => {
    const t = touch.current[player]
    const latch = latched.current[player]
    // Pushing the stick to the edge runs: the engine reads it as the two quick taps it already knows.
    const held = t.run ? RUN_TAPS - t.run-- : 1
    const me = room.current ? room.current.view.me : player, thumb = lingering(trails.current[player], { x: t.x, y: t.y }, state.current?.fighters[me].facing ?? 1, latch.has('a') || latch.has('b'))
    let x = held % 2 ? thumb.x as number : 0, y = thumb.y as number, a = t.a || latch.has('a'), b = t.b || latch.has('b'), c = t.c || latch.has('c')
    latch.clear()
    const versus = setupRef.current.mode === 'versus'
    for (const code of keys.current) {
      const map = KEYS[code]; if (!map) continue
      const owner = versus ? map[0] : 0
      if (owner !== player) continue
      const [, field, value] = map
      if (field === 'x') x += value; else if (field === 'y') y += value; else if (field === 'a') a = true; else if (field === 'b') b = true; else c = true
    }
    const pad = versus ? padInput(player) : anyPad()
    return merge({ x: clampAxis(x), y: clampAxis(y), a, b, c }, pad)
  }

  const updateHud = (s: ClashState, events: ClashEvent[]) => { if (hud.current) (hudWriter.current ??= createHud(hud.current, () => ({ sides: room.current ? [room.current.view.me] : [0, 1], pads: Boolean(room.current) })))(s, events) }
  const hudWriter = useRef<ReturnType<typeof createHud> | null>(null)

  /** Sound and vibration of this frame. */
  const sense = (s: ClashState, events: ClashEvent[], me: PlayerId | null) => {
    audio.current?.events(events, { ...fightOf(s), place: boutRef.current?.stage ?? setupRef.current.stage, lost: me !== null && s.winner === (me ? 0 : 1), draw: s.winner === 'draw', cast: [s.fighters[0].def, s.fighters[1].def], drop: dropAlive(s) })
    if (setupRef.current.pad.vibrate) feel(events, me)
  }
  const tick = (): ClashEvent[] => {
    const player = film.current
    if (player) {
      const events = player.n < framesOf(player.tape) ? player.step() : []
      sense(player.state, events, null); updateHud(player.state, events)
      if (events.some(e => e.type === 'over')) endFilm()
      return events
    }
    const cfg = setupRef.current, link = cfg.mode === 'online' ? room.current : null
    if (link) {
      const events = link.step(inputFor(0)), s = link.net?.state, { me } = link.view
      if (!s) return []
      state.current = s; sense(s, events, me); updateHud(s, events); countFeats(feats.current, s, events, me)
      if (events.some(e => e.type === 'over') && s.winner !== null) { sign(s, me, null); setResult({ winner: s.winner, text: verdict(s.winner, s, s.winner === me ? lineOf(s, me) : undefined), tip: '' }) }
      return events
    }
    const s = state.current; if (!s || pausedRef.current) return []
    if (entry.current === 'card') {
      // If the place took longer to load than the VS card, nobody waits for a card that has already gone.
      if (performance.now() - opened.current > CARD_MS) skipIntroRef.current()
      if (s.phase !== 'intro' || s.phaseFrame >= FIRST_SIGN - 1) { entry.current = 'count'; if (s.round > 1) setSkipped(matchId); countDown(); return [] }
    }
    const today = boutRef.current?.daily ?? null
    const learning = boutRef.current?.lesson ? FIRST_LESSON : cfg.mode === 'training' ? cfg.course === 'suya' ? classOf(boutRef.current!.fighters[0]) : TRIALS : null, lesson = learning?.[trialRef.current.index]
    const p1 = inputFor(0)
    if (p1.a && s.phase === 'intro' && s.round === 1) skipIntroRef.current()
    const easy = !learning && cfg.mode !== 'versus' && levelName(boutRef.current?.level ?? 1) === 'facil'
    // In the first lesson the bar is empty until it is time to give the DROP away.
    if (boutRef.current?.lesson) { s.fighters[0].hype = lesson?.steps[0].slot === 'super' || s.fighters[0].move === 'super' ? HYPE_MAX : 0; s.fighters[1].hype = 0 }
    const p2 = cfg.mode === 'versus' ? inputFor(1) : learning ? dummyInput(s, 1, lesson?.dummy === 'bloquea' ? 'bloquea' : wantsAttack(lesson) ? 'ataca' : cfg.mode === 'training' ? cfg.dummy : 'quieto') : cpu.current ? cpuInput(cpu.current, s) : { ...NO_INPUT }
    if (!learning && s.phase !== 'over') recordFrame(tape.current ??= { ...newTape(boutRef.current!.fighters, boutRef.current!.stage, { daily: today, easy }), from: boutRef.current!.dare?.from ?? null }, p1, p2)
    advance(s, { daily: today, easy }, p1, p2)
    const { events } = s
    sense(s, events, cfg.mode === 'versus' ? null : 0)
    updateHud(s, events)
    tallyUp(tally.current, s, events); if (cfg.mode !== 'versus' && !learning) countFeats(feats.current, s, events, 0)
    if (learning) {
      const next = trackTrial(trialRef.current, s, learning)
      if (next !== trialRef.current) {
        if (next.index > trialRef.current.index && !boutRef.current?.lesson) { const who = cfg.course === 'suya' ? boutRef.current!.fighters[0] : 'base' as const, at = next.index; setClasses(prev => { const kept = { ...prev, [who]: Math.max(at, prev[who] ?? 0) }; try { localStorage.setItem(CLASS_KEY, JSON.stringify(kept)) } catch { /* Only for now. */ } return kept }) }
        trialRef.current = next; setTrial(next)
      }
    }
    if (events.some(e => e.type === 'over') && s.winner !== null) {
      const winner = s.winner
      setResult({ winner, text: verdict(winner, s, winner === 0 && cfg.mode !== 'versus' ? lineOf(s, 0) : undefined), tip: winner === 1 && cfg.mode !== 'versus' ? tipFor(tally.current) : '' })
    }
    // Saved with the blow that decides it, so leaving during the K.O. does not lose the win.
    const ahead = s.fighters.findIndex(f => f.rounds >= ROUNDS_TO_WIN)
    if (!settled.current && !s.training && (ahead >= 0 || s.winner !== null)) {
      settled.current = true
      const winner: PlayerId | 'draw' = s.winner ?? ahead as PlayerId
      if (cfg.mode !== 'versus') sign({ ...s, winner }, 0, boutRef.current?.level ?? 1)
      if (cfg.mode === 'arcade' && winner !== 'draw') {
        setArcade(prev => {
          const next = arcadeResult(prev, cfg.fighters[0], winner === 0)
          try { localStorage.setItem(ARCADE_KEY, JSON.stringify(next)) } catch { /* The climb stays in memory. */ }
          return next
        })
      }
      if (today) {
        const stars = dailyStars({ ...s, winner }, today)
        setDaily(prev => {
          const next = dailyResult(prev, today.day, stars)
          try { localStorage.setItem(DAILY_KEY, JSON.stringify(next)) } catch { /* The streak stays in memory. */ }
          return next
        })
      }
      if (cfg.mode === 'cpu' && winner !== 'draw') {
        setFalls(n => winner === 0 ? 0 : n + 1)
        setRecord(prev => {
          const next = winner === 0 ? { ...prev, wins: prev.wins + 1 } : { ...prev, losses: prev.losses + 1 }
          try { localStorage.setItem(RECORD_KEY, JSON.stringify(next)) } catch { /* Record stays in memory. */ }
          return next
        })
      }
    }
    return events
  }
  const lineOf = (s: ClashState, me: PlayerId) => { const { def } = s.fighters[me]; return cardOf(clubRef.current, def).wear.line ? LINES[def] : undefined }
  /** A finished fight goes on the card of your fighter. A draw does not count. */
  const sign = (s: ClashState, me: PlayerId, level: number | null) => {
    if (s.winner === null || s.winner === 'draw') return
    const foe = s.fighters[me ? 0 : 1], next = signCard(clubRef.current, { me: s.fighters[me].def, foe: foe.def, won: s.winner === me, lost: foe.rounds - (boutRef.current?.daily?.rule === 'debajo' ? 1 : 0), level, feats: feats.current })
    setNear(next.news.length ? null : nearMiss(next.save[s.fighters[me].def]!, s.fighters[me].def, feats.current, s.winner === me, foe.rounds === 0))
    clubRef.current = next.save; setClub(next.save); setNews(next.news); keepClub(next.save)
  }
  const wearIt = (id: FighterId, wear: Partial<Wear>) => { const next = dress(club, id, wear); setClub(next); keepClub(next) }
  // Whoever is about to fight is fetched beforehand: from the cover, and the next rival while the result is read.
  const nextRung = result && bout?.rung && !bout.film ? arcadeLadder(bout.fighters[0])[climbOf(arcade, bout.fighters[0]).step] : null
  const soon = setup.look !== '3d' ? '' : nextRung ? `${bout!.fighters[0]},${nextRung.rival}` : screen !== 'lobby' ? '' : (setup.mode === 'daily' ? dailyFor(dayKey(new Date())).fighters : setup.mode === 'arcade' ? [setup.fighters[0], arcadeLadder(setup.fighters[0])[climbOf(arcade, setup.fighters[0]).step].rival] : setup.fighters).join()
  useEffect(() => {
    if (!soon || (navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return
    const t = window.setTimeout(() => { void Promise.all([import('./stage3d'), import('./sculpt3d').then(m => m.loadSculpts(soon.split(',') as FighterId[]))]).then(() => loadCrowd()).catch(() => undefined) }, 900)
    return () => window.clearTimeout(t)
  }, [soon])
  /** Your own replay gives way to the result you had; a visitor gets one of their own. */
  const endFilm = () => {
    const back = before.current, s = film.current!.state
    if (back) { before.current = null; boutRef.current = back.bout; setBout(back.bout); setResult(back.result) }
    else if (s.winner !== null) setResult({ winner: s.winner, text: verdict(s.winner, s), tip: '' })
  }
  // The last round is cut out once the fight is over and the screen is quiet.
  const over = result !== null && !bout?.film
  useEffect(() => {
    const cfg = boutRef.current
    if (!over || !cfg) return
    const t = window.setTimeout(() => { const said = setupRef.current.mode === 'online' ? room.current?.net?.said : null, all = said ? tapeOf(cfg.fighters, cfg.stage, said) : tape.current; if (all) setLast(finale(all)) }, 350)
    return () => window.clearTimeout(t)
  }, [over, matchId])
  const tickRef = useRef(tick); tickRef.current = tick

  // Engine + renderer lifetime: one stage per match.
  useEffect(() => {
    if (screen !== 'fight' || !stage.current) return
    const cfg = boutRef.current!, mode = setupRef.current.mode
    if (!cfg.film) setLast(null)
    film.current = cfg.film ? new Player(cfg.film.tape) : null; tape.current = null
    if (film.current) while (film.current.n < cfg.film!.cue) film.current.step()
    state.current = film.current?.state ?? (mode === 'online' && room.current?.net?.state || null) ?? createClash({ p1: cfg.fighters[0], p2: cfg.fighters[1], training: mode === 'training' || cfg.lesson })
    if (cfg.daily && !cfg.film) startDailyRound(state.current, cfg.daily)
    if (cfg.dare && !cfg.film) startAt(state.current, cfg.dare.from)
    // The rival of the day thinks the same for everybody.
    cpu.current = mode === 'versus' || mode === 'online' || mode === 'training' || cfg.lesson ? null : createCpu(1, cfg.level, cfg.daily?.seed ?? cfg.dare?.seed ?? 0x5eed + matchId * 7919)
    entry.current = cfg.film || mode === 'online' ? 'done' : 'card'; opened.current = performance.now()
    pausedRef.current = false; settled.current = Boolean(cfg.film); tally.current = newTally(); feats.current = newFeats(); setNews([]); setNear(null); setPaused(false); setPanel(null); setResult(null); stopCount(); releaseAll()
    // Your colours, on your side; the machine and a friend far away wear their own.
    const wearOf = (i: PlayerId): Wear | null => (cfg.film ? false : mode === 'versus' || i === (mode === 'online' ? room.current?.view.me ?? 0 : 0)) ? cardOf(clubRef.current, cfg.fighters[i]).wear : null, wears: [Wear | null, Wear | null] = [wearOf(0), wearOf(1)]
    let destroy: (() => void) | null = null, cancelled = false
    setBroken(false); setLoaded(0)
    const open = async (look: Setup['look'] | 'plain') => {
      let handle: ClashStage | null = null
      // Signs and labels are painted once, so the lettering has to be there first; a slow network does not hold the fight.
      await Promise.race([document.fonts?.load('40px "Clash Anton"').catch(() => undefined), new Promise(done => setTimeout(done, 900))])
      if (cancelled || !stage.current) return
      const hooks: ClashStageHooks = { tick: () => tickRef.current(), read: () => state.current!, paused: () => pausedRef.current, entrance: () => entry.current === 'count' && pausedRef.current && !menuUp.current, reducedMotion: reduced, calm: () => setupRef.current.pad.calm, boxes: mode === 'training' && !cfg.film, stage: cfg.stage, wear: wears, lost: () => { destroy?.(); destroy = null; void raise('plain') } }
      if (look === '3d') { const [{ createStage3d }] = await Promise.all([import('./stage3d'), import('./sculpt3d').then(m => m.loadSculpts(state.current!.fighters.map(f => f.def), share => { if (!cancelled) setLoaded(0.2 + share * 0.75) }))]); if (cancelled || !stage.current) return; handle = createStage3d(stage.current, hooks) }
      if (!handle) { const { createClashStage } = await import('./render'); if (cancelled || !stage.current) return; handle = createClashStage(stage.current, hooks, look === 'retro') }
      destroy = handle.destroy; setLoaded(1)
      // Between two phones the fight does not wait for the card: if it took long, or the fight was already going, straight in.
      if (mode === 'online' && !cfg.film && (performance.now() - opened.current > CARD_MS || (room.current?.net?.n ?? 0) > 0)) setSkipped(matchId)
    }
    // A cut in the network while the stage downloads: try again, then the drawn stage, and if nothing arrives say so.
    const raise = async (look: Setup['look'] | 'plain') => {
      for (const [n, what] of [look, look, 'plain' as const].entries()) {
        if (n) await new Promise(done => setTimeout(done, 1200))
        if (cancelled) return
        try { await open(what); return } catch { /* Next attempt. */ }
      }
      if (!cancelled) setBroken(true)
    }
    void raise(cfg.look)
    return () => { cancelled = true; destroy?.(); state.current = null; hudWriter.current = null; releaseAll() }
  }, [screen, matchId, reduced, releaseAll])

  // Keyboard, focus loss, hidden tab and rotation all pause and release inputs.
  useEffect(() => {
    if (screen !== 'fight') return
    const down = (e: KeyboardEvent) => {
      if (e.key === 'Tab') { keepTabInside(e as unknown as Parameters<typeof keepTabInside>[0], document.querySelector<HTMLElement>('.clash-overlay')); return }
      if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); if (!e.repeat) { if (panelRef.current) setPanel(null); else if (menuUp.current) resume(); else if (pausedRef.current && !counting.current) resume(); else pause() } return }
      if (!KEYS[e.code] || (pausedRef.current && !counting.current)) return
      e.preventDefault(); keys.current.add(e.code); if (!e.repeat) skipIntroRef.current()
      const [owner, field] = KEYS[e.code]
      if (!counting.current && (field === 'a' || field === 'b' || field === 'c')) latched.current[setupRef.current.mode === 'versus' ? owner : 0].add(field)
    }
    const up = (e: KeyboardEvent) => { if (KEYS[e.code]) { e.preventDefault(); keys.current.delete(e.code) } }
    // A fight against a friend does not stop for a call or a turn of the phone: it only lets the buttons go.
    const online = () => setupRef.current.mode === 'online', filming = () => film.current !== null
    /** Phones lose the focus for a moment when they go full screen or turn: there, only leaving the app stops the fight. */
    const blur = () => { if (online()) releaseAll(); else if (entry.current === 'done' && !counting.current && !window.matchMedia?.('(pointer: coarse)').matches) pause() }
    const hide = () => {
      if (document.hidden) { if (online()) releaseAll(); else if (entry.current !== 'done') { releaseAll(); if (counting.current) { window.clearInterval(counting.current); counting.current = 0 } } else pause() }
      else if (entry.current === 'count' && !counting.current && pausedRef.current && !menuUp.current) countDown()
    }
    // The screen turns, by itself on the way in or because the person turned it: no menu, just 3, 2, 1 again.
    const turn = () => {
      if (online()) { releaseAll(); return }
      if (menuUp.current || filming() || entry.current === 'card' || !state.current || state.current.phase === 'over') return
      releaseAll(); countDown()
    }
    // A pad that runs out of battery stops the fight.
    const unplugged = () => { if (!online() && !filming() && !menuUp.current && entry.current === 'done') pause() }
    const orientation = window.matchMedia?.('(orientation: portrait)')
    window.addEventListener('gamepaddisconnected', unplugged)
    window.addEventListener('keydown', down); window.addEventListener('keyup', up)
    window.addEventListener('blur', blur); document.addEventListener('visibilitychange', hide)
    orientation?.addEventListener?.('change', turn)
    return () => {
      window.removeEventListener('gamepaddisconnected', unplugged)
      window.removeEventListener('keydown', down); window.removeEventListener('keyup', up)
      window.removeEventListener('blur', blur); document.removeEventListener('visibilitychange', hide)
      orientation?.removeEventListener?.('change', turn)
    }
  }, [screen, pause, releaseAll])

  // The menu and the result have their own music. Browsers wait for the first tap to let it sound.
  const outside = screen === 'fight' ? ending || result && !bout?.film ? ending || result!.winner === (room.current?.view.me ?? 0) || setup.mode === 'versus' ? 'win' as const : 'lose' as const : null : screen === 'night' ? null : 'menu' as const
  const place = outside === 'menu' ? setup.stage : bout?.stage ?? setup.stage
  useEffect(() => {
    if (outside) audio.current?.scene(outside, place); else if (screen === 'night') audio.current?.scene(null)
    if (outside !== 'menu') return
    const wake = () => { listen().scene('menu', place) }
    window.addEventListener('pointerup', wake); window.addEventListener('keydown', wake)
    return () => { window.removeEventListener('pointerup', wake); window.removeEventListener('keydown', wake) }
  }, [outside, place, screen, listen])
  useEffect(() => { if (paused && setup.mode !== 'online') audio.current?.scene(null) }, [paused, setup.mode])

  /** From the tap that starts or says ready: browsers only allow sound and full screen from a gesture. */
  const prepare = () => {
    requestArcadeFullscreen()
    // Phones only accept the lock once the page is in full screen.
    if (document.fullscreenElement) lockLandscape(); else document.addEventListener('fullscreenchange', lockLandscape, { once: true })
    listen()
  }
  /** Lessons go on where they were left. */
  const beginLessons = (course = setup.course) => { const own = course === 'suya', at = setup.mode === 'training' ? resumeAt(classes, own ? setup.fighters[0] : 'base', own ? classOf(setup.fighters[0]).length : TRIALS.length) : 0; trialRef.current = { index: at, lit: 0 }; setTrial(trialRef.current) }
  const start = () => {
    const now = dayKey(new Date())
    if (setup.mode === 'daily' && now !== day) { setDay(now); setNewDay(true); setScreen('menu'); return }
    setNewDay(false); prepare()
    beginLessons()
    setFalls(0); open(arcade, { lesson: (setup.mode === 'arcade' || setup.mode === 'cpu' || setup.mode === 'daily') && isFirstTime() }); setScreen('fight')
  }
  /** Fix who fights, where and how hard, and start. */
  const open = (save: ArcadeSave, { lesson = false, difficulty = setup.difficulty } = {}) => {
    const today = setup.mode === 'daily' ? dailyFor(day) : null
    const climb = climbOf(save, setup.fighters[0]), { step } = climb, rung = setup.mode === 'arcade' ? arcadeLadder(setup.fighters[0])[step] : null
    const next: Bout = rung
      ? { fighters: [setup.fighters[0], rung.rival], level: rungLevel(rung, climb), stage: rung.stage, look: setup.look, lesson, rung, step, daily: null }
      : today ? { fighters: today.fighters, level: today.level, stage: today.stage, look: setup.look, lesson, rung: null, step: 0, daily: lesson ? null : today }
      : { fighters: setup.fighters, level: LEVEL[difficulty], stage: setup.stage, look: setup.look, lesson, rung: null, step: 0, daily: null }
    boutRef.current = next; setBout(next); setMatchId(id => id + 1)
  }
  const roll = (f: Finale, cue: number) => {
    const base: Bout = boutRef.current ?? { fighters: f.tape.fighters, level: 1, stage: f.tape.stage, look: setup.look, lesson: false, rung: null, step: 0, daily: null }
    const next: Bout = { ...base, fighters: f.tape.fighters, stage: f.tape.stage, film: { tape: f.tape, cue } }
    boutRef.current = next; setBout(next); setMatchId(id => id + 1); setScreen('fight')
  }
  /** See again the last seconds of your own fight. */
  const rewatch = () => { if (last && bout && result) { before.current = { bout, result }; roll(last, Math.max(0, last.ko - CUE)) } }
  /** Someone sent it: the tap also allows sound and full screen. */
  const watch = (f: Finale) => { prepare(); forgetTape(); before.current = null; boutRef.current = null; setLast(f); roll(f, Math.max(0, f.ko - CUE)) }
  /** Your turn against whoever won the replay. */
  const answer = (f: Finale) => {
    const [a, b] = f.tape.fighters, fighters: Setup['fighters'] = f.winner === 0 ? [b, a] : [a, b]
    update({ mode: 'cpu', fighters, stage: f.tape.stage }); setVisit(null); setFalls(0)
    const next: Bout = { fighters, level: LEVEL[setup.difficulty], stage: f.tape.stage, look: setup.look, lesson: false, rung: null, step: 0, daily: null }
    boutRef.current = next; setBout(next); setMatchId(id => id + 1)
  }
  /** The last round of the replay again, from the place of whoever won it. */
  const takeOn = (d: Dare) => {
    prepare(); forgetTape(); update({ mode: 'cpu', fighters: d.fighters, stage: d.stage }); setVisit(null); setFalls(0)
    const next: Bout = { fighters: d.fighters, level: LEVEL[LEVELS_OF_DARE[d.level]], stage: d.stage, look: setup.look, lesson: false, rung: null, step: 0, daily: null, dare: d }
    boutRef.current = next; setBout(next); setMatchId(id => id + 1); setScreen('fight')
  }
  /** The lesson is over, or skipped: straight into the first fight. */
  const endLesson = () => {
    try { localStorage.setItem(LESSON_KEY, 'done') } catch { /* It will be offered again next time. */ }
    open(arcade)
  }
  const endLessonRef = useRef(endLesson); endLessonRef.current = endLesson
  const learnt = screen === 'fight' && Boolean(bout?.lesson) && trial.index >= FIRST_LESSON.length
  useEffect(() => {
    if (!learnt) return
    const t = window.setTimeout(() => endLessonRef.current(), 1600)
    return () => window.clearTimeout(t)
  }, [learnt])
  /** Leaving or starting again in the middle of the daily fight spends the try. */
  const giveUp = () => {
    const s = state.current, today = boutRef.current?.daily
    if (!today || !s || settled.current || (s.phase === 'intro' && s.round === 1)) return
    settled.current = true
    setDaily(prev => {
      const next = dailyResult(prev, today.day, 0, false)
      try { localStorage.setItem(DAILY_KEY, JSON.stringify(next)) } catch { /* The try stays in memory. */ }
      return next
    })
  }
  const softer = () => {
    if (boutRef.current?.rung) {
      const next = easeRung(arcade, setup.fighters[0])
      try { localStorage.setItem(ARCADE_KEY, JSON.stringify(next)) } catch { /* The climb stays in memory. */ }
      setArcade(next); open(next); return
    }
    const difficulty = SOFTER[setup.difficulty]
    setFalls(0); update({ difficulty }); open(arcade, { difficulty })
  }
  /** The presentation can be cut short, except online, where both phones count the same frames. */
  const skipIntro = () => {
    const s = state.current
    if (!s || setupRef.current.mode === 'online' || film.current || !cutIntro(s)) return
    if (tape.current) tape.current.skip = framesOf(tape.current)
    setSkipped(matchId)
  }
  const skipIntroRef = useRef(skipIntro); skipIntroRef.current = skipIntro
  const skipTrial = () => { trialRef.current = { index: trialRef.current.index + 1, lit: 0 }; setTrial(trialRef.current) }
  /** The room decides when a fight starts; every new `match` is one. */
  const onRoom = useCallback((view: RoomView | null) => setOnline(view), [])
  const match = online?.status === 'fight' ? online.match : 0
  useEffect(() => {
    if (!match || !room.current) return
    const { fighters, stage } = room.current.view
    const next: Bout = { fighters, level: 1, stage, look: setupRef.current.look, lesson: false, rung: null, step: 0, daily: null }
    boutRef.current = next; setBout(next); setMatchId(id => id + 1); setScreen('fight')
  }, [match])
  useEffect(() => () => { room.current?.close(); room.current = null }, [])
  const leaveRoom = () => { room.current?.close(); room.current = null; setOnline(null) }
  const toMenu = () => { if (screen === 'fight') giveUp(); const friend = setupRef.current.mode === 'online', me = room.current?.view.me ?? 0
    // Leaving with the K.O. given, or a round finished, is losing: it goes on the card too.
    const taken = friend && !result ? room.current?.verdict(me) : null; if (taken != null && state.current) sign({ ...state.current, winner: taken }, me, null)
    if (friend) leaveRoom(); stopCount(); setVisit(null); before.current = null; setScreen(friend ? 'menu' : 'lobby'); setEnding(null); setPaused(false); setPanel(null); setResult(null); pausedRef.current = false }
  /** The rival has gone: back to the same room, in case they return. */
  const stay = () => { room.current?.wait(); setResult(null); setScreen('menu') }
  // They left a fight that was already decided.
  const walk = online?.status === 'left' ? online.walk : null
  useEffect(() => { if (walk !== null && state.current && !result) sign({ ...state.current, winner: walk }, room.current?.view.me ?? 0, null) }, [walk]) // eslint-disable-line react-hooks/exhaustive-deps
  const toLobby = () => { setPanel(null); if (setup.mode === 'online' || setup.mode === 'versus') { leaveRoom(); update({ mode: 'arcade' }) } setScreen('lobby') }
  /** One step back from the menu: from the duel on one phone, to the ways of playing with a friend. */
  const leaveMenu = () => { if (online) leaveRoom(); else if (setup.mode === 'versus') update({ mode: 'online' }); else toLobby() }
  useBackStep(screen === 'lobby' && list !== null, () => setList(r => r === true ? null : true))
  useBackStep(badge && screen === 'menu', () => setBadge(false))
  useBackStep(screen === 'menu' && ending === null && !badge, leaveMenu)
  useBackStep(screen === 'menu' && panel !== null, () => setPanel(null))
  useBackStep(screen === 'fight' || ending !== null, () => { if (panel) setPanel(null); else if (screen !== 'fight' || paused || result) toMenu(); else pause() })
  const setPad = (player: PlayerId) => (v: PadValue) => {
    const t = touch.current[player]; t.x = v.x; t.y = v.y
    const s = state.current, me = room.current ? room.current.view.me : player
    // Only forward: backwards the edge must keep blocking.
    t.run = v.run && s?.fighters[me].facing === v.x ? RUN_TAPS : v.x && !v.y ? t.run : 0
  }
  const setButton = (player: PlayerId) => (button: 'a' | 'b' | 'c', held: boolean) => { touch.current[player][button] = held; if (held) latched.current[player].add(button) }
  const update = (patch: Partial<Setup>) => setSetup(prev => ({ ...prev, ...patch }))
  const pickFighter = (player: PlayerId, id: FighterId) => { listen().tap('pick', setup.stage, id); setSetup(prev => { const fighters = [...prev.fighters] as Setup['fighters']; fighters[player] = id; return { ...prev, fighters } }) }
  const pickControl = (player: PlayerId, kind: ClashControlKind) => setSetup(prev => { const controls = [...prev.controls] as Setup['controls']; controls[player] = kind; return { ...prev, controls } })


  /** What the last round is worth, for whoever wants to beat it. */
  const myMark = useMemo(() => last && !bout?.film ? markOf(last) : null, [last]) // eslint-disable-line react-hooks/exhaustive-deps
  const visitDare = useMemo(() => visit && typeof visit === 'object' ? dareOf(visit, visitLevel) : null, [visit, visitLevel])
  /** What there is to show off now: the last win, or an ending. Losing to the machine is not told. */
  const jobFor = (): ShareJob | null => {
    const home = homeLink(), seal = sealOf(daily)
    if (ending) return { card: { who: ending, over: null, place: ENDINGS[ending].place, tag: 'ARCADE COMPLETADO', line: ENDINGS[ending].title, quote: cardOf(club, ending).wear.line ? LINES[ending] : FIGHTERS[ending].quotes.win, wear: cardOf(club, ending).wear, seal }, text: `He ganado a los once del estudio con ${FIGHTERS[ending].name} en TEKNO K.O. ¿Te atreves?`, link: home }
    if (!last || !bout || bout.film || last.winner === 'draw' || (last.winner === 1 && setup.mode !== 'versus' && setup.mode !== 'online')) return null
    const [who, beaten] = last.winner === 0 ? bout.fighters : [bout.fighters[1], bout.fighters[0]], view = bout.daily && dailyView(daily, bout.daily.day)
    const tag = view ? `EL DE HOY ${'★'.repeat(view.stars)}${'☆'.repeat(3 - view.stars)}` : bout.rung ? bout.rung.boss ? 'CAMPEÓN DE LA PISTA' : `ARCADE · COMBATE ${bout.step + 1} DE ${ARCADE_STEPS}` : setup.mode === 'cpu' ? `CPU ${DIFFICULTY_LABEL[levelName(bout.level)]}` : 'DUELO ENTRE AMIGOS'
    // Whoever plays on this phone says the line they chose.
    const at = last.winner as PlayerId, own = setup.mode === 'versus' || at === (setup.mode === 'online' ? room.current?.view.me ?? 0 : 0), mark = bout.daily ? null : myMark, level = (bout.dare?.level ?? (setup.mode === 'cpu' || bout.rung ? LEVELS_OF_DARE.indexOf(levelName(bout.level) as typeof LEVELS_OF_DARE[number]) : 1)) as DareLevel, said = own && cardOf(club, who).wear.line ? LINES[who] : talkOf(who, beaten).win
    return {
      card: { who, over: beaten, place: bout.stage, tag: mark ? `${tag} · ${mark.points} PUNTOS` : tag, quote: said, wear: own ? cardOf(club, who).wear : null, seal: own ? seal : null }, link: replayLink(last.tape, level),
      text: bout.daily && view ? `${shareDaily(bout.daily, view)}\nMira el K.O.:` : `${FIGHTERS[who].name} le gana a ${FIGHTERS[beaten].name} en TEKNO K.O.${mark ? ` con ${mark.points} puntos. ¿Superas este K.O.?` : ' Mira el K.O.:'}`,
    }
  }
  const hands = useMenuPad({ off: screen === 'night', onStart: () => { if (screen !== 'fight' || result) return; if (paused) resume(); else pause() } })
  // Every panel that comes up has its main button ready for the keyboard or the pad.
  const showing = `${screen} ${paused} ${panel} ${result !== null} ${ending} ${badge} ${broken} ${online?.status}`
  useEffect(() => {
    if (result) ended.current = performance.now()
    const frame = requestAnimationFrame(() => { const root = surface(); if (root && !root.closest('.arcade-lobby')) focusFirst(root) })
    return () => cancelAnimationFrame(frame)
  }, [showing]) // eslint-disable-line react-hooks/exhaustive-deps
  // Every button of the menus is heard, also with a pad or the keyboard. Picking a fighter has its own sound.
  useEffect(() => {
    if (screen === 'night') return
    const say = (what: Tap) => listen().tap(what, setupRef.current.stage)
    const click = (e: MouseEvent) => {
      const button = e.target instanceof Element ? e.target.closest('button') : null
      if (!button?.closest(MENUS) || button.closest('.clash-fighters') || button.closest('.clash-result') && performance.now() - ended.current < RESULT_WAIT) return
      say(button.matches(BACK) ? 'back' : button.matches('.clash-go,.lobby-play') ? 'ready' : 'ok')
    }
    const moved = () => say('move')
    window.addEventListener('click', click, true); window.addEventListener(MOVED, moved)
    return () => { window.removeEventListener('click', click, true); window.removeEventListener(MOVED, moved) }
  }, [screen, listen])
  useEffect(() => { if (news.length) audio.current?.tap('prize', setupRef.current.stage) }, [news])
  const settings: SettingsProps = { pad: setup.pad, control: setup.controls[0], muted: setup.muted, vibration: canVibrate(), onControl: k => pickControl(0, k), onMuted: muted => update({ muted }),
    onPad: pad => { update({ pad }); if (pad.vibrate && !setup.pad.vibrate) navigator.vibrate?.(25) } }
  const looks = { ...settings, look: setup.look, onLook: (look: Setup['look']) => update({ look }) }
  const job = useMemo(() => jobFor(), [last, ending, bout, daily.best]), share = useClashShare(job) // eslint-disable-line react-hooks/exhaustive-deps
  if (ending) return <ClashEnding id={ending} wear={cardOf(club, ending).wear} look={setup.look} reduced={reduced} onDone={toMenu} onShare={() => void share.send()} note={share.note} />
  if (screen === 'night') return <ClashNight look={setup.look} reduced={reduced} onExit={() => { if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined); forgetTape(); setScreen('lobby') }} />
  if (visit && screen !== 'fight') return <ClashVisit visit={visit} dare={visitDare} onDare={takeOn} onWatch={watch} onMenu={() => { forgetTape(); setVisit(null) }} />

  if (screen === 'lobby' && list) return list === true ? <ClashRoll club={club} arcade={arcade} daily={daily} onPick={setList} onDone={() => setList(null)} />
    : <ClashClub id={list} save={club} solid={setup.look === '3d'} reduced={reduced} onWear={w => wearIt(list, w)} onDone={() => setList(true)} />

  if (screen === 'lobby') {
    const me = setup.fighters[0], today = dailyView(daily, dailyFor(dayKey(new Date())).day), { step } = climbOf(arcade, me), name = FIGHTERS[me].name
    const summary = setup.mode === 'daily' ? (today.tries ? `${today.stars} de 3 estrellas` : 'Hoy sin jugar') : setup.mode === 'cpu' ? `${name} contra ${FIGHTERS[setup.fighters[1]].name}` : setup.mode === 'training' ? setup.course === 'suya' ? `La clase de ${name}` : `${TRIALS.length} lecciones con ${name}` : `${name}, rival ${step + 1} de ${ARCADE_STEPS}`
    return <ArcadeLobby title="TEKNO K.O." art="/arcade/tekno-ko/portada-v3.webp" artTitle accent="#ffd23f" modesLabel="Modo" onBack={onBack}
      modes={POSTERS.map(m => ({ ...m, setup: () => { setDay(dayKey(new Date())); setNewDay(false); setScreen('menu') } }))} mode={setup.mode} onMode={id => update({ mode: id as Mode })} summary={summary}
      action={{ label: 'JUGAR AHORA', onClick: start }} onFriend={() => { update({ mode: 'online' }); setScreen('menu') }}
      shortcuts={[{ id: 'club', label: 'LISTA DEL CLUB', value: `${rollOf(club, arcade).stars}/${STARS}`, onClick: () => setList(true) }]}
      settings={<ClashSettingRows {...looks} />}
      help={HELP}/>
  }

  if (screen === 'menu' && badge) { const id = setup.mode === 'daily' ? dailyFor(day).fighters[0] : setup.fighters[0]; return <ClashClub id={id} save={club} solid={setup.look === '3d'} reduced={reduced} onWear={w => wearIt(id, w)} onDone={() => setBadge(false)} /> }

  if (screen === 'menu' || !bout) {
    const climbing = setup.mode === 'arcade', today = setup.mode === 'daily' ? dailyFor(day) : null, together = setup.mode === 'online', local = setup.mode === 'versus'
    const inRoom = together && online !== null && ['connecting', 'waiting', 'room', 'over'].includes(online.status), pickers = !together || inRoom
    const me = setup.fighters[0], ladder = arcadeLadder(me), climb = climbOf(arcade, me)
    const pair: Setup['fighters'] = together ? (online && ['room', 'over'].includes(online.status) ? [me, online.fighters[online.me === 0 ? 1 : 0]] : [me, setup.fighters[1]]) : today ? today.fighters : climbing ? [me, ladder[climb.step].rival] : setup.fighters
    const unknown = together && !(online && ['room', 'over'].includes(online.status))
    const side: PlayerId = climbing || today || together ? 0 : picking
    const rival = climbing ? (ladder[climb.step].boss ? 'JEFE FINAL' : `RIVAL ${climb.step + 1} DE ${ARCADE_STEPS}`) : setup.mode === 'cpu' || today ? 'CPU' : setup.mode === 'training' ? 'SPARRING' : together ? 'TU RIVAL' : 'P2'
    const title = together ? 'CON AMIGO' : local ? 'DOS EN UN MÓVIL' : MODE_LABEL[setup.mode], two = !today && !climbing && !together
    return <section className="clash clash-menu" data-kind={setup.mode} data-bare={!pickers || undefined} aria-label="TEKNO K.O.">
      <header className="clash-menu-head">
        <button type="button" className="clash-back" onClick={together ? toLobby : leaveMenu}><i aria-hidden="true">←</i>Volver</button>
        <h1>{title}</h1>
        <button type="button" className="clash-icon" aria-label="Ajustes" aria-haspopup="dialog" onClick={() => setPanel('settings')}><svg viewBox="0 0 24 24" aria-hidden="true"><path className="line" d="M4 7h9M19 7h1M4 17h1M11 17h9" /><circle className="line" cx="16" cy="7" r="2.600" /><circle className="line" cx="8" cy="17" r="2.600" /></svg></button>
      </header>
      {together && <ClashOnline room={room} view={online} fighter={me} stage={setup.stage} invited={invitedRoom} onView={onRoom} onReady={prepare} onLocal={() => update({ mode: 'versus' })} onNight={() => { requestArcadeFullscreen(); setScreen('night') }} onBack={toLobby} />}
      {pickers && <>
        <div className="clash-select-vs">
          {setup.look === '3d' && !unknown && <ClashPodium fighters={pair} pose="guard" reduced={reduced} wear={today ? null : cardOf(club, pair[0]).wear}>{null}</ClashPodium>}
          {([0, 1] as PlayerId[]).map(player => { const f = FIGHTERS[pair[player]]; return <figure key={player} aria-hidden="true" className={`clash-select-side clash-select-side-${player}`} data-unknown={player === 1 && unknown || undefined} style={{ '--c': f.color } as CSSProperties}>
            <img src={fighterArt(f.id)} alt="" width={262} height={560} decoding="async" />
            <figcaption><small>{player === 0 ? local ? 'P1' : 'TÚ' : rival}</small>{player === 1 && unknown ? '¿?' : f.name}</figcaption>
          </figure> })}
          <b className="clash-select-vs-mark" aria-hidden="true">VS</b>
          {two && <div className="clash-select-who" role="group" aria-label="Elegir luchador para">
            {([0, 1] as PlayerId[]).map(player => <button key={player} type="button" aria-label={`ELIGE ${player === 0 ? 'P1' : rival}`} aria-pressed={picking === player} onClick={() => setPicking(player)}><span aria-hidden="true">{picking === player ? 'ELIGE' : 'CAMBIAR'}</span></button>)}
          </div>}
        </div>
        {today ? <div className="clash-options">
          {newDay && <p className="clash-news" role="status">Ha pasado la medianoche: este es el reto de hoy.</p>}
          <DailyCard daily={today} view={dailyView(daily, today.day)} save={daily} />
        </div> : <div className="clash-fighters" role="group" aria-label="Luchadores">
          {ROSTER.map(entry => {
            if (!entry.id || !FIGHTER_IDS.includes(entry.id)) return <button key={entry.name} type="button" className="clash-fighter-locked" disabled aria-label={`${entry.name}: próximamente`}><i aria-hidden="true">?</i><strong>{entry.name}</strong></button>
            const id = entry.id, f = FIGHTERS[id]
            const tags = [setup.fighters[0] === id ? local ? 'P1' : 'TÚ' : '', two && setup.fighters[1] === id ? (setup.mode === 'cpu' ? 'CPU' : local ? 'P2' : 'ÉL') : ''].filter(Boolean)
            return <button key={id} type="button" aria-pressed={setup.fighters[side] === id} aria-label={`${f.name}, ${f.studio}${arcade.cleared[id] !== undefined ? ', ARCADE completado' : ''}`} style={{ '--c': f.color, '--a': f.accent } as CSSProperties} disabled={together && online?.ready[online.me]} onClick={() => { pickFighter(side, id); if (together) room.current?.choose(id); else if (!climbing && side === 0) setPicking(1) }}>
              <img src={fighterFace(id)} alt="" width={96} height={96} decoding="async" /><strong>{f.name}</strong>
              {starsOf(club, id) > 0 && <b className="clash-fighter-stars" aria-hidden="true">{starsOf(club, id)}★</b>}
              {arcade.cleared[id] !== undefined && <b className="clash-crown" title="ARCADE completado"><Crown /></b>}
              {tags.length > 0 && <span className="clash-fighter-tags">{tags.map(t => <em key={t} data-tag={t}>{t}</em>)}</span>}
            </button>
          })}
        </div>}
        {climbing && <div className="clash-options">
          <ol className="clash-ladder" aria-label={`Escalera: combate ${climb.step + 1} de ${ARCADE_STEPS}`}>
            {ladder.map((r, i) => <li key={r.rival} data-state={i < climb.step ? 'won' : i === climb.step ? 'next' : 'later'} data-boss={r.boss || undefined}><img src={fighterFace(r.rival)} alt={FIGHTERS[r.rival].name} width={96} height={96} decoding="async" /></li>)}
          </ol>
          <small>{arcade.cleared[me] !== undefined ? `★ ARCADE completado con ${continues(arcade.cleared[me])}. ` : ''}{climb.continues > 0 ? `Continuaciones: ${climb.continues}. ` : ''}Cada luchador guarda su propia escalera.</small>
          {arcade.cleared[me] !== undefined && <button type="button" onClick={() => setEnding(me)}>VER EL FINAL DE {FIGHTERS[me].name}</button>}
        </div>}
        {!climbing && !today && <div className="clash-options">
          {setup.mode === 'cpu' && <fieldset className="clash-field clash-quiet"><legend>DIFICULTAD</legend>
            {(['facil', 'normal', 'duro', 'dificil'] as Difficulty[]).map(d => <button key={d} type="button" aria-pressed={setup.difficulty === d} onClick={() => update({ difficulty: d })}>{DIFFICULTY_LABEL[d]}</button>)}
          </fieldset>}
          {setup.mode === 'training' && <fieldset className="clash-field clash-quiet clash-course"><legend>LA CLASE</legend>
            {(['base', 'suya'] as const).map(c => { const own = c === 'suya', of = own ? classOf(me).length : TRIALS.length, n = Math.min(of, classes[own ? me : 'base'] ?? 0); return <button key={c} type="button" aria-pressed={setup.course === c} onClick={() => update({ course: c })}>{own ? `LA DE ${FIGHTERS[me].name}` : 'LO BÁSICO'} <small>{n}/{of}</small></button> })}
          </fieldset>}
          {setup.mode === 'training' && <fieldset className="clash-field clash-quiet"><legend>EL SPARRING</legend>
            {(['quieto', 'bloquea', 'ataca'] as DummyMode[]).map(d => <button key={d} type="button" aria-label={DUMMY_LABEL[d]} aria-pressed={setup.dummy === d} onClick={() => update({ dummy: d })}>{DUMMY_SHORT[d]}</button>)}
          </fieldset>}
          {!(together && online?.me === 1) && <fieldset className="clash-field clash-quiet clash-places"><legend>LOCAL</legend>
            {(Object.keys(STAGES) as ClashStageName[]).map(st => <button key={st} type="button" title={STAGES[st][1]} aria-pressed={setup.stage === st} onClick={() => { update({ stage: st }); room.current?.place(st) }}>{STAGES[st][0]}</button>)}
          </fieldset>}
          {local && ([0, 1] as PlayerId[]).map(player => <fieldset key={`c${player}`} className="clash-field"><legend>CONTROL P{player + 1}</legend>
            {(['joystick', 'arrows'] as ClashControlKind[]).map(k => <button key={k} type="button" aria-pressed={setup.controls[player] === k} onClick={() => pickControl(player, k)}>{k === 'arrows' ? 'FLECHAS' : 'JOYSTICK'}</button>)}
          </fieldset>)}
        </div>}
        <ClubBrief id={pair[side]} save={club} mine={side === 0 && !(together && online?.ready[online.me])} onOpen={() => setBadge(true)} />
      </>}
      {!together && <div className="clash-menu-actions"><button type="button" className="clash-go" aria-label={`JUGAR AHORA${climbing && climb.step > 0 ? ` COMBATE ${climb.step + 1}` : ''}`} onClick={start}>JUGAR AHORA{climbing && climb.step > 0 && <small>COMBATE {climb.step + 1}</small>}</button></div>}
      {panel === 'settings' && <ClashSettings {...looks} onDone={() => setPanel(null)} />}
    </section>
  }

  const watching = Boolean(bout.film), guest = watching && visit !== null && typeof visit === 'object' ? visit : null
  const versus = !watching && setup.mode === 'versus'
  const together = !watching && setup.mode === 'online', side: PlayerId = together ? online?.me ?? 0 : 0, gone = together && !result && (online?.status === 'left' || online?.status === 'broken')
  const cpuFight = !watching && setup.mode !== 'versus' && !together && setup.mode !== 'training' && !bout.lesson
  const lessons = watching ? null : bout.lesson ? FIRST_LESSON : setup.mode === 'training' ? setup.course === 'suya' ? classOf(bout.fighters[0]) : TRIALS : null, lesson = lessons?.[trial.index]
  const climb = climbOf(arcade, bout.fighters[0]), stuck = result?.winner === 1 && bout.level > 0 && (bout.rung ? (climb.losses ?? 0) >= PATIENCE : setup.mode === 'cpu' && !bout.dare && falls >= PATIENCE)
  const won = result?.winner === side, champion = Boolean(bout.rung?.boss && won)
  const active = !paused && !result && !gone
  const names = bout.fighters.map(id => FIGHTERS[id].name)
  return <section className={`clash clash-fight${versus ? ' clash-versus' : ''}`} aria-label={`TEKNO K.O. — ${MODE_LABEL[setup.mode]}`} data-hand={setup.pad.left ? 'left' : undefined} data-hands={hands} data-big={setup.pad.big || undefined} data-teach={bout.lesson ? lesson?.steps[0].slot : undefined} style={{ '--pad': setup.pad.size / 100, '--pad-see': setup.pad.see / 100 } as CSSProperties}>
    <div className="clash-stage" ref={stage} aria-hidden="true" />
    <ClashHud box={hud} fighters={bout.fighters} time={lessons ? '∞' : ROUND_FRAMES / 60} tag={i => versus ? <b className="clash-seat" data-p={i + 1}>P{i + 1}</b> : i === 1 && cpuFight && bout.rung?.boss ? <span className="clash-level"> · JEFE</span> : i === 1 && cpuFight ? <span className="clash-level"> · CPU {DIFFICULTY_LABEL[levelName(bout.level)]}</span> : together && i === side ? <b className="clash-you">TÚ</b> : null} />
    {!watching && <div className="clash-intro" key={matchId} data-skip={!together || undefined} data-gone={skipped === matchId || undefined} data-load={loaded < 1 || undefined} aria-hidden="true" onPointerDown={skipIntro}>
      {([0, 1] as PlayerId[]).map(i => { const f = FIGHTERS[bout.fighters[i]], talk = talkOf(bout.fighters[i], bout.fighters[i ? 0 : 1]); return <figure key={i} className={`clash-intro-side clash-intro-side-${i}`} style={{ '--c': f.color } as CSSProperties}>
        <img src={fighterArt(f.id)} alt="" width={262} height={560} decoding="async" /><figcaption>{f.name}<small data-late={(talk.rivals ? talk.answers : i === 1) || undefined}>«{talk.intro}»</small></figcaption>
      </figure> })}
      <b>VS</b>
      {talkOf(...bout.fighters).rivals && <i>RIVALES</i>}
      {loaded < 1 ? <span className="clash-load" style={{ '--v': Math.max(0.06, loaded) } as CSSProperties}>MONTANDO LA PISTA<i /></span> : !together && <span>TOCA PARA EMPEZAR</span>}
      {bout.lesson ? <em>PRIMERA CLASE</em> : bout.rung && <em>{bout.rung.boss ? 'JEFE FINAL' : `COMBATE ${bout.step + 1} DE ${ARCADE_STEPS}`}</em>}
      {bout.daily && <em>{RULES[bout.daily.rule][0]}</em>}
    </div>}
    {watching && !result && <p className="clash-film">REPETICIÓN</p>}
    {lessons && <div className="clash-trial" role="status">
      {lesson ? <>
        <strong>{trial.index + 1}/{lessons.length} · {lesson.name}</strong>
        <span>{lesson.steps.map((st, i) => <em key={st.slot} data-lit={i < trial.lit || undefined}><ClashCombo slot={st.show ?? st.slot} hands={hands} /></em>)}</span>
        <small>{lesson.how}</small>
        <button type="button" {...press(bout.lesson ? endLesson : skipTrial)}>{bout.lesson ? 'YA SÉ JUGAR' : 'SALTAR'}</button>
      </> : bout.lesson ? <><strong>¡YA LO TIENES!</strong><small>Ahora de verdad: contra {names[1]}.</small></> : setup.course === 'suya' ? <><strong>CLASE COMPLETA</strong><small>Ya sabes lo que solo hace {names[0]}. Practica libre.</small></> : <><strong>LECCIONES COMPLETAS</strong><small>Ahora, lo que solo sabe hacer {names[0]}.</small><button type="button" {...press(() => { update({ course: 'suya' }); beginLessons('suya') })}>SU CLASE</button></>}
    </div>}
    <button type="button" className="clash-pause" aria-label="Pausa" {...press(() => { if (paused) resume(); else pause() })}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h4.500v16H6zM13.500 4H18v16h-4.500z" /></svg></button>
    {!watching && <div className="clash-controls">
      <div className="clash-player clash-player-0">
        <ClashDirection player={0} kind={setup.controls[0]} active={active} hands={hands} onChange={setPad(0)} />
        <ClashButtons player={0} active={active} hands={hands} onChange={setButton(0)} />
      </div>
      {versus && <div className="clash-player clash-player-1">
        <ClashButtons player={1} active={active} hands={hands} onChange={setButton(1)} />
        <ClashDirection player={1} kind={setup.controls[1]} active={active} hands={hands} onChange={setPad(1)} />
      </div>}
    </div>}
    <div className="clash-rotate" aria-hidden="true">Gira el móvil en horizontal para jugar más cómodo.</div>
    {count > 0 && <div className="clash-count" key={`n${count}`} role="status">{count}</div>}
    {paused && !result && panel === 'settings' && <ClashSettings {...settings} onDone={() => setPanel(null)} />}
    {paused && !result && panel === 'moves' && <ClashMoves fighter={bout.fighters[0]} hands={hands} onDone={() => setPanel(null)} />}
    {together && !gone && !result && (online?.quiet || online?.cut) && <ClashReturn cut={online.cut} />}
    {together && !gone && !result && <ClashSignal room={room} />}
    {broken && !gone && <div className="clash-overlay" role="dialog" aria-modal="true" aria-label="No ha cargado">
      <h2>NO HA CARGADO</h2><p>Se ha cortado la conexión mientras se montaba la sala.</p>
      {!together && <button type="button" className="clash-go" onClick={() => setMatchId(id => id + 1)}>REINTENTAR</button>}
      <button type="button" className={together ? 'clash-go' : undefined} onClick={toMenu}>SALIR AL MENÚ</button>
    </div>}
    {gone && <div className="clash-overlay" role="dialog" aria-modal="true" aria-label="Combate cortado">
      <h2>{online?.status !== 'left' ? 'COMBATE CORTADO' : walk === side ? '¡GANAS!' : online.why === 'cut' ? 'TE HAS QUEDADO SIN RED' : 'TU RIVAL SE HA IDO'}</h2>
      <p>{online?.status !== 'left' ? 'Los dos móviles han dejado de ver lo mismo. Abrid otra sala.' : online.why === 'cut' ? 'Tu conexión no ha vuelto a tiempo.' : online.why === 'lost' ? 'Se ha quedado sin conexión.' : 'Ha abandonado el combate.'} {walk === null ? 'Este combate no cuenta.' : walk === side ? 'La victoria es tuya.' : 'Ya te había ganado, así que cuenta como derrota.'}</p>
      {canWait(online) && <button type="button" className="clash-go" onClick={stay}>ESPERARLE AQUÍ</button>}
      <button type="button" className={canWait(online) ? undefined : 'clash-go'} onClick={toMenu}>SALIR AL MENÚ</button>
    </div>}
    {together && !gone && paused && !result && <div className="clash-overlay" role="dialog" aria-modal="true" aria-label="Salir del combate">
      <h2>EL COMBATE SIGUE</h2><p>Contra un amigo no hay pausa.</p>
      <button type="button" className="clash-go" onClick={resume}>VOLVER AL COMBATE</button>
      <button type="button" onClick={() => update({ muted: !setup.muted })}>{setup.muted ? 'ACTIVAR SONIDO' : 'SILENCIAR'}</button>
      <button type="button" onClick={toMenu}>ABANDONAR</button>
    </div>}
    {!together && paused && !result && !panel && <div className="clash-overlay" role="dialog" aria-modal="true" aria-label="Pausa">
      <h2>PAUSA</h2>
      <button type="button" className="clash-go" onClick={resume}>CONTINUAR</button>
      <button type="button" onClick={() => { giveUp(); setMatchId(id => id + 1) }}>{watching ? 'VER DESDE EL PRINCIPIO' : 'REINICIAR'}</button>
      {!watching && <button type="button" onClick={() => setPanel('moves')}>GOLPES</button>}
      {!watching && <button type="button" onClick={() => setPanel('settings')}>AJUSTES</button>}
      <button type="button" className="clash-leave" onClick={toMenu}>SALIR AL MENÚ</button>
      {bout.daily && !watching && <small>Reiniciar o salir cuenta como intento.</small>}
    </div>}
    {result && guest && <div className="clash-overlay" role="dialog" aria-modal="true" aria-label="Fin de la repetición">
      <h2>{result.winner === 'draw' ? 'EMPATE' : `GANA ${names[result.winner]}`}</h2>
      <p>{result.text}</p>
      {visitDare && <button type="button" className="clash-go" onClick={() => takeOn(visitDare)}>SUPERA ESTE K.O.<small>{visitDare.mark.points} PUNTOS</small></button>}
      <button type="button" className={visitDare ? undefined : 'clash-go'} onClick={() => answer(guest)}>TE TOCA CONTRA {names[guest.winner === 0 ? 0 : 1]}</button>
      <button type="button" onClick={() => setMatchId(id => id + 1)}>VER OTRA VEZ</button>
      <button type="button" onClick={toMenu}>SALIR AL MENÚ</button>
    </div>}
    {result && !watching && !gone && <div className="clash-overlay clash-result" role="dialog" aria-modal="true" aria-label="Fin del combate" onClickCapture={e => { if (performance.now() - ended.current < RESULT_WAIT) e.stopPropagation() }} style={{ '--c': FIGHTERS[bout.fighters[result.winner === 1 ? 1 : 0]].color } as CSSProperties}>
      {result.winner !== 'draw' && <img key={bout.fighters[result.winner]} className="clash-champ" src={fighterArt(bout.fighters[result.winner])} alt="" width={262} height={560} decoding="async" />}
      <h2>{champion ? '¡CAMPEÓN DE LA PISTA!' : result.winner === 'draw' ? 'EMPATE' : together ? (won ? '¡GANAS!' : 'GANA TU RIVAL') : result.winner === 0 ? (versus ? 'GANA P1' : '¡GANAS!') : (versus ? 'GANA P2' : `TE GANA ${names[1]}`)}</h2>
      <p className="clash-said">{result.text}</p>
      {news.length > 0 && <div className="clash-prize" role="status"><Stars n={starsOf(club, bout.fighters[side])} />{news.map(i => <p key={i}><b>¡PRUEBA SUPERADA!</b> {trialsOf(bout.fighters[side])[i].prize}</p>)}</div>}
      {near && !result.tip && !news.length && <p className="clash-near">{near}</p>}
      {bout.dare && <p className="clash-dare" role="status"><b>{won && myMark ? myMark.points > bout.dare.mark.points ? '¡K.O. SUPERADO!' : myMark.points === bout.dare.mark.points ? 'EMPATE A PUNTOS' : `TE FALTARON ${bout.dare.mark.points - myMark.points}` : `A BATIR: ${bout.dare.mark.points}`}</b>{won && myMark ? `Tú ${myMark.points}, tu colega ${bout.dare.mark.points}.` : 'Primero hay que ganar la ronda.'}</p>}
      {result.tip && <p className="clash-tip"><b>CONSEJO</b> {result.tip}</p>}
      {setup.mode === 'cpu' && !bout.dare && won && <small>Ganados a la máquina: {record.wins}</small>}
      {together && online && <><small>En esta sala: tú {online.wins[side]}, tu rival {online.wins[side === 0 ? 1 : 0]}</small>
        {online.status === 'left' || online.status === 'broken' ? <><small role="status">Tu rival se ha ido.</small>{canWait(online) && <button type="button" className="clash-go" onClick={stay}>ESPERARLE AQUÍ</button>}</> : <button type="button" className="clash-go" disabled={online.ready[side]} onClick={() => { prepare(); room.current?.ready() }}>{online.ready[side] ? online.queue ? 'EN LA COLA…' : 'ESPERANDO A TU RIVAL…' : online.ready[side === 0 ? 1 : 0] ? 'TU RIVAL QUIERE LA REVANCHA' : 'REVANCHA'}</button>}{(online.quiet || online.cut) && online.status === 'over' && <small role="status">{online.cut ? 'Te has quedado sin red. Volviendo…' : 'Tu rival está fuera un momento. Si vuelve, la revancha sigue en pie.'}</small>}{online.queue !== 0 && online.status === 'over' && <small role="status">{turnText(online.queue)}</small>}</>}
      {bout.rung && <small>{champion ? `ARCADE completado con ${FIGHTERS[bout.fighters[0]].name}. Mejor marca: ${continues(arcade.cleared[bout.fighters[0]] ?? 0)}.` : won ? `Llevas ${bout.step + 1} de ${ARCADE_STEPS}. Siguiente: ${FIGHTERS[arcadeLadder(bout.fighters[0])[bout.step + 1].rival].name}.` : 'No pierdes el sitio: el mismo rival te espera.'}</small>}
      {bout.daily && <DailyCard daily={bout.daily} view={dailyView(daily, bout.daily.day)} save={daily} />}
      {champion && <button type="button" className="clash-go" onClick={() => setEnding(bout.fighters[0])}>VER EL FINAL</button>}
      {stuck && <button type="button" className="clash-softer" onClick={softer}>{bout.rung ? 'QUE AFLOJE UN POCO' : `BAJAR A ${DIFFICULTY_LABEL[SOFTER[setup.difficulty]]}`}</button>}
      {bout.rung ? !champion && <button type="button" className="clash-go" onClick={() => open(arcade)}>{won ? 'SIGUIENTE COMBATE' : 'CONTINUAR'}</button> : !together && <button type="button" className="clash-go" onClick={() => { if (bout.daily && bout.daily.day !== dayKey(new Date())) toMenu(); else setMatchId(id => id + 1) }}>{bout.daily || bout.dare ? 'OTRO INTENTO' : 'REVANCHA'}</button>}
      {job && <button type="button" onClick={() => void share.send()}>{bout.dare && won ? 'DEVOLVER EL RETO' : 'COMPARTIR'}</button>}
      {last && !together && <button type="button" onClick={rewatch}>VER EL K.O.</button>}
      <button type="button" className="clash-leave" onClick={toMenu}>SALIR AL MENÚ</button>
      {share.note && <small role="status">{share.note}</small>}
    </div>}
  </section>
}

/** Rule of the day and what you have got out of it so far. */
function DailyCard({ daily, view, save }: { daily: Daily; view: ReturnType<typeof dailyView>; save: DailySave }) {
  const [name, how] = RULES[daily.rule], next = dailyFor(dayAfter(daily.day)), seal = nextSeal(save), left = seal ? seal.days - view.streak : 0
  return <div className="clash-daily">
    <strong>{name}</strong><span>{how}</span>
    <b role="img" aria-label={`${view.stars} de 3 estrellas`}>{[0, 1, 2].map(i => <i key={i} data-on={i < view.stars || undefined}>★</i>)}</b>
    <small>★ ganar · ★ sin perder ronda · ★ con media vida o más</small><small className="clash-daily-why">Pelear cada día suma racha, ganes o pierdas. Un día suelto a la semana se perdona.</small>
    <small>{view.tries === 0 ? 'Hoy todavía no lo has intentado.' : `${view.tries} ${view.tries === 1 ? 'intento' : 'intentos'} hoy.`}{view.streak > 0 ? ` Racha: ${view.streak} ${view.streak === 1 ? 'día' : 'días'}.` : ''} Cambia a medianoche.{seal && view.streak > 0 ? ` ${left === 1 ? 'Te falta 1 día' : `Te faltan ${left} días`} para el marco «${seal.name}».` : ''}</small>
    <p className="clash-tomorrow"><b>MAÑANA</b>{next.fighters.map(id => <img key={id} src={fighterFace(id)} alt="" width={96} height={96} decoding="async" />)}<span>{FIGHTERS[next.fighters[0]].name} contra {FIGHTERS[next.fighters[1]].name} · {RULES[next.rule][0]}</span></p>
  </div>
}

/** What becomes of the champion, told in three lines. */
function ClashEnding({ id, wear, look, reduced, onDone, onShare, note }: { id: FighterId; wear: Wear; look: Setup['look']; reduced: boolean; onDone: () => void; onShare: () => void; note: string }) {
  const f = FIGHTERS[id], { title, lines, place } = ENDINGS[id], art = <img src={fighterArt(id)} alt="" width={262} height={560} decoding="async" />
  return <section className="clash clash-ending" data-look={look} style={{ '--c': f.color } as CSSProperties} aria-label={`TEKNO K.O. — Final de ${f.name}`}>
    {look === '3d' ? <ClashPodium fighters={[id]} pose="win" wear={wear} place={place} reduced={reduced}>{art}</ClashPodium> : art}
    <div className="clash-ending-text">
      <small>EL FINAL DE {f.name}</small><h2>{title}</h2>
      {lines.map((l, i) => <p key={l} style={{ '--i': i } as CSSProperties}>{l}</p>)}
      <div className="clash-ending-go"><button type="button" onClick={onShare}>COMPARTIR</button><button type="button" className="clash-go" onClick={onDone}>FIN</button></div>
      {note && <small role="status">{note}</small>}
    </div>
  </section>
}

/** Someone sent a replay: who fights, and one button. */
function ClashVisit({ visit, dare, onDare, onWatch, onMenu }: { visit: Finale | 'old' | 'broken'; dare: Dare | null; onDare(d: Dare): void; onWatch(f: Finale): void; onMenu(): void }) {
  const film = typeof visit === 'object' ? visit : null
  return <section className="clash clash-visit" aria-label="TEKNO K.O. — Repetición">
    <h1>TEKNO <span>K.O.</span></h1>
    {film ? <>
      <div className="clash-visit-pair">{film.tape.fighters.map(id => <figure key={id} style={{ '--c': FIGHTERS[id].color } as CSSProperties}><img src={fighterFace(id)} alt="" width={96} height={96} /><figcaption>{FIGHTERS[id].name}</figcaption></figure>)}<b>VS</b></div>
      <p>Te han enviado el final de esta pelea.</p>
      {dare && <p className="clash-dare"><b>{dare.mark.points} PUNTOS</b>{FIGHTERS[dare.fighters[0]].name} ganó con el {dare.mark.life} % de vida y {dare.mark.seconds} s de sobra.</p>}
      <button type="button" className="clash-go" onClick={() => onWatch(film)}>VER EL K.O.</button>
      {dare && <button type="button" onClick={() => onDare(dare)}>SUPERA ESTE K.O.</button>}
    </> : <p role="alert">{visit === 'old' ? 'Esta repetición es de otra versión del juego y ya no se puede ver.' : 'El enlace está incompleto. Pide que te lo envíen otra vez.'}</p>}
    <button type="button" className={film ? undefined : 'clash-go'} onClick={onMenu}>{film ? 'IR AL JUEGO' : 'JUGAR'}</button>
  </section>
}
