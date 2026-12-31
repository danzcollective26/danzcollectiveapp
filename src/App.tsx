import { enterPage, leaveGame, useBackStep } from './arcade/backStep'
import { requestArcadeFullscreen, releaseArcadeFullscreen } from './arcade/arcadeFullscreen'
import SelectionReel from './arcade/SelectionReel'
import JackHud from './arcade/jack/JackHud'
import { NightMap, SkinPicker, TonightCard } from './arcade/jack/JackSettings'
import { challengeFromAddress } from './arcade/jack/challenge'
import { forgetChallenge } from './arcade/butano/challenge'
import { noExtras, paceMs, spendShield, stepExtras, wouldCrash } from './arcade/jack/practice'
import { createRetroAudio, retroEvents } from './arcade/jack/retroAudio'
import { LEVEL_NAME, nextLevel, readVolumes, saveVolumes, type Volumes } from './arcade/jack/volume'
import type { Hand, Night } from './arcade/jack/JackFuga'
import { lazy, Suspense, useEffect, useReducer, useRef, useState, type PointerEvent } from 'react'
import { flushSync } from 'react-dom'
import { haptic } from './ui/haptics'
import { cancelSectionTransition, transitionSection } from './ui/sectionTransition'
import LoadingSkeleton from './ui/LoadingSkeleton'
import MobileBottomNav from './ui/MobileBottomNav'
import './App.css'
import './arcade/gameSurface.css'
import './arcade/gameScreen.css'
import './arcade/arcadeLibrary.css'
import './ui/shellCleanup.css'
import { useAuth } from './auth/AuthProvider'
import InstagramWelcome from './auth/InstagramWelcome'
import { emailCallbackPresent } from './auth/client'
import EventPassport from './events/EventPassport'
import PwaControls from './pwa/PwaControls'
import ErrorBoundary from './ui/ErrorBoundary'
import { captureLaunchPass, PASS_CHANGE_EVENT, PENDING_PASS_KEY, PENDING_PASSES_KEY, readPendingPasses } from './events/pass'
import { usePendingPassRedemption } from './events/usePendingPassRedemption'
import NightsAgenda, { useNights } from './events/NightsAgenda'
import TuHub from './ui/TuHub'
import HomeScreen from './ui/HomeScreen'
import { useAdminAccess } from './admin/access'
import type { AdminMfaEnrollment } from './admin/AdminMfa'
import { entrada, leeInvitacion, type Destino } from './invitacion'
import Bienvenida from './invita/Bienvenida'
const Invitar = lazy(() => import('./invita/Invitar'))
const InviteWaiting = lazy(() => import('./arcade/InviteWaiting'))
const AdminPanel = lazy(() => import('./admin/AdminPanel'))
const Account = lazy(() => import('./auth/Account'))
const PhotoGallery = lazy(() => import('./PhotoGallery'))
const PrivateGallery = lazy(() => import('./cloud/PrivateGallery'))
const DanzShop = lazy(() => import('./shop/DanzShop'))
const DanzPoints = lazy(() => import('./points/DanzPoints'))
const GrooveNinja = lazy(() => import('./arcade/GrooveNinja'))
const TestLab = lazy(() => import('./testlab/TestLab'))
const JackFuga = lazy(() => import('./arcade/jack/JackFuga'))
const JackBoard = lazy(() => import('./arcade/jack/JackBoard'))
const JACK_MODES = [
  { id: 'fuga', name: 'LA FUGA', note: 'Que no te pille', image: '/arcade/modos/jack-fuga.webp' },
  { id: 'classic', name: 'CLÁSICO', note: 'Come y crece', image: '/arcade/modos/jack-clasico.webp' },
  { id: 'maze', name: 'LABERINTO', note: '12 niveles con paredes', image: '/arcade/modos/jack-laberinto.webp' },
  { id: 'daily', name: 'EL DE HOY', note: 'La misma fuga para todos', today: true, image: '/arcade/modos/jack-hoy.webp' },
  { id: 'retro', name: 'RETRO', note: 'En 2D, como antes', image: '/arcade/modos/jack-retro.webp' },
] as const
const ArenaDuel = lazy(() => import('./arcade/arena/ArenaDuel'))
const YeppoChase = lazy(() => import('./arcade/chase/YeppoChase'))
const CollectaHub = lazy(() => import('./arcade/CollectaHub'))
const KartMini = lazy(() => import('./arcade/kart/KartMini'))
const DropDefense = lazy(() => import('./arcade/drop/DropDefense'))
const PinballGame = lazy(() => import('./arcade/pinball/PinballGame'))
const Maleta = lazy(() => import('./arcade/maleta/Maleta'))
const ButanoGame = lazy(() => import('./arcade/butano/ButanoGame'))
const MerendolaGame = lazy(() => import('./arcade/merendola/MerendolaGame'))
const BafleGame = lazy(() => import('./arcade/bafle/BafleGame'))
const ReyDelCano = lazy(() => import('./arcade/cano/ReyDelCano'))
const Futbolin = lazy(() => import('./arcade/futbolin/Futbolin'))
const LetraGame = lazy(() => import('./arcade/letra/LetraGame'))
const MikeMoney = lazy(() => import('./arcade/mike/MikeMoney'))
const DanzIdleStudio = lazy(() => import('./arcade/idle/DanzIdleStudio'))
const HotelDanz = lazy(() => import('./arcade/hotel/HotelDanz'))
const Edificio = lazy(() => import('./arcade/edificio/Edificio'))
const IdleLocal = lazy(() => import('./arcade/hotel/Local'))
const SeisGame = lazy(() => import('./arcade/seis/SeisGame'))
const DanzClash = lazy(() => import('./arcade/clash/DanzClash'))
import { gameReducer, initialGame, GRID, MAZE_STAGES, swipeDirection, gameLevel, readSnakeRecord, saveSnakeRecord, type Direction } from './snake'
import content from './content/collective.json'
import { parseCollective } from './content/collective'
import DanzMusic from './content/DanzMusic'
import SnakeCells from './arcade/SnakeCells'
import SnakeMarquee from './arcade/SnakeMarquee'
import './arcade/snakeMarquee.css'
import './arcade/snakeRevolution.css'
import './arcade/jack/snakeCover.css'
/** Jack v2: one dance-floor theme per level, cycling every five levels. */
const SNAKE_FLOORS = ['pista', 'terraza', 'backstage', 'vip', 'cierre'] as const
import SnakeCable from './arcade/SnakeCable'
import { dailyNight, readFuga } from './arcade/jack/engine'
import { ROOMS as FUGA_ROOMS } from './arcade/jack/rooms'
import DanzFlower from './content/DanzFlower'
import { readCollectaControls, saveCollectaControls } from './arcade/collectaControls'
import { useGameScreen } from './arcade/useGameScreen'
import { COMPETITION_ENABLED } from './arcade/competitionConfig'
import SnakeCompetition from './arcade/SnakeCompetition'
import { useSnakeCompetition } from './arcade/useSnakeCompetition'
import GameCover, { GAME_TITLE, GAME_SHORT_TITLE } from './arcade/GameCover'
import type { DailyGame } from './arcade/dailyBoard'
import ArcadeChooser, { ARCADE_GAME_COUNT } from './arcade/ArcadeChooser'
import ArcadeLaunch from './arcade/ArcadeLaunch'
import Yeppo, { markYeppoWelcomeDone, type YeppoDemoRequest } from './yeppo/Yeppo'
import { setYeppoEnabled } from './yeppo/settings'
import DanzRadio from './music/DanzRadio'

const collective = parseCollective(content)

type Page = 'inicio' | 'pasaporte' | 'fotos' | 'arcade' | 'danzers' | 'danzin' | 'danzflor' | 'danzpoints' | 'cuenta' | 'admin' | 'tu' | 'invitar'
function locationPage(): Page {
  const params = new URLSearchParams(window.location.search)
  if (params.get('panel') === 'admin') return 'admin'
  const value = params.get('seccion')
  if (value === 'musica') return 'danzin'
  if (value === 'noches') return 'danzers'
  return ['inicio', 'pasaporte', 'fotos', 'arcade', 'danzers', 'danzin', 'danzflor', 'danzpoints', 'cuenta', 'admin', 'tu', 'invitar'].includes(value ?? '') ? value as Page : 'inicio'
}
// Approved 02/12: five destinations. Old sections stay reachable from Tú, Noches and Inicio, and their URLs keep working.
const pages: { id: Page; label: string }[] = [
  { id: 'inicio', label: 'INICIO' },
  { id: 'danzers', label: 'NOCHES' },
  { id: 'danzin', label: 'MÚSICA' },
  { id: 'arcade', label: 'ARCADE' },
  { id: 'tu', label: 'TÚ' },
]
const TU_GROUP: Page[] = ['tu', 'invitar', 'pasaporte', 'danzpoints', 'cuenta', 'fotos', 'danzflor', 'admin']
const navGroup = (page: Page): Page => TU_GROUP.includes(page) ? 'tu' : page

const launchPass = captureLaunchPass()
const testLab = /^\/test\/?$/.test(window.location.pathname)
function locationGame(): 'snake' | 'groove' | 'arena' | 'arena-solo' | 'chase' | 'collecta' | 'kart' | 'idle' | 'drop' | 'seis' | 'clash' | 'pinball' | 'mike' | 'butano' | 'edificio' | 'local' | 'maleta' | 'bafle' | 'hotel' | 'merendola' | 'letra' | 'cano' | 'futbolin' | null {
  const value = new URLSearchParams(window.location.search).get('juego')
  return value === 'merendola' ? 'merendola' : value === 'operacion-bafle' ? 'bafle' : value === 'rey-del-cano' ? 'cano' : value === 'futbolin-backstage' ? 'futbolin' : value === 'hotel' ? 'hotel' : value === 'letra-pequena' ? 'letra' : value === 'la-maleta' ? 'maleta' : value === 'witzmi' || value === 'butano' ? 'butano' : value === 'mike-money' ? 'mike' : value === 'pinball' ? 'pinball' : value === 'tekno-ko' || value === 'danz-clash' ? 'clash' : value === 'seis' ? 'seis' : value === 'idle-studio' ? 'idle' : value === 'idle-edificio' ? 'edificio' : value === 'idle-local' ? 'local' : value === 'drop-defense' ? 'drop' : value === 'kart' ? 'kart' : value === 'arena-solo' ? 'arena-solo' : value === 'collecta' ? 'collecta' : value === 'pilla-pilla' ? 'chase' : value === 'arena' ? 'arena' : value === 'groove-ninja' ? 'groove' : value === 'jack' || value === 'snake' ? 'snake' : null
}

export default function App() {
  const auth = useAuth()
  const nights = useNights(auth.client)
  const [invitacion, setInvitacion] = useState(() => leeInvitacion(window.location.pathname, window.location.hash))
  const [collectaControls, setCollectaControls] = useState(readCollectaControls)
  useEffect(() => saveCollectaControls(collectaControls), [collectaControls])
  const [yeppoDemo, setYeppoDemo] = useState<YeppoDemoRequest>({ id: 0, move: 'stroll' })
  // Keep setup only in this page's memory while a focus check revalidates the
  // account. A different verified owner or sign-out clears it before display.
  const adminMfaSetup = useRef<AdminMfaEnrollment | null>(null)
  if (adminMfaSetup.current && (adminMfaSetup.current.client !== auth.client || (!auth.loading && adminMfaSetup.current.owner !== auth.user?.id))) adminMfaSetup.current = null
  const admin = useAdminAccess(auth.client, auth.user?.id ?? null, auth.loading)
  const [instagramRequested, setInstagramRequested] = useState(() => new URLSearchParams(window.location.search).get('vincular') === 'instagram')
  const [page, setPage] = useState<Page>(() => {
    const params = new URLSearchParams(window.location.search)
    const requested = locationPage()
    return auth.error || emailCallbackPresent || params.has('code') || params.has('error') || /(?:access_token|error)=/.test(window.location.hash) ? 'cuenta' : requested !== 'inicio' && !launchPass.invalid ? requested : launchPass.code || launchPass.invalid ? 'danzers' : 'inicio'
  })
  const [pendingPasses, setPendingPasses] = useState(() => {
    const saved = readPendingPasses()
    return launchPass.code && !saved.includes(launchPass.code) ? [...saved, launchPass.code] : saved
  })
  const pendingPass = pendingPasses.at(-1) ?? null
  const [passIssue, setPassIssue] = useState(launchPass.invalid ? 'El enlace del pase no contiene un código válido.' : !launchPass.saved ? 'Este navegador no permite guardar el pase. Conserva el código antes de cerrar la página.' : null)
  const [galleryEvent, setGalleryEvent] = useState('')
  const [photoSource, setPhotoSource] = useState<'private' | 'attendance' | 'local'>('private')
  const managesPhotos = admin.member && admin.permissions.includes('events.manage')
  const localGalleryOpened = useRef(false)
  if (page === 'fotos' && photoSource === 'local') localGalleryOpened.current = true
  const [game, dispatch] = useReducer(gameReducer, initialGame())
  const [arcadeGame, setArcadeGame] = useState(locationGame)
  useEffect(() => { const active=page==='arcade'&&arcadeGame!==null;document.documentElement.classList.toggle('arcade-session',active);if(!active)releaseArcadeFullscreen() },[page,arcadeGame])
  useEffect(()=>()=>{document.documentElement.classList.remove('arcade-session');releaseArcadeFullscreen()},[])
  const [launchGroove, setLaunchGroove] = useState(() => locationGame() === 'groove')
  // LA FUGA and EL DE HOY are their own game on top of this screen; Classic, Maze and ranked runs keep their rules.
  // RETRO is Classic with the 2D look; every other mode is drawn in 3D over the same rules.
  type JackMode = 'fuga' | 'daily' | 'classic' | 'retro'
  const [jackMode, setJackMode] = useState<JackMode>(() => { try { const saved = localStorage.getItem('danz-jack-mode-v1'); return saved === 'classic' || saved === 'retro' ? saved : 'fuga' } catch { return 'fuga' } })
  const fuga = jackMode === 'fuga' || jackMode === 'daily', retro = jackMode === 'retro' && game.mode === 'classic'
  const [volumes, setVolumes] = useState(readVolumes), changeVolumes = (v: Volumes) => { setVolumes(v); saveVolumes(v) }
  const flag = (key: string) => { try { return localStorage.getItem(key) === 'on' } catch { return false } }, keepFlag = (key: string, on: boolean) => { try { localStorage.setItem(key, on ? 'on' : 'off') } catch { /* Optional preference. */ } }
  const [calm, setCalm] = useState(() => flag('danz-jack-calm-v1')), [hand, setHand] = useState<Hand>(() => flag('danz-jack-lefty-v1') ? 'left' : 'right')
  const [board3d, setBoard3d] = useState<'loading' | 'ready' | 'failed'>('loading')
  const [night, setNight] = useState<Night | null>(null), fugaOpen = night !== null, [fugaRoom, setFugaRoom] = useState(0)
  // A friend's night: it waits on the cover, and the address forgets it.
  const [rival, setRival] = useState(challengeFromAddress)
  useEffect(() => { if (rival) { setJackMode('fuga'); forgetChallenge() } }, [])
  // The cover of the game: SALIR comes back here, not to the library.
  const [jackMenu, setJackMenu] = useState(0), [jackPlaying, setJackPlaying] = useState(false)
  const toJackMenu = () => { dispatch({ type: 'pause' }); setNight(null); setJackPlaying(false); setJackMenu(n => n + 1) }
  const chooseJack = (mode: JackMode) => { setJackMode(mode); try { localStorage.setItem('danz-jack-mode-v1', mode) } catch { /* Optional preference. */ } }
  const gameScreen = useGameScreen(() => dispatch({ type: 'pause' }))
  const competition=useSnakeCompetition(game,(mode,seed)=>{
    const url = new URL(window.location.href)
    url.searchParams.set('seccion','arcade'); url.searchParams.set('juego','jack')
    try { enterPage(url) } catch { /* The game still opens in memory. */ }
    flushSync(()=>{ setPage('arcade'); setArcadeGame('snake'); setNight(null); dispatch({type:'ranked',mode,seed}) })
    gameScreen.enter()
  },()=>dispatch({type:'pause'}))
  const turn = (direction: Direction) => {if(game.seed!==undefined&&competition.run?.status!=='active')return;if(practice&&extras.shield&&game.running&&wouldCrash(game,direction))return;dispatch({ type: 'input', direction, random: Math.random() })}
  const play = () => { if(game.seed!==undefined&&competition.run?.status!=='active'){if(competition.run?.status!=='saving'&&competition.run?.status!=='error')void competition.start(game.mode);return} if (!game.running) gameScreen.enter(); dispatch({ type: game.running ? 'pause' : 'start' }) }
  useEffect(() => { if (page !== 'arcade' || arcadeGame !== 'snake') { gameScreen.leave(); setNight(null); setJackPlaying(false) } }, [page, arcadeGame])
  // Jack: the phone's Back pauses the run and shows its menu before leaving the game.
  useBackStep(page === 'arcade' && arcadeGame === 'snake' && game.running, () => dispatch({ type: 'pause' }))
  // Practice of Classic and Maze in 3D has things on the floor; competition and RETRO, never.
  const practice = game.seed === undefined && !retro && board3d === 'ready', [extras, setExtras] = useState(noExtras)
  useEffect(() => { setExtras(x => practice || !game.steps ? stepExtras(x, game, Math.random()) : x) }, [game.steps, game.mode, game.stage, practice])
  const retroAudio = useRef<ReturnType<typeof createRetroAudio> | null>(null), retroBefore = useRef(game)
  useEffect(() => { const before = retroBefore.current; retroBefore.current = game; if (retro && game.seed === undefined) for (const sound of retroEvents(game, before)) (retroAudio.current ??= createRetroAudio()).play(sound, volumes) }, [game, retro])
  useEffect(() => () => { retroAudio.current?.dispose(); retroAudio.current = null }, [])
  const boardOn = gameScreen.active && !fugaOpen && !retro && board3d !== 'failed'
  const hud = gameScreen.active && game.seed === undefined && jackPlaying && !fugaOpen, jackLevel = game.mode === 'maze' ? game.stage : gameLevel(game.score)
  const progress = readFuga()
  const toCompetition = () => { dispatch({ type: 'pause' }); gameScreen.leave(); go('arcade'); window.setTimeout(() => document.querySelector('.snake-competition')?.scrollIntoView({ block: 'start' }), 500) }
  const [records, setRecords] = useState(() => ({ classic: readSnakeRecord(), maze: readSnakeRecord('maze') }))
  const record = records[game.mode]
  const [showControls, setShowControls] = useState(() => {
    try { return localStorage.getItem('danz-snake-buttons') === 'true' } catch { return false }
  })
  const gesture = useRef<{ x: number; y: number; pointerId: number } | null>(null)
  const redemption = usePendingPassRedemption(auth.client, auth.user?.id ?? null, auth.loading, pendingPasses)
  const quickArrival = page === 'danzers' && !auth.user && Boolean(pendingPass)
  const syncPasses = (code: string | null) => {
    const saved = readPendingPasses()
    setPendingPasses(code && !saved.includes(code) ? [...saved, code] : saved)
    if (code && saved.includes(code)) setPassIssue(null)
  }

  useEffect(() => {
    const refresh = () => setPendingPasses(readPendingPasses())
    const storage = (event: StorageEvent) => { if (!event.key || [PENDING_PASS_KEY, PENDING_PASSES_KEY].includes(event.key)) refresh() }
    window.addEventListener(PASS_CHANGE_EVENT, refresh)
    window.addEventListener('storage', storage)
    return () => { window.removeEventListener(PASS_CHANGE_EVENT, refresh); window.removeEventListener('storage', storage) }
  }, [])

  useEffect(() => {
    if (auth.user && pendingPasses.length) setPage(previous => previous === 'cuenta' ? 'danzers' : previous)
  }, [auth.user?.id])

  useEffect(() => {
    const receivePass = () => {
      if (!new URLSearchParams(window.location.hash.slice(1)).has('pase')) return
      cancelSectionTransition()
      const incoming = captureLaunchPass()
      syncPasses(incoming.code)
      setPassIssue(incoming.invalid ? 'El enlace del pase no contiene un código válido.' : !incoming.saved ? 'Este navegador no permite guardar el pase. Conserva el código antes de cerrar la página.' : null)
      dispatch({ type: 'pause' })
      setPage('danzers')
    }
    receivePass()
    window.addEventListener('hashchange', receivePass)
    return () => window.removeEventListener('hashchange', receivePass)
  }, [])

  const toggleControls = () => {
    const next = !showControls
    setShowControls(next)
    try { localStorage.setItem('danz-snake-buttons', String(next)) } catch { /* Preferencia opcional. */ }
  }

  const startGesture = (event: PointerEvent<HTMLDivElement>) => {
    if (!game.running || !event.isPrimary || gesture.current !== null || (event.pointerType === 'mouse' && event.button !== 0)) return
    gesture.current = { x: event.clientX, y: event.clientY, pointerId: event.pointerId }
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  const cancelGesture = (event: PointerEvent<HTMLDivElement>) => {
    // A cancelled second finger must not steal the first finger's swipe.
    if (gesture.current?.pointerId === event.pointerId) gesture.current = null
  }
  const endGesture = (event: PointerEvent<HTMLDivElement>) => {
    const start = gesture.current
    if (!start || start.pointerId !== event.pointerId) return
    gesture.current = null
    const direction = swipeDirection(event.clientX - start.x, event.clientY - start.y)
    if (direction) turn(direction)
  }
  const moveGesture = (event: PointerEvent<HTMLDivElement>) => {
    const start = gesture.current
    if (!start || start.pointerId !== event.pointerId) return
    const direction = swipeDirection(event.clientX - start.x, event.clientY - start.y)
    if (!direction) return
    event.preventDefault()
    turn(direction)
    gesture.current = { x: event.clientX, y: event.clientY, pointerId: event.pointerId }
  }

  useEffect(() => {
    const pauseWhenHidden = () => {
      if (document.hidden) { gesture.current = null; dispatch({ type: 'pause' }) }
    }
    const pauseWhenBlurred = () => { gesture.current = null; dispatch({ type: 'pause' }) }
    document.addEventListener('visibilitychange', pauseWhenHidden)
    window.addEventListener('blur', pauseWhenBlurred)
    return () => { document.removeEventListener('visibilitychange', pauseWhenHidden); window.removeEventListener('blur', pauseWhenBlurred) }
  }, [])

  const stepMs = paceMs(game, calm) * (practice && extras.slow > 0 ? 1.5 : 1)
  useEffect(() => {
    if (page !== 'arcade' || arcadeGame !== 'snake' || !game.running) return
    const timer = window.setTimeout(() => {
      if (practice && extras.shield && wouldCrash(game)) setExtras(spendShield)
      else dispatch({ type: 'tick', random: Math.random() })
    }, stepMs * (extras.said?.kind === 'salvado' && wouldCrash(game) ? 5 : 1))
    return () => window.clearTimeout(timer)
  }, [page, arcadeGame, game.running, game.score, game.steps, stepMs, extras.shield, extras.said?.n])

  useEffect(() => {
    if (game.score > record) setRecords(previous => ({ ...previous, [game.mode]: saveSnakeRecord(game.score, game.mode) }))
  }, [game.score, game.mode, record])

  useEffect(() => {
    if (page !== 'arcade' || arcadeGame !== 'snake' || fugaOpen) return
    const directions: Record<string, Direction> = {
      ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
      w: 'up', s: 'down', a: 'left', d: 'right',
    }
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target
      if (target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))) return
      const direction = directions[event.key.length === 1 ? event.key.toLowerCase() : event.key]
      if (direction) {
        event.preventDefault()
        turn(direction)
      }
      if (event.code === 'Space' && !event.repeat && !(target instanceof HTMLButtonElement)) {
        event.preventDefault()
        play()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [page, arcadeGame, fugaOpen, extras.shield, practice, game.running, game.seed, competition.run?.status, competition.busy, competition.alias])

  const go = (destination: Page) => {
    if (page === 'arcade' && destination !== 'arcade') gameScreen.leave()
    if (page === 'arcade' && destination !== 'arcade') dispatch({ type: 'pause' })
    const url = new URL(window.location.href)
    url.searchParams.delete('panel')
    url.searchParams.delete('juego'); url.searchParams.delete('reto'); url.searchParams.delete('pique'); url.searchParams.delete('sala'); url.searchParams.delete('ver'); url.searchParams.delete('pantalla')
    if (destination !== 'danzflor') url.searchParams.delete('producto')
    if (destination !== 'admin' && destination !== 'fotos') url.searchParams.delete('album')
    if (destination !== 'danzers') url.searchParams.delete('noche')
    if (destination !== 'cuenta') url.searchParams.delete('vincular')
    else if (instagramRequested) url.searchParams.set('vincular', 'instagram')
    if (destination === 'inicio') url.searchParams.delete('seccion')
    else url.searchParams.set('seccion', destination === 'danzin' ? 'musica' : destination)
    if (window.location.href !== url.href) haptic('selection')
    // History changes with the gesture; a snapshot must not delay browser Back.
    try { if (window.location.href !== url.href && !(arcadeGame !== null && destination === 'arcade' && leaveGame())) enterPage(url) } catch { /* In-memory navigation remains usable. */ }
    const destinationLocation = window.location.href
    transitionSection(() => {
      if (window.location.href !== destinationLocation) return
      flushSync(() => { setArcadeGame(null); setLaunchGroove(false); setPage(destination) })
      window.scrollTo({ top: 0, behavior: 'instant' })
    }, page !== destination && arcadeGame === null)
  }

  const [installSlot, setInstallSlot] = useState<HTMLElement | null>(null)
  const openSnake = () => {
    cancelSectionTransition()
    const url = new URL(window.location.href)
    url.searchParams.delete('panel'); url.searchParams.set('seccion', 'arcade'); url.searchParams.set('juego', 'jack')
    try { enterPage(url) } catch { /* In-memory navigation remains available. */ }
    flushSync(() => { setPage('arcade'); setArcadeGame('snake') })
    gameScreen.enter()
    requestArcadeFullscreen()
  }
  useEffect(() => { if (page === 'arcade' && arcadeGame === 'snake') gameScreen.enter() }, [page, arcadeGame])
  const snakeWasImmersive = useRef(false)
  useEffect(() => {
    if (snakeWasImmersive.current && !gameScreen.active && page === 'arcade' && arcadeGame === 'snake') go('arcade')
    snakeWasImmersive.current = gameScreen.active
  }, [gameScreen.active])

  const openGroove = (immersive = true) => {
    cancelSectionTransition()
    setLaunchGroove(immersive)
    dispatch({ type: 'pause' }); gameScreen.leave()
    const url = new URL(window.location.href)
    url.searchParams.delete('panel'); url.searchParams.set('seccion', 'arcade'); url.searchParams.set('juego', 'groove-ninja')
    try { enterPage(url) } catch { /* In-memory navigation remains available. */ }
    setPage('arcade'); setArcadeGame('groove'); window.scrollTo({ top: 0 })
    requestArcadeFullscreen()
  }

  const openDrop = () => {
    cancelSectionTransition()
    dispatch({ type: 'pause' }); gameScreen.leave()
    const url = new URL(window.location.href)
    url.searchParams.delete('panel'); url.searchParams.set('seccion', 'arcade'); url.searchParams.set('juego', 'drop-defense')
    try { enterPage(url) } catch { /* Local navigation remains available. */ }
    setPage('arcade'); setArcadeGame('drop')
    requestArcadeFullscreen()
  }
  const openButano = () => {
    cancelSectionTransition()
    dispatch({ type: 'pause' }); gameScreen.leave()
    const url = new URL(window.location.href)
    url.searchParams.delete('panel'); url.searchParams.set('seccion', 'arcade'); url.searchParams.set('juego', 'witzmi')
    try { enterPage(url) } catch { /* Local navigation remains available. */ }
    setPage('arcade'); setArcadeGame('butano')
    requestArcadeFullscreen()
  }
  const openBafle = () => {
    cancelSectionTransition()
    dispatch({ type: 'pause' }); gameScreen.leave()
    const url = new URL(window.location.href)
    url.searchParams.delete('panel'); url.searchParams.set('seccion', 'arcade'); url.searchParams.set('juego', 'operacion-bafle')
    try { enterPage(url) } catch { /* Local navigation remains available. */ }
    setPage('arcade'); setArcadeGame('bafle')
    requestArcadeFullscreen()
  }

  const openMerendola = () => {
    cancelSectionTransition()
    dispatch({ type: 'pause' }); gameScreen.leave()
    const url = new URL(window.location.href)
    url.searchParams.delete('panel'); url.searchParams.delete('sala'); url.searchParams.set('seccion', 'arcade'); url.searchParams.set('juego', 'merendola')
    try { enterPage(url) } catch { /* Local navigation remains available. */ }
    setPage('arcade'); setArcadeGame('merendola')
  }
  const openCano = () => {
    cancelSectionTransition()
    dispatch({ type: 'pause' }); gameScreen.leave()
    const url = new URL(window.location.href)
    url.searchParams.delete('panel'); url.searchParams.set('seccion', 'arcade'); url.searchParams.set('juego', 'rey-del-cano')
    try { enterPage(url) } catch { /* Local navigation remains available. */ }
    setPage('arcade'); setArcadeGame('cano')
    requestArcadeFullscreen()
  }
  const openFutbolin = () => {
    cancelSectionTransition()
    dispatch({ type: 'pause' }); gameScreen.leave()
    const url = new URL(window.location.href)
    url.searchParams.delete('panel'); url.searchParams.set('seccion', 'arcade'); url.searchParams.set('juego', 'futbolin-backstage')
    try { enterPage(url) } catch { /* Local navigation remains available. */ }
    setPage('arcade'); setArcadeGame('futbolin')
    requestArcadeFullscreen()
  }

  const openLetra = () => {
    cancelSectionTransition()
    dispatch({ type: 'pause' }); gameScreen.leave()
    const url = new URL(window.location.href)
    url.searchParams.delete('panel'); url.searchParams.delete('sala'); url.searchParams.set('seccion', 'arcade'); url.searchParams.set('juego', 'letra-pequena')
    try { enterPage(url) } catch { /* Local navigation remains available. */ }
    setPage('arcade'); setArcadeGame('letra')
    requestArcadeFullscreen()
  }

  const openPinball = () => {
    cancelSectionTransition()
    dispatch({ type: 'pause' }); gameScreen.leave()
    const url = new URL(window.location.href)
    url.searchParams.delete('panel'); url.searchParams.set('seccion', 'arcade'); url.searchParams.set('juego', 'pinball')
    try { enterPage(url) } catch { /* Local navigation remains available. */ }
    setPage('arcade'); setArcadeGame('pinball')
    requestArcadeFullscreen()
  }

  const openMike = () => {
    cancelSectionTransition()
    dispatch({ type: 'pause' }); gameScreen.leave()
    const url = new URL(window.location.href)
    url.searchParams.delete('panel'); url.searchParams.set('seccion', 'arcade'); url.searchParams.set('juego', 'mike-money')
    try { enterPage(url) } catch { /* Local navigation remains available. */ }
    setPage('arcade'); setArcadeGame('mike')
    requestArcadeFullscreen()
  }

  const openHotel = () => {
    cancelSectionTransition()
    dispatch({ type: 'pause' }); gameScreen.leave()
    const url = new URL(window.location.href)
    url.searchParams.delete('panel'); url.searchParams.set('seccion', 'arcade'); url.searchParams.set('juego', 'hotel')
    try { enterPage(url) } catch { /* Local navigation remains available. */ }
    setPage('arcade'); setArcadeGame('hotel')
    requestArcadeFullscreen()
  }

  const openEdificio = () => {
    cancelSectionTransition()
    dispatch({ type: 'pause' }); gameScreen.leave()
    const url = new URL(window.location.href)
    url.searchParams.delete('panel'); url.searchParams.set('seccion', 'arcade'); url.searchParams.set('juego', 'idle-edificio')
    try { enterPage(url) } catch { /* Local navigation remains available. */ }
    setPage('arcade'); setArcadeGame('edificio')
    requestArcadeFullscreen()
  }
  const openLocal = () => {
    cancelSectionTransition()
    dispatch({ type: 'pause' }); gameScreen.leave()
    const url = new URL(window.location.href)
    url.searchParams.delete('panel'); url.searchParams.set('seccion', 'arcade'); url.searchParams.set('juego', 'idle-local')
    try { enterPage(url) } catch { /* Local navigation remains available. */ }
    setPage('arcade'); setArcadeGame('local')
    requestArcadeFullscreen()
  }

  const openArena = (mode: 'arena' | 'arena-solo' = 'arena') => {
    cancelSectionTransition()
    dispatch({ type: 'pause' }); gameScreen.leave()
    const url = new URL(window.location.href)
    url.searchParams.delete('panel'); url.searchParams.set('seccion', 'arcade'); url.searchParams.set('juego', mode)
    try { enterPage(url) } catch { /* Local navigation remains available. */ }
    setPage('arcade'); setArcadeGame(mode)
    requestArcadeFullscreen()
  }
  const openChase = () => {
    cancelSectionTransition()
    dispatch({ type: 'pause' }); gameScreen.leave()
    const url = new URL(window.location.href)
    url.searchParams.delete('panel'); url.searchParams.set('seccion', 'arcade'); url.searchParams.set('juego', 'pilla-pilla')
    try { enterPage(url) } catch { /* Local navigation remains available. */ }
    setPage('arcade'); setArcadeGame('chase')
    requestArcadeFullscreen()
  }
  const openKart = () => {
    cancelSectionTransition()
    dispatch({ type: 'pause' }); gameScreen.leave()
    const url = new URL(window.location.href)
    url.searchParams.delete('panel'); url.searchParams.set('seccion', 'arcade'); url.searchParams.set('juego', 'kart')
    try { enterPage(url) } catch { /* Local navigation remains available. */ }
    setPage('arcade'); setArcadeGame('kart'); window.scrollTo({top:0})
    requestArcadeFullscreen()
  }
  const openSeis = () => {
    dispatch({ type: 'pause' }); gameScreen.leave()
    const url = new URL(window.location.href)
    url.searchParams.delete('panel'); url.searchParams.set('seccion', 'arcade'); url.searchParams.set('juego', 'seis')
    try { enterPage(url) } catch { /* La partida sigue disponible en memoria. */ }
    setPage('arcade'); setArcadeGame('seis'); window.scrollTo({ top: 0 })
    requestArcadeFullscreen()
  }
  const openClash = () => {
    cancelSectionTransition()
    dispatch({ type: 'pause' }); gameScreen.leave()
    const url = new URL(window.location.href)
    url.searchParams.delete('panel'); url.searchParams.set('seccion', 'arcade'); url.searchParams.set('juego', 'tekno-ko')
    try { enterPage(url) } catch { /* Local navigation remains available. */ }
    setPage('arcade'); setArcadeGame('clash'); window.scrollTo({ top: 0 })
    requestArcadeFullscreen()
  }
  const openCollecta = () => {
    cancelSectionTransition()
    dispatch({ type: 'pause' }); gameScreen.leave()
    const url = new URL(window.location.href)
    url.searchParams.delete('panel'); url.searchParams.set('seccion', 'arcade'); url.searchParams.set('juego', 'collecta')
    try { enterPage(url) } catch { /* Local navigation remains available. */ }
    setPage('arcade'); setArcadeGame('collecta'); window.scrollTo({top:0})
    requestArcadeFullscreen()
  }

  /** A game of «Retos de hoy»: it reads `reto=hoy` when it mounts, right after this handler. */
  const openDaily = (game: DailyGame) => {
    if (game === 'snake') { competition.clear(); chooseJack('daily'); openSnake(); return }
    const open = { seis: openSeis, kart: openKart, collecta: openCollecta, clash: openClash, butano: openButano, maleta: openMaleta, bafle: openBafle, groove: openGroove, merendola: openMerendola }[game]
    open()
    const url = new URL(window.location.href); url.searchParams.set('reto', 'hoy')
    try { window.history.replaceState(window.history.state, '', url) } catch { /* The game opens in its usual mode. */ }
  }
  const openMaleta = () => {
    cancelSectionTransition()
    dispatch({ type: 'pause' }); gameScreen.leave()
    const url = new URL(window.location.href)
    url.searchParams.delete('panel'); url.searchParams.set('seccion', 'arcade'); url.searchParams.set('juego', 'la-maleta')
    try { enterPage(url) } catch { /* Local navigation remains available. */ }
    setPage('arcade'); setArcadeGame('maleta'); window.scrollTo({ top: 0 })
    requestArcadeFullscreen()
  }

  useEffect(() => {
    const back = () => { cancelSectionTransition(); dispatch({ type: 'pause' }); gameScreen.leave(); setLaunchGroove(locationGame() === 'groove'); setInstagramRequested(new URLSearchParams(window.location.search).get('vincular') === 'instagram'); setPage(locationPage()); setArcadeGame(locationGame()) }
    window.addEventListener('popstate', back)
    return () => { cancelSectionTransition(); window.removeEventListener('popstate', back) }
  }, [])

  // The invitation takes the whole screen; nothing of the app shows until the person decides to come in.
  const acepta = (to: Destino) => {
    try { window.history.replaceState(null, '', entrada(to)) } catch { /* The app opens in memory. */ }
    setInvitacion(null); setPage(to === 'musica' ? 'danzin' : to === 'noches' ? 'danzers' : to); window.scrollTo(0, 0)
  }
  if (invitacion) return <Bienvenida invitacion={invitacion} onEnter={acepta}/>

  return (
    <div className={`site-shell${quickArrival ? ' quick-arrival' : ''}`}>
      <header className="topbar">
        <button className="wordmark" onClick={() => go('inicio')} aria-label="DANZ Collective, ir al inicio">
          <DanzFlower className="brand-flower" /><img className="brand-wordmark" src="/brand/danz-collective-wordmark.png" alt="" width="225" height="32" />
        </button>
        <nav className="desktop-nav" aria-label="Navegación principal">
          {pages.map((item) => (
            <button key={item.id} onClick={() => go(item.id)} className={navGroup(page) === item.id ? 'active' : ''} aria-current={navGroup(page) === item.id ? 'page' : undefined}>
              {item.label}
            </button>
          ))}
        </nav>
        {auth.user && <span className="build-tag"><span className="status-dot"/> CONECTADO</span>}
      </header>

      <PwaControls quiet={quickArrival || page === 'arcade'} slot={installSlot} />
      {auth.user && !quickArrival && page !== 'arcade' && page !== 'cuenta' && <div className="content"><InstagramWelcome onConnect={() => {
        setInstagramRequested(true)
        go('cuenta')
      }} /></div>}

      <main className="app-main">
        <ErrorBoundary resetKey={`${page}/${arcadeGame ?? ''}`} backLabel={page === 'arcade' && arcadeGame ? 'VOLVER A LA BIBLIOTECA' : 'VOLVER AL INICIO'} onBack={() => { gameScreen.leave(); go(page === 'arcade' && arcadeGame ? 'arcade' : 'inicio') }}>
        {pendingPass && page !== 'danzers' && page !== 'pasaporte' && page !== 'arcade' && <div className="content pending-pass-banner"><span>{pendingPasses.length === 1 ? 'Tienes un pase de evento guardado.' : `Tienes ${pendingPasses.length} pases de evento guardados.`}</span><button className="outline-btn" onClick={() => go('danzers')}>ABRIR MI PASE ↗</button></div>}
        {page === 'inicio' && testLab && <Suspense fallback={<p role="status">Abriendo zona de pruebas…</p>}><TestLab onFutbolin={openFutbolin} onCano={openCano} onHotel={openHotel} onMaleta={openMaleta} onMike={openMike} onButano={openButano} onBafle={openBafle} onMerendola={openMerendola} onLetra={openLetra} onPinball={openPinball} onEdificio={openEdificio} onLocal={openLocal} onKart={openKart} onCollecta={openCollecta} onJack={openSnake} onGroove={()=>openGroove(true)} onSeis={openSeis} onClash={openClash} onLibrary={()=>go('arcade')} onYeppo={move=>{markYeppoWelcomeDone();setYeppoEnabled(true);setYeppoDemo(previous=>({id:previous.id+1,move}))}}/></Suspense>}
        {page === 'inicio' && !testLab && (
          <HomeScreen artists={collective.artists} nights={nights} go={go} onNight={slug => { const url = new URL(window.location.href); url.searchParams.set('noche', slug); try { window.history.replaceState(window.history.state, '', url) } catch { /* The agenda opens on its list. */ } go('danzers') }}/>
        )}

        {/* Se mantiene montada para conservar las fotos al cambiar entre secciones.
            El contenido solo es visible cuando estamos en Fotos. */}
        {page === 'fotos' && photoSource !== 'local' && <header className="content photos-heading"><h1 className="page-title">Fotos</h1></header>}
        {page === 'fotos' && <div className="content photo-source-nav" role="group" aria-label="Elegir galerías">
          <button type="button" className="outline-btn" aria-pressed={photoSource === 'private'} onClick={() => setPhotoSource('private')}>{managesPhotos ? 'Mis álbumes' : 'Galerías privadas'}</button>
          {managesPhotos && <button type="button" className="outline-btn" aria-pressed={photoSource === 'attendance'} onClick={() => setPhotoSource('attendance')}>Galerías con mi sello</button>}
          <button type="button" className="outline-btn" aria-pressed={photoSource === 'local'} onClick={() => setPhotoSource('local')}>Álbumes de este navegador</button>
        </div>}
        {localGalleryOpened.current && <Suspense fallback={<div className="content"><LoadingSkeleton label="Abriendo tus álbumes…"/></div>}><PhotoGallery active={page === 'fotos' && photoSource === 'local'} onBack={() => go('inicio')} /></Suspense>}
        {page === 'fotos' && photoSource !== 'local' && <Suspense fallback={<div className="content"><LoadingSkeleton label="Abriendo las galerías…"/></div>}>{admin.loading ? <div className="content"><LoadingSkeleton label="Comprobando tus álbumes…"/></div> : photoSource === 'private' && managesPhotos ? <section className="content inner-page"><AdminPanel key={auth.user?.id ?? 'guest'} client={auth.client} userId={auth.user?.id ?? null} authLoading={auth.loading} access={admin} setup={adminMfaSetup} onSignIn={() => go('cuenta')} albumsOnly /></section> : <PrivateGallery key={`${auth.user?.id ?? 'guest'}-${galleryEvent}`} client={auth.client} userId={auth.user?.id ?? null} authLoading={auth.loading} initialEventId={galleryEvent} onSignIn={() => go('cuenta')} />}</Suspense>}
        {page === 'cuenta' && <section className="content inner-page">
          <button className="back" onClick={() => go('inicio')}>← VOLVER AL INICIO</button>
          {admin.member && !admin.loading && <button className="outline-btn admin-link" onClick={() => go('admin')}>ABRIR ADMINISTRACIÓN</button>}
          <Suspense fallback={null}><InviteWaiting key={auth.user?.id ?? 'guest'} /></Suspense>
          <Suspense fallback={<p role="status">Abriendo tu cuenta…</p>}><Account key={auth.user?.id ?? 'guest'} focusInstagram={instagramRequested} /></Suspense>
        </section>}
        {page === 'admin' && <section className="content inner-page"><button className="back" onClick={() => go('inicio')}>← VOLVER AL INICIO</button><Suspense fallback={<p role="status">Abriendo administración…</p>}><AdminPanel key={auth.user?.id ?? 'guest'} client={auth.client} userId={auth.user?.id ?? null} authLoading={auth.loading} access={admin} setup={adminMfaSetup} onSignIn={() => go('cuenta')} /></Suspense></section>}

        {page === 'arcade' && arcadeGame === null && <section className="content inner-page arcade-library" aria-label="Biblioteca ARCADANZ">
          <header className="arcade-library-heading"><h1>Arcade</h1><p>{ARCADE_GAME_COUNT} juegos hechos en casa.</p></header>
          <ArcadeChooser onSelect={choice => choice === 'bafle' ? openBafle() : choice === 'cano' ? openCano() : choice === 'futbolin' ? openFutbolin() : choice === 'hotel' ? openHotel() : choice === 'local' ? openLocal() : choice === 'mike' ? openMike() : choice === 'butano' ? openButano() : choice === 'maleta' ? openMaleta() : choice === 'merendola' ? openMerendola() : choice === 'letra' ? openLetra() : choice === 'pinball' ? openPinball() : choice === 'clash' ? openClash() : choice === 'seis' ? openSeis() : choice === 'drop' ? openDrop() : choice === 'kart' ? openKart() : choice === 'collecta' ? openCollecta() : choice === 'groove' ? openGroove(true) : openSnake()} onDaily={openDaily} />
          <SnakeCompetition key={auth.user?.id??'guest'} competition={competition} onSignIn={()=>go('cuenta')} />
        </section>}
        {page === 'arcade' && arcadeGame === 'collecta' && <Suspense fallback={<p className="arcade-loading" role="status">Abriendo DANZ Collecta…</p>}><CollectaHub controls={collectaControls} onControls={setCollectaControls} onArena={() => openArena()} onSolo={() => openArena('arena-solo')} onChase={openChase} onBack={() => go('arcade')}/></Suspense>}
        {page === 'arcade' && arcadeGame === 'idle' && <Suspense fallback={<p className="arcade-loading" role="status">Abriendo DANZ Idle Studio…</p>}><DanzIdleStudio onExit={() => go('arcade')} /></Suspense>}
        {page === 'arcade' && arcadeGame === 'hotel' && <Suspense fallback={<p className="arcade-loading" role="status">Abriendo HOTEL DANZ…</p>}><HotelDanz onBack={() => go('arcade')} onAccount={() => go('cuenta')}/></Suspense>}
        {page === 'arcade' && arcadeGame === 'edificio' && <Suspense fallback={<p className="arcade-loading" role="status">Abriendo Idle Studio…</p>}><Edificio onExit={() => go('arcade')} /></Suspense>}
        {page === 'arcade' && arcadeGame === 'local' && <Suspense fallback={<p className="arcade-loading" role="status">Abriendo EL LOCAL…</p>}><IdleLocal onExit={() => go('arcade')} /></Suspense>}
        {page === 'arcade' && arcadeGame === 'butano' && <Suspense fallback={<p className="arcade-loading" role="status">Abriendo el juego…</p>}><ButanoGame onBack={() => go('arcade')}/></Suspense>}
        {page === 'arcade' && arcadeGame === 'merendola' && <Suspense fallback={<p className="arcade-loading" role="status">Abriendo Merendola Blindada…</p>}><MerendolaGame onBack={() => go('arcade')}/></Suspense>}
        {page === 'arcade' && arcadeGame === 'bafle' && <Suspense fallback={<p className="arcade-loading" role="status">Abriendo el juego…</p>}><BafleGame onBack={() => go('arcade')}/></Suspense>}
        {page === 'arcade' && arcadeGame === 'cano' && <Suspense fallback={<p className="arcade-loading" role="status">Abriendo Rey del Caño…</p>}><ReyDelCano onBack={() => go(testLab ? 'inicio' : 'arcade')} onAccount={() => go('cuenta')}/></Suspense>}
        {page === 'arcade' && arcadeGame === 'futbolin' && <Suspense fallback={<p className="arcade-loading" role="status">Abriendo Futbolín Backstage…</p>}><Futbolin onBack={() => go(testLab ? 'inicio' : 'arcade')}/></Suspense>}
        {page === 'arcade' && arcadeGame === 'letra' && <Suspense fallback={<p className="arcade-loading" role="status">Abriendo Letra pequeña…</p>}><LetraGame onBack={() => go('arcade')}/></Suspense>}
        {/* Playable test, only linked from /test until the owner approves it. */}
        {page === 'arcade' && arcadeGame === 'maleta' && <Suspense fallback={<p className="arcade-loading" role="status">Abriendo LA MALETA…</p>}><Maleta onBack={() => go(testLab ? 'inicio' : 'arcade')}/></Suspense>}
        {page === 'arcade' && arcadeGame === 'mike' && <Suspense fallback={<p className="arcade-loading" role="status">Abriendo MIKE&amp;MONEY…</p>}><MikeMoney onBack={() => go('arcade')}/></Suspense>}
        {page === 'arcade' && arcadeGame === 'pinball' && <Suspense fallback={<p className="arcade-loading" role="status">Abriendo TwoHandsJokano…</p>}><PinballGame onBack={() => go('arcade')}/></Suspense>}
        {page === 'arcade' && arcadeGame === 'drop' && <Suspense fallback={<p className="arcade-loading" role="status">Abriendo DROP DEFENSE…</p>}><DropDefense onBack={() => go('arcade')}/></Suspense>}
        {page === 'arcade' && arcadeGame === 'kart' && <Suspense fallback={<p className="arcade-loading" role="status">Preparando DANZPORTER…</p>}><KartMini onBack={() => go('arcade')}/></Suspense>}
        {page === 'arcade' && arcadeGame === 'seis' && <Suspense fallback={<p className="arcade-loading" role="status">Barajando SEIS…</p>}><SeisGame onBack={() => go('arcade')} /></Suspense>}
        {page === 'arcade' && arcadeGame === 'clash' && <Suspense fallback={<p className="arcade-loading" role="status">Montando TEKNO K.O.…</p>}><DanzClash onBack={() => go('arcade')} /></Suspense>}
        {page === 'arcade' && arcadeGame === 'chase' && <Suspense fallback={<p className="arcade-loading" role="status">Abriendo Persecución…</p>}><YeppoChase controls={collectaControls} onBack={openCollecta} /></Suspense>}
        {page === 'arcade' && (arcadeGame === 'arena' || arcadeGame === 'arena-solo') && <Suspense fallback={<p className="arcade-loading" role="status">Abriendo Arena…</p>}><ArenaDuel key={arcadeGame} opponent={arcadeGame === 'arena-solo' ? 'cpu' : 'human'} controls={collectaControls} onBack={openCollecta} /></Suspense>}
        {page === 'arcade' && arcadeGame === 'groove' && <Suspense fallback={<p className="arcade-loading" role="status">Abriendo GROOVE NINJA…</p>}><GrooveNinja autoEnter={launchGroove} onBack={() => { setLaunchGroove(false); go('arcade') }} /></Suspense>}
        {page === 'arcade' && arcadeGame === 'snake' && (
          <section className="content inner-page arcade-page">
            <button className="back" onClick={() => go('inicio')}>← VOLVER AL INICIO</button>
            <div className="arcade-intro">
              <div className="arcadanz-brand"><img src="/brand/arcadanz-wordmark-v2-1086.webp" srcSet="/brand/arcadanz-wordmark-v2-720.webp 720w, /brand/arcadanz-wordmark-v2-1086.webp 1086w" sizes="(max-width: 700px) 80vw, 520px" alt="ARCADANZ" width="2172" height="724" decoding="async" /></div>
              <div className="eyebrow">ARCADANZ / GAME 001</div>
              <h1 className="page-title arcade-game-title">LA QUE HAS<br /><em>LIAO, JACK.</em></h1>
              <p className="page-lead">Un cable suelto, las caras del colectivo y doce laberintos. Que no te pillen.</p>
              <GameCover className="snake-cover" />
            </div>
            <div ref={gameScreen.panel} className={`game-panel${gameScreen.active ? ' is-immersive' : ''}${showControls ? ' has-controls' : ''}${hud ? ' has-hud' : ''}${boardOn && board3d === 'ready' ? ' is-3d' : ''}${gameScreen.active && retro ? ' is-retro' : ''}${game.seed!==undefined?' is-ranked':''}${competition.run?.status==='active'?' is-ranked-live':game.seed!==undefined?' is-ranked-result':''}`}>
              {boardOn && <Suspense fallback={null}><JackBoard game={game} level={jackLevel} stepMs={stepMs} sound={volumes} extras={practice ? extras : null} faces={collective.snake.faces.map(face => face.image)} flower={collective.snake.headImage ?? '/arcade/brand/danz-flower.png'} onState={setBoard3d} onPointerDown={startGesture} onPointerMove={moveGesture} onPointerUp={endGesture} onPointerCancel={cancelGesture} onLostPointerCapture={cancelGesture}/></Suspense>}
              {gameScreen.active && night && <Suspense fallback={<p className="arcade-loading" role="status">Montando la sala…</p>}><JackFuga faces={collective.snake.faces.map(face => face.image)} flower={collective.snake.headImage ?? '/arcade/brand/danz-flower.png'} night={night} calm={calm} hand={hand} volumes={volumes} onVolumes={changeVolumes} buttons={showControls} onButtons={toggleControls} onExit={toJackMenu} onClassic={() => { chooseJack('classic'); toJackMenu() }}/></Suspense>}
              {gameScreen.active && !fugaOpen && <ArcadeLaunch key={jackMenu} game="snake" modes={JACK_MODES.map(m => m.id === 'fuga' && progress.best ? { ...m, stat: `Récord ${progress.best.toLocaleString('es-ES')}` } : m)} mode={game.seed === undefined && fuga ? jackMode : retro ? 'retro' : game.mode}
                onMode={id=>{competition.clear();chooseJack(id==='fuga'||id==='daily'||id==='retro'?id:'classic');if(id!=='fuga'&&id!=='daily')dispatch({type:'mode',mode:id==='maze'?'maze':'classic'})}}
                modeName={fuga&&game.seed===undefined?jackMode==='daily'?`EL DE HOY · ${dailyNight().mod.name}`:`LA FUGA · ${FUGA_ROOMS[fugaRoom].name}`:game.mode==='maze'?`LABERINTO · ${MAZE_STAGES[game.stage-1]??game.stage}`:retro?'RETRO':'CLÁSICO'}
                running={game.running} onPlay={()=>{if(fuga&&game.seed===undefined){setNight(jackMode==='daily'?{kind:'daily'}:{kind:'night',startRoom:fugaRoom});return false}setJackPlaying(true);play()}} onExit={()=>{gameScreen.leave();go('arcade')}}
                event={rival ? <div className="jack-dare" role="status"><p>Te pican en LA FUGA: <b>{rival.score.toLocaleString('es-ES')}</b> puntos</p><button type="button" onClick={()=>{requestArcadeFullscreen();setNight({kind:'challenge',rival});setRival(null)}}>ACEPTAR EL PIQUE</button><button type="button" aria-label="Quitar el pique" onClick={()=>setRival(null)}>✕</button></div> : !fuga && !retro ? <button type="button" className="jack-week" onClick={toCompetition}>CLASIFICACIÓN SEMANAL ↗</button> : undefined}
                settings={<>
                  <button type="button" aria-pressed={showControls} onClick={toggleControls}>BOTONES EN PANTALLA <b>{showControls?'ON':'OFF'}</b></button>
                  {showControls&&<button type="button" aria-pressed={hand==='left'} onClick={()=>{const next=hand==='left'?'right':'left';setHand(next);keepFlag('danz-jack-lefty-v1',next==='left')}}>BOTONES A LA IZQUIERDA <b>{hand==='left'?'ON':'OFF'}</b></button>}
                  {jackMode!=='daily'&&<button type="button" aria-pressed={calm} onClick={()=>{keepFlag('danz-jack-calm-v1',!calm);setCalm(!calm)}}>MODO TRANQUILO <b>{calm?'ON':'OFF'}</b></button>}
                  <button type="button" className="outline-btn" onClick={()=>changeVolumes({...volumes,music:nextLevel(volumes.music)})}>MÚSICA: {LEVEL_NAME[volumes.music]}</button>
                  <button type="button" className="outline-btn" onClick={()=>changeVolumes({...volumes,fx:nextLevel(volumes.fx)})}>EFECTOS: {LEVEL_NAME[volumes.fx]}</button>
                  {!retro&&<SkinPicker progress={progress}/>}
                </>}>
                {jackMode==='fuga'&&<NightMap progress={progress} room={fugaRoom} onRoom={setFugaRoom}/>}
                {jackMode==='daily'&&<TonightCard/>}
                {!fuga&&game.mode==='maze'&&<SelectionReel compact label="Recorrido del laberinto" choices={MAZE_STAGES.map((name,i)=>({id:String(i+1),name}))} value={String(game.stage)} onChange={id=>{competition.clear();dispatch({type:'maze-level',stage:Number(id)})}}/>}
              </ArcadeLaunch>}
              {hud && <JackHud game={game} level={jackLevel} goals={game.mode === 'maze' ? game.stageGoals : game.score % 50 / 10} record={record} retro={retro} extras={extras} volumes={volumes} onVolumes={changeVolumes} buttons={showControls} onButtons={toggleControls} onPlay={play} onRestart={()=>{dispatch({type:'reset'});dispatch({type:'start'})}} onExit={toJackMenu} onTurn={turn} onCompete={toCompetition}/>}
              {gameScreen.active && !hud && <div className="game-screen-bar"><span>{GAME_SHORT_TITLE} · {GRID} × {GRID}</span><button type="button" className="outline-btn" onClick={() => { gameScreen.leave(); go('arcade') }}>SALIR DEL JUEGO ↗</button></div>}
              <div className="game-modes" role="group" aria-label="Modo de Snake">
                <button type="button" aria-pressed={game.mode === 'classic'} onClick={() => {competition.clear();dispatch({ type: 'mode', mode: 'classic' })}}>CLÁSICO</button>
                <button type="button" aria-pressed={game.mode === 'maze'} onClick={() => {competition.clear();dispatch({ type: 'mode', mode: 'maze' })}}>LABERINTO <span>{MAZE_STAGES.length} NIVELES</span></button>
              </div>
              {game.mode === 'maze' && <div className="maze-level-picker"><label htmlFor="maze-level">RECORRIDO</label><select id="maze-level" value={game.stage} onChange={event => {competition.clear();dispatch({ type: 'maze-level', stage: Number(event.target.value) })}}>{MAZE_STAGES.map((name, i) => <option key={name} value={i + 1}>{i + 1} · {name}</option>)}</select><span>{game.stage < MAZE_STAGES.length ? `${game.stageGoals}/5 OBJETIVOS` : 'MODO INFINITO'}</span></div>}
              {!hud && <div className="game-heading"><span>PUNTOS <strong key={game.score} className={game.score ? 'snake-score-gain' : undefined}>{String(game.score).padStart(4, '0')}</strong></span><span>RÉCORD <strong>{String(record).padStart(4, '0')}</strong></span><span className="snake-stage">NIVEL {game.mode === 'maze' ? game.stage : gameLevel(game.score)}<span className="snake-stage-progress" aria-label={game.mode === 'classic' && gameLevel(game.score) === 10 ? 'Velocidad máxima alcanzada' : game.mode === 'maze' && game.stage === MAZE_STAGES.length ? 'Laberinto infinito' : `${game.mode === 'maze' ? game.stageGoals : game.score % 50 / 10} de 5 objetivos para el siguiente nivel`}>{Array.from({length:5},(_,i)=><i key={i} data-filled={i < (game.mode === 'maze' ? game.stageGoals : game.score % 50 / 10)}/>)}</span></span></div>}
              {gameScreen.active && <SnakeMarquee game={game} artwork={collective.snake} level={game.mode === 'maze' ? game.stage : gameLevel(game.score)} label={game.mode === 'maze' ? MAZE_STAGES[game.stage - 1].toUpperCase() : gameLevel(game.score) === 10 ? 'VELOCIDAD MÁX.' : retro ? 'RETRO' : 'CLÁSICO'} goals={game.mode === 'maze' ? game.stageGoals : game.score % 50 / 10}/>}
              <div className="game-board-space"><div className={`game-board${game.mode === 'maze' ? ' maze-board' : ''}`} data-floor={SNAKE_FLOORS[((game.mode === 'maze' ? game.stage : gameLevel(game.score)) - 1) % SNAKE_FLOORS.length]} style={{ gridTemplateColumns: `repeat(${GRID},1fr)`, gridTemplateRows: `repeat(${GRID},1fr)` }} onPointerDown={startGesture} onPointerMove={moveGesture} onPointerUp={endGesture} onPointerCancel={cancelGesture} onLostPointerCapture={cancelGesture} role="img" aria-label={`Tablero de Snake${game.mode === 'maze' ? ` laberinto ${game.stage}` : ''}, puntuación ${game.score}`}>
                {!game.over && <span className="snake-floor-layer" aria-hidden="true"><span className="snake-floor-glow" style={{ left: `${(Math.max(0, Math.min(GRID - 1, game.snake[0].x)) + .5) * 100 / GRID}%`, top: `${(Math.max(0, Math.min(GRID - 1, game.snake[0].y)) + .5) * 100 / GRID}%` }}/>{game.score > 0 && <span key={game.score} className="snake-eat-ring" style={{ left: `${(Math.max(0, Math.min(GRID - 1, game.snake[0].x)) + .5) * 100 / GRID}%`, top: `${(Math.max(0, Math.min(GRID - 1, game.snake[0].y)) + .5) * 100 / GRID}%` }}/>}</span>}
                <SnakeCable points={game.snake} grid={GRID}/>
                <SnakeCells game={game} artwork={collective.snake}/>
                {!game.running && !hud && <div className="game-overlay" data-over={game.over && !game.won}><span className="game-overlay-title">{game.won ? '¡COMPLETADO!' : game.over ? 'PARTY OVER' : game.levelUp ? `NIVEL ${game.stage}` : game.steps ? 'EN PAUSA' : GAME_TITLE}</span><small>{game.over ? 'OTRA PARTIDA?' : game.levelUp ? MAZE_STAGES[game.stage - 1].toUpperCase() : game.steps ? 'REANUDA CUANDO QUIERAS' : 'PULSA JUGAR'}</small></div>}
              </div></div>
              {!hud && !fugaOpen && <div className="game-actions">
                <button className="primary-btn" disabled={competition.busy||(game.seed!==undefined&&['saving','error'].includes(competition.run?.status??''))} onClick={play}>{game.seed!==undefined&&['saved','expired'].includes(competition.run?.status??'')?'VOLVER A COMPETIR':game.running ? 'PAUSAR' : game.over ? 'VOLVER A JUGAR' : game.levelUp ? 'CONTINUAR NIVEL' : 'JUGAR'} <span>→</span></button>
                <button className="outline-btn" onClick={() => {competition.clear();dispatch({ type: 'reset' })}}>REINICIAR</button>
                {competition.run?.status==='active'&&Boolean(game.replay)&&!game.over&&<button className="outline-btn ranked-finish" onClick={()=>void competition.save()}>TERMINAR Y GUARDAR</button>}
                {competition.run?.status==='error'&&<button className="outline-btn ranked-finish" onClick={()=>void competition.save()}>REINTENTAR GUARDADO</button>}
              </div>}
              {game.seed!==undefined&&<p className="game-competition-status" role="status">{competition.message}</p>}
              {!hud && <div className="game-control-options">
                <p>Gira al deslizar, sin levantar el dedo.</p>
                <button type="button" className="outline-btn" aria-pressed={showControls} onClick={toggleControls}>
                  {showControls ? 'OCULTAR BOTONES' : 'MOSTRAR BOTONES'} ⌘
                </button>
                {!retro && <button type="button" className="outline-btn" onClick={() => { const on = volumes.music + volumes.fx > 0; changeVolumes(on ? { music: 0, fx: 0 } : { music: 3, fx: 3 }) }}>SONIDO {volumes.music + volumes.fx > 0 ? 'ON' : 'OFF'}</button>}
              </div>}
              {showControls && <div className="controls" data-hand={hand} aria-label="Controles para móvil">
                {(['up', 'left', 'down', 'right'] as Direction[]).map((direction, i) => <button key={direction} aria-label={['Arriba', 'Izquierda', 'Abajo', 'Derecha'][i]} onPointerDown={event => { event.preventDefault(); turn(direction) }} onClick={event => { if (event.detail === 0) turn(direction) }}>{['↑', '←', '↓', '→'][i]}</button>)}
              </div>}
              <p className="game-local-note">Aparece un objetivo más cada cinco caras recogidas, hasta cinco a la vez. Diez personas, tres expresiones cada una: no se agotan.<br />{game.mode === 'maze' ? `Recoge cinco caras para avanzar. En ${MAZE_STAGES.at(-1)}, sigue hasta donde llegues.` : 'La velocidad sube cada cinco caras.'} Cambiar de modo o recorrido inicia otra partida.<br />Práctica: récord de {game.mode === 'maze' ? 'laberinto' : 'clásico'} en este navegador. {COMPETITION_ENABLED?'Entra desde COMPETIR para registrar una partida en tu cuenta.':'La clasificación entre cuentas y sus premios están en preparación.'}</p>
            </div>
          </section>
        )}

        {(page === 'pasaporte' || page === 'danzers') && (
          <section className="content inner-page passport-page">
            {page === 'pasaporte' && <button className="back" onClick={() => go('inicio')}>← VOLVER AL INICIO</button>}
            {page === 'danzers' && <><h1 className="page-title">Noches</h1><NightsAgenda result={nights} onPass={() => go('pasaporte')} onPhotos={() => go('fotos')}/></>}
            <EventPassport key={auth.user?.id ?? 'guest'} arrival={page === 'danzers'} client={auth.client} userId={auth.user?.id ?? null} registeredAt={auth.user?.created_at ?? null} authLoading={auth.loading} pendingPass={pendingPass} pendingCount={pendingPasses.length} redemption={redemption} launchIssue={passIssue} onPendingPass={syncPasses} onSignIn={() => go('cuenta')} onContinue={() => go('inicio')} onGallery={eventId => { setGalleryEvent(eventId); setPhotoSource('attendance'); go('fotos') }} />
          </section>
        )}

        {page === 'tu' && <section className="content inner-page"><h1 className="page-title">Tú</h1><TuHub name={auth.user ? 'DANZER' : null} adminAvailable={admin.member && !admin.loading} onOpen={go}/><div ref={setInstallSlot}/></section>}
        {page === 'invitar' && <Suspense fallback={<p role="status">Abriendo las invitaciones…</p>}><Invitar onBack={() => go('tu')}/></Suspense>}
        {page === 'danzpoints' && <section className="content inner-page points-page"><button className="back" onClick={() => go('inicio')}>← VOLVER AL INICIO</button><h1 className="page-title">DANZPOINTS</h1><Suspense fallback={<p role="status">Abriendo DANZPOINTS…</p>}><DanzPoints key={auth.user?.id??'guest'} onSignIn={()=>go('cuenta')} /></Suspense></section>}

        {page === 'danzin' && (
          <section className="content inner-page">
            <h1 className="page-title">Música</h1>
            <p className="page-lead">DANZ IN: los DJs del colectivo, su música y sus sesiones.</p>
            <DanzMusic artists={collective.artists} />
          </section>
        )}

        {page === 'danzflor' && (
          <section className="content inner-page shop-page">
            <button className="back" onClick={() => go('inicio')}>← VOLVER AL INICIO</button>
            <h1 className="page-title">DANZFLOR</h1>
            <p className="page-lead">La ropa del colectivo. Diseñada para la música, hecha para llevarla contigo.</p>
            <Suspense fallback={<p role="status">Abriendo DANZFLOR…</p>}><DanzShop /></Suspense>
          </section>
        )}
        </ErrorBoundary>
      </main>

      <DanzRadio arcadeActive={page==='arcade'||page==='admin'||page==='cuenta'} />
      <Yeppo page={page} gameActive={(page==='arcade'&&(arcadeGame==='arena'||arcadeGame==='arena-solo'||arcadeGame==='chase'||arcadeGame==='kart'||arcadeGame==='drop'||arcadeGame==='seis'||arcadeGame==='clash'||arcadeGame==='pinball'||arcadeGame==='mike'||arcadeGame==='butano'||arcadeGame==='hotel'||arcadeGame==='edificio'||arcadeGame==='local'||arcadeGame==='maleta'||arcadeGame==='bafle'||arcadeGame==='cano'||arcadeGame==='futbolin'||arcadeGame==='letra'||arcadeGame==='merendola'))||gameScreen.active||(page==='arcade'&&arcadeGame==='groove'&&launchGroove)} onNavigate={go} demoRequest={testLab?yeppoDemo:undefined} />
      <MobileBottomNav page={page} navigate={go} adminAvailable={admin.member && !admin.loading} />
      <footer className="footer content"><span className="footer-brand"><DanzFlower /> DANZ COLLECTIVE © {new Date().getFullYear()}</span><span>MUSIC · PEOPLE · CULTURE</span></footer>
    </div>
  )
}
