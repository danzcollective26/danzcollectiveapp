import { useBackStep } from '../backStep'
import { useEffect, useRef, useState } from 'react'
import { wantsDaily } from '../dailyBoard'
import ArcadeLobby from '../ArcadeLobby'
import SelectionReel from '../SelectionReel'
import { useAuth } from '../../auth/AuthProvider'
import { useIdentity } from '../../auth/useIdentity'
import { aiAction, apply, asFriendly, lapsToClose, cardLabel, cardOf, pairName, partnerOf, specialName, SPECIALS, colorName, COLORS, createHotseat, createMatch, humanWon, nameOf, PEEK_FINE, legalPlays, needsHuman, personaOf, QUICK_MS, seatName, stepAi, timeUp, symbolName, SYMBOLS, type Level, type SeisState, type Special, withRules, type HouseRules } from './engine.ts'
import { earnedLogros, GOLD_AT, LOGROS, readLogros, unlockLogros, type LogroId, chooseSeisBack, chooseSeisFelt, readSeisFelt, unlockedFelts, SEIS_FELTS, dailyDay, dailySeed, readDaily, readSeisProgress, recordDaily, recordSeisResult, unlockedBacks, type SeisDaily, readLifetime, recordLifetime, SHOUTS, readShout, chooseShout, shoutText } from './progress.ts'
import YeppoMascot from '../../yeppo/YeppoMascot'
import { SPECIAL_INFO } from './cardInfo'
import { Card, CardBack, ColorPip, SPECIAL_QUIP } from './cardArt'
import { playToy, type SeisToy, musicOn, setMusicOn, startMusic, stopMusic, RIVAL_TALK, rivalReaction, awardsFor, blankStats, diffTable, playCue, readMet, rememberMet, seisMuted, setSeisMuted, tally, type SeisStats } from './feel.ts'
import { createLesson, nextLesson, raceLine, stepOf, whatFits, whyFits } from './lesson.ts'
import { shareResult } from './share.ts'
import './seis.css'

const LENGTHS = [{ id: 'full', name: 'MESA COMPLETA', note: 'Hasta que alguien se quede sin cartas.' }, { id: 'quick', name: 'RÁPIDA · 3 MIN', note: 'Al acabar el tiempo gana quien tenga menos cartas. Solo práctica.' }]
const LEVELS: { id: Level; name: string; note: string }[] = [
  { id: 'facil', name: 'FÁCIL', note: 'Juega casi al azar y a veces se olvida el SEIS.' },
  { id: 'normal', name: 'NORMAL', note: 'Prioriza números altos y cartas especiales.' },
  { id: 'dificil', name: 'DIFÍCIL', note: 'Piensa cada jugada por adelantado. En la práctica, además, los rivales empiezan con una carta menos que tú.' },
]
const RIVALS = [
  { id: '1', name: '1 RIVAL', note: 'Una mesa corta.' },
  { id: '2', name: '2 RIVALES', note: 'Más jaleo, mismas reglas.' },
  { id: '3', name: '3 RIVALES', note: 'La mesa llena.' },
]
const MODES = [
  { id: 'aprende', name: 'APRENDE CON YEPPO', note: 'Una partida corta: Yeppo te enseña una cosa en cada turno.' },
  { id: 'ia', name: 'CONTRA LA IA', note: 'Tú contra 1-3 rivales de Yeppo.' },
  { id: 'movil', name: 'PASA EL MÓVIL', note: '2-4 personas, un solo móvil. Tus cartas solo se ven cuando tú lo pides.' },
  { id: 'reto', name: 'RETO DEL DÍA', note: 'La misma mesa para todo el mundo hoy: 2 rivales, nivel normal. Compara con tus amigos.' },
]
const HOUSE: { id: keyof HouseRules; name: string; note: string }[] = [
  { id: 'basic', name: 'MESA BÁSICA', note: 'Solo 6 especiales fáciles (cambios de color, Jacks, Drop y cambio de sentido). Ideal para quien empieza.' },
  { id: 'chain', name: 'RONDA ENCADENADA', note: 'Si te cae un Doble Jack o un Jack Gordo, puedes devolverlo con otro y la ronda sube.' },
  { id: 'swap', name: 'CAMBIO DE PAREJA', note: 'Quien juega un 6 normal puede cambiar su mano entera con la de otra persona. Caos garantizado.' },
  { id: 'casa', name: 'LA CASA ELIGE', note: 'Se juega por rondas con marcador: quien gana una ronda elige la regla de la siguiente.' },
  { id: 'barra', name: 'BARRA LIBRE', note: 'Al robar, sigues robando hasta poder jugar (máximo 6). Las manos crecen rápido: partidas más largas y más crueles.' },
]
const SEATS = [
  { id: '2', name: '2 JUGADORES', note: 'Mano a mano.' },
  { id: '3', name: '3 JUGADORES', note: 'Trío de madrugada.' },
  { id: '4', name: '4 JUGADORES', note: 'La mesa llena.' },
]
const MODE_ART: Record<string, string> = { aprende: '/arcade/seis/av-conservadora.webp', ia: '/arcade/seis/av-agresiva.webp', movil: '/arcade/seis/felt.webp', reto: '/arcade/seis-cover-v1.webp' }
const SETUP_KEY = 'danz-seis-setup-v1'
/** Set once the guided game is finished or the person picks another mode: until then SEIS opens on it. */
const LESSON_KEY = 'danz-seis-lesson-v1'
const lessonDone = () => { try { localStorage.setItem(LESSON_KEY, '1') } catch { /* optional */ } }
function readSetup() {
  const fallback = { rivals: '1', level: 'normal' as Level, prize: 'local', length: 'full', mode: 'ia', seats: '3', names: ['', '', '', ''], teams: false }
  try {
    const raw = JSON.parse(localStorage.getItem(SETUP_KEY) ?? '{}') as Partial<typeof fallback>
    const pick = <T extends string>(value: unknown, list: readonly { id: string }[], or: T) => (typeof value === 'string' && list.some(item => item.id === value) ? value : or) as T
    return {
      rivals: pick(raw.rivals, RIVALS, fallback.rivals), level: pick<Level>(raw.level, LEVELS, fallback.level), prize: pick(raw.prize, PRIZES, fallback.prize),
      length: pick(raw.length, LENGTHS, fallback.length), mode: pick(raw.mode, MODES, fallback.mode), seats: pick(raw.seats, SEATS, fallback.seats),
      names: Array.isArray(raw.names) ? [0, 1, 2, 3].map(i => String(raw.names?.[i] ?? '').slice(0, 14)) : fallback.names, teams: raw.teams === true,
    }
  } catch { return fallback }
}
const HOLD_MS = 650
const TURN_MS = 10000
const TOYS: { id: SeisToy; icon: string; label: string }[] = [{ id: 'vinyl', icon: '💿', label: 'Vinilo: haz scratch' }, { id: 'glass', icon: '🥂', label: 'Vaso: brindis' }, { id: 'ball', icon: '🪩', label: 'Bola de discoteca' }]
const PRIZES = [
  { id: 'local', name: 'PRÁCTICA', note: 'En este navegador. No suma DANZPOINTS.' },
  { id: 'ranked', name: 'CON PREMIO', note: 'El servidor rejuega la partida y decide los puntos.' },
]

export default function SeisGame({ onBack }: { onBack: () => void }) {
  const auth = useAuth()
  const identity = useIdentity()
  // The lobby replays the last setup: everything below is remembered in this browser.
  const [saved] = useState(readSetup)
  const [rivals, setRivals] = useState(saved.rivals)
  const [level, setLevel] = useState<Level>(saved.level)
  const [prize, setPrize] = useState(saved.prize)
  const [length, setLength] = useState(saved.length)
  const [mode, setMode] = useState(() => { if (wantsDaily()) return 'reto'; try { return localStorage.getItem(LESSON_KEY) || readSeisProgress().wins > 0 ? saved.mode : 'aprende' } catch { return saved.mode } })
  const [seats, setSeats] = useState(saved.seats)
  const [names, setNames] = useState(saved.names)
  const [house, setHouse] = useState<HouseRules>(() => { try { return JSON.parse(localStorage.getItem('danz-seis-house-v1') ?? '{}') as HouseRules } catch { return {} } })
  const toggleHouse = (id: keyof HouseRules) => setHouse(current => { const next = { ...current, [id]: !current[id] }; try { localStorage.setItem('danz-seis-house-v1', JSON.stringify(next)) } catch { /* optional */ } return next })
  const [teams, setTeams] = useState(saved.teams)
  useEffect(() => { try { localStorage.setItem(SETUP_KEY, JSON.stringify({ rivals, level, prize, length, mode: mode === 'aprende' ? 'ia' : mode, seats, names, teams })) } catch { /* optional */ } }, [rivals, level, prize, length, mode, seats, names, teams])
  // SE-TOYS: optional 10 s turn clock in pasa el móvil, the chosen SEIS shout, table toys and holo specials.
  const [turnClock, setTurnClock] = useState(() => { try { return localStorage.getItem('danz-seis-clock-v1') === '1' } catch { return false } })
  const [turnLeft, setTurnLeft] = useState<number | null>(null)
  const [toy, setToy] = useState<{ id: SeisToy; key: number } | null>(null)
  const holoSalt = useRef(Math.floor(Math.random() * 1e9))
  // Aprende con Yeppo: each coach tip shows while it applies and retires once the player has done it.
  const coachDone = useRef<Set<string>>(new Set())
  const coachLast = useRef<string | null>(null)
  const [learning, setLearning] = useState(false)
  // La casa elige: rounds with a scoreboard; the round winner picks the next rule.
  const [series, setSeries] = useState<{ scores: number[]; round: number; rule: keyof HouseRules | null } | null>(null)
  const seriesKey = useRef('')
  const [daily, setDaily] = useState<SeisDaily>(() => readDaily())
  const dailyRun = useRef<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [logros, setLogros] = useState(readLogros)
  const [lifetime, setLifetime] = useState(readLifetime)
  const [fresh, setFresh] = useState<LogroId[]>([])
  const logroKey = useRef('')
  const [music, setMusic] = useState(musicOn)
  const [talk, setTalk] = useState<{ seat: number; text: string; key: number } | null>(null)
  const talkTimer = useRef<number | null>(null)
  const handRef = useRef<HTMLDivElement | null>(null)
  // Pasa el móvil: whose hand is on screen (null = covered at the start), who handed the phone over,
  // whether the fine can still be claimed this turn, and the hold-to-reveal progress.
  const [viewer, setViewer] = useState<number | null>(null)
  const [passFrom, setPassFrom] = useState<number | null>(null)
  const [peekOpen, setPeekOpen] = useState(false)
  const [snitch, setSnitch] = useState(false)
  const [holding, setHolding] = useState(false)
  const holdTimer = useRef<number | null>(null)
  const [quickLeft, setQuickLeft] = useState<number | null>(null)
  const [progress, setProgress] = useState(readSeisProgress)
  const [felt, setFelt] = useState(() => readSeisFelt(readSeisProgress()))
  const [shout, setShout] = useState(() => readShout(readSeisProgress(), readLogros().size))
  const [match, setMatch] = useState<SeisState | null>(null)
  const [paused, setPaused] = useState(false)
  const [notice, setNotice] = useState('')
  const [serverNote, setServerNote] = useState('')
  const [reduced, setReduced] = useState(false)
  const [selected, setSelected] = useState<number | null>(null)
  const [tutorial, setTutorial] = useState<number | null>(() => { try { return localStorage.getItem('danz-seis-tutorial-v1') ? null : 0 } catch { return null } })
  const closeTutorial = () => { setTutorial(null); try { localStorage.setItem('danz-seis-tutorial-v1', '1') } catch { /* optional */ } }
  const actions = useRef<string[]>([])
  const taught = useRef(new Set<string>())
  const ticket = useRef<{ id: string } | null>(null)
  const recorded = useRef('')
  const live = useRef<SeisState | null>(null)
  const alive = useRef(true)
  live.current = match
  // SE-JUICE: sound, vibration and the SEIS / rooster moments come from diffing each table change.
  const [muted, setMuted] = useState(seisMuted)
  const [moment, setMoment] = useState<{ kind: 'seis' | 'rooster'; who: number; key: number } | null>(null)
  const [wave, setWave] = useState(0)
  const [landFrom, setLandFrom] = useState<'me' | 'rival'>('rival')
  const seen = useRef<SeisState | null>(null)
  const momentTimer = useRef<number | null>(null)
  // SE-SOCIAL: per-seat stats for the joke awards, notes left when passing the phone, first-time special intros.
  const stats = useRef<SeisStats[]>([])
  const [note, setNote] = useState<{ from: number; to: number; emoji: string } | null>(null)
  const [inbox, setInbox] = useState<{ from: number; emoji: string } | null>(null)
  const [intro, setIntro] = useState<Special | null>(null)
  const met = useRef<Set<string>>(readMet())

  useEffect(() => { alive.current = true; return () => { alive.current = false } }, [])
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReduced(media.matches)
    sync(); media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [])
  useEffect(() => {
    const hide = () => { if (document.hidden) setPaused(true) }
    document.addEventListener('visibilitychange', hide)
    return () => document.removeEventListener('visibilitychange', hide)
  }, [])
  useEffect(() => {
    if (!match || paused || tutorial !== null || intro !== null || match.phase === 'over' || needsHuman(match)) return
    const timer = window.setTimeout(() => setMatch(current => current && current.phase !== 'over' && !needsHuman(current) ? stepAi(current) : current), reduced ? 0 : 420)
    return () => window.clearTimeout(timer)
  }, [match, paused, tutorial, intro, reduced])
  useEffect(() => {
    if (!match || match.phase !== 'over' || match.names) return
    const key = `${match.rng}:${match.step}:${match.winner}`
    if (recorded.current === key) return
    recorded.current = key
    setProgress(recordSeisResult(humanWon(match), match.perfect))
    if (dailyRun.current) setDaily(recordDaily(dailyRun.current, humanWon(match), match.step))
  }, [match])
  useEffect(() => {
    if (!match || match.phase !== 'over' || !series || match.winner === null) return
    const key = `${match.rng}:${match.step}:${match.winner}`
    if (seriesKey.current === key) return
    seriesKey.current = key
    const w = match.winner
    setSeries(current => current && { ...current, scores: current.scores.map((score, i) => i === w || (match.teams && i === partnerOf(w)) ? score + 1 : score) })
  }, [match, series])
  const playing = Boolean(match) && match?.phase !== 'over' && !paused
  useEffect(() => {
    if (music && playing) startMusic(); else stopMusic()
  }, [music, playing])
  useEffect(() => () => stopMusic(), [])
  // SE-AUDIT: with a long hand, bring the first playable card into view when the turn starts.
  const turnKey = match ? `${match.step}:${match.current}:${viewer}` : ''
  useEffect(() => {
    const hand = handRef.current
    if (!hand || hand.scrollWidth <= hand.clientWidth + 4) return
    const first = hand.querySelector<HTMLElement>('.seis-play.is-ok')
    if (!first) return
    hand.scrollTo({ left: Math.max(0, first.offsetLeft - hand.clientWidth / 2 + first.offsetWidth / 2), behavior: reduced ? 'auto' : 'smooth' })
  }, [turnKey, reduced])
  // SE-LOGROS: evaluated once per finished table, solo and pasa el móvil alike.
  useEffect(() => {
    if (!match || match.phase !== 'over') return
    const key = `${match.rng}:${match.step}:${match.winner}`
    if (logroKey.current === key) return
    logroKey.current = key
    const me = stats.current[0]
    const fines = stats.current.reduce((sum, seat) => sum + (seat?.fines ?? 0), 0)
    const got = unlockLogros(earnedLogros({ solo: !match.names, won: humanWon(match), perfect: match.perfect, daily: Boolean(dailyRun.current), streak: readSeisProgress().streak, teams: Boolean(match.teams), drawn: me?.drawn ?? 0, jacks: me?.jacks ?? 0, maxHand: me?.maxHand ?? 0, forgot: me?.forgot ?? 0, colors: me?.colors ?? 0, fines }))
    setFresh(got)
    if (learning) lessonDone()
    setLifetime(recordLifetime({ hot: Boolean(match.names), won: humanWon(match), steps: match.step, seis: me?.seis ?? 0, specials: me?.specials ?? 0, drawn: me?.drawn ?? 0, colors: me?.colors ?? 0 }))
    if (got.length) { setLogros(readLogros()); playCue('win') }
  }, [match])
  useEffect(() => {
    const current = ticket.current
    if (!match || match.phase !== 'over' || !current || !auth.client) return
    const log = actions.current.join(',')
    const abort = new AbortController()
    void (async () => {
      try {
        const response = await auth.client!.rpc('danz_seis_submit', { p_id: current.id, p_actions: log }).abortSignal(abort.signal)
        const value = object(response.data)
        if (response.error || value.saved !== true || !Number.isSafeInteger(value.points)) throw new Error('invalid')
        if (alive.current) setServerNote(value.won === true ? `El servidor ha validado la victoria: ${value.points} DANZPOINTS (${String(value.reason)}).` : 'El servidor ha revisado la partida y no concede puntos.')
      } catch {
        if (abort.signal.aborted || !alive.current) return
        setServerNote('La partida ha terminado aquí. El servidor no ha concedido puntos.')
      }
    })()
    return () => abort.abort()
  }, [match, auth.client])

  useEffect(() => {
    const prev = seen.current
    seen.current = match
    if (!match) return
    const fx = diffTable(prev, match)
    if (prev && match.step >= prev.step) tally(stats.current, prev, match, fx)
    const top = match.discard[0]
    const special = top !== undefined && top !== prev?.discard[0] ? cardOf(top).special : undefined
    // Your own card already explained itself when you tapped it: only the others' get presented.
    if (prev && special && !met.current.has(special)) { met.current.add(special); rememberMet(met.current); if (match.names || fx.from !== 0) setIntro(special) }
    if (fx.from !== null) setLandFrom(match.names ? 'me' : fx.from === 0 ? 'me' : 'rival')
    if (fx.cues.includes('color')) setWave(w => w + 1)
    const who = fx.seis ?? fx.rooster
    if (who !== null) {
      setMoment({ kind: fx.seis !== null ? 'seis' : 'rooster', who, key: match.step })
      if (momentTimer.current) window.clearTimeout(momentTimer.current)
      momentTimer.current = window.setTimeout(() => setMoment(null), reduced ? 1200 : 1700)
    }
    fx.cues.forEach(cue => playCue(cue))
    const reaction = rivalReaction(prev, match, fx)
    const persona = reaction ? personaOf(reaction.seat) : null
    if (reaction && persona) {
      const lines = RIVAL_TALK[persona.style][reaction.mood]
      setTalk({ seat: reaction.seat, text: lines[(match.step + reaction.seat) % lines.length], key: match.step })
      if (talkTimer.current) window.clearTimeout(talkTimer.current)
      talkTimer.current = window.setTimeout(() => setTalk(null), 2600)
    }
  }, [match, reduced])
  useEffect(() => () => { if (momentTimer.current) window.clearTimeout(momentTimer.current); if (talkTimer.current) window.clearTimeout(talkTimer.current); if (holdTimer.current) window.clearTimeout(holdTimer.current) }, [])

  // SE1 quick game: the countdown stops while paused, in the tutorial or once the table is over.
  useEffect(() => {
    if (!match || quickLeft === null || paused || tutorial !== null || intro !== null || match.phase === 'over') return
    const id = window.setInterval(() => setQuickLeft(left => {
      if (left === null) return left
      const next = left - 250
      if (next <= 0) { setMatch(current => current ? timeUp(current) : current); return 0 }
      return next
    }), 250)
    return () => window.clearInterval(id)
  }, [match?.phase, quickLeft === null, paused, tutorial, intro])

  async function start(round?: HouseRules) {
    const opponents = Number(rivals)
    const rules = round ?? house
    const friendly = mode === 'movil' || (mode === 'ia' && prize === 'local')
    if (!round) setSeries(friendly && house.casa ? { scores: [0, 0, 0, 0], round: 1, rule: null } : null)
    setNotice(''); setServerNote(''); actions.current = []; ticket.current = null; recorded.current = ''; setPaused(false)
    setQuickLeft((prize === 'local' || mode === 'movil') && mode !== 'reto' && length === 'quick' ? QUICK_MS : null)
    dailyRun.current = null; setCopied(false); setLearning(mode === 'aprende')
    setViewer(null); setPassFrom(null); setPeekOpen(false); setSnitch(false); setSelected(null); setNote(null); setInbox(null); setIntro(null); setFresh([]); stats.current = []; setTurnLeft(null); holoSalt.current = Math.floor(Math.random() * 1e9)
    coachDone.current = new Set(); coachLast.current = null; taught.current = new Set()
    if (mode === 'aprende') {
      closeTutorial()
      setQuickLeft(null)
      setMatch(createLesson(1 + Math.floor(Math.random() * 2147483646)))
      return
    }
    if (mode === 'reto') {
      const day = dailyDay()
      dailyRun.current = day
      setDaily(readDaily(day))
      setMatch(createMatch(dailySeed(day), 2, 'normal'))
      return
    }
    if (mode === 'movil') {
      setMatch(asFriendly(withRules(createHotseat(1 + Math.floor(Math.random() * 2147483646), names.slice(0, Number(seats)), teams && seats === '4'), rules)))
      return
    }
    if (prize === 'local') {
      setMatch(asFriendly(withRules(createMatch(1 + Math.floor(Math.random() * 2147483646), opponents, level), rules)))
      return
    }
    if (!auth.user || !identity.data?.verified || !auth.client) {
      setNotice('Para el premio hacen falta correo confirmado e Instagram verificado. La práctica sigue abierta.')
      setMatch(null)
      return
    }
    const id = crypto.randomUUID()
    const alias = `DANZER-${auth.user.id.slice(0, 4).toUpperCase()}`
    const response = await auth.client.rpc('danz_seis_start', { p_id: id, p_opponents: opponents, p_level: level, p_alias: alias })
    const value = object(response.data)
    const seed = Number(value.seed)
    if (response.error || value.id !== id || !Number.isSafeInteger(seed) || seed < 1 || value.level !== level || Number(value.opponents) !== opponents) {
      setNotice(response.error?.code === '42501' ? 'Confirma el correo y verifica Instagram para optar al premio.' : 'No se ha podido preparar la partida puntuable.')
      setMatch(null)
      return
    }
    ticket.current = { id }
    setMatch(createMatch(seed, opponents, level))
  }

  function act(action: string) {
    const current = live.current
    if (!current || !needsHuman(current)) return
    const next = apply(current, action)
    if (!next.ok) return
    if (ticket.current) actions.current.push(action)
    if (/^x\d$/.test(action)) { const i = Number(action[1]); stats.current[i] = { ...(stats.current[i] ?? blankStats()), fines: (stats.current[i]?.fines ?? 0) + 1 } }
    setInbox(null)
    if (!action.startsWith('x')) { setPeekOpen(false); setSnitch(false) }
    live.current = next.state
    setMatch(next.state)
  }
  // Turn clock ran out: draw in play, stay silent on SEIS, otherwise the AI picks for you.
  function autoAct() {
    const current = live.current
    if (!current || !needsHuman(current) || current.phase === 'over') return
    if (current.phase === 'play') { act('d'); return }
    if (current.phase === 'seis') { act('n'); return }
    const draft = structuredClone(current)
    const next = apply({ ...current, rng: draft.rng }, aiAction(draft))
    if (!next.ok) return
    setInbox(null); setPeekOpen(false); setSnitch(false)
    live.current = next.state
    setMatch(next.state)
  }

  const clockOn = Boolean(match && match.names && turnClock && match.phase !== 'over' && needsHuman(match) && viewer === (match.phase === 'seis' ? match.caller ?? 0 : match.current) && !paused && tutorial === null && intro === null && !snitch)
  useEffect(() => {
    if (!clockOn) { setTurnLeft(null); return }
    const deadline = Date.now() + TURN_MS
    let lastSecond = 11
    setTurnLeft(TURN_MS)
    const id = window.setInterval(() => {
      const left = Math.max(0, deadline - Date.now())
      const second = Math.ceil(left / 1000)
      if (second !== lastSecond && second <= 3 && second > 0) playCue('tick')
      lastSecond = second
      setTurnLeft(left)
      if (left <= 0) { window.clearInterval(id); setTurnLeft(null); autoAct() }
    }, 100)
    return () => window.clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clockOn, turnKey])

  useBackStep(match !== null, () => {
    if (tutorial !== null) closeTutorial()
    else if (intro !== null) setIntro(null)
    else if (paused || match?.phase === 'over') setMatch(null)
    else setPaused(true)
  })

  if (!match) {
    const friendly = (mode === 'ia' && prize === 'local') || mode === 'movil'
    const rulesOn = HOUSE.filter(rule => house[rule.id]).map(rule => rule.name.toLowerCase())
    const summary = mode === 'aprende' ? 'Partida corta · se aprende jugando' : mode === 'reto' ? `Reto del ${dailyLabel(daily.day)} · ${daily.played ? `jugado ${daily.played}×` : 'sin jugar'}`
      : mode === 'movil' ? `${seats} jugadores${teams && seats === '4' ? ' · parejas' : ''}${turnClock ? ' · reloj 10 s' : ''}${rulesOn.length ? ` · ${rulesOn.length} regla${rulesOn.length > 1 ? 's' : ''} de casa` : ''}`
      : `${rivals} rival${rivals === '1' ? '' : 'es'} · ${LEVELS.find(item => item.id === level)?.name.toLowerCase()} · ${prize === 'ranked' ? 'con premio' : 'práctica'}${friendly && rulesOn.length ? ` · ${rulesOn.length} regla${rulesOn.length > 1 ? 's' : ''} de casa` : ''}`
    const modes = MODES.map(item => ({ ...item, image: MODE_ART[item.id], stat: item.id === 'reto' ? (daily.best ? `Mejor ${daily.best}` : daily.played ? 'Jugado' : 'Hoy') : item.id === 'ia' ? `${progress.wins} victorias` : undefined }))
    return <ArcadeLobby title="SEIS" artTitle art="/arcade/seis-cover-v1.webp" accent="#d9ff6b" modesLabel="Modo de SEIS" modes={modes} mode={mode} onMode={id => { lessonDone(); setMode(id) }} summary={summary}
      event={progress.wins === 0 ? <p className="seis-lobby-chip">🎯 Gana quien se quede antes sin cartas</p> : <p className="seis-lobby-chip">🏆 {logros.size}/{LOGROS.length} logros{logros.size < GOLD_AT ? ` · ${GOLD_AT - logros.size} para el dorso de ORO` : ' · dorso de ORO listo'}</p>}
      notice={notice ? <p role="alert" className="seis-note">{notice}</p> : undefined}
      onBack={onBack}
      action={{ label: 'JUGAR AHORA', hint: mode === 'aprende' ? 'No hace falta leer nada antes' : mode === 'reto' ? 'Misma mesa para todos hoy · sin DANZPOINTS' : mode === 'movil' ? 'Un solo móvil · sin DANZPOINTS' : prize === 'ranked' ? '10 DANZPOINTS si el servidor valida la victoria' : 'Práctica local · sin DANZPOINTS', onClick: () => void start() }}
      help={<><h2>QUÉDATE SIN CARTAS.</h2><p>Juega una carta del mismo color o del mismo símbolo. Si no puedes, roba una: si encaja, sale sola.</p><p>Con una carta hay que decir <b>SEIS</b> antes del turno siguiente. Si no, robas dos.</p><p>Las especiales salen sobre cualquier color, menos Jack gordo: solo sobre un Jack o si no tienes otra jugada.</p><small>Yeppo vacila y, a veces, tapa un marrón. La práctica no suma DANZPOINTS. En el modo con premio el servidor reparte la semilla y rejuega tus decisiones.</small></>}
      settings={<div className="menu-setup-stack seis-lobby-settings">
      {mode === 'aprende' ? <p className="seis-note">Cinco cartas y un rival fácil. En cada turno, Yeppo te señala una carta y te dice por qué vale: mismo color, mismo número, especiales y el grito del SEIS. Sin DANZPOINTS.</p> : mode === 'reto' ? <p className="seis-note seis-daily-note">Reto del {dailyLabel(daily.day)}. {daily.played ? `Lo has jugado ${daily.played} ${daily.played === 1 ? 'vez' : 'veces'}${daily.best ? `; tu mejor victoria: ${daily.best} turnos de mesa` : ''}.` : 'Aún no lo has jugado.'} Sin reglas de casa, sin DANZPOINTS. Mañana, mesa nueva.</p> : mode === 'ia' ? <>
        <SelectionReel label="Rivales" choices={RIVALS} value={rivals} onChange={setRivals} />
        <SelectionReel label="Nivel de la IA" choices={LEVELS} value={level} onChange={id => setLevel(id as Level)} />
        <SelectionReel label="Premio" choices={PRIZES} value={prize} onChange={setPrize} />
      </> : <>
        <SelectionReel label="Jugadores" choices={SEATS} value={seats} onChange={setSeats} />
        <div className="seis-names" role="group" aria-label="Nombres de los jugadores">{Array.from({ length: Number(seats) }, (_, i) => <label key={i} style={{ ['--pc' as string]: teams && seats === '4' ? (i % 2 ? '#ff5c8a' : '#c8f04a') : PLAYER_COLOR[i] }}><span>J{i + 1}</span><input value={names[i]} maxLength={14} placeholder={`JUGADOR ${i + 1}`} aria-label={`Nombre del jugador ${i + 1}`} onChange={event => setNames(list => list.map((item, k) => k === i ? event.target.value : item))} /></label>)}</div>
        {seats === '4' && <div className="seis-house" role="group" aria-label="Parejas"><button type="button" aria-pressed={teams} onClick={() => setTeams(value => !value)}><b>{teams ? '✓ ' : ''}PAREJAS 2 CONTRA 2</b><span>J1 y J3 contra J2 y J4, sentados en frente. Si uno de la pareja se queda sin cartas, gana la pareja. El Doble Jack siempre le cae al rival.</span></button></div>}
        <div className="seis-house" role="group" aria-label="Reloj de turno"><button type="button" aria-pressed={turnClock} onClick={() => setTurnClock(value => { try { localStorage.setItem('danz-seis-clock-v1', value ? '0' : '1') } catch { /* optional */ } return !value })}><b>{turnClock ? '✓ ' : ''}RELOJ DE TURNO · 10 S</b><span>Cada persona tiene 10 segundos desde que ve sus cartas. Si se acaba el tiempo, roba una (y si tenía que cantar SEIS, se le olvida).</span></button></div>
        <p className="seis-note">Al acabar cada turno la mesa se tapa y dice a quién pasar el móvil. Solo esa persona mantiene pulsado para ver sus cartas. Si alguien destapa una mano ajena: <b>MULTA DEL PORTERO</b> (roba {PEEK_FINE} y pierde su próximo turno).</p>
      </>}
      {((mode === 'ia' && prize === 'local') || mode === 'movil') && <div className="seis-house" role="group" aria-label="Reglas de casa"><small>REGLAS DE CASA (solo en partidas amistosas)</small>{HOUSE.map(rule => <button key={rule.id} type="button" aria-pressed={Boolean(house[rule.id])} onClick={() => toggleHouse(rule.id)}><b>{house[rule.id] ? '✓ ' : ''}{rule.name}</b><span>{rule.note}</span></button>)}</div>}
      {((mode === 'ia' && prize === 'local') || mode === 'movil') && <SelectionReel label="Duración" choices={LENGTHS} value={length} onChange={setLength} />}
      {mode === 'ia' && <p className="seis-note">Victorias en este navegador: {progress.wins}. Racha: {progress.streak}. SEIS perfectos: {progress.perfect}.</p>}
        <h3>Estilo</h3>
        <div className="menu-settings" role="group" aria-label="Dorso de carta">{unlockedBacks(progress).map(item => <button key={item.id} type="button" aria-pressed={progress.back === item.id} onClick={() => setProgress(chooseSeisBack(item.id))}>{item.name}</button>)}<small>Los dorsos se desbloquean a la 1, 3 y 7 victorias locales. No cambian las reglas ni los puntos.</small><div className="seis-felts" role="group" aria-label="Tapete">{SEIS_FELTS.map(item => { const open = unlockedFelts(progress).some(other => other.id === item.id); return <button key={item.id} type="button" data-felt={item.id} disabled={!open} aria-pressed={felt === item.id} onClick={() => setFelt(chooseSeisFelt(progress, item.id))}><i aria-hidden="true" /><b>{item.name}</b><span>{open ? item.note : `Se desbloquea con ${item.wins} victorias.`}</span></button> })}</div><div className="seis-shouts" role="group" aria-label="Grito del SEIS"><small>TU GRITO DEL SEIS</small>{SHOUTS.map(item => { const open = item.open(progress, logros.size); return <button key={item.id} type="button" disabled={!open} aria-pressed={shout === item.id} onClick={() => setShout(chooseShout(progress, logros.size, item.id))}><b>{open ? item.text : '🔒 ' + item.text}</b><span>{item.need}</span></button> })}</div></div>
        <h3>Estadísticas</h3>
        <dl className="seis-stats" aria-label="Tus números en este navegador">{[
          ['Partidas', lifetime.played], ['Victorias', lifetime.played ? `${lifetime.won} · ${Math.round(lifetime.won * 100 / lifetime.played)}%` : 0], ['Mejor racha', progress.best], ['Victoria más rápida', lifetime.fastest ? `${lifetime.fastest} turnos` : '—'],
          ['SEIS cantados', lifetime.seis], ['Especiales jugadas', lifetime.specials], ['Cartas robadas', lifetime.drawn], ['Mesas en pasa el móvil', lifetime.hot],
        ].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        <details className="lobby-fold"><summary>Logros · {logros.size}/{LOGROS.length}</summary>
        <div className="seis-logros" role="list" aria-label="Logros de SEIS"><p className="seis-note">{logros.size >= GOLD_AT ? '¡Dorso de ORO desbloqueado! Elígelo arriba, en Estilo.' : `Consigue ${GOLD_AT} logros para desbloquear el dorso de ORO (${logros.size}/${GOLD_AT}).`}</p>{LOGROS.map(item => { const got = logros.has(item.id); return <div key={item.id} role="listitem" className={got ? 'is-got' : undefined}><span aria-hidden="true">{got ? item.icon : '🔒'}</span><b>{item.name}</b><small>{item.note}</small></div> })}</div></details>
      </div>} />
  }

  const hot = Boolean(match.names)
  const closing = lapsToClose(match)
  const controller = match.phase === 'seis' ? match.caller ?? 0 : match.current
  const covered = hot && match.phase !== 'over' && viewer !== controller
  const me = hot ? (covered ? controller : viewer ?? controller) : 0
  const you = match.players[me]
  const legal = legalPlays(match)
  const blind = you.blind && match.phase === 'play'
  const yourTurn = match.phase === 'play' && match.current === me && !covered
  const who = hot ? `${nameOf(match, me)}, ` : ''
  const guide = match.phase === 'over' ? null
    : match.phase === 'seis' ? { tone: 'hot', text: `¡${who}te queda UNA carta! Pulsa ¡SEIS! o robarás dos.` }
    : match.current !== me ? { tone: 'wait', text: `Turno de ${nameOf(match, match.current)}…` }
    : match.phase !== 'play' ? { tone: 'pick', text: PHASE_HELP[match.phase] ?? 'Elige una opción.' }
    : blind ? { tone: 'pick', text: 'Vinilo rallado: juegas a ciegas. Toca una carta o roba.' }
    : legal.length ? { tone: 'go', text: `${hot ? `Turno de ${nameOf(match, me)}` : 'Tu turno'}. Toca una carta que brille: ${whatFits(match)}.` }
    : { tone: 'pick', text: `No tienes ninguna que valga (${whatFits(match)}). Toca ROBAR: si la que sale encaja, se juega sola.` }
  const tapCard = (id: number) => {
    if (!yourTurn || (!blind && !legal.includes(id))) return
    if (learning && selected === id) taught.current.add(stepOf(match, id))
    if (blind || selected === id) { setSelected(null); act(`p${id}`) } else setSelected(id)
  }
  // A card kept selected from an earlier turn stops being an offer once it no longer fits.
  const sel = selected !== null && you.hand.includes(selected) && (blind || legal.includes(selected)) ? cardOf(selected) : null
  const others = match.players.map((_, i) => i).filter(i => i !== me)
  const lesson = learning && yourTurn ? nextLesson(match, taught.current) : null
  const coach = learning && !hot && match.phase !== 'over' ? coachTip(match, lesson?.text ?? null, { yourTurn, legal: legal.length, selected: sel !== null, done: coachDone.current }) : null
  if (coachLast.current && coachLast.current !== coach?.id) coachDone.current.add(coachLast.current)
  coachLast.current = coach?.id ?? null
  const reveal = () => {
    setHolding(false)
    setPassFrom(viewer)
    setPeekOpen(viewer !== null && viewer !== controller)
    setSnitch(false)
    setSelected(null)
    setInbox(note && note.to === controller ? { from: note.from, emoji: note.emoji } : null)
    setNote(null)
    setViewer(controller)
  }
  const startHold = () => { setHolding(true); if (holdTimer.current) window.clearTimeout(holdTimer.current); holdTimer.current = window.setTimeout(reveal, reduced ? 0 : HOLD_MS) }
  const stopHold = () => { setHolding(false); if (holdTimer.current) { window.clearTimeout(holdTimer.current); holdTimer.current = null } }
  return <section className="seis-table" data-learning={learning ? '' : undefined} data-back={progress.back} data-felt={felt} style={{ ['--tint' as string]: COLOR_HEX[match.color] }} aria-label="Partida de SEIS" onKeyDown={event => { if (event.key === 'Escape') { event.preventDefault(); setPaused(true) } }}>
    <header className="seis-top"><div><small>{dailyRun.current ? `RETO DEL ${dailyLabel(dailyRun.current)}` : match.rules ? `CASA: ${[match.rules.basic && 'BÁSICA', match.rules.chain && 'ENCADENADA', match.rules.barra && 'BARRA LIBRE', match.rules.swap && 'CAMBIO'].filter(Boolean).join(' · ')}` : 'DE LA MAÑANA, QUÉ JALEO'}</small><h1>SEIS</h1></div>{quickLeft !== null && <span className={`seis-clock${quickLeft <= 30000 ? ' is-low' : ''}`} aria-label="Tiempo de la partida rápida">{Math.floor(Math.ceil(quickLeft / 1000) / 60)}:{String(Math.ceil(quickLeft / 1000) % 60).padStart(2, '0')}</span>}{quickLeft === null && closing !== null && <span className="seis-clock is-low" role="status" aria-label={`Última ronda: ${closing === 1 ? 'queda 1 vuelta' : `quedan ${closing} vueltas`}`}>5:{String(60 - closing).padStart(2, '0')}</span>}<div><button type="button" className="seis-mute" aria-label={muted ? 'Sonido apagado. Pulsa para activar sonido' : music ? 'Sonido y música. Pulsa para apagar todo' : 'Solo sonido. Pulsa para añadir música'} onClick={() => { if (muted) { setSeisMuted(false); setMuted(false); setMusicOn(false); setMusic(false) } else if (!music) { setMusicOn(true); setMusic(true) } else { setSeisMuted(true); setMuted(true); setMusicOn(false); setMusic(false) } }}>{muted ? '🔇' : music ? '🎶' : '🔊'}</button><button type="button" aria-label="Cómo se juega" onClick={() => { setPaused(true); setTutorial(0) }}>?</button><button type="button" onClick={() => setPaused(true)}>PAUSA</button><button type="button" onClick={() => setMatch(null)}>SALIR</button></div></header>
    <div className="seis-rivals">{others.map((seatIndex, index) => {
      const seat = match.players[seatIndex], active = match.current === seatIndex && match.phase !== 'over'
      const persona = hot ? null : personaOf(seatIndex)
      return <article key={seatIndex} className={`seis-rival${active ? ' is-turn' : ''}`} style={{ ['--rc' as string]: hot ? seatColor(match, seatIndex) : RIVAL_COLOR[index] }}>
        <span className="seis-rface" aria-hidden="true">{persona ? <img src={`/arcade/seis/av-${persona.style}.webp`} alt="" width="44" height="44" /> : nameOf(match, seatIndex).split(' ').map(w => w[0]).join('').slice(0, 2)}</span>
        <div><strong>{nameOf(match, seatIndex)}</strong><small className="seis-persona">{learning ? 'TU RIVAL' : persona?.tag ?? (hot ? `J${seatIndex + 1}${match.teams ? (partnerOf(seatIndex) === me ? ' · TU PAREJA' : ' · RIVAL') : ''}` : '')}</small><span className="seis-fan" role="img" aria-label={`${seat.hand.length} cartas`}>{Array.from({ length: Math.min(seat.hand.length, 9) }, (_, k) => <i key={k} className="seis-back" style={{ ['--k' as string]: k }} />)}<b>{seat.hand.length}</b></span>
        {talk?.seat === seatIndex && <q className="seis-talk" key={talk.key}>{talk.text}</q>}
        {(seat.shield || seat.blind || seat.skip || seat.hand.length === 1) && <em>{seat.hand.length === 1 ? '¡UNA!' : seat.shield ? '🛡️ ESCUDO' : seat.blind ? '💿 A CIEGAS' : '⏭️ SE SALTA'}</em>}</div>
      </article>
    })}</div>
    <div className="seis-yeppo" role="status"><span className="seis-yeppo-face" aria-hidden="true"><YeppoMascot expression="wink" /></span><p>{learning && match.phase !== 'over' ? raceLine(match) : match.log.at(-1) ?? 'Yeppo baraja.'}</p></div>
    <div className="seis-board">
      <button type="button" className={`seis-deck seis-back${yourTurn && !legal.length ? ' is-next' : ''}`} disabled={!yourTurn} onClick={() => act('d')} aria-label="ROBAR" aria-description={`Quedan ${match.deck.length} cartas en el mazo`}><CardBack /><span>ROBAR</span><small>{match.deck.length}</small></button>
      <div className="seis-pile" data-dir={match.direction} data-from={landFrom} style={{ ['--pile' as string]: COLOR_HEX[match.color] }}>
        <svg className="seis-orbit" viewBox="0 0 200 200" aria-hidden="true"><defs><marker id="seis-arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="currentColor" /></marker></defs><path d="M100 12a88 88 0 0 1 76 44" markerEnd="url(#seis-arrow)" /><path d="M188 100a88 88 0 0 1-44 76" markerEnd="url(#seis-arrow)" /><path d="M100 188a88 88 0 0 1-76-44" markerEnd="url(#seis-arrow)" /><path d="M12 100a88 88 0 0 1 44-76" markerEnd="url(#seis-arrow)" /></svg>
        {match.discard[2] !== undefined && <span className="seis-under u2"><Card id={match.discard[2]} /></span>}
        {match.discard[1] !== undefined && <span className="seis-under u1"><Card id={match.discard[1]} /></span>}
        {match.discard[0] !== undefined && <span className={`seis-top-card${cardOf(match.discard[0]).special ? ' is-special' : ''}`} data-holo={isHolo(match.discard[0], holoSalt.current) ? '' : undefined} key={match.discard[0]} style={{ ['--tilt' as string]: `${(match.discard[0] * 37) % 7 - 3}deg` }}><Card id={match.discard[0]} big /></span>}
        {match.discard[0] !== undefined && cardOf(match.discard[0]).special && match.discard.length > 1 && <p className="seis-quip" key={`q${match.discard[0]}-${match.step}`} aria-hidden="true">{SPECIAL_QUIP[cardOf(match.discard[0]).special!]}</p>}
        <p className="seis-color"><ColorPip color={match.color} />COLOR <b>{colorName(match.color)}</b>{match.lock ? <> · SOLO <b>{symbolName(match.lock).toUpperCase()}</b></> : null}</p>
      </div>
      <div className="seis-toys" role="group" aria-label="Juguetes de la mesa">{TOYS.map(item => <button key={item.id} type="button" aria-label={item.label} data-toy={item.id} data-on={toy?.id === item.id ? '' : undefined} onClick={() => { playToy(item.id); setToy({ id: item.id, key: Date.now() }) }}><span key={toy?.id === item.id ? toy.key : 0}>{item.icon}</span></button>)}</div>
    </div>
    {coach && <p className="seis-coach" role="status" aria-live="polite" key={coach.id}><span aria-hidden="true">🌼</span><b>YEPPO TE ENSEÑA</b>{coach.text}</p>}
    {!coach && guide && !(match.current === me && !['play', 'seis', 'over'].includes(match.phase)) && <p className={`seis-guide ${guide.tone}`} aria-live="polite">{guide.text}</p>}
    <div className="seis-zone">
      {sel && yourTurn && <div className="seis-info"><Card id={selected!} /><div><b>{cardLabel(selected!)}</b>{sel.special && <em className="seis-quip-line">«{SPECIAL_QUIP[sel.special]}»</em>}<p>{sel.special ? SPECIAL_INFO[sel.special].text : whyFits(match, selected!)}</p><button type="button" className="seis-call" onClick={() => tapCard(selected!)}>JUGAR ESTA CARTA</button></div></div>}
      {match.phase !== 'play' && match.phase !== 'over' && match.phase !== 'discard' && !covered && (match.phase === 'seis' || match.current === me) && <div className="seis-choices" role="group" aria-label={PHASE_HELP[match.phase] ?? 'Elige'}><p>{PHASE_HELP[match.phase] ?? 'Elige'}</p>{choices(match, act, shoutText(shout))}</div>}
      {hot && !covered && match.phase !== 'over' && <div className="seis-owner" style={{ ['--pc' as string]: seatColor(match, me) }}><b>MANO DE {nameOf(match, me)}</b>{turnLeft !== null && <span className={`seis-turnclock${turnLeft <= 3000 ? ' is-low' : ''}`} role="timer" aria-label={`Quedan ${Math.ceil(turnLeft / 1000)} segundos`} style={{ ['--left' as string]: turnLeft / TURN_MS }}>⏱ {Math.ceil(turnLeft / 1000)}</span>}{inbox && <span className="seis-inbox" role="status">{nameOf(match, inbox.from)} te deja <i>{inbox.emoji}</i></span>}{peekOpen && passFrom !== null && !snitch && <button type="button" className="seis-snitch" onClick={() => setSnitch(true)}>🚨 ¡ME LAS HAN DESTAPADO!</button>}</div>}
      {snitch && peekOpen && <div className="seis-choices seis-fine" role="group" aria-label="¿Quién ha destapado tus cartas?"><p>¿QUIÉN HA DESTAPADO TUS CARTAS? MULTA DEL PORTERO: ROBA {PEEK_FINE} Y PIERDE SU TURNO.</p>{others.map(i => <button key={i} type="button" className={i === passFrom ? 'seis-call' : undefined} onClick={() => { act(`x${i}`); setPeekOpen(false); setSnitch(false) }}>{nameOf(match, i)}</button>)}<button type="button" onClick={() => setSnitch(false)}>NADIE, ERA BROMA</button></div>}
      {match.phase !== 'over' && !(match.phase === 'discard' && match.current === me) && !covered && <div className="seis-hand" role="group" ref={handRef} data-wide={you.hand.length > 12 ? '' : undefined} aria-label="Tu mano" style={{ ['--n' as string]: you.hand.length }}>{you.hand.map((id, k) => {
        const ok = yourTurn && (blind || legal.includes(id))
        return <button key={id} type="button" className={`seis-play${ok && (!lesson || lesson.card === id || selected === id) ? ' is-ok' : ''}${selected === id ? ' is-sel' : ''}`} data-holo={!blind && isHolo(id, holoSalt.current) ? '' : undefined} style={{ ['--k' as string]: k }} disabled={!ok} aria-label={blind ? 'Carta oculta' : cardLabel(id)} aria-pressed={selected === id} onClick={() => tapCard(id)}>{blind ? <span className="seis-card seis-back"><CardBack /></span> : <Card id={id} />}</button>
      })}</div>}
      {match.phase === 'discard' && !covered && match.current === me && <div className="seis-choices" role="group" aria-label={PHASE_HELP.discard}><p>{PHASE_HELP.discard}</p>{choices(match, act)}</div>}
      {match.phase === 'over' && <div className="seis-over">{hot ? <><h2 style={{ color: seatColor(match, match.winner ?? 0) }}>{match.teams ? `¡GANA LA PAREJA ${pairName(match, match.winner ?? 0)}!` : `¡${nameOf(match, match.winner ?? 0)} GANA!`}</h2><p>{match.teams ? `${nameOf(match, match.winner ?? 0)} cierra la mesa. La otra pareja invita a la siguiente.` : 'Se ha quedado sin cartas. Que pague la siguiente ronda quien tenga más.'}</p><p>Pasa el móvil · sin DANZPOINTS.</p></> : <><h2>{humanWon(match) ? 'MANO VACÍA' : match.winner === 0 ? 'GANAS A LOS PUNTOS' : 'OTRA MESA'}</h2><p>{humanWon(match) ? (match.perfect ? 'SEIS dicho y ganado.' : 'Te has quedado sin cartas.') : match.players.every(seat => seat.hand.length) ? match.log.at(-1) : `${seatName(match.winner ?? 1)} cierra la mano.`}</p><p>{learning ? (humanWon(match) ? '¡Ya sabes jugar al SEIS! Prueba CONTRA LA IA o el RETO DEL DÍA.' : 'Lo importante es que ya sabes cómo va. ¿Otra para ganarla?') : serverNote || (ticket.current ? 'Comprobando la partida en el servidor…' : 'Práctica local. No suma DANZPOINTS.')}</p></>}{dailyRun.current && <div className="seis-daily-result"><p>Reto del {dailyLabel(dailyRun.current)}: {humanWon(match) ? `ganado en ${match.step} turnos de mesa` : 'esta vez no'}{daily.best ? ` · tu mejor: ${daily.best}` : ''}.</p><button type="button" onClick={() => { void navigator.clipboard?.writeText(`SEIS · Reto del ${dailyLabel(dailyRun.current!)}: ${humanWon(match) ? `✅ en ${match.step} turnos` : '❌ esta vez no'} 🌸 Danz Collective`).then(() => setCopied(true), () => setCopied(false)) }}>{copied ? '¡COPIADO!' : 'COPIAR RESULTADO'}</button></div>}{series && <SeriesPanel match={match} series={series} hot={hot} onNext={rule => { setSeries({ ...series, round: series.round + 1, rule }); void start(rule ? { [rule]: true } : {}) }} />}{fresh.length > 0 && <ul className="seis-fresh" aria-label="Logros nuevos">{fresh.map(id => { const item = LOGROS.find(other => other.id === id)!; return <li key={id}><span aria-hidden="true">{item.icon}</span>¡LOGRO! {item.name}</li> })}</ul>}<Awards list={awardsFor(stats.current, i => nameOf(match, i), !hot)} /><button type="button" onClick={() => void shareResult({ title: hot ? (match.teams ? `Gana la pareja ${pairName(match, match.winner ?? 0)}` : `¡${nameOf(match, match.winner ?? 0)} gana!`) : humanWon(match) ? 'Mano vacía' : `${seatName(match.winner ?? 1)} cierra la mesa`, subtitle: dailyRun.current ? `Reto del ${dailyLabel(dailyRun.current)} · ${match.step} turnos` : `${match.players.length} en la mesa · ${match.step} turnos`, awards: awardsFor(stats.current, i => nameOf(match, i), !hot), footer: 'Premios de la mesa' })}>📸 COMPARTIR</button>{learning && humanWon(match) && <button type="button" className="seis-call" onClick={() => { setLevel('facil'); setRivals('1'); setPrize('local'); setMode('ia'); setMatch(null) }}>AHORA, UNA DE VERDAD</button>}{!series && <button type="button" className={learning && humanWon(match) ? undefined : 'seis-call'} onClick={() => void start()}>{learning ? 'REPETIR LA GUÍA' : dailyRun.current ? 'REPETIR EL RETO' : hot ? 'REVANCHA · MISMA GENTE' : 'REVANCHA'}</button>}<button type="button" className={series ? 'seis-call' : undefined} onClick={() => setMatch(null)}>{series ? 'OTRA PARTIDA' : 'MENÚ DE SEIS'}</button></div>}
    </div>
    {covered && <div className="seis-pass" role="dialog" aria-modal="true" aria-label={`Pasa el móvil a ${nameOf(match, controller)}`} style={{ ['--pc' as string]: seatColor(match, controller), ['--fc' as string]: seatColor(match, viewer ?? controller) }}>
      <small>{viewer === null ? 'EMPIEZA LA MESA' : 'PASA EL MÓVIL'}</small>
      {viewer !== null && <p className="seis-pass-route"><b className="from">{nameOf(match, viewer)}</b><span aria-hidden="true">→</span><b className="to">{nameOf(match, controller)}</b></p>}
      <h2>{nameOf(match, controller)}</h2>
      <p>{viewer === null ? `Dale el móvil a ${nameOf(match, controller)}. Los demás, mirad para otro lado.` : `${nameOf(match, viewer)}: dale el móvil a ${nameOf(match, controller)} sin mirar.`}{match.phase === 'seis' ? ' ¡Tiene que cantar el SEIS!' : ''}</p>
      {viewer !== null && viewer !== controller && <div className="seis-notes" role="group" aria-label={`Recado de ${nameOf(match, viewer)} para ${nameOf(match, controller)}`}><small>{nameOf(match, viewer)}, déjale un recado:</small>{NOTES.map(emoji => <button key={emoji} type="button" aria-pressed={note?.emoji === emoji && note.to === controller} onClick={() => setNote(note?.emoji === emoji && note.to === controller ? null : { from: viewer, to: controller, emoji })}>{emoji}</button>)}</div>}
      {match.log.length > 0 && <p className="seis-pass-log">Lo último: {match.log.at(-1)}</p>}
      <button type="button" className={`seis-hold${holding ? ' is-holding' : ''}`} style={{ ['--hold' as string]: `${HOLD_MS}ms` }} onPointerDown={startHold} onPointerUp={stopHold} onPointerLeave={stopHold} onPointerCancel={stopHold} onContextMenu={event => event.preventDefault()} onClick={event => { if (event.detail === 0) reveal() }}><i aria-hidden="true" /><span>SOY {nameOf(match, controller)}</span><small>MANTÉN PULSADO PARA VER MIS CARTAS</small></button>
      <p className="seis-pass-warn">Solo {nameOf(match, controller)} pulsa. Si lo pulsa otra persona: <b>MULTA DEL PORTERO</b>, roba {PEEK_FINE} y pierde su próximo turno. Si te llega el móvil con tus cartas ya a la vista, pulsa «¡Me las han destapado!».</p>
    </div>}
    {wave > 0 && <i className="seis-wave" key={`w${wave}`} aria-hidden="true" style={{ ['--wave' as string]: COLOR_HEX[match.color] }} />}
    {match.phase !== 'over' && moment?.kind === 'seis' && <div className="seis-party" key={`s${moment.key}`} aria-hidden="true" style={{ ['--pc' as string]: hot ? seatColor(match, moment.who) : moment.who === 0 ? '#c8f04a' : RIVAL_COLOR[(moment.who - 1) % 3] }}><i className="seis-beams" /><img src="/brand/danz-flower.svg" alt="" /><b data-long={shoutText(shout).length > 7 ? '' : undefined}>{shoutText(shout)}</b><small>{!hot && moment.who === 0 ? 'TE QUEDA UNA. QUE TIEMBLE LA MESA.' : `A ${nameOf(match, moment.who)} LE QUEDA UNA`}</small></div>}
    {match.phase !== 'over' && moment?.kind === 'rooster' && <div className="seis-rooster" key={`r${moment.key}`} aria-hidden="true"><span>🐓</span><b>SEIS IN THE MORNING…</b><small>{!hot && moment.who === 0 ? '…y tú dormido. +2 cartas.' : `…y ${nameOf(match, moment.who)} dormido. +2 cartas.`}</small></div>}
    {intro && <div className="seis-over seis-intro" role="dialog" aria-modal="true" aria-label={`Nueva carta: ${specialName(intro)}`}><small>¡NUEVA EN LA MESA!</small><span className="seis-intro-card"><Card id={specialCard(intro)} big /></span><h2>{specialName(intro).toUpperCase()}</h2><p className="seis-intro-quip">«{SPECIAL_QUIP[intro]}»</p><p>{SPECIAL_INFO[intro].text}</p><button type="button" className="seis-call" autoFocus onClick={() => setIntro(null)}>¡ENCANTADO!</button></div>}
    {paused && match.phase !== 'over' && tutorial === null && <div className="seis-over"><h2>PAUSA</h2><p>La mesa espera. Al volver de otra aplicación también se para.</p><button type="button" className="seis-call" onClick={() => setPaused(false)}>SEGUIR</button><button type="button" onClick={() => setMatch(null)}>SALIR AL MENÚ</button></div>}
    {tutorial !== null && <div className="seis-over seis-tutorial" role="dialog" aria-modal="true" aria-label="Cómo se juega"><p className="seis-tut-icon" aria-hidden="true">{TUTORIAL[tutorial].icon}</p><h2>{TUTORIAL[tutorial].title}</h2><p>{TUTORIAL[tutorial].text}</p>{tutorial < TUTORIAL.length - 1 ? <button type="button" className="seis-call" onClick={() => setTutorial(tutorial + 1)}>SIGUIENTE →</button> : <button type="button" className="seis-call" onClick={() => { closeTutorial(); setPaused(false) }}>¡A JUGAR!</button>}<button type="button" onClick={() => { closeTutorial(); setPaused(false) }}>SALTAR</button></div>}
  </section>
}

const NEXT_RULES: { id: keyof HouseRules | null; name: string }[] = [
  { id: null, name: 'SIN REGLAS' }, { id: 'basic', name: 'MESA BÁSICA' }, { id: 'chain', name: 'RONDA ENCADENADA' }, { id: 'barra', name: 'BARRA LIBRE' }, { id: 'swap', name: 'CAMBIO DE PAREJA' },
]
function SeriesPanel({ match, series, hot, onNext }: { match: SeisState; series: { scores: number[]; round: number; rule: keyof HouseRules | null }; hot: boolean; onNext: (rule: keyof HouseRules | null) => void }) {
  const winner = match.winner ?? 0
  const aiPicks = !hot && winner !== 0
  const aiRule = NEXT_RULES[(match.step + winner) % NEXT_RULES.length]
  return <div className="seis-series" role="group" aria-label="La casa elige">
    <p className="seis-series-score">RONDA {series.round} · {match.players.map((_, i) => `${!hot && i === 0 ? 'TÚ' : nameOf(match, i)} ${series.scores[i] ?? 0}`).join(' · ')}</p>
    {aiPicks ? <><p>{nameOf(match, winner)} elige la siguiente: <b>{aiRule.name}</b></p><button type="button" className="seis-call" onClick={() => onNext(aiRule.id)}>SIGUIENTE RONDA</button></>
      : <><p>{!hot && winner === 0 ? 'Eliges tú' : `Elige ${nameOf(match, winner)}`} la regla de la siguiente ronda:</p><div className="seis-series-rules">{NEXT_RULES.map(rule => <button key={rule.name} type="button" onClick={() => onNext(rule.id)}>{rule.name}</button>)}</div></>}
  </div>
}
type CoachState = { yourTurn: boolean; legal: number; selected: boolean; done: Set<string> }
/** Moments that interrupt the lesson: they need an answer now. */
const URGENT = new Set(['seis', 'color', 'confirm', 'two'])
const COACH: { id: string; when: (m: SeisState, c: CoachState) => boolean; text: string }[] = [
  { id: 'seis', when: m => m.phase === 'seis' && (m.caller ?? 0) === 0, text: '¡AHORA! Te queda una carta: pulsa el botón del grito antes de nada o robarás dos.' },
  { id: 'color', when: m => m.phase === 'color' && m.current === 0, text: 'Has jugado un cambio de color: elige el color del que más cartas tengas.' },
  { id: 'confirm', when: (_, c) => c.yourTurn && c.selected, text: 'Esa vale. Pulsa JUGAR ESTA CARTA, o tócala otra vez.' },
  { id: 'two', when: (m, c) => c.yourTurn && m.phase === 'play' && m.players[0].hand.length === 2 && c.legal > 0, text: 'Te quedan dos. Cuando sueltes una, tendrás que gritar ¡SEIS! enseguida.' },
  { id: 'draw', when: (m, c) => c.yourTurn && m.phase === 'play' && c.legal === 0, text: 'Ninguna encaja. Pulsa ROBAR: si la que robas encaja, sale sola.' },
  { id: 'play', when: (m, c) => c.yourTurn && m.phase === 'play' && c.legal > 0, text: 'Ya lo tienes: mismo color, mismo número o una especial. Elige tú entre las que brillan.' },
  { id: 'rival', when: m => m.current !== 0 && m.phase !== 'seis', text: 'Le toca a tu rival. Fíjate en la carta que eche: la tuya tendrá que encajar con esa.' },
]
function coachTip(match: SeisState, lesson: string | null, c: CoachState) {
  const tip = COACH.find(item => !c.done.has(item.id) && item.when(match, c)) ?? null
  return lesson && !c.selected && (!tip || !URGENT.has(tip.id)) ? { id: `lesson-${match.step}`, text: lesson } : tip
}
const dailyLabel = (day: string) => `${day.slice(8, 10)}/${day.slice(5, 7)}`
const NOTES = ['😏', '🔥', '😭', '🫡', '🤡', '🙏']
function Awards({ list }: { list: { icon: string; title: string; who: string }[] }) {
  if (!list.length) return null
  return <ul className="seis-awards" aria-label="Premios de la mesa">{list.map(item => <li key={item.title}><span aria-hidden="true">{item.icon}</span><b>{item.title}</b><small>{item.who}</small></li>)}</ul>
}
/** SE-TOYS: about one special in six comes out holographic. Only looks, never rules. */
const isHolo = (id: number, salt: number) => Boolean(cardOf(id).special) && ((Math.imul(id + 1, 2654435761) + salt) >>> 0) % 6 === 0
const specialCard = (special: Special) => 70 + SPECIALS.indexOf(special)

const RIVAL_COLOR = ['#d9ff6b', '#ff789f', '#ba9efa']
const PLAYER_COLOR = ['#c8f04a', '#ff5c8a', '#9b7dff', '#35c6d8']
/** Parejas: lima for J1+J3, rosa for J2+J4. */
const seatColor = (match: SeisState, seat: number) => match.teams ? (seat % 2 ? '#ff5c8a' : '#c8f04a') : PLAYER_COLOR[seat]
const COLOR_HEX: Record<string, string> = { negro: '#e8c46a', lima: '#c8f04a', rosa: '#ff5c8a', violeta: '#9b7dff', agua: '#35c6d8' }
const PHASE_HELP: Record<string, string> = {
  seis: 'Te queda una: grita o robas dos.',
  swap: 'Cambio de pareja: ¿con quién cambias tu mano entera?',
  color: 'Elige el color que manda ahora.', demand: 'Si quieres, exige un símbolo o número (o ninguno).',
  'panas-who': '¿Con quién haces panas?', 'panas-how': '¿Protección mutua o intercambio de carta?',
  wishlist: 'Wishlist: quédate una de estas tres.', order: 'Ordena las que vuelven al mazo.',
  resaca: 'Estás de resaca: elige cómo pasarla.', discard: 'Descarta una carta.', strobe: 'Luz estrobo: quédate con una de las enseñadas.',
  give: '¿Te la quedas o se la das a alguien?', yeppo: 'Yeppo te ayuda: ¿escudo o robar y jugar?', boon: 'Flor negra: ¿escudo o consejo?',
}
const TUTORIAL = [
  { icon: '🃏', title: 'QUÉDATE SIN CARTAS', text: 'Juega una carta del mismo COLOR o del mismo SÍMBOLO que la de la mesa. Las que puedes jugar salen resaltadas. Si no tienes ninguna, ROBA.' },
  { icon: '✨', title: 'LAS ESPECIALES LA LÍAN', text: 'Toca una carta para ver qué hace y vuelve a tocarla para jugarla. Panas, Drop, Resaca, Vinilo rallado… cada una tiene su truco.' },
  { icon: '6️⃣', title: 'GRITA ¡SEIS!', text: 'Cuando te quede UNA carta, pulsa ¡SEIS! antes de que pase el turno. Si te lo callas, robas dos y Yeppo te vacila.' },
] as const

function choices(match: SeisState, act: (action: string) => void, shout = '¡SEIS!') {
  if (match.phase === 'swap') return <>{match.players.map((seat, index) => index === match.current || !seat.hand.length ? null : <button key={index} type="button" onClick={() => act(`k${index}`)}>{nameOf(match, index)} · {seat.hand.length} CARTAS</button>)}<button type="button" onClick={() => act('k-')}>ME QUEDO LAS MÍAS</button></>
  if (match.phase === 'color') return COLORS.map((color, index) => <button key={color} type="button" className={`seis-c-${color}`} onClick={() => act(`c${index}`)}><ColorPip color={color} />{colorName(color)}</button>)
  if (match.phase === 'demand') return <>{SYMBOLS.map(symbol => <button key={symbol} type="button" onClick={() => act(`y${symbol === 'flor' ? 'f' : symbol === 'vinilo' ? 'v' : symbol === 'jack' ? 'j' : 'l'}`)}>{symbolName(symbol)}</button>)}{'0123456789'.split('').map(number => <button key={number} type="button" onClick={() => act(`y${number}`)}>{number}</button>)}<button type="button" onClick={() => act('y-')}>NINGUNO</button></>
  if (match.phase === 'panas-who') return match.players.map((_, index) => index === match.current ? null : <button key={index} type="button" onClick={() => act(`a${index}`)}>{nameOf(match, index)}</button>)
  if (match.phase === 'panas-how') return <><button type="button" onClick={() => act('m0')}>PROTECCIÓN</button><button type="button" onClick={() => act('m1')}>INTERCAMBIAR</button></>
  if (match.phase === 'wishlist') return match.wish.map((id, index) => <button key={id} type="button" className="seis-choice" aria-label={`Quedarme ${cardLabel(id)}`} onClick={() => act(`w${index}`)}><Card id={id} /></button>)
  if (match.phase === 'order') return <><button type="button" onClick={() => act('o0')}>ARRIBA {cardLabel(match.wish[0])}</button><button type="button" onClick={() => act('o1')}>ARRIBA {cardLabel(match.wish[1])}</button></>
  if (match.phase === 'resaca') return <><button type="button" onClick={() => act('r0')}>DESCARTAR UNA</button><button type="button" onClick={() => act('r1')}>ROBAR DOS Y ELEGIR</button></>
  if (match.phase === 'discard') return match.players[match.current].hand.map(id => <button key={id} type="button" className="seis-choice" aria-label={`Descartar ${cardLabel(id)}`} onClick={() => act(`q${id}`)}><Card id={id} /></button>)
  if (match.phase === 'strobe') return match.strobe.map((item, index) => <button key={`${item.player}-${item.card}`} type="button" className="seis-choice" aria-label={`Elegir ${cardLabel(item.card)} de ${nameOf(match, item.player)}`} onClick={() => act(`l${index}`)}><Card id={item.card} /></button>)
  if (match.phase === 'give') return <><button type="button" onClick={() => act('g-')}>QUEDÁRMELA</button>{match.players.map((_, index) => index === match.current ? null : <button key={index} type="button" onClick={() => act(`g${index}`)}>DAR A {nameOf(match, index)}</button>)}</>
  if (match.phase === 'yeppo') return <><button type="button" onClick={() => act('e0')}>ESCUDO</button><button type="button" onClick={() => act('e1')}>ROBAR Y JUGAR</button></>
  if (match.phase === 'boon') return <><button type="button" onClick={() => act('b0')}>ESCUDO</button><button type="button" onClick={() => act('b1')}>CONSEJO</button></>
  if (match.phase === 'seis') return <><button type="button" className="seis-call" onClick={() => act('s')}>{shout}</button><button type="button" onClick={() => act('n')}>ME LO CALLO</button></>
  return null
}
function object(value: unknown) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}
}
