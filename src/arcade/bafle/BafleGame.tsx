import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react'
import ArcadeLobby from '../ArcadeLobby'
import { useBackStep } from '../backStep'
import { ScoreRank } from '../ranking/Ranking'
import { requestArcadeFullscreen } from '../arcadeFullscreen'
import { pulse as vibrate, type Pulse } from '../../feel/haptics'
import { createAudio, type BafleAudio } from './audio'
import { SEALS, ruleOf, carryOver, conga, incoming, HEROES, NO_INPUT, STEP, TUNING, WEAPONS, carryOn, createGame, medal, sealsOf, sealsWon, step, takeFx, type Fx, type Game, type HeroId, type Input, type Medal } from './engine'
import { LEVELS, type Gift, type LevelId, type SealId } from './level'
import { REST, currentPad } from './pad'
import { OUTFITS, forgetCasts, wear, type OutfitId } from './crowd3d'
import { actaFromAddress, actaLink, forgetActa, unpackActa, type Acta } from './acta'
import { dayOf, ordenDelDia, type Today } from './orden'
import { shareChallenge } from '../butano/challenge'
import { wantsDaily } from '../dailyBoard'
import { createSmooth } from './smooth'
import { createStage, type LookId, type Stage } from './stage3d'
import './bafle.css'
import { createTally, type Tally } from './stats'

/**
 * OPERACIÓN BAFLE · provisional name. Run and gun of the crew against the neighbours' committee: four
 * missions, playable. Local practice: the record stays in this browser and gives no DANZPOINTS.
 * It can be mounted anywhere (the library or an arcade machine): it takes the whole screen and calls `onBack`.
 */
const SAVE = 'danz-bafle-v3'
type Best = { score: number; medal: string }
const RANK = ['', 'BRONCE', 'PLATA', 'ORO']
/** The best score and the best medal are kept apart: neither may erase the other. */
const better = (old: Best | undefined, score: number, won: Medal): Best => ({ score: Math.max(old?.score ?? 0, score), medal: RANK[Math.max(RANK.indexOf(old?.medal ?? ''), RANK.indexOf(won))] })
/** `noche`: the four missions in a row, with three rounds for all of them. */
/** `dia`: the order of the day, one mission with a rule, the same for everybody. */
type Mission = LevelId | 'noche' | 'dia'
const NIGHT = { rounds: 3 }, CALM = { most: 5, speed: .8 }
type Night = { index: number; used: number; danced: number; rescued: number; mates: number }
type Save = { records: Partial<Record<Mission, Best>>; seals: Partial<Record<LevelId, SealId[]>>; mission: Mission; /** Left-handed, slower with five lives, and vibration. */ lefty: boolean; calm: boolean; buzz: boolean; /** No shaking and no sweeping lights. */ still: boolean; /** Counts, without names, where each game ends. */ tally: boolean; hero: HeroId; outfit: OutfitId; /** The order of the day: tries and the best score of a finished one. */ daily: { day: string; best: number; tries: number }; /** The challenge received, until it is beaten or left. */ acta: string; look: LookId; music: boolean; /** What has been done at least once: the hints on the controls stop. `bat` counts home runs. */ learned: Learned }
type Learned = { run?: true; fire?: true; jump?: true; bat?: number }
const FRESH: Save = { records: {}, seals: {}, lefty: false, calm: false, buzz: true, still: false, tally: true, mission: 'calle', hero: 'cosa', outfit: 'calle', daily: { day: '', best: 0, tries: 0 }, acta: '', look: '3d', music: true, learned: {} }
/** Records of the first two missions were kept with other names. */
type Old = Partial<{ best: number; medal: string; best2: number; medal2: string }>
const load = (): Save => {
  try {
    const { best, medal: first, best2, medal2, ...kept } = { ...FRESH, ...JSON.parse(localStorage.getItem(SAVE) ?? '{}') as Partial<Save> & Old }
    if (!kept.records) kept.records = {}
    if (best && !kept.records.calle) kept.records = { ...kept.records, calle: { score: best, medal: first ?? '' } }
    if (best2 && !kept.records.metro) kept.records = { ...kept.records, metro: { score: best2, medal: medal2 ?? '' } }
    // A damaged field goes back to its first value: it must never shut the game.
    for (const k of ['records', 'seals', 'daily', 'learned'] as const) if (!kept[k] || typeof kept[k] !== 'object') Object.assign(kept, { [k]: FRESH[k] })
    return { ...kept, hero: HEROES.some(h => h.id === kept.hero) ? kept.hero : FRESH.hero, outfit: OUTFITS.some(o => o.id === kept.outfit) ? kept.outfit : FRESH.outfit, mission: kept.mission === 'noche' || kept.mission === 'dia' || LEVELS.some(l => l.id === kept.mission) ? kept.mission : FRESH.mission }
  } catch { return FRESH }
}
const lessMotion = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
const nightMedal = (n: Night): Medal => n.used === 0 ? 'ORO' : n.used === 1 ? 'PLATA' : 'BRONCE'
const sealCount = (s: Save) => Object.values(s.seals).reduce((n, l) => n + l.length, 0)
/** The last mission ends with a party on the roof, as long as this unless somebody is in a hurry. */
const PARTY = 8, partying = (g: Game) => g.phase === 'win' && g.level.id === 'azotea'
const LOOKS: readonly { id: LookId; name: string; note: string }[] = [
  { id: '3d', name: '3D', note: 'La calle a todo color' }, { id: 'pixel', name: 'PÍXEL', note: 'Como una recreativa' },
]
const lookOf = (id: LookId) => LOOKS.find(l => l.id === id) ?? LOOKS[0]
const GIFT: Record<Gift, string> = { plato: 'PLATOS', casete: 'CASETES', graves: 'GRAVES', laser: 'LÁSER', vinilo: 'BUMERÁN', confeti: 'CONFETI', humo: 'HUMO', cohete: 'COHETES', corazon: '+1 VIDA', bolas: '+6 BOLAS' }
const num = (n: number) => n.toLocaleString('es-ES')
/** What hit you last, and what to do about it next time. */
const TOLD: Partial<Record<string, string>> = {
  zapatilla: 'Fue una zapatilla. Con FUEGO a tiempo, se la devuelves.', maceta: 'Fue una maceta. Vienen de los balcones.', billete: 'Fueron los billetes. Agáchate o dales la espalda.', llaves: 'Fueron las llaves. Van y vuelven: agáchate dos veces.', burofax: 'Fue un burofax. Dispárale, que te sigue.', flotador: 'Fue un flotador. Salta o batéalo.',
  temblor: 'Fue el martillo. Salta cuando tiemble el suelo.', cubo: 'Fue un cubo de agua. Mira arriba si gotea.', chist: 'Fue un ¡CHIST! Agáchate o salta.', om: 'Fue el yogui. Dale antes de que respire.', multa: 'Fue una multa. Dale al dron.', roca: 'Fueron cascotes. No te quedes en la marca.', sello: 'Fue un sello. No te quedes en la marca.', papel: 'Fue papel de la fotocopiadora. Salta o agáchate.', basura: 'Fue basura. Muévete cuando la tire.', bote: 'Fue un bote. Muévete cuando lo tire.',
  escoba: 'Fue la escoba. Dale antes de que llegue.', paraguas: 'Fue el paraguas. Cae y embiste.', presidente: 'Fue el presidente. Bate, BOLA o por la espalda.', tardon: 'Fue el que llega tarde. Salta por encima.', paloma: 'Fue una paloma. Apunta en diagonal.', robot: 'Fue el robot. Agáchate para darle.',
  vagoneta: 'Fue la vagoneta. Súbete a algo.', coche: 'Fue un coche. Súbete a algo o sáltalo con tiempo.', ola: 'Fue una ola. Salta.', senal: 'Fue la señal. Agáchate.', sabana: 'Fue una sábana. Agáchate.', tubo: 'Fue un tubo. Salta.', carrito: 'Fue un carrito. Salta.', vapor: 'Fue el vapor. Espera a que pare.', barra: 'Fue la barra de altura. Agáchate.', hoyo: 'Fue el hoyo. Siempre es el hoyo.', jefe: 'Fue el jefe. Cada golpe avisa antes.',
}
type Hud = { score: number; hearts: number; weapon: string; ammo: number; balls: number; van: number; boss: number; phase: Game['phase']; load: number; conga: number; inVan: boolean; nearVan: boolean; rescued: number; discs: number; spare: string; /** Somebody of the ambush out of the picture, on each side. */ left: boolean; right: boolean; /** Time to show the panel of the end. */ over: boolean }
const beyond = (g: Game, side: 1 | -1) => g.foes.some(f => (g.ambush && f.ambush || f.back) && f.state !== 'dance' && (f.x - g.cam) * side > g.view / 2)
const hudOf = (g: Game): Hud => ({ left: beyond(g, -1), right: beyond(g, 1), score: g.score, hearts: g.hero.hearts, weapon: g.hero.inVan ? 'BAJO' : WEAPONS[g.hero.weapon].name, ammo: g.hero.inVan ? Infinity : g.hero.ammo, balls: g.hero.balls, van: g.van.hp, boss: g.boss ? Math.ceil(g.boss.hp / g.boss.max * 50) / 50 : -1, phase: g.phase, load: g.hero.inVan ? 0 : g.hero.load, conga: conga(g), inVan: g.hero.inVan, nearVan: !g.van.gone && !g.hero.inVan && Math.abs(g.van.x - g.hero.x) < 4, rescued: g.rescued, discs: g.secrets.filter(s => s.found).length, spare: g.hero.spare && !g.hero.inVan ? WEAPONS[g.hero.spare.weapon].name : '', over: g.phase === 'dead' ? g.since > .9 : g.phase === 'win' && g.since > (partying(g) ? PARTY : 1.6) })
const MATES = { roncero: ['RONCERO, LIBRE', 'Ya lo era'], leonidas: ['LEÓN, LIBRE', 'Lo difícil le aburría'], bauldozer: ['BAU, LIBRE', 'Whisky a palo seco, y sigue'], alpixel: ['ALPI, LIBRE', 'Revisa tu cartera. Es broma'], jokannon: ['JOKA, LIBRE', '+1.000'] } as const
/** Luismi is never there, each time a bit closer. */
const POSTCARD: Record<LevelId, [string, string]> = { calle: ['LUISMI NO ESTÁ', 'Está en Tokio'], metro: ['SIGUE SIN ESTAR', 'Ahora, en Lima'], garaje: ['TAMPOCO HOY', 'Tánger, dice'], azotea: ['CASI', 'Te pasa por encima'] }
/** What the hero says over a fallen machine. */
const QUIP: Record<HeroId, readonly string[]> = { cosa: ['Grabado. Ahora, una copa.', 'Seguridad: todo en orden. Creo.'], chicharro: ['Estoy contentísimo.'], tomyhawk: ['Eso iba a contratiempo.'], monolito: ['Guau no.', 'He dicho que circulen.'] }
type Pop = { id: number; x: number; y: number; text: string; kind: 'points' | 'say' | 'boom' | 'warn' }
const KEYS: Record<string, 'left' | 'right' | 'up' | 'down' | 'jump' | 'fire' | 'ball'> = { arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right', arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down', ' ': 'jump', k: 'jump', z: 'jump', j: 'fire', x: 'fire', l: 'ball', c: 'ball' }

const TABLES = ['bafle-calle', 'bafle-metro', 'bafle-garaje', 'bafle-azotea'] as const
/** `cabinet`: played on an arcade machine, so it always starts in pixel and leaves the saved look alone. */
export default function BafleGame({ onBack, cabinet = false }: { onBack: () => void; cabinet?: boolean }) {
  const [save, setSave] = useState((): Save => cabinet ? { ...load(), look: 'pixel' } : { ...load(), ...(wantsDaily() && { mission: 'dia' }), ...(actaFromAddress() && { acta: actaFromAddress() }) }), [playing, setPlaying] = useState(false), [run, setRun] = useState(0), [paused, setPaused] = useState(false), [failed, setFailed] = useState(false)
  const [hud, setHud] = useState<Hud | null>(null), [pops, setPops] = useState<Pop[]>([]), [banner, setBanner] = useState<{ id: number; title: string; line?: string; tone?: string } | null>(null), [record, setRecord] = useState(false), [loading, setLoading] = useState(0), loaded = useRef(0)
  const tally = useRef<Tally | null>(null), gone = useRef(true), night = useRef<Night | null>(null), today = useRef<Today | null>(null), rival = useRef<Acta | null>(null), dealt = useRef(0), [aside, setAside] = useState(false), [, setNow] = useState(0), [sent, setSent] = useState(''), [dressed, setDressed] = useState(''), pads = useRef(REST), [fresh, setFresh] = useState<SealId[]>([])
  const root = useRef<HTMLDivElement>(null), host = useRef<HTMLDivElement>(null), words = useRef<HTMLDivElement>(null), stick = useRef<HTMLDivElement>(null), game = useRef<Game | null>(null), stage = useRef<Stage | null>(null), audio = useRef<BafleAudio | null>(null)
  const held = useRef({ left: false, right: false, up: false, down: false, jump: false, fire: false, ball: false }), pad = useRef({ x: 0, up: false, down: false }), tap = useRef({ jump: false, ball: false, fire: false, swap: false }), jumpKey = useRef<HTMLButtonElement>(null)
  const live = useRef({ paused, save }); live.current = { paused, save }
  const ids = useRef(1), stop = useRef(0), stopped = useRef(0), taught = useRef({ back: false, drop: false, guard: false }), slowed = useRef(0), lessons = useRef(0), [tip, setTip] = useState(''), timers = useRef(new Set<number>()), knob = useRef<HTMLElement>(null), from = useRef({ x: 0, y: 0, jump: 0 })
  const keep = (change: Partial<Save>) => setSave(s => { const next = { ...s, ...change }; try { localStorage.setItem(SAVE, JSON.stringify(cabinet ? { ...next, look: load().look } : next)) } catch { /* Optional. */ } return next })
  const pulse = (kind: Pulse) => { if (live.current.save.buzz) vibrate(kind) }
  const later = (f: () => void, ms: number) => { const t = window.setTimeout(() => { timers.current.delete(t); f() }, ms); timers.current.add(t) }
  const learn = (what: Learned) => { const l = live.current.save.learned; if (Object.entries(what).some(([k, v]) => l[k as keyof Learned] !== v)) keep({ learned: { ...l, ...what } }) }
  /** The knob moves on its own, without painting the page again. */
  const turn = (x: number, y: number) => { if (knob.current) knob.current.style.transform = `translate(${x * 57}%, ${y * 57}%)` }
  const release = () => { held.current = { left: false, right: false, up: false, down: false, jump: false, fire: false, ball: false }; pad.current = { x: 0, up: false, down: false }; tap.current = { jump: false, ball: false, fire: false, swap: false }; turn(0, 0) }
  const pause = useCallback((on: boolean) => { setPaused(on); audio.current?.hush(on); if (on) release() }, [])
  const say = (title: string, line?: string, tone = '', ms = 1700) => { const id = ids.current++; setBanner({ id, title, line, tone }); later(() => setBanner(b => b?.id === id ? null : b), ms) }
  const teach = (text: string) => { setTip(text); later(() => setTip(t => t === text ? '' : t), 4200) }
  // Texts belong to a place in the street: the loop moves them with the camera.
  const pop = (x: number, y: number, text: string, kind: Pop['kind'], ms: number) => { const id = ids.current++; setPops(l => [...(kind === 'boom' ? l.filter(p => p.kind !== 'boom') : l).slice(-3), { id, x, y, text, kind }]); later(() => setPops(l => l.filter(q => q.id !== id)), ms) }

  const beaten = (g: Game) => Boolean(rival.current && g.score > rival.current.score)
  const react = (fx: Fx, g: Game) => {
    stage.current?.effect(fx); audio.current?.effect(fx, 'x' in fx ? (fx.x - g.cam) / (g.view / 2) : 0)
    // A blow stops the picture for an instant: that is its weight. The last hit on a neighbour is a blink; other bullets never do.
    const hold = fx.type === 'melee' ? .05 : fx.type === 'hurt' || fx.type === 'drop' || fx.type === 'homer' ? .09 : fx.type === 'boom' && fx.size > 1.2 ? .04 : fx.type === 'win' ? .25 : fx.type === 'dance' ? .03 : 0
    if (hold && (fx.type === 'hurt' || g.time - stopped.current > (fx.type === 'dance' ? .4 : .15))) { stop.current = hold; stopped.current = g.time }
    if (fx.type === 'dance') { const n = conga(g); pop(fx.x, fx.y + .8, n > 1 ? `×${n}  +${fx.points}` : `+${fx.points}`, 'points', 700); pulse('tap'); learn({ fire: true }) }
    else if (fx.type === 'windup') pop(fx.x, fx.y + .35, '!', 'warn', 420)
    else if (fx.type === 'homer') { pop(fx.x, fx.y + .9, '¡HOME RUN!', 'boom', 620); pulse('confirm'); learn({ bat: Math.min(3, (live.current.save.learned.bat ?? 0) + 1) }) }
    else if (fx.type === 'spark' && fx.guard && !taught.current.guard) { taught.current.guard = true; teach('SE CUBRE: ESPERA A QUE TIRE Y BATÉASELO') }
    else if (fx.type === 'swap') { pop(fx.x, fx.y, WEAPONS[g.hero.weapon].name, 'points', 700); pulse('tap') }
    else if (fx.type === 'jump') learn({ jump: true })
    else if (fx.type === 'wind') pop(fx.x, fx.y, ruleOf(g) === 'frenazo' ? '¡FRENAZO! AGÁCHATE' : g.level.winds?.some(w => w.train) ? '¡TREN! AGÁCHATE' : '¡VIENTO! AGÁCHATE', 'warn', 900)
    else if (fx.type === 'secret') { pop(fx.x, fx.y + 1, `DISCO DE ORO ${fx.found}/${g.secrets.length}`, 'boom', 1100); pulse('confirm') }
    else if (fx.type === 'dark') pop(fx.x, fx.y, '¡APAGÓN!', 'warn', 900)
    else if (fx.type === 'gate') pop(fx.x, 3.1, '¡AGÁCHATE!', 'warn', 900)
    else if (fx.type === 'absorb') { pop(fx.x, fx.y + .9, fx.load >= TUNING.load ? '¡LLENO!' : 'TRAGADO', 'points', 700); pulse('tap'); taught.current.back = true; if (fx.load >= TUNING.load && !taught.current.drop) { taught.current.drop = true; teach('BAFLE LLENO: PULSA DROP') } }
    else if (fx.type === 'drop') { pop(fx.x, fx.y + 1.6, '¡DROP!', 'boom', 700); pulse('confirm'); taught.current.drop = true }
    else if (fx.type === 'throw' && fx.kind !== 'cubo' && !g.hero.inVan && !g.boss && !g.ambush && !taught.current.back && live.current.save.learned.bat && !tip) { taught.current.back = true; teach('DE ESPALDAS, EL BAFLE SE TRAGA LO QUE TE TIREN') }
    else if (fx.type === 'say') pop(fx.x, fx.y + .3, fx.line, 'say', 1500)
    else if (fx.type === 'boom' && fx.size > 1.2) pop(fx.x, fx.y + .6, ['¡BUM!', '¡PUM!', '¡TUMBA!'][ids.current % 3], 'boom', 520)
    else if (fx.type === 'rescue') { pop(fx.x, fx.y + .5, fx.line, 'say', 2600); const [title, line] = fx.who === 'luismisil' ? POSTCARD[g.level.id] : MATES[fx.who]; if (!ruleOf(g)) say(title, line, 'good', 1800); pop(fx.x, fx.y - 1.2, '+1.000', 'points', 1000); pulse('confirm') }
    else if (fx.type === 'pickup') pop(fx.x, fx.y + 1.2, GIFT[fx.gift], 'points', 1000)
    else if (fx.type === 'hurt' || fx.type === 'vanhurt') { pulse('confirm'); setOuch(n => n + 1) }
    else if (fx.type === 'vanin') say('LA FURGO', 'Sube el cañón apuntando arriba', 'good')
    else if (fx.type === 'vanlost') say('SE ACABÓ LA FURGO', 'A pie, como siempre', 'bad')
    else if (fx.type === 'sweep') { pop(fx.x - Math.sign(fx.x - g.cam), 2.9, ruleOf(g) ? '¡SALTA!' : { ola: '¡SALTA!', senal: '¡AGÁCHATE!', sabana: '¡AGÁCHATE!', tubo: '¡SALTA!', carrito: '¡SALTA!', vagoneta: '¡SÚBETE!', coche: '¡SÚBETE!' }[fx.kind], 'warn', 900); pulse('tap') }
    else if (fx.type === 'warning' && !g.boss) { const a = g.level.ambushes[g.ambush?.index ?? 0]; if (a) say(a.title, a.line, 'bad') }
    else if (fx.type === 'bossin') say(g.level.bossTitle, g.level.bossTip, 'bad', 2600)
    else if (fx.type === 'go') say('¡TIRA!', undefined, 'good', 1100)
    else if (fx.type === 'checkpoint') pop(fx.x, fx.y + .4, 'PUNTO GUARDADO', 'points', 1300)
    else if (fx.type === 'dead') { tally.current?.mark('cae', g); if (night.current && night.current.used >= NIGHT.rounds) endNight(g) }
    else if (fx.type === 'win') {
      tally.current?.mark('gana', g, { medalla: medal(g) }); gone.current = true
      if (partying(g)) for (const [ms, title, line] of [[1500, 'BAFLES RECUPERADOS', 'La comunidad pide otra'], [3600, 'SON LAS SIETE', 'Y nadie quiere irse'], [5700, '«ATERRIZO YA»', 'Luismi. ¿Qué me he perdido?']] as const) later(() => { if (game.current === g && g.since < PARTY) say(title, line, 'good', 1900) }, ms)
      const { records, seals, daily } = live.current.save
      if (beaten(g)) keep({ acta: '' })
      if (today.current) { const { day } = today.current, best = daily.day === day ? daily.best : 0; setFresh([]); setRecord(g.score > best); keep({ daily: { day, best: Math.max(best, g.score), tries: daily.day === day ? daily.tries : 1 } }) }
      else { const had = seals[g.level.id] ?? [], won = sealsWon(g).filter(s => !had.includes(s)), kept = { seals: { ...seals, [g.level.id]: [...had, ...won] } }, n = night.current, count = sealCount(live.current.save)
      setFresh(won); setDressed(OUTFITS.find(o => o.needs > count && o.needs <= count + won.length)?.name ?? '')
      if (!n) { const old = records[g.level.id]; setRecord(g.score > (old?.score ?? 0)); keep({ ...kept, records: { ...records, [g.level.id]: better(old, g.score, medal(g)) } }) }
      else { n.danced += g.danced; n.rescued += g.rescued; n.mates += g.captives.length; keep(kept); if (n.index === LEVELS.length - 1) endNight(g) } }
      const lines = QUIP[live.current.save.hero]; pop(g.hero.x, g.hero.y + 2.2, lines[g.danced % lines.length], 'say', 2400) }
  }
  /** The night has one score for all of it, and its medal depends on the rounds spent. */
  const endNight = (g: Game) => { const n = night.current; if (!n) return; const { records } = live.current.save, old = records.noche, whole = g.phase === 'win'; setRecord(g.score > (old?.score ?? 0)); keep({ records: { ...records, noche: whole ? better(old, g.score, nightMedal(n)) : { score: Math.max(old?.score ?? 0, g.score), medal: old?.medal ?? '' } } }) }
  /** Every blow taken paints the edge of the picture for a moment. */
  const [ouch, setOuch] = useState(0)
  const reactRef = useRef(react); reactRef.current = react
  /** Said once per game: a phone in the background may never come back. */
  const quit = useCallback((how: string) => { if (gone.current || !game.current) return; gone.current = true; tally.current?.mark('sale', game.current, { como: how, tras: game.current.phase === 'dead' ? 'caer' : 'jugar' }) }, [])

  // Once read, the address forgets the challenge.
  useEffect(() => { if (!cabinet && actaFromAddress()) { keep({}); forgetActa() } }, [cabinet])
  // The page of the order of the day turns at midnight, also with the menu open.
  useEffect(() => { if (playing) return; let day = dayOf(); const look = () => { if (dayOf() !== day) { day = dayOf(); setNow(n => n + 1) } }, t = window.setInterval(look, 20_000); document.addEventListener('visibilitychange', look); return () => { window.clearInterval(t); document.removeEventListener('visibilitychange', look) } }, [playing])
  const mounted = useRef(true)
  useEffect(() => { mounted.current = true; const pending = timers.current; return () => { mounted.current = false; quit('biblioteca'); pending.forEach(clearTimeout); pending.clear(); audio.current?.dispose(); audio.current = null; forgetCasts() } }, [quit])
  useEffect(() => { audio.current?.setMusic(save.music) }, [save.music])
  useEffect(() => { stage.current?.setLook(save.look) }, [save.look])
  useEffect(() => { stage.current?.calm(save.still || lessMotion()) }, [save.still])

  useEffect(() => {
    const g = game.current, box = host.current
    if (!playing || !g || !box) return
    // The street takes a while to build and nothing moves meanwhile: say so first.
    let undo = () => {}; const soon = window.setTimeout(() => { undo = open(g, box) }, 60)
    return () => { window.clearTimeout(soon); undo() }
    function open(g: Game, box: HTMLDivElement): () => void {
    wear(live.current.save.outfit)
    const view = createStage(box, { game: g, hero: live.current.save.hero, look: live.current.save.look, reduced: live.current.save.still || lessMotion(), onLost: () => { pause(true); setRun(r => r + 1) } })
    if (!view) { setFailed(true); setPlaying(false); return () => {} }
    stage.current = view
    const fit = () => { const r = box.getBoundingClientRect(); view.resize(r.width, r.height); g.view = view.view }
    fit(); const watch = new ResizeObserver(fit); watch.observe(box)
    const smooth = createSmooth(), start = g.hero.x
    let frame = 0, last = performance.now(), acc = 0, shown = '', still = 0
    const advance = (): void => {
      const k = held.current, p = pad.current, c = pads.current, input: Input = { ...NO_INPUT, x: (k.right ? 1 : 0) - (k.left ? 1 : 0) || p.x || c.x, up: k.up || p.up || c.up, down: k.down || p.down || c.down, jump: k.jump || c.jump, jumpPressed: tap.current.jump, fire: k.fire || c.fire, firePressed: tap.current.fire, ball: tap.current.ball, swap: tap.current.swap }
      tap.current = { jump: false, ball: false, fire: false, swap: false }; step(g, input); for (const fx of takeFx(g)) reactRef.current(fx, g)
    }
    /** A console controller: it plays, pauses with START and moves through the panels. */
    const controller = (g: Game) => {
      const was = pads.current, c = currentPad() ?? REST; pads.current = c; if (c === was) return
      const panel = root.current?.querySelector('.bafle-over')
      if (c.pause && !was.pause && g.phase === 'play') { pause(!live.current.paused); return }
      if (panel) { const all = [...panel.querySelectorAll('button')], at = all.indexOf(document.activeElement as HTMLButtonElement), go = (c.down && !was.down || c.x > was.x && c.x > 0 ? 1 : 0) - (c.up && !was.up || c.x < was.x && c.x < 0 ? 1 : 0); if (go) all[(at + go + all.length) % all.length]?.focus(); if (c.ok && !was.ok) (all[at] ?? all[0])?.click(); return }
      if (partying(g) && c.ok && !was.ok) { hurry(); return }
      for (const k of ['jump', 'fire', 'ball'] as const) if (c[k] && !was[k]) tap.current[k] = true
    }
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick); const real = (now - last) / 1000, dt = Math.min(.1, Math.max(0, real)); last = now
      controller(g)
      if (live.current.paused) { still += dt; if (still < .5) view.render(g, 0); return }
      still = 0; g.view = view.view
      // Everybody who may appear is built before the first step, one per frame, so nobody costs a jerk later.
      const left = view.warm(g); if (left > 0) { if (left !== loaded.current) { loaded.current = left; setLoading(left) } last = performance.now(); return } if (loaded.current) { loaded.current = 0; setLoading(0) }
      tally.current?.frame(real)
      if (stop.current > 0) stop.current -= dt; else {
        // The first throws arrive in slow motion, until the bat has worked three times.
        const teachBat = (live.current.save.learned.bat ?? 0) < 3 && lessons.current < 5 && slowed.current < 1.3 && g.phase === 'play' && !g.boss && incoming(g, 3.4)
        if (teachBat) { if (!slowed.current) setTip('SUELTA Y PULSA FUEGO: BATAZO'); slowed.current += dt } else if (slowed.current && !incoming(g, 6)) { slowed.current = 0; lessons.current++; setTip(t => t.endsWith('BATAZO') ? '' : t) }
        acc += (teachBat ? dt * .25 : dt) * (g.most > TUNING.hearts ? CALM.speed : 1); while (acc >= STEP) { acc -= STEP; smooth.remember(g); advance() }
        if (Math.abs(g.hero.x - start) > 2) learn({ run: true })
      }
      smooth.lend(g, acc / STEP)
      view.render(g, stop.current > 0 ? dt * .15 : dt, audio.current?.beats()); audio.current?.state(g)
      if (words.current) for (const w of words.current.children) { const s = (w as HTMLElement).style, at = view.project(Number((w as HTMLElement).dataset.x), Number((w as HTMLElement).dataset.y)); s.translate = `${at.x}px ${at.y}px`; s.visibility = 'visible' }
      smooth.giveBack(g)
      const next = hudOf(g), key = JSON.stringify(next); if (key !== shown) { shown = key; setHud(next) }
    }
    if ((import.meta as { env?: { DEV?: boolean } }).env?.DEV) (window as unknown as { __bafle?: unknown }).__bafle = { g, view, step: (input: Partial<Input>, n = 1) => { for (let i = 0; i < n; i++) { step(g, { ...NO_INPUT, ...input, jumpPressed: Boolean(input.jumpPressed) && i === 0, ball: Boolean(input.ball) && i === 0 }); for (const fx of takeFx(g)) reactRef.current(fx, g) } setHud(hudOf(g)) }, freeze: () => cancelAnimationFrame(frame) }
    frame = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(frame); watch.disconnect(); view.dispose(); stage.current = null }
    }
  }, [playing, run, pause])

  useEffect(() => {
    if (!playing) return
    const stop = () => { if (game.current?.phase === 'play') pause(true); else release() }, hide = () => { if (document.hidden) { stop(); audio.current?.hush(true); quit('segundo plano') } else { if (!live.current.paused) audio.current?.hush(false); if (gone.current && game.current && game.current.phase !== 'win') { gone.current = false; tally.current?.mark('vuelve', game.current) } } }
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase(); if (k === 'escape' || k === 'p') { e.preventDefault(); e.stopPropagation(); pause(!live.current.paused); return }
      if ((k === 'e' || k === 'q') && !e.repeat) { if (!live.current.paused) tap.current.swap = true; return }
      const a = KEYS[k]; if (!a || live.current.paused || game.current?.phase !== 'play') return
      e.preventDefault(); if (!e.repeat) { if (a === 'jump') tap.current.jump = true; if (a === 'ball') tap.current.ball = true; if (a === 'fire') tap.current.fire = true } held.current[a] = true
    }
    const up = (e: KeyboardEvent) => { const a = KEYS[e.key.toLowerCase()]; if (a) held.current[a] = false }
    document.addEventListener('visibilitychange', hide); window.addEventListener('blur', stop); window.addEventListener('orientationchange', stop); window.addEventListener('keydown', down); window.addEventListener('keyup', up)
    const before = document.body.style.overflow; document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('visibilitychange', hide); window.removeEventListener('blur', stop); window.removeEventListener('orientationchange', stop); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); document.body.style.overflow = before }
  }, [playing, pause, quit])

  const hurry = () => { const g = game.current; if (g && partying(g)) { g.since = PARTY + .01; setBanner(null) } }
  /** `against`: a friend's challenge. Same mission, same deal, their score to beat, without the easy rules. */
  const start = async (mission: Mission = save.mission, on?: Game, against: Acta | null = null) => {
    if (mission !== save.mission) keep({ mission })
    night.current = mission !== 'noche' ? null : on && night.current ? { ...night.current, index: night.current.index + 1 } : { index: 0, used: 0, danced: 0, rescued: 0, mates: 0 }
    if (against?.day && against.day !== dayOf()) against = null
    today.current = mission === 'dia' ? ordenDelDia() : null; rival.current = against; setSent(''); setDressed('')
    if (today.current) { const { day } = today.current, was = live.current.save.daily; keep({ daily: { day, best: was.day === day ? was.best : 0, tries: was.day === day ? was.tries + 1 : 1 } }) }
    const rule = today.current?.rule, level = against?.level ?? today.current?.level ?? (night.current ? LEVELS[night.current.index] : LEVELS.find(l => l.id === mission) ?? LEVELS[0])
    requestArcadeFullscreen(); if (!audio.current) audio.current = createAudio(save.music)
    audio.current.start()
    // The street's signs are painted once: wait for their lettering, but never for long.
    await Promise.race([document.fonts?.load("40px 'Clash Anton'").catch(() => []), new Promise(r => window.setTimeout(r, 900))])
    if (!mounted.current) return
    dealt.current = against?.seed ?? today.current?.seed ?? Date.now() % 1e9
    game.current = createGame(dealt.current, level, { most: rule?.most ?? (save.calm && !against && !rule ? CALM.most : undefined), only: rule?.only, carry: on && carryOver(on) }); setFresh([]); pads.current = currentPad() ?? REST; release(); setHud(null); setPops([]); setTip(''); setOuch(0); slowed.current = 0; stop.current = 0; stopped.current = 0; setRecord(false); setPaused(false); setFailed(false)
    tally.current = createTally({ modo: night.current ? 'noche' : today.current ? 'dia' : against ? 'reto' : 'mision', personaje: save.hero, aspecto: save.look, con_calma: game.current.most > TUNING.hearts, sitio: cabinet ? 'hotel' : 'arcade' }, save.tally); gone.current = false; tally.current.mark('empieza', game.current)
    loaded.current = 12; setLoading(12); setRun(r => r + 1); setPlaying(true); say(night.current ? `NOCHE ENTERA · ${night.current.index + 1}/4` : rule ? rule.name : against ? `A BATIR: ${num(against.score)}` : `MISIÓN ${LEVELS.indexOf(level) + 1}`, rule?.brief ?? level.brief, '', 2200)
  }
  const again = () => void start(save.mission, undefined, rival.current)
  /** Straight from the tap. A challenge carries the mission, its deal and the score; the one of the day only needs its address. */
  const send = async (g: Game) => {
    const day = today.current, url = actaLink({ level: g.level, seed: dealt.current, score: g.score, day: day?.day }, window.location.origin)
    const how = await shareChallenge(day ? `ORDEN DEL DÍA, ${day.rule.name}: ${num(g.score)} puntos. A ver tú.` : `Te paso el acta de ${g.level.title}: ${num(g.score)} puntos. Fírmala si puedes.`, url)
    if (mounted.current) setSent(how === 'copied' ? 'Enlace copiado: pégalo donde quieras.' : how === 'failed' ? 'Este navegador no deja compartir.' : '')
  }
  const leave = () => { quit('menu'); setPlaying(false); pause(false); audio.current?.hush(true) }
  useBackStep(playing, () => { if (paused || game.current?.phase !== 'play') leave(); else pause(true) })
  const hold = (e: PointerEvent) => { e.preventDefault(); try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* Synthetic pointer. */ } }
  // The stick is born under the thumb, wherever it lands on its side of the picture.
  const grab = (e: PointerEvent) => { hold(e); const s = stick.current; if (!s) return; s.style.translate = ''; const r = s.getBoundingClientRect(), dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2; if (Math.hypot(dx, dy) > r.width / 2) { s.style.translate = `${dx}px ${dy}px`; from.current.x = e.clientX; from.current.y = e.clientY } else { from.current.x = r.left + r.width / 2; from.current.y = r.top + r.height / 2 } steer(e) }
  const steer = (e: PointerEvent) => {
    const w = (stick.current?.offsetWidth ?? 0) / 2; if (!w || paused) return
    const dx = (e.clientX - from.current.x) / w, dy = (e.clientY - from.current.y) / w, far = Math.hypot(dx, dy), a = Math.atan2(-dy, Math.abs(dx)) * 180 / Math.PI
    // Eight directions with generous sideways slices: running must never aim by accident.
    pad.current = far < .22 ? { x: 0, up: false, down: false } : { x: Math.abs(a) > 66 ? 0 : Math.sign(dx), up: a > 32, down: a < -52 }
    const k = Math.min(1, 1 / Math.max(far, .001)); turn(dx * k, dy * k)
  }
  const centre = () => { pad.current = { x: 0, up: false, down: false }; turn(0, 0); if (stick.current) stick.current.style.translate = '' }
  // One thumb does it all: a short flick up, or sliding from FUEGO to SALTAR, jumps without letting go of the trigger.
  const slide = (e: PointerEvent) => {
    if (paused || !e.currentTarget.hasPointerCapture?.(e.pointerId)) return
    const r = jumpKey.current?.getBoundingClientRect(); if (!r) return
    // The flick counts from the lowest the thumb has been, and is ready again once it comes back down.
    const low = from.current.jump = held.current.jump ? from.current.jump : Math.max(from.current.jump, e.clientY)
    const over = Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) < r.width / 2 + 4, on = over || low - e.clientY > (held.current.jump ? 12 : 24)
    if (!on && held.current.jump) from.current.jump = e.clientY
    if (on && !held.current.jump) tap.current.jump = true; held.current.jump = on
  }
  const button = (name: 'jump' | 'fire' | 'ball') => { const off = () => { held.current[name] = false; if (name === 'fire') held.current.jump = false }; return ({ onPointerDown: (e: PointerEvent) => { hold(e); if (paused) return; held.current[name] = true; tap.current[name] = true; if (name === 'fire') from.current.jump = e.clientY }, onPointerMove: name === 'fire' ? slide : undefined, onPointerUp: off, onPointerCancel: off, onLostPointerCapture: off, onContextMenu: (e: React.MouseEvent) => e.preventDefault() }) }


  const order = playing ? null : ordenDelDia(), pending = playing || cabinet || aside ? null : unpackActa(save.acta), late = Boolean(pending?.day && pending.day !== order?.day), offer = late ? null : pending
  const done = save.daily.day === order?.day ? save.daily.best : 0, best = save.mission === 'dia' ? done : save.records[save.mission]?.score ?? 0, seals = sealCount(save)
  if (order) return <ArcadeLobby title="OPERACIÓN BAFLE" art="/arcade/bafle/portada-v8.webp" artTitle accent="#ff9a3c" modesLabel="Misión" mode={save.mission} onMode={id => { setAside(true); keep({ mission: id as Mission }) }}
    modes={[...LEVELS.map((l, i) => ({ id: l.id as string, name: `${i + 1} · ${l.title}`, note: `Jefe: ${l.bossName}`, image: `/arcade/modos/bafle-${l.id}.webp`, badge: [save.records[l.id]?.medal, save.seals[l.id]?.length ? `${save.seals[l.id]!.length}/3 SELLOS` : ''].filter(Boolean).join(' · ') || undefined })), { id: 'noche', name: 'NOCHE ENTERA', note: 'Las cuatro seguidas', image: '/arcade/modos/bafle-noche.webp', badge: save.records.noche?.medal || undefined }, { id: 'dia', name: 'ORDEN DEL DÍA', note: `${order.rule.name} · ${order.level.title}`, image: '/arcade/modos/bafle-dia.webp', today: true, badge: done ? num(done) : undefined }]}
    summary={`${HEROES.find(h => h.id === save.hero)?.name} · ${lookOf(save.look).name}${best ? ` · RÉCORD ${num(best)}` : ''}`}
    notice={failed ? <p role="alert">Este navegador no puede abrir el 3D.</p> : offer ? <div className="bafle-offer"><p><b>TE HAN PASADO EL ACTA</b>{offer.day ? 'ORDEN DEL DÍA' : offer.level.title}: {num(offer.score)} puntos a batir, con los mismos vecinos.</p><button type="button" onClick={() => keep({ acta: '' })}>Dejar el reto y jugar a otra cosa</button></div> : late ? <div className="bafle-offer"><p><b>ESE RETO YA HA CADUCADO</b>Era la orden de otro día. Hoy toca {order.rule.name}.</p><button type="button" onClick={() => keep({ acta: '', mission: 'dia' })}>VER LA DE HOY</button></div> : save.mission === 'dia' ? <p>{order.rule.brief}. Igual para todo el mundo hasta medianoche.</p> : undefined} onBack={onBack} ranking={{ boards: TABLES, start: `bafle-${save.mission === 'noche' || save.mission === 'dia' ? 'calle' : save.mission}` }} action={{ label: offer ? 'ACEPTAR EL RETO' : 'JUGAR AHORA', hint: 'Sin DANZPOINTS', onClick: () => void (offer ? start(offer.day ? 'dia' : offer.level.id, undefined, offer) : start()) }}
    settings={<div className="bafle-settings">
      <h4>Quién sale</h4><div role="group" aria-label="Personaje">{HEROES.map(h => <button key={h.id} type="button" aria-pressed={save.hero === h.id} onClick={() => keep({ hero: h.id })}><b>{h.name}</b><small>{h.note}</small></button>)}</div>
      {save.hero === 'cosa' && <><h4>Ropa de COSA · {seals}/{LEVELS.length * 3} sellos</h4><div role="group" aria-label="Ropa de COSA">{OUTFITS.map(o => <button key={o.id} type="button" disabled={seals < o.needs} aria-pressed={save.outfit === o.id} onClick={() => keep({ outfit: o.id })}><b>{o.name}</b><small>{seals < o.needs ? `Con ${o.needs} sellos` : o.needs ? 'Ganada' : 'La de siempre'}</small></button>)}</div></>}
      <h4>Aspecto</h4><div role="group" aria-label="Aspecto">{LOOKS.map(({ id, name, note }) => <button key={id} type="button" aria-pressed={save.look === id} onClick={() => keep({ look: id })}><b>{name}</b><small>{note}</small></button>)}</div>
      <label><input type="checkbox" checked={save.music} onChange={e => keep({ music: e.target.checked })}/> Música</label>
      <label><input type="checkbox" checked={save.calm} onChange={e => keep({ calm: e.target.checked })}/> Con calma: más lento, cinco vidas y sin clasificación</label>
      <label><input type="checkbox" checked={save.lefty} onChange={e => keep({ lefty: e.target.checked })}/> Zurdos: palanca a la derecha</label>
      <label><input type="checkbox" checked={save.buzz} onChange={e => keep({ buzz: e.target.checked })}/> Vibración</label>
      <label><input type="checkbox" checked={save.still} onChange={e => keep({ still: e.target.checked })}/> Menos movimiento: sin temblores ni focos que barren</label>
      <label><input type="checkbox" checked={save.tally} onChange={e => keep({ tally: e.target.checked })}/> Contar, sin nombre ni cuenta, en qué punto acaba cada partida</label>
      {save.mission !== 'noche' && save.mission !== 'dia' && <><h4>Sellos de la misión</h4><ul className="bafle-seals">{sealsOf(LEVELS.find(l => l.id === save.mission)!).map(s => <li key={s} className={save.seals[save.mission as LevelId]?.includes(s) ? 'is-won' : ''}><b>{SEALS[s].name}</b> {SEALS[s].how}</li>)}</ul></>}
    </div>}
    help={<>
      <h2>AQUÍ NO MUERE NADIE. BAILAN.</h2>
      <p>La comunidad se ha llevado los bafles y a medio colectivo. Recupéralos a base de música: a quien le das, se va bailando de la calle.</p>
      <p><b>Palanca:</b> correr, agacharte y apuntar arriba o en diagonal. En el aire, abajo dispara al suelo.</p>
      <p><b>FUEGO:</b> mantén pulsado para disparar. Sin soltar, un tironcito del pulgar hacia arriba salta. Pegado a alguien, batazo, que vale más.</p>
      <p><b>EL BATE:</b> si te tiran algo, suelta y pulsa FUEGO justo cuando llegue: se lo devuelves. HOME RUN.</p>
      <p><b>EN GUARDIA:</b> el revisor y el socorrista se cubren mientras vienen. Espera a que tiren, batéaselo, dales por la espalda o usa algo gordo.</p>
      <p><b>ARMAS:</b> casetes, graves, láser, bumerán que vuelve, confeti para los de cerca, humo que pasa las carpetas y cohetes que buscan solos. Al coger otra, la que llevabas se guarda entera: toca su nombre arriba para cambiar.</p>
      <p><b>EL BAFLE SE TRAGA EL RUIDO:</b> dale la espalda a lo que te tiren y se lo come. Con dos, BOLA se convierte en DROP y baila toda la calle.</p>
      <p><b>CONGA:</b> encadena bailes sin que te den y los puntos valen hasta ocho veces más. Tragar ruido, un HOME RUN o soltar a un colega la mantienen viva.</p>
      <p><b>BOLA:</b> bola de espejos. Revienta cajas y carpetas de presidente.</p>
      <p><b>LA FURGO:</b> salta encima para subir. Abajo y SALTAR para bajarte.</p>
      <p><b>EL METRO:</b> lo que cruza avisa antes. Señal, agáchate. Tubo, salta. Vagoneta, súbete a algo.</p>
      <p><b>EL GARAJE:</b> el robot va a ras de suelo, agáchate para darle. El aceite resbala, el agua frena y la barra de altura te da en la cabeza.</p>
      <p><b>LA AZOTEA:</b> los colchones te lanzan arriba. Con viento, agáchate y no te mueve.</p>
      <p><b>DISCOS DE ORO:</b> hay tres por misión. Alguno está dentro de un bafle de la pared con el aro dorado: dispárale.</p>
      <p><b>NOCHE ENTERA:</b> las cuatro misiones seguidas. Conservas armas y puntos, y tienes tres rondas para toda la noche.</p>
      <p><b>ORDEN DEL DÍA:</b> una misión con una regla distinta cada día, igual para todo el mundo. Cambia a medianoche.</p>
      <p><b>PASAR EL ACTA:</b> al acabar una misión, manda el enlace. Quien lo abra juega la misma, con los mismos vecinos y tus puntos a batir.</p>
      <p><b>SELLOS:</b> hay tres por misión y visten a COSA. La ropa está en los ajustes.</p>
      <p><b>Colegas atados:</b> tócalos y te dan algo. Si los sacas a todos sin repetir ronda, ORO.</p>
      <details><summary>TECLADO</summary><small>Flechas o WASD · Espacio o K saltar · J o X fuego · L o C bola · E cambiar de arma · P o Esc pausa.</small></details>
      <details><summary>MANDO DE CONSOLA</summary><small>Palanca o cruceta · A saltar · X o gatillo derecho fuego · B bola · START pausa.</small></details>
    </>}/>

  const g = game.current, h = hud, day = today.current, foe = rival.current, after = g && !day && !foe ? LEVELS[LEVELS.findIndex(l => l.id === g.level.id) + 1] : undefined, finale = g?.level.id === 'azotea' && !day && !foe, n = night.current, left = n ? NIGHT.rounds - n.used : day?.rule.most === 1 ? 0 : 1
  const hint = !save.learned.run ? '' : !save.learned.fire ? 'fire' : !save.learned.jump ? 'jump' : ''
  return <div ref={root} className={`bafle look-${save.look}${save.lefty ? ' is-lefty' : ''}${g && h?.phase === 'win' && partying(g) ? ' is-party' : ''}`} role="application" aria-label="Operación Bafle" data-mission={g?.level.id} data-phase={h?.phase ?? 'play'} data-score={h?.score ?? 0}>
    <div className="bafle-stage" ref={host}>
      <div className="bafle-pops" ref={words} aria-hidden="true">{pops.map(p => <span key={p.id} className={`is-${p.kind}`} data-x={p.x} data-y={p.y} style={{ visibility: 'hidden' }}>{p.text}</span>)}</div>
      <header className="bafle-top">
        <button type="button" className="bafle-icon" aria-label="Pausa" onClick={() => pause(!paused)}>II</button>
        <div className="bafle-life"><span role="img" aria-label={`${h?.hearts ?? 3} vidas`}>{Array.from({ length: g?.most ?? TUNING.hearts }, (_, i) => <i key={i} className={i < (h?.hearts ?? 3) ? 'is-on' : ''}/>)}</span>{h?.inVan && <span className="is-van" role="img" aria-label={`Furgo ${h.van} de ${TUNING.van.hp}`}>{Array.from({ length: TUNING.van.hp }, (_, i) => <i key={i} className={i < h.van ? 'is-on' : ''}/>)}</span>}</div>
        <div className="bafle-arms"><b>{h?.weapon ?? 'PLATOS'}</b><em>{!h || !Number.isFinite(h.ammo) ? '∞' : h.ammo}</em>{h?.spare && !h.inVan && <button type="button" className="bafle-swap" aria-label={`Cambiar a ${h.spare}`} onPointerDown={e => { e.preventDefault(); tap.current.swap = true }} onClick={e => { if (e.detail === 0) tap.current.swap = true }}>⇄ {h.spare}</button>}</div>
        <div className="bafle-score"><b>{num(h?.score ?? 0)}</b><small>{h?.rescued ?? 0}/{g?.captives.length ?? 5} colegas</small>{h?.discs ? <small className="bafle-discs">{h.discs}/3 discos</small> : null}{foe && <small className={`bafle-rival${(h?.score ?? 0) > foe.score ? ' is-beaten' : ''}`}>{(h?.score ?? 0) > foe.score ? 'SUPERADO' : `A BATIR ${num(foe.score)}`}</small>}{h && h.conga > 1 && <em key={h.conga}>CONGA ×{h.conga}</em>}</div>
      </header>
      {(h?.boss ?? -1) >= 0 && <div className="bafle-boss" role="img" aria-label="Energía de la jefa"><b>{g?.level.bossName}</b><i className="is-thirds"><u style={{ width: `${(h?.boss ?? 0) * 100}%` }}/></i></div>}
      {h?.phase === 'play' && h.left && <i className="bafle-beyond is-left" aria-hidden="true">◀</i>}{h?.phase === 'play' && h.right && <i className="bafle-beyond is-right" aria-hidden="true">▶</i>}
      {ouch > 0 && <div key={`ouch${ouch}`} className="bafle-ouch" aria-hidden="true"/>}
      {loading > 0 && <p className="bafle-loading" role="status">LLAMANDO A LOS VECINOS<i style={{ '--left': loading } as React.CSSProperties}/></p>}
      {banner && <div key={banner.id} className={`bafle-banner is-${banner.tone}`} role="status"><strong>{banner.title}</strong>{banner.line && <span>{banner.line}</span>}</div>}
      {tip && !banner && h?.phase === 'play' && !h.nearVan && <p className="bafle-tip" role="status">{tip}</p>}
      {h?.phase === 'play' && (h.nearVan || (h.inVan && g && g.van.x < g.level.van + 8)) && <p className="bafle-tip">{h.nearVan ? 'SALTA ENCIMA DE LA FURGO' : 'ABAJO + SALTAR PARA BAJARTE'}</p>}
    </div>
    <div className="bafle-pad">
      <div className="bafle-zone" role="group" aria-label="Palanca: correr, agacharse y apuntar" onPointerDown={grab} onPointerMove={e => { if (e.buttons || e.pointerType === 'touch') steer(e) }} onPointerUp={centre} onPointerCancel={centre} onLostPointerCapture={centre} onContextMenu={e => e.preventDefault()}><div ref={stick} className={`bafle-stick${save.learned.run ? '' : ' is-hint'}`}><i ref={knob}/></div></div>
      <div className="bafle-buttons">
        <button type="button" style={{ '--load': h?.load ?? 0 } as React.CSSProperties} className={`is-ball${(h?.load ?? 0) >= TUNING.load ? ' is-full' : ''}`} {...button('ball')} aria-label={(h?.load ?? 0) >= TUNING.load ? 'Drop, el bafle está lleno' : `Bola de espejos, quedan ${h?.balls ?? 0}. Bafle cargado ${h?.load ?? 0} de ${TUNING.load}`}>{(h?.load ?? 0) >= TUNING.load ? 'DROP' : <>BOLA<small>{h?.balls ?? 0}</small></>}</button>
        <button type="button" ref={jumpKey} className={`is-jump${hint === 'jump' ? ' is-hint' : ''}`} {...button('jump')}>SALTAR</button>
        <button type="button" className={`is-fire${hint === 'fire' ? ' is-hint' : ''}`} {...button('fire')}>FUEGO</button>
      </div>
    </div>
    {paused && <div className="bafle-over" role="dialog" aria-modal="true" aria-label="Pausa"><div><h2>PAUSA</h2>
      <button type="button" className="is-main" autoFocus onClick={() => { audio.current?.start(); pause(false) }}>SEGUIR</button>
      <button type="button" onClick={() => keep({ look: LOOKS[(LOOKS.indexOf(lookOf(save.look)) + 1) % LOOKS.length].id })}>ASPECTO: {lookOf(save.look).name}</button>
      <div className="bafle-toggles"><button type="button" aria-pressed={save.music} onClick={() => keep({ music: !save.music })}>MÚSICA: {save.music ? 'SÍ' : 'NO'}</button><button type="button" aria-pressed={save.buzz} onClick={() => keep({ buzz: !save.buzz })}>VIBRACIÓN: {save.buzz ? 'SÍ' : 'NO'}</button><button type="button" aria-pressed={save.lefty} onClick={() => keep({ lefty: !save.lefty })}>ZURDOS: {save.lefty ? 'SÍ' : 'NO'}</button><button type="button" aria-pressed={save.still} onClick={() => keep({ still: !save.still })}>MENOS MOVIMIENTO: {save.still ? 'SÍ' : 'NO'}</button></div>
      <div className="bafle-toggles"><button type="button" onClick={() => { quit('reiniciar'); again() }}>EMPEZAR DE NUEVO</button><button type="button" onClick={leave}>SALIR AL MENÚ</button></div></div></div>}
    {!paused && h?.phase === 'dead' && h.over && g && <div className="bafle-over" role="dialog" aria-modal="true" aria-label="Te han mandado a dormir"><div><small>TE HAN MANDADO A DORMIR</small><h2>{left > 0 ? '¿OTRA RONDA?' : 'SE ACABÓ LA NOCHE'}</h2>
      {TOLD[g.blame] && <p className="bafle-blame">{TOLD[g.blame]}</p>}
      {foe && g.score <= foe.score && <p>Te faltan {num(foe.score - g.score + 1)} puntos para firmar el acta.</p>}
      {left > 0 ? <><button type="button" className="is-main" autoFocus onClick={() => { if (n) n.used++; carryOn(g, Boolean(n)); setHud(hudOf(g)) }}>SEGUIR DESDE EL ÚLTIMO PUNTO</button><p>{n ? left === 1 ? 'Es la última ronda de la noche.' : `Quedan ${left} rondas para toda la noche.` : 'Te quedas con la mitad de los puntos.'}</p></>
        : <><strong className="bafle-count">{num(h.score)}</strong><p>{n ? `Has llegado a la misión ${n.index + 1} de 4.` : 'La orden del día se puede repetir hasta medianoche.'}</p><button type="button" className="is-main" autoFocus onClick={again}>{n ? 'EMPEZAR OTRA NOCHE' : 'OTRA VEZ'}</button></>}<button type="button" onClick={leave}>A DORMIR</button></div></div>}
    {!paused && h?.phase === 'win' && !h.over && g && partying(g) && <button type="button" className="bafle-hurry" onClick={hurry}>VER RESULTADO</button>}
    {!paused && h?.phase === 'win' && h.over && g && <div className={`bafle-over is-win${finale ? ' is-last' : ''}`} role="dialog" aria-modal="true" aria-label="Misión cumplida"><div><small>{day ? `ORDEN DEL DÍA · ${day.rule.name}` : !finale ? n ? `NOCHE ENTERA · ${n.index + 1} DE 4` : 'MISIÓN CUMPLIDA' : 'BAFLES RECUPERADOS'}</small><h2>{!finale ? n ? 'SIGUE LA NOCHE' : medal(g) : <>SON LAS SIETE. <br/>OTRA VEZ.</>}</h2>{finale && <b className="bafle-medal">{n ? nightMedal(n) : medal(g)}</b>}<strong className="bafle-count">{num(h.score)}</strong>{record && <em>{day ? 'TU MEJOR DE HOY' : 'NUEVO RÉCORD'}</em>}
      {foe && <p className={`bafle-verdict${g.score > foe.score ? ' is-good' : ''}`}>{g.score > foe.score ? `ACTA FIRMADA: ${num(g.score - foe.score)} puntos por encima` : `Te han faltado ${num(foe.score - g.score + 1)} puntos`}</p>}
      <p>{g.level.outro}{finale && g.rescued === g.captives.length ? ' Están todos. Bueno, Luismi no.' : ''}</p>
      <ul><li><b>{n?.danced ?? g.danced}</b> vecinos a bailar</li><li><b>{n?.rescued ?? g.rescued}/{n?.mates ?? g.captives.length}</b> colegas libres</li><li><b>{n?.used ?? g.continues}</b> rondas de más</li></ul>
      {!day && <p className="bafle-won" role="group" aria-label="Sellos">{sealsOf(g.level).map(s => <span key={s} className={fresh.includes(s) ? 'is-new' : save.seals[g.level.id]?.includes(s) ? 'is-won' : ''} title={SEALS[s].how}>{SEALS[s].name}</span>)}</p>}{dressed && <p className="bafle-verdict is-good">ROPA NUEVA PARA COSA: {dressed}. Está en los ajustes.</p>}
      {!n && !day && (g.most > TUNING.hearts ? <p>Con calma no entra en la clasificación.</p> : <ScoreRank board={`bafle-${g.level.id}`} score={g.score} boards={TABLES}/>)}
      {!n && !day && medal(g) !== 'ORO' && <p className="bafle-gold">Para el ORO: los cinco colegas y sin repetir ronda.</p>}
      
      <div className="bafle-acts">{after && <button type="button" className="is-main" autoFocus onClick={() => void (n ? start('noche', g) : start(after.id))}>{n ? 'SIGUE' : `MISIÓN ${LEVELS.indexOf(after) + 1}`} · {after.title}</button>}{!(n && after) && <button type="button" className={after ? '' : 'is-main'} autoFocus={!after} onClick={again}>{finale ? 'OTRA RONDA' : 'OTRA VEZ'}</button>}{!n && g.most <= TUNING.hearts && <button type="button" onClick={() => void send(g)}>{day ? 'RETAR A ALGUIEN' : foe ? 'DEVOLVER EL ACTA' : 'PASAR EL ACTA'}</button>}{sent && <p role="status">{sent}</p>}<button type="button" onClick={leave}>MENÚ</button></div></div></div>}
  </div>
}
