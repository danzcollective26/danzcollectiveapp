import { useBackStep } from './backStep'
import GameSurface from './GameSurface'
import DestructionHub from './destruction/DestructionHub'
import { lazy, Suspense } from 'react'
import ArcadeLaunch from './ArcadeLaunch'
import SelectionReel from './SelectionReel'
import { useMusicAccess } from '../music/useMusicAccess'
import { memo, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { GrooveAudio } from './GrooveAudio'
import { advanceGroove, beginGrooveCut, cutGroove, discPosition, GROOVE_COLORS, GROOVE_DIRECTIONS, GROOVE_DURATION, GROOVE_VINYLS, GROOVE_WEAPONS, GROOVE_DROP, GROOVE_MEDALS, grooveDrop, grooveMedal, SCRATCH_PATTERNS, scratchNextFirst, scratchWarmup, selectGrooveWeapon, grooveMultiplier, grooveStage, initialGroove, keyCutGroove, nextScratchPattern, readGrooveRecord, saveGrooveRecord, swipeGroove, SWIPE_COLUMNS, SWIPE_DIRECTIONS, SWIPE_ARROWS, SWIPE_NAMES, SWIPE_RECEPTOR_Y, PAD_SPEED, type SwipeDirection, scratchOffset, setGroovePlaying, type GrooveCutDirection, type GrooveDisc, type GrooveMode, type GrooveSpecial, type GrooveWeapon, type GroovePoint, type GrooveState } from './groove'
import { GrooveMusic, GROOVE_MUSIC_CHOICES, GROOVE_MUSIC_KEY, grooveSong, readGrooveMusic, type GrooveMusicStatus } from './grooveMusic'
import { loudness } from './groovenight/audio'
import type { NightMode } from './groovenight/engine'
import { useGameScreen } from './useGameScreen'
import { CLUB_UNLOCK_CUTS, GROOVE_PREFERENCES_KEY, readGroovePreferences } from './groovePreferences'
import GrooveSettings from './GrooveSettings'
import ScratchTutorial, { scratchTutorialSeen } from './ScratchTutorial'
import './groove.css'

// VINYL CUT in 3D is the main mode; the 60-second Vinyl Cut below is kept as ARCADE RETRO.
const GrooveNight = lazy(() => import('./groovenight/GrooveNight'))
const ScratchNight = lazy(() => import('./scratchnight/ScratchNight'))

const Vinyl = memo(function Vinyl({ layer, radius = 56, special = 'normal' }: { layer: number; radius?: number; special?: GrooveSpecial }) {
  // G3D-B: full Blender-rendered records (grooves, glossy rim, coloured label with the DANZ flower). Used when WebGL is unavailable.
  const sprite = special === 'gold' ? 'gold' : special === 'freeze' ? 'ice' : `v${layer}`
  return <g transform={`scale(${radius / 56})`}>
    <image href={`/arcade/groove/cut/vinyl-${sprite}.webp`} x="-58" y="-58" width="116" height="116"/>
    <SpecialMark special={special}/>
  </g>
})
/** Markings of the special records, drawn over the vinyl (SVG sprite or the 3D record underneath). */
function SpecialMark({ special }: { special?: GrooveSpecial }) {
  return <>
    {special === 'freeze' && <path d="M0-49V49M-42-24 42 24M-42 24 42-24" stroke="#e9fdff" strokeWidth="2.5" opacity=".7"/>}
    {special === 'combo' && <><circle r="53" fill="none" stroke="#ffe69a" strokeWidth="5" strokeDasharray="12 5"/><text y="-30" textAnchor="middle" fill="#fff0ad" stroke="#120e1b" strokeWidth="4" paintOrder="stroke" fontSize="22" fontWeight="900">×2</text></>}
    {special === 'split' && <><path d="M-44-26 44 26M-44 26 44-26" stroke="#f3c46a" strokeWidth="5"/><circle r="53" fill="none" stroke="#f3c46a" strokeWidth="3"/></>}
  </>
}
function DirectionCue({ disc, game }: { disc: GrooveDisc; game: GrooveState }) {
  if (disc.special !== 'arrow') return null
  const cue = disc.direction ? GROOVE_DIRECTIONS[disc.direction] : null
  const next = disc.sequence === game.cutSequence?.id && disc.step === game.cutSequence?.next
  return <g className="gn-direction-cue" data-next={next}>
    <title>{`Disco ${(disc.step ?? 0) + 1}: cortar hacia ${cue?.label ?? 'la flecha'}${next ? ', siguiente' : ''}`}</title>
    <circle r="60" fill="none" stroke={next ? '#ffd27a' : '#fff2cc'} strokeWidth={next ? 5 : 2} strokeDasharray={next ? undefined : '4 6'}/>
    <g transform={`rotate(${cue?.angle ?? (disc.axis === 'x' ? 0 : 90)})`}>
      <path d="M-35 0H35M16-18 35 0 16 18" fill="none" stroke="#151b18" strokeWidth="14" strokeLinejoin="round" strokeLinecap="round"/>
      <path d="M-35 0H35M16-18 35 0 16 18" fill="none" stroke="#fff4d0" strokeWidth="7" strokeLinejoin="round" strokeLinecap="round"/>
    </g>
    {disc.step !== undefined && <g transform="translate(-43 -43)"><circle r="19" fill={next ? '#ffd27a' : '#e9debf'} stroke="#2a1206" strokeWidth="3"/><text y="7" textAnchor="middle" fill="#2a1206" fontSize="23" fontWeight="900">{disc.step + 1}</text></g>}
  </g>
}
/** Scratch Session as an arcade dance pad: arrows climb to the marker row and you swipe their way on the pulse. */
const ARROW_ROT: Record<SwipeDirection, number> = { up: 0, right: 90, down: 180, left: 270 }
function PadArrow({ dir, size = 1, fill, outline = '#2a1206', ghost = false }: { dir: SwipeDirection; size?: number; fill: string; outline?: string; ghost?: boolean }) {
  const d = 'M0-40L36-4H16V38H-16V-4H-36Z'
  return <g transform={`rotate(${ARROW_ROT[dir]}) scale(${size})`}>
    {ghost ? <path d={d} fill="#2a1206" fillOpacity=".55" stroke={fill} strokeWidth="5" strokeLinejoin="round"/>
      : <><path d={d} fill={outline} stroke={outline} strokeWidth="12" strokeLinejoin="round" transform="translate(0 4)"/><path d={d} fill={fill} stroke={outline} strokeWidth="6" strokeLinejoin="round"/><path d="M0-30L22-8H8V-2" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/></>}
  </g>
}
function DancePad({ game, calm, solid = false }: { game: GrooveState; calm: boolean; solid?: boolean }) {
  const scratch = game.scratch
  if (!scratch) {
    // Between phrases the markers stay put and breathe with the beat, like a pad that is always on the floor.
    if (game.mode !== 'scratch' || game.status === 'ready' || game.status === 'over' || game.status === 'complete' || solid) return null
    const idle = calm ? 0 : Math.pow(1 - (game.elapsed % game.beatMs) / game.beatMs, 3)
    return <g className="gn-pad-idle" pointerEvents="none">{SWIPE_DIRECTIONS.map(dir => <g key={dir} className="gn-receptor" transform={`translate(${SWIPE_COLUMNS[dir]} ${SWIPE_RECEPTOR_Y}) scale(${1 + idle * .05})`}>
      <circle r="52" fill="#2a1206" opacity=".35"/><PadArrow dir={dir} size={1.05} fill="#f3d9b0" ghost/></g>)}</g>
  }
  const pattern = SCRATCH_PATTERNS[scratch.pattern], step = pattern.steps[scratch.turns]
  const target = scratch.firstAt + scratchOffset(game, step.offset)
  // Judging uses elapsed − latency, so arrows land when the player hears the pulse.
  const now = game.elapsed - game.latency
  const left = target - now, live = Math.abs(left) <= scratch.window
  const warmup = scratchWarmup(game)
  const beatPulse = calm ? 0 : Math.pow(1 - (game.elapsed % game.beatMs) / game.beatMs, 3)
  const judgementColor = game.judgement === 'PERFECTO' ? '#ffd27a' : game.judgement.startsWith('BIEN') ? '#f3e6c8' : '#e07a52'
  const color = (dir: SwipeDirection) => ({ left: '#e39a2e', down: '#b5482f', up: '#efe2c0', right: '#8c9a3a' } as const)[dir]
  return <g className="gn-scratch gn-pad" data-turns={scratch.turns} data-pattern={scratch.pattern} data-target={target} data-dir={step.dir} data-live={live}>
    <g transform="translate(320 100)">
      <text y="7" textAnchor="middle" fill="#fff3dc" stroke="#2a1206" strokeWidth="8" paintOrder="stroke" fontSize="30" fontWeight="900" letterSpacing="1">{pattern.name} · {scratch.turns + 1}/{pattern.steps.length}</text>
      {warmup && <g transform="translate(0 33)"><rect x="-190" y="-16" width="380" height="32" rx="16" fill="#2a1206" stroke="#ffd27a" strokeWidth="3"/><text y="7" textAnchor="middle" fill="#ffe3a6" fontSize="20" fontWeight="900" letterSpacing=".5">CALENTAMIENTO · SIN PERDER VIDAS</text></g>}
    </g>
    {/* receptor row: carved markers that breathe with the beat */}
    {SWIPE_DIRECTIONS.map(dir => <g key={dir} className="gn-receptor" transform={`translate(${SWIPE_COLUMNS[dir]} ${SWIPE_RECEPTOR_Y}) scale(${1 + beatPulse * .06})`}>
      {!solid && <><circle r="52" fill="#2a1206" opacity=".35"/>
      <PadArrow dir={dir} size={1.05} fill={dir === step.dir && live ? '#ffd23f' : '#f3d9b0'} ghost/></>}
    </g>)}
    {/* arrows of the phrase still to play, climbing toward the markers */}
    {pattern.steps.map((note, i) => {
      if (i < scratch.turns) return null
      const t = scratch.firstAt + scratchOffset(game, note.offset) - now
      const y = SWIPE_RECEPTOR_Y + t * PAD_SPEED
      if (y > 800 || y < SWIPE_RECEPTOR_Y - 70) return null
      const current = i === scratch.turns
      return <g key={i} className="gn-pad-note" data-current={current} transform={`translate(${SWIPE_COLUMNS[note.dir]} ${y})`} opacity={current ? 1 : .88}>
        {!solid && <PadArrow dir={note.dir} size={current ? 1.12 : 1} fill={color(note.dir)}/>}
      </g>
    })}
    {/* the next phrase is already climbing: the pad never goes quiet between phrases */}
    {!solid && (() => {
      const lastTarget = scratch.firstAt + scratchOffset(game, pattern.steps.at(-1)!.offset), nextFirst = scratchNextFirst(game, lastTarget)
      return SCRATCH_PATTERNS[nextScratchPattern(game, game.elapsed, 1)].steps.map((note, i) => {
        const y = SWIPE_RECEPTOR_Y + (nextFirst + scratchOffset(game, note.offset) - now) * PAD_SPEED
        return y > 800 ? null : <g key={`n${i}`} className="gn-pad-next" transform={`translate(${SWIPE_COLUMNS[note.dir]} ${y})`} opacity=".88"><PadArrow dir={note.dir} size={1} fill={color(note.dir)}/></g>
      })
    })()}
    {/* reading at the bottom while learning (warm-up phrases); afterwards the lanes stay clear and the lit marker says when */}
    {warmup && <g transform="translate(320 600)">
      <text y="-8" textAnchor="middle" fill={live ? '#ffd23f' : '#fff3dc'} stroke="#2a1206" strokeWidth="7" paintOrder="stroke" fontSize={live ? 34 : 24} fontWeight="900">{live ? `¡AHORA! ${SWIPE_ARROWS[step.dir]}` : left > 0 ? 'ESPERA A LA MARCA' : 'TARDE'}</text>
      <text y="24" textAnchor="middle" fill="#fff3dc" stroke="#2a1206" strokeWidth="6" paintOrder="stroke" fontSize="22" fontWeight="900" letterSpacing="1">DESLIZA {SWIPE_NAMES[step.dir]}</text>
    </g>}
    {game.judgement && <text x="320" y={SWIPE_RECEPTOR_Y + 82} textAnchor="middle" fill={judgementColor} stroke="#2a1206" strokeWidth="8" paintOrder="stroke" fontSize="34" fontWeight="900">{game.judgement}</text>}
    {warmup && <text x="320" y="658" textAnchor="middle" fill="#fff3dc" stroke="#2a1206" strokeWidth="6" paintOrder="stroke" fontSize="20" fontWeight="800" letterSpacing=".5">SIGUIENTE: {SCRATCH_PATTERNS[nextScratchPattern(game, scratch.until, 1)].name}</text>}
  </g>
}
/** Final score counts up from 0 (instant with reduced motion). */
function CountUp({ value, calm, className }: { value: number; calm: boolean; className: string }) {
  const [shown, setShown] = useState(calm ? value : 0)
  useEffect(() => {
    if (calm) { setShown(value); return }
    let frame = 0; const start = performance.now()
    const tick = (now: number) => { const t = Math.min(1, (now - start) / 900); setShown(Math.round(value * (1 - Math.pow(1 - t, 3)))); if (t < 1) frame = requestAnimationFrame(tick) }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [value, calm])
  return <span className={className} aria-label={value.toLocaleString('es-ES')}>{shown.toLocaleString('es-ES')}</span>
}
/** Three headline numbers for the result: accuracy, best combo and beat (Vinyl Cut) or perfects (Scratch). */
function resultStats(game: GrooveState): [string, string][] {
  const tries = game.hits + game.misses
  const accuracy = game.mode === 'cut' ? (tries ? Math.round(game.hits / tries * 100) : 0) : (game.scratches + game.misses ? Math.round(game.scratches / (game.scratches + game.misses) * 100) : 0)
  return [['PRECISIÓN', `${accuracy}%`], ['MEJOR COMBO', `${game.bestCombo}`], game.mode === 'cut' && !game.exactBeat ? ['DORADOS', `${game.golds}`] : game.mode === 'cut' ? ['AL BEAT', `${game.hits ? Math.round(game.onBeats / game.hits * 100) : 0}%`] : ['PERFECTOS', `${game.perfects}`]]
}
/** One concrete next target, so the player wants another run. */
function nextGoal(game: GrooveState) {
  const [gold, silver, bronze] = GROOVE_MEDALS[game.mode]
  const missing = (target: number, name: string) => `TE FALTAN ${(target - game.score).toLocaleString('es-ES')} PARA ${name}`
  if (game.score < bronze) return missing(bronze, 'BRONCE')
  if (game.score < silver) return missing(silver, 'PLATA')
  if (game.score < gold) return missing(gold, 'ORO')
  if (game.mode === 'cut' && game.golds < 3) return 'SIGUIENTE RETO: LOS 3 DORADOS (+750)'
  return grooveMultiplier(game.bestCombo) < 4 ? 'SIGUIENTE RETO: LLEGA A ×4' : 'SIGUIENTE RETO: SUPERA TU RÉCORD'
}
/** Fruit-Ninja style blade: a polygon that tapers from nothing at the tail to full width at the finger. */
/** Warm blade trails (amber, copper, brass): no cold neon streaks. */
const TRAIL_COLORS: Record<GrooveWeapon, string> = { katana: '#e8a13a', twin: '#d9824a', needle: '#f0c86a' }
function blade(points: GroovePoint[], width: number) {
  if (points.length < 2) return ''
  const left: string[] = [], right: string[] = []
  points.forEach((p, i) => {
    const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)]
    const dx = b.x - a.x, dy = b.y - a.y, length = Math.hypot(dx, dy) || 1
    const w = width * (i / (points.length - 1)) ** .8 / 2
    left.push(`${(p.x - dy / length * w).toFixed(1)},${(p.y + dx / length * w).toFixed(1)}`)
    right.push(`${(p.x + dy / length * w).toFixed(1)},${(p.y - dx / length * w).toFixed(1)}`)
  })
  const tip = points.at(-1)!, prev = points.at(-2)!, d = Math.hypot(tip.x - prev.x, tip.y - prev.y) || 1
  const nose = `${(tip.x + (tip.x - prev.x) / d * width * .6).toFixed(1)},${(tip.y + (tip.y - prev.y) / d * width * .6).toFixed(1)}`
  return `M${left.join('L')}L${nose}L${right.reverse().join('L')}Z`
}
/** Blade renders: image size, the point's pixel and the blade's own angle in the picture. */
const BLADE_SPRITES: Record<GrooveWeapon, { size: [number, number]; tip: [number, number]; angle: number }> = {
  katana: { size: [220, 121], tip: [217, 4], angle: -27.4 }, twin: { size: [220, 132], tip: [207, 10], angle: -29.9 }, needle: { size: [220, 131], tip: [218, 1], angle: -30.3 },
}
const STAGES = ['ABRE LA CABINA', 'SUBE LA MEZCLA', 'SUELTA EL DROP']
/** G1 crowd: silhouettes behind the flight zone. Energy follows the combo multiplier (1–4); bounce follows the beat. */

export default function GrooveNinja({ onBack, autoEnter = false }: { onBack: () => void; autoEnter?: boolean }) {
  const [musicId, setMusicId] = useState(readGrooveMusic)
  const [game, setGame] = useState(() => initialGroove(27, 'cut', 'katana', grooveSong(musicId)?.bpm, readGroovePreferences().latency, !grooveSong(musicId)))
  const song = grooveSong(musicId)
  const musicAccess = useMusicAccess(song?.id)
  const [musicStatus, setMusicStatus] = useState<GrooveMusicStatus>('idle')
  const musicElement = useRef<HTMLAudioElement>(null)
  const music = useRef<GrooveMusic | null>(null)
  const [destructionOpen,setDestructionOpen]=useState(false)
  const [nightOpen, setNightOpen] = useState<NightMode | null>(null), [plateOpen, setPlateOpen] = useState(false)
  const current = useRef(game)
  const [record, setRecord] = useState(() => readGrooveRecord('cut', musicId))
  const [muted, setMuted] = useState(() => { try { return localStorage.getItem('danz-groove-muted') === 'true' } catch { return false } })
  const [audioIssue, setAudioIssue] = useState(false)
  const [showHelp, setShowHelp] = useState(false)
  const [tutorialOpen, setTutorialOpen] = useState(false)
  const [preferences, setPreferences] = useState(readGroovePreferences)
  // Keyboard players see the 1–4 plates under plain records; on touch they are hidden (CSS) to keep the board clean.
  const [keysUsed, setKeysUsed] = useState(false)
  const [reducedMotion] = useState(() => typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches))
  const calm = reducedMotion || preferences.effects === 'lite'
  const [optionsOpen, setOptionsOpen] = useState(false)
  const options = useRef<HTMLDivElement>(null), optionsButton = useRef<HTMLButtonElement>(null)
  const sound = useRef<GrooveAudio | null>(null)
  const board = useRef<SVGSVGElement>(null)
  // Where the score sits, in board coordinates: flying points head there (top-left in portrait, beside the board in landscape).
  const [scoreTarget, setScoreTarget] = useState({ x: 60, y: -40 })
  // Vinyl Cut is drawn in real 3D (Three.js) under the SVG board; the SVG keeps input, HUD, cues and the blade.
  const playArea = useRef<HTMLDivElement>(null)
  const scene3d = useRef<import('./groove3d').GrooveScene | null>(null)
  const [threeD, setThreeD] = useState(false)
  const hurt = useRef<{ lives: number; at: number | null }>({ lives: 5, at: null })
  const gesture = useRef<{ id: number; point: GroovePoint; scratch: number | null; swiped?: { dir: SwipeDirection; at: number } } | null>(null)
  const keyboardDirection = useRef<GrooveCutDirection>('right')
  const trail = useRef<(GroovePoint & { at: number })[]>([])
  const stains = useRef<{ id: number; x: number; y: number; color: string; born: number; angle: number }[]>([])
  const heading = useRef<HTMLHeadingElement>(null)
  const screen = useGameScreen(pause)
  // Portrait phones stretch the board to fill the screen: records and signs are squashed back so they stay round.
  const [squash, setSquash] = useState(1)
  useEffect(() => {
    const host = playArea.current
    if (!host || typeof ResizeObserver === 'undefined') return
    const measure = () => { const r = host.getBoundingClientRect(); if (r.width && r.height) setSquash(Math.round(r.width * 760 / (r.height * 640) * 1000) / 1000) }
    const observer = new ResizeObserver(measure); observer.observe(host); measure()
    return () => observer.disconnect()
  }, [destructionOpen, nightOpen, plateOpen])
  useEffect(() => {
    const measure = () => {
      const b = board.current?.getBoundingClientRect(), score = document.querySelector('[data-testid="groove-score"]')?.getBoundingClientRect()
      if (!b || !score || !b.width || !b.height) return
      setScoreTarget({ x: (score.left + score.width / 2 - b.left) * 640 / b.width, y: (score.top + score.height / 2 - b.top) * 760 / b.height })
    }
    measure(); window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [game.status, screen.active])
  useEffect(() => { if (autoEnter) screen.enter() }, [autoEnter])
  const wasImmersive = useRef(false)
  useEffect(() => {
    if (autoEnter && wasImmersive.current && !screen.active && !destructionOpen && !nightOpen && !plateOpen) onBack()
    wasImmersive.current = screen.active
  }, [screen.active, destructionOpen, nightOpen, plateOpen])
  const ended = game.status === 'over' || game.status === 'complete'
  const running = game.status === 'playing'
  const stage = grooveStage(game.elapsed)
  const multicut = game.sparks.filter(spark => spark.label.startsWith('MULTICORTE')).at(-1)?.id
  useEffect(() => {
    if (!multicut || preferences.effects === 'lite' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const recoil = board.current?.animate([{transform:'translateX(0)'},{transform:'translateX(-2px)'},{transform:'translateX(2px)'},{transform:'translateX(0)'}],{duration:160,easing:'ease-out'})
    return () => recoil?.cancel()
  }, [multicut, preferences.effects])
  // Rebuilt when Destrucción closes: the play area remounts, so the old canvas would be detached.
  useEffect(() => {
    if (destructionOpen || nightOpen || plateOpen || !playArea.current) return
    let cancelled = false
    const host = playArea.current, lite = preferences.effects === 'lite'
    void import('./groove3d').then(({ createGrooveScene }) => {
      if (cancelled) return
      const created = createGrooveScene(host, lite, () => { scene3d.current?.dispose(); scene3d.current = null; setThreeD(false) }, true)
      if (!created) return
      scene3d.current = created; setThreeD(true)
      created.render(current.current, calm)
    }).catch(() => setThreeD(false))
    return () => { cancelled = true; scene3d.current?.dispose(); scene3d.current = null; setThreeD(false) }
  }, [preferences.effects, destructionOpen, nightOpen, plateOpen])
  useEffect(() => { scene3d.current?.render(game, calm) }, [game, calm, threeD])
  useEffect(() => { setPreferences(previous => game.hits > previous.bestCuts ? { ...previous, bestCuts: game.hits } : previous) }, [game.hits])
  useEffect(() => { try { localStorage.setItem(GROOVE_PREFERENCES_KEY, JSON.stringify(preferences)) } catch { /* Local cosmetics are optional. */ } }, [preferences])
  // A new audio calibration applies to the next phrase; never while a phrase is being judged.
  useEffect(() => { if (current.current.latency !== preferences.latency && !current.current.scratch) commit({ ...current.current, latency: preferences.latency }) }, [preferences.latency])
  useEffect(() => { if (optionsOpen) options.current?.querySelector<HTMLButtonElement>('button')?.focus() }, [optionsOpen])
  useBackStep(running, pause)
  const closeOptions = () => { setOptionsOpen(false); optionsButton.current?.focus() }

  function commit(next: GrooveState) {
    const previous = current.current
    if (next === previous) return
    current.current = next; setGame(next)
    if (next.hits > previous.hits) { const last = next.sparks.at(-1); sound.current?.slice(next.combo, { perfect: last?.precise, onBeat: last?.onBeat, multi: next.hits - previous.hits }) }
    else if (next.mode === 'scratch' && next.combo > previous.combo) sound.current?.slice(next.combo, { perfect: next.perfects > previous.perfects })
    if (next.status === 'playing' && grooveMultiplier(next.combo) > grooveMultiplier(previous.combo)) sound.current?.level(grooveMultiplier(next.combo))
    if (next.status === 'playing' && grooveDrop(next) && !grooveDrop(previous)) sound.current?.level(4)
    if (next.misses > previous.misses) sound.current?.stumble()
    // Haptics (where the phone supports it): a tick per cut, a firmer one for PERFECTO / AL BEAT, a double knock on a miss. It has its own switch.
    if (preferences.vibration && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      const last = next.sparks.at(-1)
      if (next.misses > previous.misses || next.lives < previous.lives) navigator.vibrate([30, 40, 30])
      else if (next.hits > previous.hits || (next.mode === 'scratch' && next.combo > previous.combo)) navigator.vibrate(last?.precise || last?.onBeat || next.perfects > previous.perfects ? 25 : 10)
    }
    if (next.status !== 'playing') { gesture.current = null; trail.current = []; sound.current?.pause(); music.current?.pause() }
  }
  function pause() { gesture.current = null; trail.current = []; commit(setGroovePlaying(current.current, false)); sound.current?.pause(); music.current?.pause(); setMusicStatus('idle') }
  function chooseMusic(id: string) {
    if (id === musicId || (id !== 'practice' && !grooveSong(id))) return
    pause(); music.current?.destroy(); music.current = null; setMusicId(id as typeof musicId); setAudioIssue(false)
    const previous = current.current
    commit(initialGroove(Date.now(), previous.mode, previous.weapon, grooveSong(id)?.bpm, previous.latency, !grooveSong(id)))
    setRecord(readGrooveRecord(previous.mode, id))
    try { localStorage.setItem(GROOVE_MUSIC_KEY, id) } catch { /* Optional preference. */ }
  }
  function chooseMode(mode: GrooveMode) {
    if (mode === current.current.mode) return
    keyboardDirection.current = 'right'
    pause(); commit(initialGroove(Date.now(), mode, current.current.weapon, song?.bpm, current.current.latency, !song)); setRecord(readGrooveRecord(mode, musicId))
  }
  useEffect(() => {
    if (!song) return
    pause(); music.current?.destroy(); music.current = null
  }, [musicAccess.owner])
  function play() {
    if (current.current.status === 'playing') { pause(); return }
    // First Scratch Session in this browser: a guided practice explains the reading before any life is at stake.
    if (current.current.mode === 'scratch' && current.current.status === 'ready' && !tutorialOpen && !scratchTutorialSeen()) { setTutorialOpen(true); return false }
    const source = song ? musicAccess.freshSource() : null
    if (song && !source) { musicAccess.prepare(); return false }
    const previous = current.current
    const next = setGroovePlaying(previous.status === 'over' || previous.status === 'complete' ? initialGroove(Date.now(), previous.mode, previous.weapon, song?.bpm, previous.latency, !song) : previous, true)
    commit(next); screen.enter()
    setAudioIssue(false)
    if (song && musicElement.current) {
      music.current ??= new GrooveMusic(musicElement.current, setMusicStatus, () => { pause(); setAudioIssue(true); setMusicStatus('error') })
      setVolumes(); void music.current.start({ ...song, src: source! }, next.elapsed, muted)
    }
    if (!muted) {
      sound.current ??= new GrooveAudio(); setVolumes()
      void sound.current.start(next.elapsed, false, !song).then(ok => { if (ok === false && current.current.status === 'playing' && !song) setAudioIssue(true) })
    }
  }
  const setVolumes = () => { music.current?.level(.72 * loudness(preferences.music)); sound.current?.volume(loudness(preferences.music), loudness(preferences.sounds)) }
  useEffect(setVolumes, [preferences.music, preferences.sounds])
  function toggleSound() {
    const next = !muted; setMuted(next)
    try { localStorage.setItem('danz-groove-muted', String(next)) } catch { /* Optional preference. */ }
    music.current?.mute(next)
    if (next) sound.current?.mute(true)
    else if (current.current.status === 'playing') {
      sound.current ??= new GrooveAudio(); setVolumes()
      void sound.current.start(current.current.elapsed, false, !song).then(ok => { if (ok !== null && !song) setAudioIssue(!ok) })
    }
  }
  useEffect(() => { heading.current?.focus({ preventScroll: true }); return () => { sound.current?.destroy(); sound.current = null; music.current?.destroy(); music.current = null } }, [])
  // Record before this session started, so the result can say whether it was beaten.
  const recordAtStart = useRef(record)
  const fresh0 = game.elapsed === 0
  useEffect(() => { if (fresh0) recordAtStart.current = record }, [fresh0, record])
  useEffect(() => {
    if (game.score > record) setRecord(saveGrooveRecord(game.score, game.mode, musicId))
  }, [game.score, game.mode, record, musicId])
  useEffect(() => {
    const hidden = () => { if (document.hidden) pause() }
    const blur = () => pause()
    const orientation=window.matchMedia('(orientation: landscape)')
    document.addEventListener('visibilitychange', hidden); window.addEventListener('blur', blur)
    orientation.addEventListener('change',blur)
    return () => { document.removeEventListener('visibilitychange', hidden); window.removeEventListener('blur', blur);orientation.removeEventListener('change',blur) }
  }, [])
  useEffect(() => {
    if (!running) return
    let frame = 0, last = 0
    const tick = (now: number) => {
      if (last) {
        // Preserve active frame time so visual pulses stay with the audio clock.
        const clock = song ? music.current?.clock() : null
        let remaining = song ? (clock === null || clock === undefined ? 0 : Math.max(0, clock - current.current.elapsed)) : Math.min(1000, now - last)
        if (remaining > 1000) { pause(); return }
        let next = current.current
        while (remaining > 0 && next.status === 'playing') { const step = Math.min(100, remaining); next = advanceGroove(next, step); remaining -= step }
        commit(next)
      }
      last = now
      if (current.current.status === 'playing') frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [running, musicId])
  useEffect(() => {
    if (!running) return
    const key = (event: KeyboardEvent) => {
      if (/^(Arrow|Digit[1-4]$|[1-4qwe]$)/i.test(event.key) || /^Digit[1-4]$/.test(event.code)) setKeysUsed(true)
      if (event.target instanceof HTMLElement && (event.target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target.tagName))) return
      if (event.repeat) return
      const digit = /^Digit[1-4]$/.test(event.code) ? Number(event.code.slice(-1)) : /^[1-4]$/.test(event.key) ? Number(event.key) : 0
      if (digit) { event.preventDefault(); commit(keyCutGroove(current.current, digit - 1, event.shiftKey ? 'down' : keyboardDirection.current)) }
      if (current.current.mode === 'cut' && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
        event.preventDefault(); keyboardDirection.current = event.key.slice(5).toLowerCase() as GrooveCutDirection
      }
      if (current.current.mode === 'cut' && ['q', 'w', 'e'].includes(event.key.toLowerCase())) { event.preventDefault(); commit(selectGrooveWeapon(current.current, (['katana', 'twin', 'needle'] as const)[['q', 'w', 'e'].indexOf(event.key.toLowerCase())])) }
      if (current.current.scratch && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
        event.preventDefault()
        const dir = event.key.slice(5).toLowerCase() as SwipeDirection
        sound.current?.scratch(dir === 'left' || dir === 'down' ? -1 : 1); commit(swipeGroove(current.current, dir))
      }
      if (event.code === 'Space' && !(event.target instanceof HTMLButtonElement)) { event.preventDefault(); pause() }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [running])
  function point(event: { clientX: number; clientY: number }): GroovePoint | null {
    const rect = board.current?.getBoundingClientRect()
    if (!rect?.width || !rect.height) return null
    return { x: (event.clientX - rect.left) * 640 / rect.width, y: (event.clientY - rect.top) * 760 / rect.height }
  }
  function start(event: ReactPointerEvent<SVGSVGElement>) {
    if (!event.isPrimary || gesture.current !== null || (event.pointerType === 'mouse' && event.button !== 0) || current.current.status !== 'playing') return
    event.preventDefault(); const p = point(event); if (!p) return
    // Scratch Session: a swipe anywhere on the screen counts, in the direction it travels.
    gesture.current = { id: event.pointerId, point: p, scratch: null }
    if (current.current.mode === 'cut') commit(beginGrooveCut(current.current))
    trail.current = [{ ...p, at: current.current.elapsed }]
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  function move(event: ReactPointerEvent<SVGSVGElement>) {
    const active = gesture.current
    if (!active || active.id !== event.pointerId || current.current.status !== 'playing') return
    event.preventDefault()
    const samples = event.nativeEvent.getCoalescedEvents?.() ?? [event.nativeEvent]
    for (const sample of samples.length ? samples : [event.nativeEvent]) {
      const p = point(sample); if (!p) continue
      if (current.current.mode === 'scratch') {
        // A swipe fires once it travels far enough; the anchor then moves on, so zig-zags count without lifting.
        const dx = p.x - active.point.x, dy = p.y - active.point.y
        if (Math.hypot(dx, dy) < 46) continue
        const dir: SwipeDirection = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up')
        // One long stroke is one swipe: the same direction only counts again after 200 ms (a change of direction counts at once).
        if (active.swiped?.dir === dir && current.current.elapsed - active.swiped.at < 200) { active.point = p; continue }
        active.swiped = { dir, at: current.current.elapsed }
        if (current.current.scratch) { sound.current?.scratch(dir === 'left' || dir === 'down' ? -1 : 1); commit(swipeGroove(current.current, dir)) }
      } else if (!current.current.scratch) {
        // Keep the anchor until there is enough travel, including slow/coalesced input.
        if (Math.hypot(p.x - active.point.x, p.y - active.point.y) < 7) continue
        commit(cutGroove(current.current, active.point, p))
      }
      active.point = p
      trail.current = [...trail.current.slice(preferences.style === 'club' ? -23 : -11), { ...p, at: current.current.elapsed }]
    }
  }
  function release(event: ReactPointerEvent<SVGSVGElement>) {
    if (gesture.current?.id !== event.pointerId) return
    if (current.current.strokeDoubleUntil) commit({ ...current.current, strokeDoubleUntil: 0 })
    gesture.current = null
  }
  const trailPoints = trail.current.filter(p => game.elapsed - p.at < (preferences.style === 'club' ? 230 : 130))
  const path = trail.current.filter(p => game.elapsed - p.at < (preferences.style === 'club' ? 230 : 130)).map(p => `${p.x},${p.y}`).join(' ')
  const progress = Math.round(game.elapsed / GROOVE_DURATION * 100)
  const beatPhase = (game.elapsed % game.beatMs) / game.beatMs
  const sway = calm || !running ? 0 : Math.sin(game.elapsed / game.beatMs * Math.PI / 2) * 7
  const fever = running && grooveMultiplier(game.combo) === 4
  const flat = !threeD
  // A life lost flashes the board's edges red for a moment (Fruit Ninja's dropped-fruit cue, without the X).
  if (game.lives < hurt.current.lives && game.status !== 'ready') hurt.current.at = game.elapsed
  hurt.current.lives = game.lives
  // Impact shake: a short decaying jolt of the whole board (3D and SVG together) on every record cut, stronger on PERFECTO.
  const lastCut = game.mode === 'cut' && !calm ? game.sparks.filter(spark => spark.layer !== undefined).at(-1) : undefined
  const shakeAge = lastCut ? game.elapsed - lastCut.born : Infinity
  const shakeAmp = shakeAge >= 0 && shakeAge < 130 ? (lastCut!.precise ? 6 : 3.5) * (1 - shakeAge / 130) : 0
  const shake = shakeAmp ? { transform: `translate(${(shakeAmp * Math.sin(shakeAge * .42)).toFixed(1)}px, ${(shakeAmp * Math.cos(shakeAge * .55)).toFixed(1)}px)` } : undefined
  const hurtFade = hurt.current.at !== null && game.elapsed >= hurt.current.at && game.elapsed - hurt.current.at < 450 ? 1 - (game.elapsed - hurt.current.at) / 450 : 0
  const multiFlash = game.mode === 'cut' ? game.sparks.find(spark => spark.label.startsWith('MULTICORTE') && game.elapsed - spark.born < 280) : undefined
  // Fruit-Ninja-style juice: every cut vinyl leaves a splat of its label colour on the board that fades slowly.
  if (game.mode === 'cut') {
    stains.current = stains.current.filter(stain => stain.born <= game.elapsed && game.elapsed - stain.born < 4500)
    const last = stains.current.at(-1)?.id ?? -1
    for (const spark of game.sparks) if (spark.layer !== undefined && spark.id > last && !stains.current.some(stain => stain.id === spark.id)) stains.current.push({ id: spark.id, x: spark.x, y: spark.y, color: spark.special === 'gold' ? '#f2b425' : GROOVE_COLORS[spark.layer], born: spark.born, angle: spark.angle ?? 0 })
    stains.current = stains.current.slice(-10)
  }
  // Result vinyl: cosmetic tier from the local score only; no prizes, points or ranking.
  const medal = grooveMedal(game)
  const musicNotice = song && musicAccess.status !== 'ready' ? <div className="gn-music-access" role="status">
    <p>{musicAccess.status === 'signin' ? 'Inicia sesión para escuchar los temas. Ensayo funciona sin cuenta.' : musicAccess.status === 'error' ? 'No se pudo preparar la música. Reintenta o juega con Ensayo.' : 'Preparando acceso a la música…'}</p>
    {musicAccess.status === 'signin' && <a href="/?seccion=cuenta">INICIAR SESIÓN</a>}
    {musicAccess.status === 'error' && <button type="button" onClick={musicAccess.prepare}>REINTENTAR MÚSICA</button>}
    <button type="button" onClick={() => chooseMusic('practice')}>USAR ENSAYO</button>
  </div> : null
  if (plateOpen) return <Suspense fallback={<p className="arcade-loading" role="status">Montando la cabina…</p>}><ScratchNight music={musicId} preferences={preferences} onPreferences={change => setPreferences(p => ({ ...p, ...change }))} onBack={() => { screen.enter(); setPlateOpen(false) }}/></Suspense>
  if (nightOpen) return <Suspense fallback={<p className="arcade-loading" role="status">Montando la cabina…</p>}><GrooveNight key={nightOpen} mode={nightOpen} onMode={setNightOpen} music={musicId} preferences={preferences} onPreferences={change => setPreferences(p => ({ ...p, ...change }))} onBack={() => { screen.enter(); setNightOpen(null) }} onRetro={() => { chooseMode('cut'); screen.enter(); setNightOpen(null) }}/></Suspense>
  if(destructionOpen)return <DestructionHub onBack={()=>{screen.enter();setDestructionOpen(false)}}/>
  return <section className="content inner-page gn-page" aria-label="GROOVE NINJA">
    <button type="button" className="back" onClick={onBack}>← VOLVER A ARCADANZ</button>
    <div className="gn-mode-picker" role="group" aria-label="Modo de Groove Ninja"><button type="button" onClick={() => { pause(); screen.leave(); setNightOpen('libre') }}><strong>VINYL CUT ↗</strong><small>NUEVO · EN 3D</small></button><button type="button" aria-pressed={game.mode === 'cut'} onClick={() => chooseMode('cut')}><strong>ARCADE RETRO</strong><small>60 SEGUNDOS</small></button><button type="button" onClick={() => { pause(); screen.leave(); setPlateOpen(true) }}><strong>SCRATCH ↗</strong><small>MUEVE EL PLATO</small></button><button type="button" className="gn-destruction-launch" onClick={()=>{pause();screen.leave();setDestructionOpen(true)}}><strong>DESTRUCCIÓN ✹</strong><small>8 ARMAS · VINILOS AL VUELO</small></button></div>
    <div className="gn-intro">
      <div className="eyebrow">ARCADANZ / GAME 003 · PRIMERA SESIÓN</div>
      <h1 ref={heading} tabIndex={-1}>GROOVE<br/><em>NINJA.</em></h1>
      <p>{game.mode === 'cut' ? <>Vinilos al vuelo. Cortes al beat.</> : <>Lee el patrón. Clava el gesto. Domina el pulso.</>}<br/>La cabina es tuya.</p>
      <figure className="gn-cover"><img src="/arcade/groove-ninja-approved-mobile.webp" alt="DJ con gafas negras y katana con la flor de DANZ" width="1086" height="1448" decoding="async"/><figcaption>CORTA. MEZCLA. REPITE.</figcaption></figure>
      <p className="gn-practice">PRÁCTICA · Récord separado para cada modo, en este navegador. Esta sesión no otorga DANZPOINTS.</p>
      <p className="gn-sound-note">Elige Funky Fiesta, WTHIMH o el ensayo sin conexión en AJUSTES. Cambiar de tema empieza otra sesión; cada tema y modo conserva su récord.</p>
    </div>
    <div ref={screen.panel} data-weapon={game.weapon} data-stage={stage} data-effects={preferences.effects} data-style={preferences.style} className={`gn-panel${screen.active ? ' gn-immersive' : ''}`} data-keys={keysUsed || undefined} data-learned={game.mode === 'scratch' && game.scratches >= 1 ? '' : undefined} data-status={game.status} data-mode={game.mode} data-elapsed={game.elapsed.toFixed(1)}>
      <audio ref={musicElement} className="gn-music-audio" preload="none" controlsList="nodownload noremoteplayback" hidden />
      {screen.active && <ArcadeLaunch game="groove" mode={game.mode} running={running} onPlay={play} startDisabled={Boolean(song && musicAccess.status !== 'ready')} notice={musicNotice} onExit={()=>{screen.leave();onBack()}} onModeChange={chooseMode} onNight={mode => { pause(); setNightOpen(mode); screen.leave() }} onPlate={() => { pause(); setPlateOpen(true); screen.leave() }} onDestruction={()=>{pause();setDestructionOpen(true);screen.leave()}}><button type="button" className="outline-btn" onClick={toggleSound} aria-pressed={!muted}>{muted?'SONIDO OFF':'SONIDO ON'}</button><SelectionReel compact label="Música de Groove" choices={GROOVE_MUSIC_CHOICES} value={musicId} onChange={chooseMusic}/><p className="gn-music-note">Los temas necesitan sesión e Internet. Ensayo funciona sin conexión. Cambiar de tema inicia otra sesión.</p><GrooveSettings preferences={preferences} onChange={change => setPreferences(p => ({ ...p, ...change }))}/></ArcadeLaunch>}
      <div className="gn-top"><span>GROOVE NINJA <small>{game.mode === 'cut' ? 'VINYL CUT' : 'SCRATCH SESSION'}</small><small className="gn-track-name" aria-label="Música de la sesión" title={song?.artist} data-track={musicId}>{song?.title ?? 'ENSAYO'} · {Math.round(60_000 / game.beatMs)} BPM{muted ? ' · MUDO' : ''}</small></span>{screen.active && <button type="button" onClick={() => { screen.leave(); onBack() }} className="outline-btn">SALIR DEL JUEGO <span className="gn-arrow-sr">↗</span></button>}</div>
      <div className="gn-hud" aria-label="Marcador de Groove Ninja">
        <span className="gn-score"><i className="gn-hud-vinyl" aria-hidden="true"/><span>PUNTUACIÓN<strong key={game.score} className={game.score > 0 && running ? 'gn-score-bump' : undefined} data-testid="groove-score">{String(game.score).padStart(5, '0')}</strong></span></span>
        <span>COMBO<strong className="gn-combo">×{grooveMultiplier(game.combo)} <small>{game.doubleUntil > game.elapsed ? `×2 LISTO · ${Math.ceil((game.doubleUntil-game.elapsed)/1000)}s` : game.strokeDoubleUntil > game.elapsed ? 'CORTE ×2' : `${game.combo} SEGUIDOS`}</small></strong></span>
        <span>TIEMPO<strong>{String(Math.ceil((GROOVE_DURATION - game.elapsed) / 1000)).padStart(2, '0')}<small>s</small></strong></span>
      </div>
      <div className="gn-challenge-bar">
        {game.mode === 'cut' ? <div className="gn-weapons" role="group" aria-label="Arma de corte">{(Object.keys(GROOVE_WEAPONS) as GrooveWeapon[]).map((key, i) => <button key={key} type="button" aria-pressed={game.weapon === key} onClick={() => { trail.current = []; commit(selectGrooveWeapon(current.current, key)) }}><img className="gn-blade" src={`/arcade/groove/cut/blade-${key}.webp`} alt="" width="64" height="36" aria-hidden="true" data-index={i}/><span>{GROOVE_WEAPONS[key].name}<small>{GROOVE_WEAPONS[key].detail}</small></span></button>)}</div>
          : <div className="gn-scratch-instruction"><strong>FLECHA EN LA MARCA → DESLIZA</strong><small>EN CUALQUIER PARTE</small><button type="button" onClick={() => { pause(); setTutorialOpen(true) }}>PRÁCTICA GUIADA</button></div>}
      </div>
      <GameSurface ratio={640/760} className="gn-play-slot" enabled={screen.active}><div ref={playArea} className="gn-play-area" data-3d={threeD ? 'on' : undefined} style={shake}>
        <svg ref={board} className="gn-board" viewBox="0 0 640 760" preserveAspectRatio="none" role="img" aria-label={`Cabina de Groove Ninja, ${game.hits} cortes, ${game.scratches} scratches, ${game.lives} vidas`} onPointerDown={start} onPointerMove={move} onPointerUp={release} onPointerCancel={event => { if (gesture.current?.id === event.pointerId) pause() }} onLostPointerCapture={release}>
          <defs>
            <radialGradient id="gn-disc" cx="32%" cy="22%" r="80%"><stop stopColor="#505258"/><stop offset=".3" stopColor="#1b1c21"/><stop offset=".66" stopColor="#303137"/><stop offset="1" stopColor="#050607"/></radialGradient>
            <linearGradient id="gn-reflection" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#f7f0d7" stopOpacity=".6"/><stop offset=".48" stopColor="#e2f2ff" stopOpacity=".08"/><stop offset="1" stopColor="#b5c9d3" stopOpacity=".3"/></linearGradient>
            <linearGradient id="gn-label" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff2b0" stopOpacity=".7"/><stop offset=".5" stopColor="#fff" stopOpacity="0"/><stop offset="1" stopColor="#30200c" stopOpacity=".4"/></linearGradient>
            <linearGradient id="gn-floor" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#452615"/><stop offset=".47" stopColor="#73452b"/><stop offset="1" stopColor="#24150f"/></linearGradient>
            <radialGradient id="gn-light"><stop stopColor="#f4b650" stopOpacity=".18"/><stop offset="1" stopColor="#130a05" stopOpacity=".6"/></radialGradient>
            <linearGradient id="gn-metal" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#68655b"/><stop offset=".1" stopColor="#373932"/><stop offset=".18" stopColor="#181a18"/><stop offset="1" stopColor="#070b0a"/></linearGradient>
            <linearGradient id="gn-brass"><stop stopColor="#745022"/><stop offset=".3" stopColor="#f9d992"/><stop offset=".55" stopColor="#b07a30"/><stop offset=".8" stopColor="#efd29a"/><stop offset="1" stopColor="#6c461d"/></linearGradient>
            <linearGradient id="gn-slash"><stop stopColor="#ffd9a8" stopOpacity="0"/><stop offset=".5" stopColor="#fff"/><stop offset="1" stopColor="#f0c86a"/></linearGradient>
            <pattern id="gn-grain" width="160" height="145" patternUnits="userSpaceOnUse"><path d="M0 1H160M0 144H160" stroke="#140b06" strokeWidth="4"/><path d="M0 5H160" stroke="#e1b27f" strokeOpacity=".17"/>{[18, 34, 63, 89, 114, 132].map((y, i) => <path key={y} d={`M-20 ${y}Q35 ${y - 12 - i} 85 ${y + 3}T180 ${y - 4}`} fill="none" stroke={i % 2 ? '#e4b781' : '#1c0d08'} strokeWidth={i % 2 ? '.7' : '1.3'} opacity=".2"/>)}<ellipse cx="93" cy="65" rx="28" ry="4" fill="none" stroke="#1a0c07" strokeOpacity=".22"/><path d="M20 5v135M22 5v135" stroke="#1d100a" strokeOpacity=".14"/></pattern>
            {GROOVE_COLORS.map((color, i) => <radialGradient key={color} id={`gn-halo-${i}`}><stop offset=".55" stopColor={color} stopOpacity=".55"/><stop offset="1" stopColor={color} stopOpacity="0"/></radialGradient>)}<radialGradient id="gn-halo-gold"><stop offset=".55" stopColor="#ffd76a" stopOpacity=".7"/><stop offset="1" stopColor="#ffd76a" stopOpacity="0"/></radialGradient>
            <linearGradient id="gn-progress"><stop stopColor="#ffe27a"/><stop offset="1" stopColor="#ff9a2e"/></linearGradient>
            <linearGradient id="gn-floor-fade" x1="0" y1="0" x2="0" y2="1"><stop offset=".7" stopColor="#07040b" stopOpacity="0"/><stop offset="1" stopColor="#07040b" stopOpacity=".85"/></linearGradient>
            <radialGradient id="gn-hurt" cx="50%" cy="50%" r="75%"><stop offset=".68" stopColor="#b3121a" stopOpacity="0"/><stop offset="1" stopColor="#b3121a" stopOpacity=".75"/></radialGradient>
            <filter id="gn-glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>
            <clipPath id="gn-half-a"><rect x="-60" y="-60" width="120" height="60"/></clipPath>
            <clipPath id="gn-half-b"><rect x="-60" y="0" width="120" height="60"/></clipPath>
          </defs>
          {/* G3D-A: the Blender booth is the static CSS background of .gn-board (not repainted each frame); no SVG floor over it. */}
          {flat && <rect width="640" height="760" fill="#0a0608" opacity=".2"/>}
          <ellipse cx="320" cy="355" rx="330" ry="280" fill={GROOVE_WEAPONS[game.weapon].color} opacity=".03"/>
          <rect className="gn-stage-light" width="640" height="760" fill={stage === 1 ? '#c07431' : stage === 2 ? '#a8551f' : '#8a2f1c'} opacity=".07"/>
          {stage > 1 && <g className="gn-stage-beams" opacity={stage === 3 ? .2 : .12} fill={stage === 3 ? '#ff9a5a' : '#ffcf7a'}><path d="M20 0 120 0 420 650 240 650Z" transform={`rotate(${sway} 70 0)`}/><path d="M520 0 620 0 390 650 220 650Z" transform={`rotate(${-sway} 570 0)`}/></g>}
          {/* Groove v2 light show: a soft wash on every beat, stronger each stage. */}
          {running && !calm && <rect className="gn-beat-wash" width="640" height="760" fill={stage === 1 ? '#f4b650' : stage === 2 ? '#ffcf7a' : '#ff9a5a'} opacity={Math.pow(1 - beatPhase, 3) * (.025 + stage * .02)} pointerEvents="none"/>}
          {flat && running && game.mode !== 'cut' && <g className="gn-floor-lights" pointerEvents="none">{[80, 200, 320, 440, 560].map((x, i) => <ellipse key={x} cx={x} cy="636" rx="54" ry="9" fill="#f0a64a" opacity={calm ? .12 : .08 + (i === Math.floor(game.elapsed / game.beatMs) % 5 ? .25 * (1 - beatPhase) : 0)}/>)}</g>}
          {game.freezeUntil > game.elapsed && !game.cutSequence && <g className="gn-freeze-effect"><rect x="19" y="80" width="602" height="575" rx="6" fill="#94edff" opacity=".14" stroke="#9eeaff" strokeWidth="4"/><text x="320" y="111" textAnchor="middle" fill="#c6f8ff" fontSize="19" fontWeight="900">❄ CÁMARA LENTA · {Math.ceil((game.freezeUntil - game.elapsed) / 1000)}s</text></g>}
          {game.mode === 'cut' && !game.cutSequence && game.freezeUntil <= game.elapsed && game.golds < 3 && game.discs.some(disc => disc.special === 'gold') && <text x="320" y="108" textAnchor="middle" fill="#efcf91" fontSize="16" fontWeight="900">{game.golds >= 3 ? '✓ RETO DORADO COMPLETO +750' : `RETO: 3 DORADOS · ${game.golds}/3 · BONUS +750`}</text>}
          {game.cutSequence && <g className="gn-cut-sequence" data-next={game.cutSequence.next} data-length={game.cutSequence.directions.length}>
            <rect x="113" y="85" width="414" height="41" rx="7" fill="#2a1206" stroke="#c89a4a" strokeWidth="2"/>
            <text x="320" y="113" textAnchor="middle" fill="#ffd27a" fontSize="23" fontWeight="900">{`EN ORDEN ${game.cutSequence.next + 1}/${game.cutSequence.directions.length} · ${game.cutSequence.directions.map((d, i) => i < game.cutSequence!.next ? '✓' : GROOVE_DIRECTIONS[d].arrow).join('  ')}`}</text>
          </g>}
          <g opacity="0" aria-hidden="true" transform="translate(320 350)"><circle r="159" fill="none" stroke="#ffe0a2" strokeWidth="3"/><circle r="148" fill="none" stroke="#ffe0a2"/><image href="/brand/danz-flower.svg" x="-70" y="-70" width="140" height="140"/><text y="115" textAnchor="middle" fill="#ffe0a2" fontSize="15" fontWeight="900" letterSpacing="7">SOUND DOJO</text></g>
          {running && grooveDrop(game) && <g className="gn-drop" pointerEvents="none" data-drop="on">
            <rect x="0" y="0" width="640" height="760" fill="#f0a64a" opacity={calm ? .06 : .05 + .07 * (1 - beatPhase)} style={{ mixBlendMode: 'overlay' }}/>
            <rect x="9" y="9" width="622" height="742" rx="10" fill="none" stroke="#ffd27a" strokeWidth="5" opacity={calm ? .6 : .35 + .5 * (1 - beatPhase)}/>
            <text x="32" y="102" fill="#ffd27a" stroke="#2a1206" strokeWidth="4" paintOrder="stroke" fontSize="22" fontWeight="900" letterSpacing="1">DROP · ×2</text>
            {game.elapsed - GROOVE_DROP < 900 && <g transform={`translate(320 380) rotate(-4) scale(${calm ? 1 : 1 + .25 * Math.max(0, 1 - (game.elapsed - GROOVE_DROP) / 200)})`} opacity={Math.min(1, (900 - (game.elapsed - GROOVE_DROP)) / 250)}><text textAnchor="middle" fill="#ffd27a" stroke="#2a1206" strokeWidth="10" paintOrder="stroke" fontSize="96" fontWeight="900">¡DROP!</text></g>}
          </g>}
          {running && (stage === 3 || grooveDrop(game)) && <g className="gn-bulbs" pointerEvents="none" aria-hidden="true">{Array.from({ length: 14 }, (_, i) => {
            // Marquee bulbs along the bottom edge: a warm chase that steps on every beat (stage 3 and the DROP).
            const lit = calm ? i % 2 === 0 : (i + Math.floor(game.elapsed / game.beatMs)) % 3 === 0
            return <g key={i} transform={`translate(${34 + i * 44} 748)`}><circle r="5.5" fill={lit ? '#ffd27a' : '#5a3a22'} stroke="#2a1206" strokeWidth="1.5"/>{lit && !calm && <circle r="12" fill="#ffcf7a" opacity={.25 * (1 - beatPhase) + .08}/>}</g>
          })}</g>}
          {fever && <g className="gn-fever" pointerEvents="none"><rect x="9" y="9" width="622" height="742" rx="10" fill="none" stroke="#f0a64a" strokeWidth="6" opacity={calm ? .7 : .4 + .55 * (1 - beatPhase)}/>{!grooveDrop(game) && <text x="608" y="102" textAnchor="end" fill="#ffd27a" stroke="#2a1206" strokeWidth="4" paintOrder="stroke" fontSize="17" fontWeight="900" letterSpacing="2">FEVER ×4</text>}</g>}
          {/* One slim brass strip: phase name, session progress with the three phase marks, and the lives on the right. */}
          <rect x="24" y="18" width="592" height="44" rx="12" fill="#2a1206" opacity=".78" stroke="#7a4520" strokeWidth="2"/>
          <text x="46" y="42" fill="#fff3dc" fontSize="19" fontWeight="900" letterSpacing="2">{STAGES[stage - 1]}</text>
          <path d="M46 52H440" stroke="#ffffff" strokeOpacity=".14" strokeWidth="4" strokeLinecap="round"/><path d={`M46 52H${46 + progress * 3.94}`} stroke="url(#gn-progress)" strokeWidth="4" strokeLinecap="round"/>
          {[1, 2].map(k => <rect key={k} x={46 + k * 131.3 - 1.5} y="47" width="3" height="10" rx="1.5" fill={stage > k ? '#ffd27a' : '#7a4520'}/>)}
          
          {flat && <rect width="640" height="760" fill="url(#gn-floor-fade)" pointerEvents="none"/>}
          {flat && game.status === 'ready' && <g opacity=".45"><g transform="translate(155 325) rotate(-22)"><Vinyl layer={0} radius={74}/></g><g transform="translate(465 400) rotate(18)"><Vinyl layer={1} radius={85}/></g></g>}
          {flat && game.mode === 'cut' && <g className="gn-stains" pointerEvents="none">{stains.current.map(stain => {
            const age = (game.elapsed - stain.born) / 4500
            // Broken-record debris: black chips with glossy edges and a couple of label scraps.
            return <g key={stain.id} transform={`translate(${stain.x} ${stain.y}) rotate(${stain.angle})`} opacity={.9 * (1 - age * age)}>
              {[[-34, -10, 0], [22, 8, 1], [-6, 26, 2], [44, -18, 3], [-52, 18, 4], [8, -30, 5], [-22, 4, 6], [60, 14, 7]].map(([x, y, k]) => <polygon key={k} points="0,-9 10,4 -7,8" transform={`translate(${x} ${y}) rotate(${k * 53}) scale(${.8 + (k % 3) * .35})`} fill={k % 4 === 3 ? stain.color : '#0b0b0e'} stroke={k % 4 === 3 ? '#fff8' : '#c8c8d488'} strokeWidth="1.3"/>)}
            </g>
          })}</g>}
          {game.discs.map(disc => {
            const p = discPosition(disc, game.flightTime)
            return <g key={disc.id} className={`gn-target gn-${disc.kind}`} data-disc-id={disc.id} data-special={disc.special ?? 'normal'} data-axis={disc.axis} data-direction={disc.direction} data-sequence={disc.sequence} data-step={disc.step} data-layer={disc.layer} data-fragment={disc.fragment || undefined} data-x={p.x.toFixed(1)} data-y={p.y.toFixed(1)} transform={`translate(${p.x} ${p.y}) scale(1 ${squash})`}>
              {disc.kind === 'vinyl' ? <g transform={`scale(${disc.size ?? 1})`}>{flat && disc.special === 'gold' && <circle className="gn-halo" r="84" fill="url(#gn-halo-gold)"/>}{flat ? <><ellipse className="gn-drop-shadow" cx="10" cy="22" rx="60" ry="56" fill="#140803" opacity=".55" filter="url(#gn-glow)"/><g transform={`rotate(${(game.flightTime - disc.born) * .035 + disc.spin * 40})`}><Vinyl layer={disc.layer} special={disc.special}/></g></> : <g transform={`rotate(${(game.flightTime - disc.born) * .035 + disc.spin * 40})`}><SpecialMark special={disc.special}/></g>}{(() => { const tag = disc.special === 'gold' ? 'ORO ×3' : disc.special === 'freeze' ? 'HIELO' : disc.special === 'arrow' ? `${disc.step !== undefined ? `${disc.step + 1} · ` : ''}${disc.direction ? GROOVE_DIRECTIONS[disc.direction].arrow : disc.axis === 'x' ? '↔' : '↕'} CUT ${disc.layer + 1}` : disc.special === 'combo' ? 'COMBO ×2' : disc.special === 'split' ? 'SPLIT DISC' : disc.fragment ? 'MINI BONUS' : GROOVE_VINYLS[disc.layer]; const plain = tag === GROOVE_VINYLS[disc.layer]; const w = tag.length * 8.5 + 16
                // Small brass plate under the record: just the keyboard number for plain records, a short word for specials.
                return plain ? <g className="gn-disc-tag" data-plain="true" aria-label={tag}><circle cy="76" r="13" fill="#2a1206" stroke="#c89a4a" strokeWidth="2"/><text y="81" textAnchor="middle" fill="#f3d9b0" fontSize="15" fontWeight="900">{disc.layer + 1}</text></g>
                  : <g className="gn-disc-tag"><rect x={-w / 2} y="64" width={w} height="21" rx="10.5" fill="#2a1206" fillOpacity=".92" stroke="#c89a4a" strokeWidth="2"/><text y="79" textAnchor="middle" fill="#f3d9b0" fontSize="12" fontWeight="900" letterSpacing=".5">{tag}</text></g> })()}<DirectionCue disc={disc} game={game}/></g>
                : <g className="gn-feedback-speaker">{flat && <><path d="M-38-48-48-35V43L-35 52H36L47 40V-36L36-48Z" fill="url(#gn-metal)" stroke="#ff645f" strokeWidth="3"/><rect x="-34" y="-38" width="68" height="80" rx="7" fill="#270c0b" stroke="#952e25"/><circle cy="9" r="26" fill="#120b09" stroke="#c54630" strokeWidth="3"/><circle cy="9" r="18" fill="#4b1712"/><circle cy="9" r="10" fill="url(#gn-brass)"/><circle cy="-23" r="7" fill="#fb6c49"/><path d="M-54-27-62-11-53-3M54-27 62-11 53-3" fill="none" stroke="#ffb775" strokeWidth="3"/><path d="M-8-64 0-79 4-68 13-82" fill="none" stroke="#f7d55e" strokeWidth="3"/></>}<text y="77" textAnchor="middle" fill="#ff9a78" stroke="#20110a" strokeWidth="4" paintOrder="stroke" fontSize="17" fontWeight="900">! ACOPLE</text></g>}
            </g>
          })}
          <DancePad game={game} calm={calm} solid={threeD}/>
          {game.sparks.map(spark => {
            const seconds = (game.elapsed - spark.born) / 1000
            const age = seconds / .75
            return <g key={spark.id} transform={`translate(${spark.x} ${spark.y}) scale(1 ${squash})`} opacity={1 - age}>
              {spark.precise && <g className="gn-precise" pointerEvents="none"><circle r={62 + age * 70} fill="none" stroke="#ffd27a" strokeWidth={6 * (1 - age)}/><circle r={40 + age * 120} fill="none" stroke="#fff4d0" strokeWidth={2.5 * (1 - age)} opacity=".7"/></g>}
              {flat && spark.layer !== undefined && <g className="gn-splat" pointerEvents="none" opacity={.85 * (1 - age)}>{[0, 1, 2, 3, 4, 5, 6].map(i => { const a = (spark.angle ?? 0) * Math.PI / 180 + i * 0.9, d = 18 + age * (40 + (i % 3) * 26); return <polygon key={i} points={i % 2 ? '-11,-4 9,-7 12,2 -8,6' : '-8,-6 10,-2 -2,8'} transform={`translate(${Math.cos(a) * d} ${Math.sin(a) * d + age * age * 60}) rotate(${i * 50 + age * 400 * (i % 2 ? 1 : -1)}) scale(${1 + (i % 3) * .35})`} fill={i % 3 === 2 ? (spark.special === 'gold' ? '#ffd76a' : GROOVE_COLORS[spark.layer!]) : spark.special === 'gold' ? '#c48a22' : '#141010'} stroke="#6b5646" strokeWidth="1.5"/> })}<circle r={30 + age * 70} fill="none" stroke="#fff" strokeWidth={6 * (1 - age)} opacity=".8"/></g>}
              {spark.layer !== undefined && <g className="gn-cut-pieces" opacity={flat ? undefined : 0} transform={`translate(${(spark.velocity?.x ?? 0) * seconds} ${(spark.velocity?.y ?? -90) * seconds + 370 * seconds * seconds}) rotate(${spark.angle ?? 0}) scale(${spark.size ?? 1})`}>{[-1, 1].map(sign => <g key={sign} transform={`translate(0 ${sign * (5 + seconds * 175)}) rotate(${age * sign * 100})`}><g clipPath={`url(#gn-half-${sign < 0 ? 'a' : 'b'})`}><g transform={`rotate(${(spark.rotation ?? 0) - (spark.angle ?? 0)})`}><Vinyl layer={spark.layer!} special={spark.special}/></g></g><path d={`M-52 0H52`} stroke="#f9dc9d" strokeOpacity=".7" strokeWidth="1.5"/></g>)}</g>}
              <g className="gn-fragments">{Array.from({ length: 12 }, (_, i) => {
                const angle = i * Math.PI / 6, distance = age * (85 + i % 3 * 36)
                const x = Math.cos(angle) * distance, y = Math.sin(angle) * distance + age * age * 52
                return i % 4 === 0 ? <text key={i} className="gn-music-note" transform={`translate(${x} ${y}) rotate(${i * 25 + age * 75})`} fill={spark.color} stroke="#1b1008" strokeWidth="2" paintOrder="stroke" fontSize="24" fontWeight="900">{i % 8 ? '♫' : '♪'}</text>
                  : flat && <polygon key={i} points="0,-9 7,5 -6,7" transform={`translate(${x} ${y}) rotate(${i * 47 + age * 540}) scale(${1.4 - age * .6})`} fill={i % 2 ? spark.color : '#1b1420'} stroke={i % 2 ? '#fff' : spark.color} strokeWidth="1.5"/>
              })}</g>
              {/* Scratch judges once, under the markers: the spark keeps only phrase bonuses (PASO +200). */}
              {!(game.mode === 'scratch' && /^(BIEN|PERFECTO)/.test(spark.label)) && <text y={-52 - age * 70} transform={calm ? undefined : `${game.mode === 'cut' && age > .45 ? `translate(${(scoreTarget.x - spark.x) * Math.pow((age - .45) / .55, 2)} ${(scoreTarget.y + 52 - spark.y) * Math.pow((age - .45) / .55, 2)}) ` : ''}scale(${1 + .35 * Math.max(0, 1 - age * 6)})`} textAnchor="middle" fill={spark.precise || spark.onBeat || spark.label === 'PERFECTO' ? '#ffd27a' : game.mode === 'scratch' && spark.label.startsWith('BIEN') ? '#f3e6c8' : spark.color} stroke="#2a1206" strokeWidth="5" paintOrder="stroke" fontSize={spark.label.startsWith('MULTICORTE') ? 39 : spark.precise ? 34 : 31} fontWeight="900">{spark.precise ? `PERFECTO ${spark.label}` : spark.label}</text>}
            </g>
          })}
          {hurtFade > 0 && <rect className="gn-hurt" width="640" height="760" fill="url(#gn-hurt)" opacity={(calm ? .4 : .8) * hurtFade} pointerEvents="none"/>}
          {multiFlash && <g className="gn-multi-flash" pointerEvents="none"><rect width="640" height="760" fill="#fff" opacity={(calm ? .12 : .32) * (1 - (game.elapsed - multiFlash.born) / 280)}/>{!calm && [0, 1, 2].map(k => <circle key={k} cx={multiFlash.x} cy={multiFlash.y} r={40 + (game.elapsed - multiFlash.born) * (1.1 + k * .5)} fill="none" stroke={k === 1 ? '#ffd23f' : '#fff'} strokeWidth="6" opacity={1 - (game.elapsed - multiFlash.born) / 280}/>)}</g>}
          {path && <g className="gn-trail" strokeLinejoin="round" strokeLinecap="round"><polyline points={path} fill="none" stroke={TRAIL_COLORS[game.weapon]} strokeWidth={game.weapon === 'twin' ? 34 : 24} opacity=".45" filter="url(#gn-glow)"/><path d={blade(trailPoints, game.weapon === 'twin' ? 26 : game.weapon === 'needle' ? 9 : 18)} fill={TRAIL_COLORS[game.weapon]} opacity=".85"/><path d={blade(trailPoints, game.weapon === 'needle' ? 3.5 : 7)} fill="#fff6e0"/>{game.weapon === 'twin' && <path d={blade(trailPoints.map(p => ({ x: p.x + 11, y: p.y + 6 })), 8)} fill="#ffd9a8"/>}</g>}
          {path && game.mode === 'cut' && trail.current.at(-1) && (() => {
            // The chosen weapon itself (Blender render) rides the finger, its point leading the swipe.
            const tip = trail.current.at(-1)!, from = trail.current.at(-4) ?? trail.current[0]
            const heading = Math.hypot(tip.x - from.x, tip.y - from.y) > 2 ? Math.atan2((tip.y - from.y) / squash, tip.x - from.x) * 180 / Math.PI : -45
            const blade = BLADE_SPRITES[game.weapon]
            return <g className="gn-weapon-tip" data-weapon={game.weapon} transform={`translate(${tip.x} ${tip.y}) scale(1 ${squash}) rotate(${heading - blade.angle}) scale(1.1)`} pointerEvents="none">
              <image href={`/arcade/groove/cut/blade-${game.weapon}.webp`} x={-blade.tip[0]} y={-blade.tip[1]} width={blade.size[0]} height={blade.size[1]}/>
            </g>
          })()}
          <text x="28" y="736" fill="#f3d9b0" stroke="#2a1206" strokeWidth="4" paintOrder="stroke" fontSize="19" fontWeight="900" letterSpacing="1.5">{game.mode === 'scratch' || game.hits >= 3 ? '' : `${GROOVE_WEAPONS[game.weapon].name} · DESLIZA PARA CORTAR`}</text>
          <g className="gn-lives" aria-hidden="true" data-lives={game.lives}>{[0, 1, 2, 3, 4].map(i => {
            // Lives as five little records; a lost one is greyed with a red X (the dropped-fruit cross).
            const alive = i < game.lives, fresh = !alive && i === game.lives && hurtFade > 0
            return <g key={i} transform={`translate(${468 + i * 31} 40) scale(1 ${squash}) scale(${1.15 * (fresh && !calm ? 1 + hurtFade * .5 : 1)})`}>
              <circle r="11" fill={alive ? '#111014' : '#3b2a20'} stroke={alive ? '#f3d9b0' : '#6b4a33'} strokeWidth="1.5" opacity={alive ? 1 : .7}/>
              {alive ? <><circle r="7.5" fill="none" stroke="#ffffff22"/><circle r="4" fill={GROOVE_COLORS[i % GROOVE_COLORS.length]}/><circle r="1" fill="#111014"/></>
                : <path d="M-7-7 7 7M7-7-7 7" stroke="#e5342a" strokeWidth="3.6" strokeLinecap="round"/>}
            </g>
          })}</g>
        </svg>
        {!running && <div className={`gn-overlay${ended ? ' gn-result' : ''}`} data-medal={ended && medal ? medal.toLowerCase() : undefined}>
          {game.status === 'ready' && screen.active && <div className="gn-quick-modes" role="group" aria-label="Elegir modo antes de jugar"><button type="button" aria-pressed={game.mode === 'cut'} onClick={() => chooseMode('cut')}>VINYL CUT</button><button type="button" onClick={() => { pause(); screen.leave(); setPlateOpen(true) }}>SCRATCH</button></div>}
          <span className="gn-overlay-kicker">{ended ? 'TU SESIÓN' : game.status === 'paused' ? 'LA CABINA TE ESPERA' : `${game.mode === 'cut' ? 'VINYL CUT' : 'SCRATCH SESSION'} / 60 SEGUNDOS`}</span>
          <strong>{game.status === 'over' ? 'PARTY OVER' : game.status === 'complete' ? (medal === 'ORO' ? '¡SESIÓN DE ORO!' : medal === 'PLATA' ? 'GRAN SESIÓN.' : 'BUENA SESIÓN.') : game.status === 'paused' ? 'EN PAUSA.' : game.mode === 'cut' ? <>CORTA<br/>EL GROOVE.</> : <>DALE<br/>AL SCRATCH.</>}</strong>
          {ended ? <>{medal && <span className={`gn-medal gn-medal-${medal.toLowerCase()}`} aria-label={`Vinilo de ${medal.toLowerCase()}`}><svg viewBox="-50 -50 100 100" aria-hidden="true"><circle r="48" className="gn-medal-disc"/>{[40, 33, 26].map(r => <circle key={r} r={r} fill="none" stroke="#0006" strokeWidth="1.2"/>)}<circle r="16" className="gn-medal-label"/><circle r="3" fill="#120e1b"/></svg><b>VINILO DE {medal}</b></span>}<CountUp className="gn-final-score" value={game.score} calm={calm}/><span className="gn-result-stats">{resultStats(game).map(([label, value]) => <span key={label}><b>{value}</b>{label}</span>)}</span><span className="gn-result-details">{game.mode === 'cut' ? `${game.hits} CORTES · ${game.multiCuts} MULTICORTES · ${game.sequences} SECUENCIAS · ${game.golds} DORADOS` : `${game.scratches} FRASES COMPLETAS`}</span>{!(game.score > recordAtStart.current && nextGoal(game).endsWith('RÉCORD')) && <span className="gn-result-goal">{nextGoal(game)}</span>}{game.score > 0 && <span className="gn-result-record" data-new={game.score > recordAtStart.current || undefined}>{game.score > recordAtStart.current ? (recordAtStart.current > 0 ? `¡NUEVO RÉCORD! · ANTES ${recordAtStart.current.toLocaleString('es-ES')}` : '¡PRIMER RÉCORD!') : `RÉCORD ${record.toLocaleString('es-ES')} · TE FALTARON ${(record - game.score).toLocaleString('es-ES')}`}</span>}</>
            : <p>{game.status === 'paused' ? 'Reanuda cuando quieras.' : game.mode === 'cut' ? 'Desliza sobre los vinilos al vuelo. Corta varios en una pasada y esquiva los acoples rojos.' : 'Como en un tapete de baile: las flechas suben hasta la marca. Cuando lleguen, desliza el dedo en su dirección, en cualquier parte de la pantalla. Las dos primeras frases son de calentamiento y no quitan vidas.'}</p>}
          {musicStatus === 'error' && <div className="gn-music-error" role="alert"><p>No se pudo reproducir el tema. Reintenta con REANUDAR o empieza otra sesión con ENSAYO.</p><button type="button" onClick={() => chooseMusic('practice')}>USAR ENSAYO</button></div>}
          {!optionsOpen && musicNotice}
        </div>}
      </div></GameSurface>
      <div className="gn-flow"><span>FLOW</span><div role="meter" aria-label="Racha de la sesión" aria-valuemin={0} aria-valuemax={20} aria-valuenow={Math.min(20, game.combo)}><i style={{ width: `${Math.min(100, game.combo * 5)}%` }}/></div><strong>×{grooveMultiplier(game.combo)}</strong></div>
      <p className="gn-message" role="status">{running && song && musicStatus === 'loading' ? `CARGANDO ${song.title.toUpperCase()} · LA SESIÓN ESPERA A LA MÚSICA` : game.message}</p>
      <div className="gn-actions"><button type="button" className="primary-btn" disabled={Boolean(song && !running && musicAccess.status !== 'ready')} onClick={play}>{running ? 'PAUSAR' : ended ? 'OTRA SESIÓN' : game.status === 'paused' ? 'REANUDAR' : 'JUGAR GROOVE NINJA'} <span>↗</span></button><button type="button" className="outline-btn" onClick={toggleSound} aria-pressed={!muted}>{muted ? 'SONIDO OFF' : 'SONIDO ON'}</button><button ref={optionsButton} type="button" className="outline-btn gn-options-button" onClick={() => { pause(); setOptionsOpen(true) }}>AJUSTES</button></div>
      {optionsOpen && <div ref={options} className="gn-options" role="dialog" aria-modal="true" aria-labelledby="gn-options-title" onKeyDown={event => {
        if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeOptions() }
        if (event.key === 'Tab') { const items = [...options.current!.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')]; const first = items[0], last = items.at(-1); if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus() } else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() } }
      }}><header><h2 id="gn-options-title">TU CABINA.</h2><button type="button" onClick={closeOptions} aria-label="Cerrar ajustes de Groove">CERRAR ×</button></header>
      <p>La sesión queda en pausa. Cambiar de tema empieza otra sesión; los ajustes visuales conservan la partida.</p>
      <h3>MÚSICA</h3><SelectionReel compact label="Música de Groove" choices={GROOVE_MUSIC_CHOICES} value={musicId} onChange={chooseMusic}/>
      {musicNotice}
      <h3>ESTILO DE CORTE</h3><div role="group" aria-label="Estilo de corte"><button type="button" aria-pressed={preferences.style === 'classic'} onClick={() => { trail.current = []; setPreferences(p => ({ ...p, style: 'classic' })) }}>CLÁSICO<small>Trazo corto y preciso</small></button><button type="button" disabled={preferences.bestCuts < CLUB_UNLOCK_CUTS} aria-pressed={preferences.style === 'club'} onClick={() => { trail.current = []; setPreferences(p => ({ ...p, style: 'club' })) }}>TRAZO CLUB<small>{preferences.bestCuts >= CLUB_UNLOCK_CUTS ? 'Estela larga · desbloqueado' : `${Math.min(preferences.bestCuts, CLUB_UNLOCK_CUTS)}/${CLUB_UNLOCK_CUTS} cortes en una sesión`}</small></button></div>
      <p>Trazo Club se consigue al cortar 20 vinilos en una sesión. Se guarda en este navegador. No aumenta alcance, puntos, vidas ni duración.</p><GrooveSettings preferences={preferences} onChange={change => setPreferences(p => ({ ...p, ...change }))}/></div>}
      <div className="gn-bottom"><span>RÉCORD LOCAL {record.toLocaleString('es-ES')}</span><button type="button" onClick={() => setShowHelp(!showHelp)} aria-expanded={showHelp}>CÓMO JUGAR {showHelp ? '−' : '+'}</button></div>
      {tutorialOpen && <ScratchTutorial onDone={() => { setTutorialOpen(false); play() }} onSkip={() => setTutorialOpen(false)}/>}
      {audioIssue && <p className="gn-audio-issue" role="status">No se pudo activar el audio. Puedes seguir jugando sin sonido o volver a pulsar SONIDO.</p>}
    </div>
    {showHelp && <div className="gn-help"><h2>LA CABINA ES TUYA.</h2><p>VINYL CUT: elige Katana (100 puntos), Doble Filo (80, más alcance y más riesgo de acoples) o Aguja (125, exige precisión). Cambia de arma durante la partida. Los dorados valen el triple: corta tres para un bonus de 750. El hielo ralentiza el vuelo tres segundos. Los discos con flecha exigen el sentido exacto: arriba, abajo, izquierda o derecha, y valen el doble. Corta los vinilos numerados en orden para ganar un bonus de 300. Un gesto incorrecto permite reintentar; perder la secuencia cuesta una vida en total. Combo Disc prepara una pasada ×2 durante cuatro segundos; un gesto sin aciertos no lo consume. Split Disc se divide en dos minivinilos de bonus que también puedes cortar; dejarlos caer no resta vidas. Cortar varios de una pasada da bonus. Los acoples rojos y los discos perdidos cuestan una vida. En el ensayo de 120 BPM, cortar justo en el pulso (AL BEAT) vale ×1,5; con los temas reales el pulso es aproximado y no se aplica.</p><p>SCRATCH SESSION: funciona como un tapete de baile de recreativa. Las flechas (←, ↓, ↑, →) suben hasta la fila de marcas; cuando una toque su marca, desliza el dedo en esa dirección en cualquier parte de la pantalla (con teclado, las flechas). No hace falta girar ningún plato. PERFECTO premia la precisión y verás si fuiste pronto o tarde; una flecha equivocada rompe la racha. Cada flecha puntúa (100 si es PERFECTO, 50 si es BIEN) y completar la frase da un bonus; la siguiente frase ya sube mientras acabas la actual. Las dos primeras frases son de calentamiento, con más margen y sin perder vidas; después, un pulso perdido cuesta una vida. La práctica guiada se abre la primera vez y desde el botón PRÁCTICA GUIADA. Primero practicas dos pasos, luego entran cuatro y al final los rápidos, con menos margen de tiempo.</p><p>Cada cinco aciertos seguidos sube el multiplicador, hasta ×4. Tienes cinco vidas y un minuto en cada modo, con récords separados por tema y modo. Los últimos 10 segundos son el DROP: todo puntúa doble y ya no pierdes vidas.</p><p>En teclado: Q/W/E cambian de arma; elige el sentido con ↑/↓/←/→ y pulsa 1–4 para cortar el vinilo CUT de ese número (Mayús + 1–4 corta hacia abajo); ← y → ejecutan el gesto de scratch al pulso; espacio pausa; Esc sale de pantalla completa.</p><p>Funky Fiesta y WTHIMH usan su audio real y un pulso aproximado de 127 BPM: las oleadas y los patrones siguen el reloj de la canción. Si el audio carga, la sesión espera. Pausar conserva el punto del tema. El ensayo original funciona sin conexión a 120 BPM. Cambiar de tema empieza otra sesión. La música es continua y no depende de los aciertos. Tus resultados se guardan solo en este navegador y no suman DANZPOINTS.</p></div>}
  </section>
}
