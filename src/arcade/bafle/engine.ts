/**
 * OPERACIÓN BAFLE · the rules. A run and gun where nobody dies: the neighbours' committee has seized
 * the sound system, and whoever gets hit by the music starts dancing. Pure and deterministic for a given
 * seed, input and view width; it knows nothing about React, three.js or the DOM.
 */
import { bossBody, moveCopier, moveHelicopter } from './bosses.ts'
import { STREET, type CrateKind, type Gift, type Level, type Mate, type AmbushRule, type SealId, type SweepKind, type WindZone } from './level.ts'

export const STEP = 1 / 60
export type WeaponId = 'plato' | 'casete' | 'graves' | 'laser' | 'vinilo' | 'confeti' | 'humo' | 'cohete'
export type EnemyKind = 'vecino' | 'escoba' | 'senora' | 'presidente' | 'dron' | 'megafono' | 'revisor' | 'tardon' | 'obrero' | 'paloma' | 'portero' | 'robot' | 'abogada' | 'socorrista' | 'yogui' | 'paraguas'
export type HeroId = 'cosa' | 'chicharro' | 'tomyhawk' | 'monolito'
/** The hero only changes the looks: every member of the crew plays the same. */
export const HEROES: readonly { id: HeroId; name: string; note: string }[] = [
  { id: 'cosa', name: 'COSA', note: 'Lleva el bafle a cuestas.' },
  { id: 'chicharro', name: 'CHICHARRO', note: 'No sonríe ni ganando.' },
  { id: 'tomyhawk', name: 'TOMÁS', note: 'La música la pone él.' },
  { id: 'monolito', name: 'MONO', note: 'No ladra. Muerde.' },
]
export interface Weapon { name: string; every: number; speed: number; damage: number; life: number; ammo: number; pierce: boolean; spread: number; size: number; /** Pieces in each shot. */ pieces?: number }
export const WEAPONS: Record<WeaponId, Weapon> = {
  plato: { name: 'PLATOS', every: .163, speed: 17, damage: 1, life: .75, ammo: Infinity, pierce: false, spread: 0, size: .18 },
  casete: { name: 'CASETES', every: .0725, speed: 20, damage: 1, life: .7, ammo: 150, pierce: false, spread: .06, size: .16 },
  graves: { name: 'GRAVES', every: .435, speed: 13, damage: 5, life: .38, ammo: 22, pierce: true, spread: 0, size: .85 },
  laser: { name: 'LÁSER', every: .1087, speed: 30, damage: 1.1, life: .55, ammo: 90, pierce: true, spread: 0, size: .16 },
  // Goes and comes back, so it can hit twice.
  vinilo: { name: 'BUMERÁN', every: .4348, speed: 15, damage: 3.2, life: 1.5, ammo: 26, pierce: true, spread: 0, size: .36 },
  // A cloud of paper: everything at arm's length, nothing further away.
  confeti: { name: 'CONFETI', every: .4348, speed: 19, damage: 1.3, life: .23, ammo: 20, pierce: false, spread: .34, size: .17, pieces: 7 },
  // Slow and thick: it goes round folders and stays a moment.
  humo: { name: 'HUMO', every: .0725, speed: 10.5, damage: .42, life: .9, ammo: 130, pierce: true, spread: .1, size: .3 },
  // Fairground rockets look for somebody on their own.
  cohete: { name: 'COHETES', every: .3261, speed: 10, damage: 4.5, life: 1.7, ammo: 22, pierce: false, spread: 0, size: .2 },
}
export const TUNING = {
  gravity: 32, jump: 13.4, run: 5.8, hearts: 3, balls: 8, safe: 1.7, melee: 1.35, /** How far the bat reaches what is flying, and how fast it sends it back. */ bat: 1.95, homer: 19, load: 4, drop: 8, conga: 2.5,
  van: { hp: 6, run: 7.6, jump: 11, half: 1.55, height: 2, every: .3, damage: 4 },
} as const
const FOE: Record<EnemyKind, { hp: number; half: number; height: number; points: number }> = {
  vecino: { hp: 1, half: .38, height: 1.65, points: 100 }, escoba: { hp: 2, half: .38, height: 1.65, points: 120 }, senora: { hp: 2, half: .42, height: 1.6, points: 150 },
  presidente: { hp: 3, half: .45, height: 1.75, points: 300 }, dron: { hp: 2, half: .5, height: .6, points: 200 }, megafono: { hp: 11, half: .7, height: 1.8, points: 400 },
  revisor: { hp: 2, half: .4, height: 1.7, points: 180 }, tardon: { hp: 3, half: .4, height: 1.65, points: 160 }, obrero: { hp: 6, half: .48, height: 1.7, points: 260 }, paloma: { hp: 1, half: .42, height: .55, points: 140 },
  portero: { hp: 3, half: .42, height: 1.7, points: 220 }, robot: { hp: 3, half: .46, height: .5, points: 180 }, abogada: { hp: 2, half: .4, height: 1.7, points: 240 },
  socorrista: { hp: 3, half: .44, height: 1.75, points: 230 }, yogui: { hp: 3, half: .46, height: 1.2, points: 260 }, paraguas: { hp: 3, half: .4, height: 1.65, points: 200 },
}
/** «Con calma» keeps the first neighbours, who fall sooner and come closer before charging. */
const SOFT: Partial<Record<EnemyKind, number>> = { escoba: 1, tardon: 2, obrero: 4, paraguas: 2 }
const CRATE_HP = { caja: 3, torno: 5, contenedor: 12 } as const
/** Seconds of warning before a blow, the distance it is tried from and the walking pace. */
export const WIND: Partial<Record<EnemyKind, number>> = { escoba: .43, obrero: .7, tardon: .55, paraguas: .43 }
export const windup = (k: EnemyKind) => WIND[k] ?? .5
const REACH: Partial<Record<EnemyKind, number>> = { vecino: 7.2, senora: 99, escoba: 4.5, revisor: 6.6, obrero: 5, portero: 5.8, abogada: 8, socorrista: 7.5, paraguas: 3.1 }, PACE: Partial<Record<EnemyKind, number>> = { escoba: 4.3, presidente: 1.5, paraguas: 3.6, abogada: 1.9 }

export interface Input { x: number; up: boolean; down: boolean; jump: boolean; jumpPressed: boolean; fire: boolean; /** A press that may have begun and ended between two steps. */ firePressed?: boolean; ball: boolean; /** Changes to the weapon kept in reserve. */ swap?: boolean }
export const NO_INPUT: Input = { x: 0, up: false, down: false, jump: false, jumpPressed: false, fire: false, ball: false }
export interface Hero {
  x: number; y: number; vx: number; vy: number; face: 1 | -1; ground: boolean; crouch: boolean; /** Radians over the horizon, before the facing. */ aim: number
  hearts: number; safe: number; weapon: WeaponId; ammo: number; balls: number; wait: number; ballWait: number; recoil: number; melee: number; throwing: number; drop: number; inVan: boolean; stride: number; coyote: number; hurt: number
  /** Presses of jump are remembered a moment. */ buffer: number; /** Noise swallowed by the loudspeaker on the back, 0–4. */ load: number; /** Counts down while the DROP goes off. */ bang: number; /** The trigger was already down: the bat needs a fresh press. */ held: boolean; /** Counts down since a fresh press of fire. */ eager: number; /** Since fire was last pressed. */ quiet: number; /** On the way up from a mattress: letting go of jump does not cut it. */ sprung: boolean; /** Weapon left for later. */ spare: { weapon: WeaponId; ammo: number } | null; /** Something was batted back in this swing. */ homer: number
}
export interface Van { x: number; y: number; vx: number; vy: number; hp: number; ground: boolean; gone: boolean; face: 1 | -1; aim: number; recoil: number; hurt: number; rejoin: number }
export interface Foe {
  id: number; kind: EnemyKind; x: number; y: number; vx: number; vy: number; face: 1 | -1; hp: number; ground: boolean
  /** act counts down a wind-up or a recovery. */ state: 'walk' | 'windup' | 'recover' | 'lunge' | 'scared' | 'dance'; act: number; wait: number; age: number; hurt: number; shield: number; stride: number; ambush: boolean; /** Came in from behind you. */ back?: true; /** Seconds left of dancing on the spot. */ groove?: number; /** Seconds left inside the smoke. */ slow?: number
}
export type ShotKind = WeaponId | 'bajo' | 'bola' | 'zapatilla' | 'maceta' | 'multa' | 'chist' | 'basura' | 'cubo' | 'billete' | 'temblor' | 'roca' | 'llaves' | 'burofax' | 'flotador' | 'papel' | 'sello' | 'om' | 'bote' | 'bateada'
export interface Shot { id: number; kind: ShotKind; mine: boolean; x: number; y: number; vx: number; vy: number; g: number; life: number; damage: number; size: number; pierce: boolean; hit: number[]; age: number; /** Pull along x, for what comes back. */ ax?: number; /** Looks of what was batted back. */ was?: ShotKind }
export interface Pickup { id: number; gift: Gift; x: number; y: number; vy: number; age: number }
export interface Captive { who: Mate; x: number; y: number; gift: Gift; line: string; away: boolean; free: boolean; age: number }
export interface Crate { id: number; kind: CrateKind; x: number; y: number; hp: number; gift?: Gift; hurt: number }
export type BossMove = 'enter' | 'idle' | 'agua' | 'basura' | 'carga' | 'refuerzos' | 'fuera' | 'taladro' | 'derrumbe' | 'corriente' | 'anuncio' | 'papel' | 'escaner' | 'atasco' | 'sellos' | 'copias' | 'pasada' | 'enredo' | 'botes' | 'foco' | 'rafaga'
/** `x` is its centre; `wait` counts down the warning before it comes in. */
export interface Sweep { kind: SweepKind; x: number; wait: number; hit: boolean; /** 1 comes from the left. */ dir?: 1 | -1 }
export interface Boss { x: number; y: number; hp: number; max: number; move: BossMove; t: number; /** Water jet: near the ground (jump) or at the head (crouch). */ low: boolean; /** Aimed at whoever hides on the scaffold. */ roof?: boolean; hurt: number; turn: number; warned: boolean }
export type Tell = 'salta' | 'agacha' | 'arriba'
export type Fx =
  | { type: 'shot'; weapon: WeaponId | 'bajo'; x: number; y: number; angle: number }
  | { type: 'swap'; x: number; y: number } | { type: 'spark'; x: number; y: number; block?: boolean; /** Stopped by whoever covers up, not by a folder. */ guard?: boolean } | { type: 'boom'; x: number; y: number; size: number } | { type: 'dance'; x: number; y: number; points: number; kind: EnemyKind }
  | { type: 'jump' | 'land' | 'melee' | 'ball' | 'empty' | 'hurt' | 'vanhurt' | 'vanin' | 'vanout' | 'vanlost' | 'dead' | 'respawn' | 'bossin' | 'win' | 'go'; x: number; y: number }
  | { type: 'warning'; x: number; y: number; /** What saves you from it, when it is only one thing. */ tell?: Tell }
  | { type: 'rescue'; x: number; y: number; who: Mate; line: string; away: boolean } | { type: 'pickup'; gift: Gift; x: number; y: number }
  | { type: 'throw'; kind: ShotKind; x: number; y: number } | { type: 'say'; x: number; y: number; line: string } | { type: 'checkpoint'; x: number; y: number }
  | { type: 'windup'; kind: EnemyKind; x: number; y: number } | { type: 'absorb'; x: number; y: number; load: number } | { type: 'drop'; x: number; y: number } | { type: 'drip'; x: number; y: number }
  | { type: 'secret'; x: number; y: number; found: number } | { type: 'open' | 'dark' | 'gate'; x: number; y: number }
  | { type: 'sweep'; kind: SweepKind; x: number; y: number } | { type: 'mark' | 'quake' | 'shock' | 'steam' | 'homer' | 'wind' | 'spring' | 'swing'; x: number; y: number }
export interface Game {
  level: Level; phase: 'play' | 'dead' | 'win'; time: number; /** Seconds since the phase began. */ since: number; seed: number; ids: number
  hero: Hero; van: Van; foes: Foe[]; shots: Shot[]; pickups: Pickup[]; captives: Captive[]; crates: Crate[]; boss: Boss | null; /** Energy the boss comes back with after a continue. */ bossHp?: number
  /** Width of the street on screen; the page sets it when the window changes. */ view: number; cam: number; back: number
  score: number; danced: number; rescued: number; continues: number; checkpoint: number; spawned: boolean[]; ambush: { index: number; wave: number; /** Seconds since it began: its own rule keeps this time. */ t: number } | null; ambushed: boolean[]; fx: Fx[]
  /** LA CONGA: how many in a row are dancing, what is left to keep it going, and how warm the street is (0–8). */ conga: number; congaTime: number; heat: number; reinforced: boolean
  sweeps: Sweep[]; sweepWait: number; /** Seconds of an ambush without anybody dancing. */ lull: number; /** Last complaint heard. */ said: string
  /** The rule of the day: nothing else is fired, and what would be another weapon turns into a life or balls. */ only?: WeaponId; /** What hit you last. */ blame: string; /** Lives when full. */ most: number; secrets: { x: number; y: number; vy: number; shut: boolean; found: boolean }[]; /** What the seals look at. */ tally: { homers: number; drops: number; top: number; /** Somebody got into the van. */ rode: boolean; vanLost: boolean; bossHits: number }
}
const BATTED: ReadonlySet<ShotKind> = new Set<ShotKind>(['zapatilla', 'maceta', 'billete', 'basura', 'multa', 'llaves', 'burofax', 'flotador', 'papel', 'om', 'bote'])

const newHero = (x: number, hearts: number): Hero => ({ x, y: 0, vx: 0, vy: 0, face: 1, ground: true, crouch: false, aim: 0, hearts, safe: TUNING.safe, weapon: 'plato', ammo: Infinity, balls: TUNING.balls, wait: 0, ballWait: 0, recoil: 0, melee: 0, throwing: 0, drop: 0, inVan: false, stride: 0, coyote: 0, hurt: 0, buffer: 0, load: 0, bang: 0, held: false, homer: 0, eager: 0, quiet: 9, sprung: false, spare: null })
const newVan = (x: number): Van => ({ x, y: 0, vx: 0, vy: 0, hp: TUNING.van.hp, ground: true, gone: false, face: 1, aim: 0, recoil: 0, hurt: 0, rejoin: 0 })
/** What goes with you from one mission to the next when the whole night is played in a row. */
export type Carry = Pick<Hero, 'hearts' | 'balls' | 'weapon' | 'ammo' | 'spare'> & { score: number }
export const carryOver = (g: Game): Carry => ({ hearts: Math.min(g.most, g.hero.hearts + 1), balls: Math.max(g.hero.balls, 4), weapon: g.hero.weapon, ammo: g.hero.ammo, spare: g.hero.spare, score: g.score })
export function createGame(seed = 1, level: Level = STREET, o: { most?: number; carry?: Carry; /** The only weapon there is, without end. */ only?: WeaponId } = {}): Game {
  let ids = 1; const most = o.most ?? TUNING.hearts, { score = 0, ...kit } = o.carry ?? {}
  return {
    level, phase: 'play', time: 0, since: 0, seed: seed % 2147483646 + 1, ids: 100, only: o.only, hero: { ...newHero(level.checkpoints[0], most), ...kit, ...(o.only && { weapon: o.only }) }, van: { ...newVan(level.van), gone: level.van < 0 }, foes: [], shots: [], pickups: [],
    captives: level.captives.map(c => ({ ...c, away: Boolean(c.away), free: false, age: 0 })), crates: level.crates.map(c => ({ ...c, id: ids++, hp: CRATE_HP[c.kind], hurt: 0 })), boss: null,
    view: 16, cam: 8, back: 0, score, danced: 0, rescued: 0, continues: 0, checkpoint: 0, spawned: level.spawns.map(() => false), ambush: null, ambushed: level.ambushes.map(() => false), fx: [], conga: 0, congaTime: 0, heat: 0, reinforced: false, sweeps: [], sweepWait: 1.5, lull: 0, said: '',
    most, blame: '', secrets: level.secrets.map(s => ({ x: s.x, y: s.y, vy: 0, shut: Boolean(s.shut), found: false })), tally: { homers: 0, drops: 0, top: 1, rode: false, vanLost: false, bossHits: 0 },
  }
}

export const random = (g: Game) => { g.seed = g.seed * 16807 % 2147483647; return g.seed / 2147483647 }
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
export const near = (a: number, b: number, d: number) => Math.abs(a - b) < d
export const takeFx = (g: Game) => g.fx.splice(0)
/** Nobody of an ambush may be left on the far side of a hole, where the wave would never end. */
export const landing = (g: Game, x: number, edge: number) => { for (const [a, b] of g.level.holes) { if (x < b + .3 && edge > a) x = Math.min(edge, b + .4); else if (x > a - .3 && edge < b) x = Math.max(edge, a - .4) } return x }
const hole = (g: Game, x: number) => g.level.holes.some(([a, b]) => x > a && x < b)
/** Floor under x for feet that were at `y`; platforms only hold from above. */
function floorAt(g: Game, x: number, y: number, through = false) {
  let best = hole(g, x) ? -99 : 0
  if (!through) for (const p of g.level.platforms) if (x > p.x - .15 && x < p.x + p.w + .15 && y >= p.y - .02 && p.y > best) best = p.y
  return best
}
/** Moves a falling body and says whether it stands. */
function fall(g: Game, b: { x: number; y: number; vy: number; ground: boolean }, through = false) {
  const was = b.y; b.vy -= TUNING.gravity * STEP; b.y += b.vy * STEP
  const floor = floorAt(g, b.x, was, through)
  if (b.vy <= 0 && b.y <= floor && was >= floor - .3) { b.y = floor; b.vy = 0; b.ground = true } else b.ground = false
}
const heroBox = (h: Hero) => ({ half: .32, height: h.crouch ? .95 : 1.6 })
export const target = (g: Game) => g.hero.inVan ? { x: g.van.x, y: g.van.y, half: TUNING.van.half, height: TUNING.van.height } : { x: g.hero.x, y: g.hero.y, ...heroBox(g.hero) }

export function addShot(g: Game, s: Partial<Shot> & Pick<Shot, 'kind' | 'mine' | 'x' | 'y' | 'vx' | 'vy'>) { g.shots.push({ id: g.ids++, g: 0, life: 3, damage: 1, size: .2, pierce: false, hit: [], age: 0, ...s }) }
export function spawnFoe(g: Game, kind: EnemyKind, x: number, y = 0, ambush = false) {
  const f: Foe = { id: g.ids++, kind, x, y, vx: 0, vy: 0, face: x > g.hero.x ? -1 : 1, hp: easy(g) ? SOFT[kind] ?? FOE[kind].hp : FOE[kind].hp, ground: true, state: 'walk', act: 0, wait: .15 + random(g) * .35, age: random(g) * 6, hurt: 0, shield: kind === 'presidente' ? 9 : 0, stride: 0, ambush }
  g.foes.push(f); return f
}
/** Points are worth more the longer the row of dancers: one step each up to ×5, then one every two dancers up to ×8. */
export const conga = (g: Game) => Math.max(1, g.conga <= 5 ? g.conga : Math.min(8, 5 + Math.floor((g.conga - 5) / 2)))
/** A swallowed blow, a home run or a rescue keeps the row going. */
const keepConga = (g: Game) => { if (g.conga) g.congaTime = TUNING.conga }
/** How long somebody dances on the spot before leaving, and how many may do it at once: more would clutter the street. */
export const GROOVE = 1.1, LEAVE = .95
const GROOVERS = 3
/** Everybody complains in their own words, and never twice the same thing in a row. */
const SHOUTS: Partial<Record<EnemyKind, readonly string[]>> = {
  vecino: ['¡Que madrugo!', '¡Son las siete!', '¡Bájalo un poquito!', '¡Hay niños!'], escoba: ['¡Lo acabo de fregar!', '¡Fuera de mi portal!', '¡A la cama!'], senora: ['¡Te conozco!', '¡Se lo digo a tu madre!', '¡Mi colada!'],
  presidente: ['¡Consta en acta!', '¡Moción de silencio!', '¡Eso no estaba en el orden del día!'], revisor: ['¡Billete!', '¡Ese bafle paga!', '¡Bájese!'], tardon: ['¡Que llego tarde!', '¡Ficho a las ocho!'],
  obrero: ['¡Yo sí puedo hacer ruido!', '¡El casco!'], portero: ['¡Mi garaje!', '¿Usted es del bloque?', '¡Mi plaza!'], abogada: ['¡Burofax!', '¡Nos vemos en el juzgado!'], socorrista: ['¡Sin correr!', '¡La piscina abre a las doce!', '¡Dos horas de digestión!'],
  yogui: ['¡Mis chakras!', '¡Respira… y vete!'], paraguas: ['¡Vengo del quinto!', '¡Está prohibido subir!'], dron: ['GRABANDO'], megafono: ['¡El volumen!', '¡Llamo a la poli!'], robot: ['BIP. SUCIO.'], paloma: ['¿Cu?'],
}
const THANKS = ['¡Temazo!', '¿Quién pincha?', 'Cinco minutitos más', '¡Hoy no madrugo!', 'Pues no está tan alto', 'Retiro la denuncia'], THANKS_OWN: Partial<Record<EnemyKind, string>> = { presidente: '¡Voto a favor!', senora: '¡Súbelo, hijo!' }
const MUTE: ReadonlySet<EnemyKind> = new Set<EnemyKind>(['dron', 'megafono', 'robot', 'paloma'])
const pick = (g: Game, list: readonly string[]) => list[Math.floor(random(g) * list.length)]
const shout = (g: Game, kind: EnemyKind) => { const list = SHOUTS[kind] ?? THANKS, i = Math.floor(random(g) * list.length), line = list[i] === g.said ? list[(i + 1) % list.length] : list[i]; g.said = line; return line }
/** Nobody gets hurt: the beat gets into them and they leave the street spinning, so nothing on the ground looks like a foe. */
function dance(g: Game, f: Foe) {
  if (f.state === 'dance') return
  g.conga++; g.congaTime = TUNING.conga; g.lull = 0; g.heat = Math.min(8, g.heat + 1)
  const points = FOE[f.kind].points * conga(g); g.tally.top = Math.max(g.tally.top, conga(g))
  f.groove = f.ground && !FLIES.has(f.kind) && g.foes.filter(o => (o.groove ?? 0) > 0).length < GROOVERS ? GROOVE : 0
  f.state = 'dance'; f.act = 0; f.vx = (f.x < g.hero.x ? -1 : 1) * 6.5; f.vy = 14; f.ground = f.groove > 0; g.score += points; g.danced++
  // One in six says something on the way out, never over a boss.
  if (!g.boss && !MUTE.has(f.kind) && random(g) < .17) g.fx.push({ type: 'say', x: f.x, y: f.y + 2.3, line: THANKS_OWN[f.kind] ?? pick(g, THANKS) })
  g.fx.push({ type: 'dance', x: f.x, y: f.y + FOE[f.kind].height * .6, points, kind: f.kind })
  if (f.kind === 'dron' || f.kind === 'megafono' || f.kind === 'paloma' || f.kind === 'robot') { if (f.kind !== 'paloma') g.fx.push({ type: 'boom', x: f.x, y: f.y + .6, size: 1.3 }); g.foes.splice(g.foes.indexOf(f), 1) }
}
/** Playing «Con calma» keeps the first rules: nobody stops your shots and one wave ends before the next. */
export const easy = (g: Game) => g.most > TUNING.hearts
/** The inspector and the lifeguard cover themselves while they come at you: wait for the throw and bat it back, go round, or use something heavy. */
const GUARDS = new Set<EnemyKind>(['revisor', 'socorrista'])
export const guarding = (g: Game, f: Foe) => GUARDS.has(f.kind) && !easy(g) && !g.boss && (f.state === 'walk' && Math.abs(f.vx) > .1 || f.state === 'windup')
function hitFoe(g: Game, f: Foe, damage: number, fromX: number, heavy: boolean, x: number, y: number) {
  // The president's folder stops whatever comes from the front, unless it is heavy.
  if (f.kind === 'presidente' && f.shield > 0 && !heavy && Math.sign(fromX - f.x) === f.face) { f.shield -= damage; f.hurt = .1; g.fx.push({ type: 'spark', x, y, block: true }); if (f.shield <= 0) g.fx.push({ type: 'say', x: f.x, y: f.y + 2, line: '¡El acta!' }); return }
  if (!heavy && guarding(g, f) && Math.sign(fromX - f.x) === f.face) { f.hurt = .05; g.fx.push({ type: 'spark', x, y, block: true, guard: true }); return }
  f.hp -= damage; f.hurt = .12; g.fx.push({ type: 'spark', x, y }); if (f.hp <= 0) dance(g, f)
}
function breakCrate(g: Game, c: Crate, damage: number) {
  c.hp -= damage; c.hurt = .12
  if (c.hp > 0) return
  g.crates.splice(g.crates.indexOf(c), 1); g.score += 50; g.fx.push({ type: 'boom', x: c.x, y: c.y + .6, size: c.kind === 'contenedor' ? 1.5 : .9 })
  if (c.gift) g.pickups.push({ id: g.ids++, gift: loot(g, c.gift), x: c.x, y: c.y + .4, vy: 5, age: 0 })
}
function hitBoss(g: Game, damage: number, x: number, y: number) {
  const b = g.boss; if (!b || b.move === 'enter' || b.move === 'fuera') return
  const was = b.hp; b.hp -= stuck(b) ? damage * 2 : damage; b.hurt = .08; g.fx.push({ type: 'spark', x, y })
  // At two thirds and at one third a crate's worth of music falls between you and the machine.
  for (const [i, k] of [2 / 3, 1 / 3].entries()) if (b.hp > 0 && was > b.max * k && b.hp <= b.max * k) { const { from, to } = g.level.boss; g.pickups.push({ id: g.ids++, gift: loot(g, g.level.boss.gifts[i]), x: clamp(g.hero.x + 1.6, from + 1, to - 6), y: 6, vy: 0, age: 0 }) }
  if (b.hp <= 0) { b.hp = 0; b.move = 'fuera'; g.fx.push({ type: 'say', x: b.x - 1.4, y: b.y + 4, line: g.level.bossOut }); b.t = 0; g.score += 5000; g.shots = g.shots.filter(s => s.mine); for (const f of [...g.foes]) dance(g, f) }
}
/** After ramming, the machine is stalled for a moment: the time to hit it hard. */
export const stuck = (b: Boss) => b.move === 'carga' && b.t > 2 && b.t < 3.4 || b.move === 'taladro' && b.t > 1.6 && b.t < 3.1 || b.move === 'atasco' && b.t > .25 || b.move === 'enredo' && b.t > .5
export const BOSS_BOX = { half: 2.1, height: 3.4 }
function explode(g: Game, x: number, y: number, radius: number, damage: number) {
  g.fx.push({ type: 'boom', x, y, size: radius })
  for (const f of [...g.foes]) if (f.state !== 'dance' && Math.hypot(f.x - x, f.y + FOE[f.kind].height / 2 - y) < radius + FOE[f.kind].half) hitFoe(g, f, damage, x, true, f.x, f.y + 1)
  for (const c of [...g.crates]) if (Math.hypot(c.x - x, c.y + .5 - y) < radius + .5) breakCrate(g, c, damage * 2)
  if (g.boss && Math.abs(g.boss.x - x) < BOSS_BOX.half + radius && y < bossBody(g, g.boss).y1 + radius && y > bossBody(g, g.boss).y0 - radius) hitBoss(g, damage, x, y)
}
export function hurt(g: Game, by = g.boss ? 'jefe' : '') {
  const h = g.hero, v = g.van
  if (h.safe > 0 || g.phase !== 'play' || g.boss?.move === 'fuera') return
  if (h.inVan) {
    v.hp--; v.hurt = .15; h.safe = .55; g.fx.push({ type: 'vanhurt', x: v.x, y: v.y + 1 })
    if (v.hp <= 0) { leaveVan(g); v.gone = true; g.tally.vanLost = true; h.safe = 2; explode(g, v.x, 1, 3, 6); g.fx.push({ type: 'vanlost', x: v.x, y: 1 }) }
    return
  }
  if (g.boss) g.tally.bossHits++
  h.load = Math.max(0, h.load - 1); g.conga = 0; g.heat = Math.max(0, g.heat - 3)
  // It pushes you back, but never into a hole.
  if (!g.level.holes.some(([a, b]) => h.x > a - 3 && h.x < b + 3)) h.vx = -h.face * 9
  g.blame = by; h.hearts--; h.safe = TUNING.safe; h.hurt = .35; h.vy = 5; h.ground = false; g.fx.push({ type: 'hurt', x: h.x, y: h.y + 1 })
  if (h.hearts <= 0) { g.phase = 'dead'; g.since = 0; g.fx.push({ type: 'dead', x: h.x, y: h.y }) }
}
function leaveVan(g: Game) { const h = g.hero, v = g.van; h.inVan = false; h.x = v.x; h.y = v.y + TUNING.van.height; h.vy = 9; h.ground = false; v.vx = 0; v.rejoin = .8; g.fx.push({ type: 'vanout', x: h.x, y: h.y }) }

/** Back on your feet at the last checkpoint, for half the points; `whole` keeps them, when what is spent is one of the rounds of the night. */
export function carryOn(g: Game, whole = false) {
  if (g.phase !== 'dead') return
  const x = g.level.checkpoints[g.checkpoint], balls = Math.max(g.hero.balls, 4)
  g.hero = { ...newHero(x, g.most), balls, safe: 2.5, ...(g.only && { weapon: g.only }) }; if (!whole) g.score = Math.floor(g.score / 2 / 10) * 10; g.continues++; g.phase = 'play'; g.since = 0
  g.shots = []; g.foes = g.foes.filter(f => f.state === 'dance')
  // An ambush that was not finished has to be faced again, even if its checkpoint is inside.
  if (g.ambush) g.ambushed[g.ambush.index] = false
  g.ambush = null; g.cam = x + 3; g.back = Math.max(0, x - 4)
  // Whatever stood past the checkpoint comes back; a boss keeps two thirds of the damage taken.
  g.level.spawns.forEach((s, i) => { if (s.x > x) g.spawned[i] = false }); g.level.ambushes.forEach((a, i) => { if (a.x > x) g.ambushed[i] = false })
  if (g.boss) { const hp = Math.min(g.boss.max, g.boss.hp + (g.boss.max - g.boss.hp) / 3); g.boss = null; g.bossHp = hp }
  // So do the crates with something inside: nobody faces an ambush twice with empty hands.
  for (const c of g.level.crates) if (c.gift && c.x > x && !g.crates.some(o => o.x === c.x && o.y === c.y)) g.crates.push({ ...c, id: g.ids++, hp: CRATE_HP[c.kind], hurt: 0 })
  g.conga = 0; g.heat = 0; g.reinforced = false; g.sweeps = []; g.sweepWait = 2
  if (g.level.van < 0 || x >= g.level.vanEnd) g.van.gone = true
  else if (!g.van.gone || x < g.level.van) g.van = x > g.level.van + 1 && !g.van.gone ? { ...g.van, x: x + 1, y: 0, vx: 0, vy: 0 } : newVan(g.level.van)
  g.fx.push({ type: 'respawn', x, y: 0 })
}

/** With the only weapon of the day there is no use for another one. */
const loot = (g: Game, what: Gift): Gift => !g.only || what === 'corazon' || what === 'bolas' ? what : g.hero.hearts < g.most ? 'corazon' : 'bolas'
function gift(g: Game, what: Gift, x: number, y: number) {
  const h = g.hero; g.score += 100; g.fx.push({ type: 'pickup', gift: what, x, y })
  if (what === 'corazon') h.hearts = Math.min(g.most, h.hearts + 1)
  else if (what === 'bolas') h.balls = Math.min(30, h.balls + 6)
  else if (g.only) return
  // What you were carrying is kept, whole, for when the new one runs out.
  else { if (h.weapon !== what && h.weapon !== 'plato') h.spare = { weapon: h.weapon, ammo: h.ammo }; if (h.spare?.weapon === what) h.spare = null; h.ammo = h.weapon === what ? Math.min(h.ammo + WEAPONS[what].ammo, WEAPONS[what].ammo * 2) : WEAPONS[what].ammo; h.weapon = what }
}

function moveHero(g: Game, input: Input) {
  const h = g.hero
  h.crouch = input.down && h.ground; if (input.x && !h.crouch) h.face = input.x > 0 ? 1 : -1; else if (input.x) h.face = input.x > 0 ? 1 : -1
  h.aim = input.up ? (Math.abs(input.x) > .3 ? Math.PI / 4 : Math.PI / 2) : input.down && !h.ground ? -Math.PI / 2 : 0
  const goal = h.crouch ? 0 : clamp(input.x, -1, 1) * TUNING.run * (wading(g) ? .8 : 1); h.vx += (goal - h.vx) * (h.ground ? slippery(g, h) ? .045 : .35 : .2)
  if (h.ground) h.coyote = .1; else h.coyote -= STEP
  h.drop -= STEP
  h.buffer = input.jumpPressed ? .12 : h.buffer - STEP; h.bang -= STEP
  if (h.buffer > 0) {
    if (h.crouch && h.y > .1 && input.jumpPressed) { h.drop = .22; h.ground = false; h.crouch = false; h.buffer = 0 }
    else if (h.coyote > 0) { h.vy = TUNING.jump; h.coyote = 0; h.buffer = 0; h.ground = false; h.crouch = false; g.fx.push({ type: 'jump', x: h.x, y: h.y }) }
  }
  if (h.vy <= 0) h.sprung = false
  if (!input.jump && !h.sprung && h.vy > 5 && h.vy <= TUNING.jump) h.vy = 5
  const blow = gust(g); if (blow && !h.crouch) h.x += blow * STEP
  h.x += h.vx * STEP; h.stride += Math.abs(h.vx) * STEP
  const was = h.ground, speed = h.vy; fall(g, h, h.drop > 0)
  if (h.ground && !was && speed < -2 && g.level.platforms.some(p => p.spring && h.y === p.y && h.x > p.x - .15 && h.x < p.x + p.w + .15)) { h.vy = 17.6; h.sprung = true; h.ground = false; h.coyote = 0; h.drop = 0; g.fx.push({ type: 'spring', x: h.x, y: h.y }) }
  if (h.ground && !was && h.coyote < -.12) g.fx.push({ type: 'land', x: h.x, y: h.y })
  // Rubbish containers are walls you can climb on.
  for (const c of g.crates) if (near(h.x, c.x, .85) && h.y < c.y + 1.1 && h.y > c.y - 1) { if (h.vy <= 0 && h.y > c.y + .75) { h.y = c.y + 1.1; h.vy = 0; h.ground = true } else h.x = c.x + Math.sign(h.x - c.x || -1) * .85 }
  if (h.y < -3) { h.x = (g.level.holes.find(([a, b]) => h.x > a - 1 && h.x < b + 1)?.[0] ?? h.x) - 1.8; h.y = 0; h.safe = 0; hurt(g, 'hoyo'); h.vx = 0; h.vy = 0 }
  const v = g.van
  v.rejoin -= STEP
  if (!v.gone && v.rejoin <= 0 && h.vy < 0 && near(h.x, v.x, 1.4) && h.y < v.y + 2.3 && h.y > v.y + .3) { h.inVan = true; g.tally.rode = true; v.face = 1; g.fx.push({ type: 'vanin', x: v.x, y: v.y + 1.5 }); return }
  // What is left over from the last step is kept: that is how a burst stays on the beat.
  h.wait = Math.max(-STEP, h.wait) - STEP; h.ballWait -= STEP
  h.homer -= STEP
  // A fresh press waits a moment for what is about to arrive, so swinging a bit early still counts.
  // Hammering the button is shooting: only a press after a breath counts as a swing.
  h.quiet += STEP; if (input.firePressed || input.fire && !h.held) { if (h.quiet >= .3 || easy(g)) h.eager = .12; h.quiet = 0 } else h.eager -= STEP
  if (input.swap && h.spare) { const now = { weapon: h.weapon, ammo: h.ammo }; h.weapon = h.spare.weapon; h.ammo = h.spare.ammo; h.spare = now; g.fx.push({ type: 'swap', x: h.x, y: h.y + 1.9 }) }
  if (h.eager > 0 && bat(g)) { h.wait = .26; h.eager = 0 }
  else if ((input.fire || input.firePressed) && h.wait <= 0) fire(g)
  h.held = input.fire
  if (h.melee > 0) sendBack(g)
  if (input.ball && h.ballWait <= 0 && h.load >= TUNING.load) drop(g)
  else if (input.ball && h.ballWait <= 0) {
    if (h.balls > 0) { h.balls--; h.ballWait = .35; h.throwing = .25; addShot(g, { kind: 'bola', mine: true, x: h.x + h.face * .4, y: h.y + 1.5, vx: h.face * 7.5 + h.vx * .4, vy: 7.5, g: 22, life: 1.5, damage: 6, size: .24 }); g.fx.push({ type: 'ball', x: h.x, y: h.y + 1.3 }) } else { h.ballWait = .3; g.fx.push({ type: 'empty', x: h.x, y: h.y + 1.8 }) }
  }
}
/** The loudspeaker gives back everything it swallowed: whoever is near dances, and nothing is left flying. */
function drop(g: Game) {
  const h = g.hero, x = h.x, y = h.y + 1.2; h.load = 0; h.bang = .55; h.ballWait = .6; h.safe = Math.max(h.safe, .8); g.heat = 8; g.tally.drops++
  g.fx.push({ type: 'drop', x, y }); g.shots = g.shots.filter(s => s.mine || Math.abs(s.x - x) > g.view)
  for (const f of [...g.foes]) if (f.state !== 'dance' && Math.abs(f.x - x) < TUNING.drop && Math.abs(f.y - h.y) < 5) hitFoe(g, f, 9, x, true, f.x, f.y + 1)
  for (const c of [...g.crates]) if (Math.hypot(c.x - x, c.y - h.y) < TUNING.drop) breakCrate(g, c, 9)
  if (g.boss && Math.abs(g.boss.x - x) < TUNING.drop + BOSS_BOX.half) hitBoss(g, 30, g.boss.x - BOSS_BOX.half, 1.6)
}
function absorb(g: Game, x: number, y: number) { const h = g.hero; if (h.load < TUNING.load) { g.score += 50; h.load = Math.min(TUNING.load, h.load + 2) } keepConga(g); g.fx.push({ type: 'absorb', x, y, load: h.load }) }
/** What the bat can meet right now: in front, close and coming. */
const pitch = (g: Game) => { const h = g.hero; return g.shots.find(s => !s.mine && s.life > 0 && BATTED.has(s.kind) && (s.x - h.x) * h.face > -.2 && (s.x - h.x) * h.face < TUNING.bat && s.y > h.y - .2 && s.y < h.y + 2.3) }
/** Something the bat could meet is on its way, this far in front at most. */
export const incoming = (g: Game, reach: number) => { const h = g.hero; return !h.inVan && g.shots.some(s => !s.mine && s.life > 0 && BATTED.has(s.kind) && (s.x - h.x) * h.face > 0 && (s.x - h.x) * h.face < reach && s.vx * h.face < 0 && s.y > h.y - .2 && s.y < h.y + 3.2) }
/** A fresh press with something about to hit you is a swing, not a shot. */
function bat(g: Game) { const h = g.hero; if (h.melee > .05 || !pitch(g)) return false; h.melee = .25; g.fx.push({ type: 'swing', x: h.x + h.face, y: h.y + 1.1 }); return true }
/** HOME RUN: what they threw goes back where it came from, twice as fast. */
function sendBack(g: Game) {
  const h = g.hero, s = pitch(g); if (!s) return
  const foe = g.foes.filter(f => f.state !== 'dance' && (f.x - h.x) * h.face > 1).sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x))[0], b = g.boss && bossBody(g, g.boss)
  const to = foe ? { x: foe.x, y: foe.y + FOE[foe.kind].height * .55 } : g.boss && b && (g.boss.x - h.x) * h.face > 0 ? { x: g.boss.x, y: (b.y0 + b.y1) / 2 } : { x: h.x + h.face * 9, y: h.y + 2.4 }, a = Math.atan2(to.y - s.y, to.x - s.x)
  s.was = s.kind; s.kind = 'bateada'; s.mine = true; s.vx = Math.cos(a) * TUNING.homer; s.vy = Math.sin(a) * TUNING.homer; s.g = 0; s.ax = 0; s.age = 0; s.life = .9; s.damage = 5; s.size = .3; s.pierce = true; s.hit = []
  g.tally.homers++; keepConga(g); h.homer = .5; h.safe = Math.max(h.safe, .12); g.score += 150; g.fx.push({ type: 'homer', x: s.x, y: s.y })
}
function fire(g: Game) {
  const h = g.hero, w = WEAPONS[h.weapon]
  h.recoil = 1
  // Close enough to touch: the bat, worth more.
  const close = g.foes.find(f => f.state !== 'dance' && f.kind !== 'dron' && f.kind !== 'megafono' && f.kind !== 'paloma' && near(f.y, h.y, 1) && (f.x - h.x) * h.face > -.3 && (f.x - h.x) * h.face < TUNING.melee)
  if (close && Math.abs(h.aim) < .1) { h.wait = .28; h.melee = .25; close.shield = 0; g.score += 100; hitFoe(g, close, 5, h.x, true, close.x, close.y + 1.1); g.fx.push({ type: 'melee', x: close.x, y: close.y + 1.1 }); return }
  // A machine that is stalled can be beaten like a drum.
  const b = g.boss; if (b && stuck(b) && Math.abs(h.aim) < .1 && (b.x - h.x) * h.face > 0 && Math.abs(b.x - h.x) < BOSS_BOX.half + TUNING.melee && bossBody(g, b).y0 < h.y + 1.6 && bossBody(g, b).y1 > h.y) { h.wait = .28; h.melee = .25; hitBoss(g, 5, h.x + h.face, h.y + 1.1); g.fx.push({ type: 'melee', x: h.x + h.face, y: h.y + 1.1 }); return }
  h.wait = Math.max(-STEP, Math.min(0, h.wait)) + w.every
  const pieces = w.pieces ?? 1; let angle = h.aim, x = h.x, y = h.y, cx = 0, sy = 0
  for (let i = 0; i < pieces; i++) {
    angle = h.aim + (pieces > 1 ? (i / (pieces - 1) - .5) * 2 * w.spread : w.spread ? (random(g) - .5) * 2 * w.spread : 0); cx = Math.cos(angle) * h.face; sy = Math.sin(angle); x = h.x + cx * .85; y = h.y + (h.crouch ? .62 : 1.2) + sy * .85
    const k = pieces > 1 ? .82 + random(g) * .3 : 1; addShot(g, { kind: h.weapon, mine: true, x, y, vx: cx * w.speed * k, vy: sy * w.speed * k, life: w.life, damage: w.damage, size: w.size, pierce: w.pierce })
  }
  g.fx.push({ type: 'shot', weapon: h.weapon, x, y, angle: Math.atan2(Math.sin(h.aim), Math.cos(h.aim) * h.face) })
  h.ammo--; if (h.ammo <= 0) { h.weapon = h.spare?.weapon ?? 'plato'; h.ammo = h.spare?.ammo ?? Infinity; h.spare = null; g.fx.push({ type: 'empty', x: h.x, y: h.y + 1.9 }) }
}
function moveVan(g: Game, input: Input) {
  const h = g.hero, v = g.van, T = TUNING.van
  v.vx += (clamp(input.x, -1, 1) * T.run - v.vx) * .12; v.x = Math.max(g.level.van - 3.5, v.x + v.vx * STEP)
  if (v.x > g.level.vanEnd - 1.6) { leaveVan(g); v.gone = true; h.safe = 1.2; explode(g, v.x + 1, 1, 3, 6); g.fx.push({ type: 'vanlost', x: v.x, y: 1 }); return }
  if (input.x) h.face = input.x > 0 ? 1 : -1
  v.aim = input.up ? (Math.abs(input.x) > .3 ? Math.PI / 4 : Math.PI / 2) : 0
  if (input.jumpPressed) { if (input.down) { leaveVan(g); return } if (v.ground) { v.vy = T.jump; v.ground = false; g.fx.push({ type: 'jump', x: v.x, y: v.y }) } }
  v.vy -= TUNING.gravity * STEP; v.y += v.vy * STEP; if (v.y <= 0) { v.y = 0; v.vy = 0; v.ground = true }
  h.x = v.x; h.y = v.y; h.vx = v.vx; h.ground = v.ground; h.crouch = false; h.stride += Math.abs(v.vx) * STEP
  // What is left over from the last step is kept: that is how a burst stays on the beat.
  h.wait = Math.max(-STEP, h.wait) - STEP; h.ballWait -= STEP
  if (input.fire && h.wait <= 0) {
    h.wait = T.every; v.recoil = 1; const cx = Math.cos(v.aim) * h.face, sy = Math.sin(v.aim), x = v.x + cx * 1.5, y = v.y + 2.45 + sy * 1.2
    // Level shots dip towards the people on the pavement, and more for whoever is right in front.
    const close = v.aim ? 9 : Math.min(9, ...g.foes.filter(f => f.state !== 'dance' && f.y < 1 && (f.x - v.x) * h.face > 1).map(f => Math.abs(f.x - v.x))), dip = v.aim ? 0 : close < 4.8 ? Math.atan2(1.7, Math.max(.35, close - 1.5)) : .14
    addShot(g, { kind: 'bajo', mine: true, x, y, vx: cx * 17 * Math.cos(dip), vy: sy * 17 - 17 * Math.sin(dip), life: .95, damage: T.damage, size: .32 }); g.fx.push({ type: 'shot', weapon: 'bajo', x, y, angle: Math.atan2(sy, cx) })
  }
  if (input.ball && h.ballWait <= 0 && h.balls > 0) { h.balls--; h.ballWait = .35; addShot(g, { kind: 'bola', mine: true, x: v.x, y: v.y + 2.6, vx: h.face * 8.5 + v.vx * .4, vy: 6.5, g: 22, life: 1.7, damage: 6, size: .24 }); g.fx.push({ type: 'ball', x: v.x, y: v.y + 2.6 }) }
  for (const f of [...g.foes]) if (f.state !== 'dance' && near(f.x, v.x, T.half + .2) && f.y < v.y + 1.4 && Math.abs(v.vx) > 2.5) hitFoe(g, f, 5, v.x, true, f.x, f.y + .8)
  for (const c of [...g.crates]) if (near(c.x, v.x, T.half + .5) && v.y < c.y + 1) breakCrate(g, c, 99)
}

/** Whoever comes down from the sky starts above the picture, not beyond its edge. */
const sky = (e: { kind: EnemyKind }) => e.kind === 'paraguas'
/** Space between neighbours. */
const ROOM = 1.5, FLIES: ReadonlySet<EnemyKind> = new Set<EnemyKind>(['dron', 'paloma', 'yogui'])
function moveFoe(g: Game, f: Foe) {
  const t = target(g), dx = t.x - f.x, far = Math.abs(dx), side = dx > 0 ? 1 : -1
  f.age += STEP; f.hurt -= STEP; f.wait -= STEP; f.act -= STEP
  if (f.state === 'dance') { if (f.groove && (f.groove -= STEP) > 0) { f.act = 0; return } f.groove = 0; f.ground = false; f.act += 2 * STEP; { const k = Math.min(1, .2 + f.act * 4) * STEP; f.x += f.vx * k; f.y += f.vy * k } return }
  if (g.phase !== 'play') { f.state = 'walk'; f.vx = 0; if (!FLIES.has(f.kind)) fall(g, f); return }
  if (f.kind === 'dron') {
    f.face = side; const goal = t.x + Math.sin(f.age * .9) * 3.4; if (f.state !== 'windup') f.vx += clamp(goal - f.x, -3, 3) * STEP * 3; else f.vx *= .9; f.vx *= .985; f.x += f.vx * STEP; f.y += (Math.max(4.5, t.y + 2) + Math.sin(f.age * 2.3) * .35 - f.y) * .05
    if (f.state !== 'windup' && f.wait <= 0 && far < 2.4) { f.state = 'windup'; f.act = .43; g.fx.push({ type: 'windup', kind: f.kind, x: f.x, y: f.y + .8 }) }
    else if (f.state === 'windup' && f.act <= 0) { f.state = 'walk'; f.wait = 1.9; addShot(g, { kind: 'multa', mine: false, x: f.x, y: f.y - .2, vx: f.vx * .2, vy: -1, g: 5, size: .26 }); g.fx.push({ type: 'throw', kind: 'multa', x: f.x, y: f.y }) }
    return
  }
  // A pigeon circles overhead, then swoops through where you stood and climbs back.
  if (f.kind === 'paloma') {
    if (f.state === 'lunge') {
      const k = 1 - f.act / 1.15; f.x += f.vx * STEP; f.y = 4.4 - Math.sin(Math.min(1, Math.max(0, k)) * Math.PI) * (4.4 - Math.max(.75, f.shield)); if (near(f.x, t.x, .3 + t.half) && f.y < t.y + t.height && f.y + .4 > t.y) hurt(g, f.kind)
      if (f.act <= 0) { f.state = 'walk'; f.wait = 1.4 + random(g); f.shield = 0 }
    } else if (f.state === 'windup') { f.vx *= .85; f.y += (4.75 - f.y) * .12; if (f.act <= 0) { f.state = 'lunge'; f.act = 1.15; f.vx = clamp(dx * 2 / 1.15, -8.5, 8.5); f.shield = t.y + .8 } }
    else { f.face = side; f.vx += clamp(clamp(t.x + (f.id % 2 ? 3 : -3), g.cam - g.view / 2 + 1, g.cam + g.view / 2 - 1) - f.x, -3, 3) * STEP * 4; f.vx *= .97; f.x += f.vx * STEP; f.y += (4.4 + Math.sin(f.age * 3) * .25 - f.y) * .06; if (f.wait <= 0 && far < 5 && near(f.x, g.cam, g.view / 2 - .4)) { f.state = 'windup'; f.act = .42; g.fx.push({ type: 'windup', kind: f.kind, x: f.x, y: f.y + .7 }) } }
    return
  }
  // Late for work: runs straight through whatever is in the way, jumps the gaps and comes back for another try.
  if (f.kind === 'tardon') {
    if (f.state === 'windup') { f.vx = 0; if (f.act <= 0) f.state = 'walk' }
    else {
      const out = (f.x - g.cam) * f.face > g.view / 2 + .8 || g.ambush && (f.x - (f.face > 0 ? g.level.ambushes[g.ambush.index].to : g.level.ambushes[g.ambush.index].from)) * f.face > .4
      if (out) { f.face = side; f.state = 'windup'; f.act = .55; f.vx = 0; g.fx.push({ type: 'windup', kind: f.kind, x: clamp(f.x, g.cam - g.view / 2 + .6, g.cam + g.view / 2 - .6), y: f.y + 1.9 }) }
      else { f.vx = f.face * 6.6; if (f.ground && (hole(g, f.x + f.face * .7) || g.crates.some(c => near(c.x, f.x + f.face * .9, .8) && f.y < c.y + .9))) { f.vy = 11.5; f.ground = false } }
      if (near(t.x, f.x, .35 + t.half) && near(f.y, t.y, 1.2)) hurt(g, f.kind)
    }
    f.x += f.vx * STEP; f.stride += Math.abs(f.vx) * STEP; fall(g, f); return
  }
  if (f.kind === 'megafono') {
    f.face = side
    if (f.state === 'windup' && f.act <= 0) { f.state = 'walk'; f.wait = 1.8; const low = random(g) < .5; addShot(g, { kind: 'chist', mine: false, x: f.x + side, y: f.y + (low ? .55 : 1.4), vx: side * 6, vy: 0, size: .34, life: 3 }); g.fx.push({ type: 'throw', kind: 'chist', x: f.x + side, y: f.y + 1.4 }) }
    else if (f.state !== 'windup' && f.wait <= 0 && far < 11 && near(f.x, g.cam, g.view / 2 - .5)) { f.state = 'windup'; f.act = .55; g.fx.push({ type: 'windup', kind: f.kind, x: f.x, y: f.y + 2.1 }) }
    return
  }
  // Meditates in the air and lets go of an OM in five directions.
  if (f.kind === 'yogui') {
    f.face = side; if (f.state !== 'windup') { f.vx += clamp(clamp(t.x - side * 3.6, g.cam - g.view / 2 + 1, g.cam + g.view / 2 - 1) - f.x, -2, 2) * STEP * 2.4; f.vx *= .97 } else f.vx *= .88
    f.x += f.vx * STEP; f.y += (t.y + 2.1 + Math.sin(f.age * 1.7) * .7 - f.y) * .022
    if (f.state === 'windup' && f.act <= 0) { f.state = 'walk'; f.wait = 2.1; for (let i = 0; i < 5; i++) { const a = Math.PI * (1.02 + i * .24); addShot(g, { kind: 'om', mine: false, x: f.x + Math.cos(a) * .6, y: f.y + .7 + Math.sin(a) * .6, vx: Math.cos(a) * 4.4, vy: Math.sin(a) * 4.4, size: .22, life: 2.4 }) } g.fx.push({ type: 'throw', kind: 'om', x: f.x, y: f.y + .8 }) }
    else if (f.state !== 'windup' && f.wait <= 0 && far < 6.5 && near(f.x, g.cam, g.view / 2 - .4)) { f.state = 'windup'; f.act = .6; g.fx.push({ type: 'windup', kind: f.kind, x: f.x, y: f.y + 1.5 }) }
    return
  }
  // The robot hoover is lower than any level shot: crouch, or meet it with the bat.
  if (f.kind === 'robot') {
    if (f.state === 'lunge') { f.vx = f.face * 9.4; if (hole(g, f.x + f.face * .6)) f.vx = 0; if (near(t.x, f.x, .4 + t.half) && near(f.y, t.y, .5)) hurt(g, f.kind); if (f.act <= 0) { f.state = 'recover'; f.act = .8 } }
    else if (f.state === 'windup') { f.vx = 0; if (f.act <= 0) { f.state = 'lunge'; f.act = .62 } }
    else if (f.state === 'recover') { f.vx = 0; if (f.act <= 0) { f.state = 'walk'; f.wait = .5 } }
    else { f.face = side; f.vx = hole(g, f.x + side * .7) || far < 2 ? 0 : side * 2.6; if (f.wait <= 0 && far < 4.4 && near(f.y, t.y, 1.4) && near(f.x, g.cam, g.view / 2 - .3)) { f.state = 'windup'; f.act = .5; g.fx.push({ type: 'windup', kind: f.kind, x: f.x, y: f.y + .7 }) } }
    f.x += f.vx * STEP; fall(g, f); return
  }
  // Comes down slowly under an umbrella and lands where you were heading.
  if (f.kind === 'paraguas' && !f.ground) { f.face = side; f.vx = clamp(dx, -1, 1) * 1.7; f.x += f.vx * STEP; f.vy = Math.max(f.vy, -2.4); fall(g, f); f.wait = Math.max(f.wait, .35); return }
  // A broom charge goes straight on: step back or jump and its owner is left with their back to you.
  if (f.state === 'lunge') {
    f.vx = f.act > 0 ? f.face * 8.5 : 0; if (hole(g, f.x + f.face * .5)) f.vx = 0
    if (near(t.x, f.x, .75 + (g.hero.inVan ? 1.2 : 0)) && near(f.y, t.y, 1.2)) hurt(g, f.kind)
    if (f.act <= 0) { f.state = 'recover'; f.act = .75; f.wait = .5 } f.x += f.vx * STEP; f.stride += Math.abs(f.vx) * STEP; fall(g, f); return
  }
  const edge = (x: number) => hole(g, x) || (f.y > .1 && floorAt(g, x, f.y) < f.y - .1)
  if (f.state === 'windup' || f.state === 'recover') {
    f.vx = 0
    if (f.act <= 0 && f.state === 'windup') {
      f.state = 'recover'; f.act = GUARDS.has(f.kind) ? 1.05 : .4
      if (f.kind === 'escoba' || f.kind === 'paraguas') { f.state = 'lunge'; f.act = f.kind === 'escoba' && !easy(g) ? .5 : .36 }
      // A bunch of keys on a chain: it goes out at head height and comes back. Duck twice, or bat it once.
      else if (f.kind === 'portero') { f.wait = 2.3; addShot(g, { kind: 'llaves', mine: false, x: f.x + f.face * .5, y: f.y + 1.25, vx: f.face * 9.6, vy: 0, ax: -f.face * 8, size: .26, life: 2.5 }); g.fx.push({ type: 'throw', kind: 'llaves', x: f.x, y: f.y + 1.3 }) }
      // Registered post: a paper plane that turns after you until you shoot it, bat it or swallow it.
      else if (f.kind === 'abogada') { f.wait = 2.2; addShot(g, { kind: 'burofax', mine: false, x: f.x + f.face * .5, y: f.y + 1.5, vx: f.face * 4.6, vy: 1.6, size: .24, life: 3.4 }); g.fx.push({ type: 'throw', kind: 'burofax', x: f.x, y: f.y + 1.5 }) }
      else if (f.kind === 'socorrista') { f.wait = 1.9; addShot(g, { kind: 'flotador', mine: false, x: f.x + f.face * .6, y: f.y + .9, vx: f.face * 6.4, vy: 0, g: 16, size: .34, life: 2.6 }); g.fx.push({ type: 'throw', kind: 'flotador', x: f.x, y: f.y + .9 }) }
      else if (f.kind === 'presidente') { f.wait = 1.3; f.x += f.face * .25; if ((t.x - f.x) * f.face > -.4 && far < 1.35 + (g.hero.inVan ? 1.2 : 0) && near(f.y, t.y, 1.2)) hurt(g, f.kind) }
      // The drill shakes the floor both ways: only a jump, or being higher up, saves you.
      else if (f.kind === 'obrero') { f.wait = 1.9; for (const d of [-1, 1]) addShot(g, { kind: 'temblor', mine: false, x: f.x + d * .7, y: f.y + .22, vx: d * 6.2, vy: 0, size: .3, life: 1.5 }); g.fx.push({ type: 'quake', x: f.x, y: f.y }) }
      // Three tickets in a fan: duck, or turn round and let the loudspeaker eat them.
      else if (f.kind === 'revisor') { f.wait = 1.7 + random(g); for (const a of [-.16, .06, .28]) addShot(g, { kind: 'billete', mine: false, x: f.x + f.face * .5, y: f.y + 1.3, vx: f.face * Math.cos(a) * 6.8, vy: Math.sin(a) * 6.8, size: .2, life: 2.2 }); g.fx.push({ type: 'throw', kind: 'billete', x: f.x, y: f.y + 1.3 }) }
      else {
        // Lobbed so it lands where you stood when the arm went back.
        const pot = f.kind === 'senora', y0 = f.y + 1.4, flight = pot ? .75 : .8 + far * .02, G = 14, aim = clamp(dx, -8.5, 8.5) + (random(g) - .5) * 1.2
        addShot(g, { kind: pot ? 'maceta' : 'zapatilla', mine: false, x: f.x + f.face * .3, y: y0, vx: aim / flight, vy: (t.y + .7 - y0) / flight + G * flight / 2, g: G, size: .24 }); g.fx.push({ type: 'throw', kind: pot ? 'maceta' : 'zapatilla', x: f.x, y: y0 }); f.wait = 1.5 + random(g) * 1.3
      }
    } else if (f.act <= 0) f.state = 'walk'
  } else if (f.state === 'scared') { f.face = -side as 1 | -1; f.vx = -side * 4.4; if (edge(f.x + f.vx * .1)) f.vx = 0; if (f.act <= 0) { f.state = 'walk'; f.face = side } }
  else {
    f.face = side; const reach = f.kind === 'escoba' && easy(g) ? 2.9 : REACH[f.kind] ?? 1.05 + (g.hero.inVan ? 1.3 : 0), pace = PACE[f.kind] ?? 2.3
    // Nobody waits off screen, where they could neither attack nor be hit.
    const seen = near(f.x, g.cam, g.view / 2 - .3); f.vx = far > reach || (!seen && f.kind !== 'senora') ? side * pace : 0; if (edge(f.x + side * .5)) f.vx = 0
    const shown = seen && g.foes.filter(o => o.state === 'windup' || o.state === 'lunge').length < g.level.attackers
    if (f.wait <= 0 && far <= reach + .3 && shown && (f.kind !== 'senora' || far < 9)) { f.state = 'windup'; f.act = windup(f.kind); g.fx.push({ type: 'windup', kind: f.kind, x: f.x, y: f.y + 1.9 }); if (random(g) < .22) g.fx.push({ type: 'say', x: f.x, y: f.y + 1.9, line: shout(g, f.kind) }) }
    // Classic: some of them panic when you get in their face.
    else if (f.kind === 'vecino' && far < 2 && random(g) < .012) { f.state = 'scared'; f.act = 1.1; g.fx.push({ type: 'say', x: f.x, y: f.y + 1.9, line: '¡Ay, ay, ay!' }) }
  }
  // Elbow room: whoever is behind waits instead of piling up on the one in front.
  const ahead = f.vx ? g.foes.some(o => o !== f && o.state !== 'dance' && !FLIES.has(o.kind) && o.kind !== 'tardon' && near(o.y, f.y, 1) && (o.x - f.x) * f.vx > 0 && near(o.x, f.x, ROOM)) : false
  if (ahead && f.state === 'walk') f.vx = 0
  f.x += f.vx * STEP; f.stride += Math.abs(f.vx) * STEP; fall(g, f)
}
const TELL: Partial<Record<BossMove, Tell>> = { basura: 'arriba', derrumbe: 'arriba', sellos: 'arriba', botes: 'arriba', pasada: 'agacha', escaner: 'salta', corriente: 'salta', taladro: 'salta', rafaga: 'agacha' }
export const announce = (g: Game, b: Boss) => { g.fx.push({ type: 'warning', x: b.x, y: 3, tell: b.move === 'agua' ? b.roof || !b.low ? 'agacha' : 'salta' : TELL[b.move] ?? 'arriba' }) }
/** The jet covers from the machine to the left end of the arena. Low and roof sweeps are short enough for one jump. */
export const jet = (b: Boss) => b.move === 'agua' && b.t > .95 && b.t < (b.low ? 1.4 : b.roof ? 1.6 : 2.3) ? b.roof ? { y0: 2.6, y1: 3.6 } : { y0: b.low ? 0 : 1.15, y1: b.low ? .75 : 2.05 } : null
/** What the digger's drill covers while it is out, and when the floor or the walkways are live. */
export const drill = (b: Boss) => b.move === 'taladro' && b.t > 1 && b.t < 3.1 ? Math.min(1, (b.t - 1) / .28) * (b.t > 2.7 ? Math.max(0, (3.1 - b.t) / .4) : 1) : 0
export const live = (b: Boss) => b.move === 'corriente' && b.t > 1 && b.t < 1.55
/** Mission 2: it does not run at you, it takes the ground away: drill (climb), current (jump), rubble (keep moving) and the loudspeaker voice (duck, jump, or turn your back). */
function moveDigger(g: Game, b: Boss, next: (m: BossMove) => void) {
  const { from, to } = g.level.boss, h = g.hero, rest = to - 3, left = b.hp / b.max, angry = left < .66, last = left < .33, again = angry && !b.warned
  b.x += (rest + (b.move === 'idle' ? Math.sin(g.time * 3) * .08 : 0) - b.x) * .06
  if (b.move === 'idle') { if (b.t > (angry ? .6 : 1)) { const order: BossMove[] = last && !g.reinforced ? ['refuerzos'] : last ? ['taladro', 'corriente', 'derrumbe', 'anuncio'] : ['derrumbe', 'anuncio', 'corriente', 'taladro']; b.roof = h.y > 1.8; next(order[b.turn++ % order.length]); announce(g, b) } }
  else if (b.move === 'taladro') { const d = drill(b); if (d > 0 && b.t < 1.7 && h.y < 1.7 && h.x > b.x - BOSS_BOX.half - d * (b.x - BOSS_BOX.half - from)) hurt(g); if (b.t >= 1.28 && b.t - STEP < 1.28) g.fx.push({ type: 'boom', x: from + .6, y: 1, size: 1.4 }); if (b.t > 3.3) next('idle') }
  else if (b.move === 'corriente') { if (live(b) && (b.roof ? h.ground && h.y > 1.8 : h.y < .3)) hurt(g); if (b.t >= 1 && b.t - STEP < 1) g.fx.push({ type: 'shock', x: (from + to) / 2, y: b.roof ? 2.4 : 0 }); if (b.t > 1.8) { if (again) { b.warned = true; b.roof = h.y > 1.8; b.t = .15; announce(g, b) } else next('idle') } }
  else if (b.move === 'derrumbe') { const n = angry ? 8 : 5; for (let i = 0; i < n; i++) { const at = .3 + i * .3; if (b.t >= at && b.t - STEP < at) { const x = i % 2 ? h.x : from + 1 + random(g) * (rest - from - 4.5); addShot(g, { kind: 'roca', mine: false, x, y: 9.4, vx: 0, vy: 0, g: 17, size: .42, life: 4 }); g.fx.push({ type: 'mark', x, y: 0 }) } } if (b.t > 1.2 + n * .3) next('idle') }
  else if (b.move === 'anuncio') { const n = angry ? 4 : 3; for (let i = 0; i < n; i++) { const at = .7 + i * 1.05; if (b.t >= at && b.t - STEP < at) { const low = (i + b.turn) % 2 === 0; addShot(g, { kind: 'chist', mine: false, x: b.x - BOSS_BOX.half, y: low ? .45 : 1.55, vx: -7.5, vy: 0, size: .36, life: 4 }); g.fx.push({ type: 'throw', kind: 'chist', x: b.x - 2, y: 2 }) } } if (b.t > .9 + n * 1.05) next('idle') }
  else if (b.move === 'refuerzos') { if (b.t > .4 && !b.warned) { b.warned = true; g.reinforced = true; b.turn = 0; spawnFoe(g, 'tardon', from - .5, 0, true); spawnFoe(g, 'paloma', from + 2, 5, true) } if (b.t > 1.4) next('idle') }
  if (near(h.x, b.x, BOSS_BOX.half + .2) && h.y < bossBody(g, b).y1) { hurt(g); h.x = Math.min(h.x, b.x - BOSS_BOX.half - .32) }
}
function moveBoss(g: Game, b: Boss) {
  const { from, to } = g.level.boss, h = target(g), rest = to - 3, left = b.hp / b.max, angry = left < .66, last = left < .33
  b.t += STEP; b.hurt -= STEP
  if (b.move === 'fuera') { if (g.level.boss.kind === 'helicoptero') b.y = Math.max(0, b.y - (.4 + b.t * 2) * STEP); if (Math.floor(b.t * 7) !== Math.floor((b.t - STEP) * 7) && b.t < 2.4) g.fx.push({ type: 'boom', x: b.x + (random(g) - .5) * 4, y: random(g) * 3.4, size: 1 + random(g) }); if (b.t > 2.8 && g.phase === 'play') { g.phase = 'win'; g.since = 0; g.score += g.hero.hearts * 500 + g.hero.balls * 50; g.fx.push({ type: 'win', x: b.x, y: 2 }) } return }
  if (g.phase !== 'play') return
  if (b.move === 'enter') { b.x += (rest - b.x) * .03; if (g.level.boss.kind === 'helicoptero') b.y += (3.5 - b.y) * .03; if (b.t > 1.9) { b.move = 'idle'; b.t = 0 } return }
  const next = (m: BossMove) => { b.move = m; b.t = 0; b.warned = false }
  if (g.level.boss.kind === 'tuneladora') { moveDigger(g, b, next); return }
  if (g.level.boss.kind === 'fotocopiadora') { moveCopier(g, b, next); return }
  if (g.level.boss.kind === 'helicoptero') { moveHelicopter(g, b, next); return }
  if (b.move === 'idle') {
    b.x += (rest - b.x) * .05
    if (b.t > (angry ? .65 : 1.05)) { const order: BossMove[] = last ? g.reinforced ? ['carga', 'agua', 'basura'] : ['refuerzos', 'carga', 'agua', 'basura'] : ['basura', 'agua', 'carga']; b.low = random(g) < .55; b.roof = h.y > 1.8; next(order[b.turn++ % order.length]); announce(g, b) }
  } else if (b.move === 'agua') { const j = jet(b); if (j && h.x < b.x && h.y < j.y1 && h.y + h.height > j.y0) hurt(g); if (b.t > (b.low || b.roof ? 1.7 : 2.4) && angry && !b.warned) { b.warned = true; b.roof = h.y > 1.8; b.low = !b.low; b.t = .1; announce(g, b) } else if (b.t > 2.6) next('idle') }
  else if (b.move === 'basura') { const n = angry ? 6 : 4; for (let i = 0; i < n; i++) { const at = .55 + i * .26; if (b.t >= at && b.t - STEP < at) { const flight = 1.15, d = h.x - b.x + (random(g) - .5) * 4; addShot(g, { kind: 'basura', mine: false, x: b.x + .6, y: 3.5, vx: d / flight, vy: (h.y + .4 - 3.5) / flight + 7 * flight, g: 14, size: .38 }); g.fx.push({ type: 'throw', kind: 'basura', x: b.x, y: 3.4 }) } } if (b.t > .9 + n * .26) next('idle') }
  else if (b.move === 'carga') { if (b.t < 1) b.x += .01; else if (b.t < 2) b.x = Math.max(from + 4.6, b.x - 14.5 * STEP); else if (b.t > 3.4) b.x += (rest - b.x) * .05; if (b.t > 4.5) next('idle') }
  else if (b.move === 'refuerzos') { if (b.t > .4 && !b.warned) { b.warned = true; g.reinforced = true; b.turn = 0; spawnFoe(g, 'escoba', from - .5, 0, true); spawnFoe(g, 'escoba', from - 2.5, 0, true) } if (b.t > (g.foes.some(f => f.state !== 'dance') ? 5 : 1.4)) next('idle') }
  if (near(h.x, b.x, BOSS_BOX.half + h.half - .15) && h.y < BOSS_BOX.height - .3) { if (!stuck(b)) hurt(g); const push = b.x - BOSS_BOX.half - h.half; if (g.hero.inVan) g.van.x = Math.max(from + 1.6, Math.min(g.van.x, push)); else g.hero.x = Math.max(from + .5, Math.min(g.hero.x, push)) }
}

/** What the loudspeaker can swallow when it comes from behind. */
const SWALLOWED: ReadonlySet<ShotKind> = new Set<ShotKind>(['zapatilla', 'maceta', 'chist', 'basura', 'billete', 'llaves', 'burofax', 'flotador', 'papel', 'om'])
const BLASTS: ReadonlySet<ShotKind> = new Set<ShotKind>(['bola', 'bajo', 'cohete'])
function moveShots(g: Game) {
  const t = target(g), half = g.view / 2 + 1
  for (const s of g.shots) {
    s.age += STEP; s.life -= STEP; s.vy -= s.g * STEP; const was = s.y; s.x += s.vx * STEP; s.y += s.vy * STEP
    if (s.ax) s.vx += s.ax * STEP
    if (s.kind === 'graves') s.size = .55 + s.age * 2.2
    else if (s.kind === 'humo') { s.size = .28 + s.age * .8; s.vx *= .965; s.vy = s.vy * .965 + STEP * 1.6; if (s.hit.length && s.age % .16 < STEP) s.hit = [] }
    else if (s.kind === 'vinilo') { if (s.age > .4) { if (s.age - STEP <= .4) s.hit = []; const a = Math.atan2(t.y + 1.1 - s.y, t.x - s.x), k = Math.min(1, (s.age - .4) * 3.2); s.vx += (Math.cos(a) * 19 - s.vx) * .14 * k; s.vy += (Math.sin(a) * 19 - s.vy) * .14 * k; if (s.age > .55 && Math.hypot(t.x - s.x, t.y + 1.1 - s.y) < .7) s.life = 0 } }
    else if (s.kind === 'cohete' || s.kind === 'burofax') {
      let goal: { x: number; y: number } | null = s.mine ? null : { x: t.x, y: t.y + 1 }
      if (s.mine) { let best = 9; for (const f of g.foes) { const d = Math.hypot(f.x - s.x, f.y + .7 - s.y); if (f.state !== 'dance' && d < best && (f.x - s.x) * s.vx > -1) { best = d; goal = { x: f.x, y: f.y + FOE[f.kind].height * .6 } } } if (!goal && g.boss) { const b = bossBody(g, g.boss); goal = { x: g.boss.x, y: (b.y0 + b.y1) / 2 } } }
      const v = Math.hypot(s.vx, s.vy), a = Math.atan2(s.vy, s.vx); if (goal && s.age > .1) { let d = Math.atan2(goal.y - s.y, goal.x - s.x) - a; d = Math.atan2(Math.sin(d), Math.cos(d)); const n = a + clamp(d, -1, 1) * (s.mine ? 11 : s.age < 2.2 ? 1.9 : 0) * STEP, w = s.mine ? Math.min(15.5, v + 12 * STEP) : v; s.vx = Math.cos(n) * w; s.vy = Math.sin(n) * w }
    }
    // The buckets of an ambush come down in front of the balconies: there is no hiding under one.
    const floor = s.kind === 'cubo' && ruleOf(g) ? 0 : s.g ? floorAt(g, s.x, was) : hole(g, s.x) ? -99 : 0
    if (s.mine) {
      if (Math.abs(s.x - g.cam) > half) { s.life = 0; continue }
      const blast = BLASTS.has(s.kind), heavy = blast || s.kind === 'graves' || s.kind === 'humo' || s.kind === 'bateada'; let used = false
      for (const f of [...g.foes]) {
        const F = FOE[f.kind]
        if (f.state === 'dance' || s.hit.includes(f.id) || !near(s.x, f.x, F.half + s.size) || s.y + s.size < f.y || s.y - s.size > f.y + F.height) continue
        s.hit.push(f.id); used = true; if (!blast) { hitFoe(g, f, s.damage, s.x - s.vx * .1, heavy, s.x, s.y); if (s.kind === 'humo') f.slow = .5; else if (s.kind === 'confeti' && !FLIES.has(f.kind) && !hole(g, f.x + Math.sign(s.vx) * .5)) f.x += Math.sign(s.vx) * .14 } if (!s.pierce) break
      }
      if (!used || s.pierce) for (const c of [...g.crates]) if (!s.hit.includes(-c.id) && near(s.x, c.x, .6 + s.size) && s.y > c.y - .1 && s.y < c.y + 1.4) { s.hit.push(-c.id); used = true; g.fx.push({ type: 'spark', x: s.x, y: s.y }); breakCrate(g, c, s.damage); break }
      const b = g.boss; if (b && (!used || s.pierce) && !s.hit.includes(-999) && s.x > b.x - BOSS_BOX.half && s.x < b.x + BOSS_BOX.half && s.y - s.size < bossBody(g, b).y1 && s.y + s.size > bossBody(g, b).y0 && b.move !== 'fuera') { s.hit.push(-999); used = true; if (!blast) hitBoss(g, s.damage, s.x, s.y) }
      if (s.kind === 'bola' && !used && s.y <= floor + s.size && s.vy < 0) { if (s.hit.includes(-1)) used = true; else { s.hit.push(-1); s.y = floor + s.size; s.vy = 4.5; s.vx *= .7 } }
      if (s.kind === 'bajo' && s.y <= .15 && !hole(g, s.x)) used = true
      if (s.kind === 'bola' && (used || s.life <= 0)) { explode(g, s.x, s.y, 2.1, s.damage); s.life = 0 } else if (s.kind === 'bajo' && (used || s.life <= 0)) { explode(g, s.x, s.y, 1.15, s.damage); s.life = 0 } else if (s.kind === 'cohete' && (used || s.life <= 0 || s.y <= floor + .1)) { explode(g, s.x, s.y, 1.8, s.damage); s.life = 0 } else if (used && !s.pierce) s.life = 0
    } else {
      if (near(s.x, t.x, t.half + s.size * .7) && s.y + s.size * .7 > t.y && s.y - s.size * .7 < t.y + t.height) { if (SWALLOWED.has(s.kind) && !g.hero.inVan && g.phase === 'play' && Math.abs(s.vx) > .3 && Math.sign(s.vx) === g.hero.face) absorb(g, s.x, s.y); else hurt(g, s.kind); s.life = 0; g.fx.push({ type: 'spark', x: s.x, y: s.y }) }
      else if (s.kind === 'flotador' && s.y <= floor + s.size && floor > -9) { s.y = floor + s.size; s.vy = 0 }
      else if (s.kind === 'temblor') { if (floorAt(g, s.x, s.y) < s.y - .5) s.life = 0 }
      else if (s.y <= floor + .1) { s.life = 0; if (s.kind !== 'multa') g.fx.push({ type: 'spark', x: s.x, y: floor + .15 }) }
    }
  }
  // The buckets of an ambush soak whoever is under them, neighbours included.
  if (ruleOf(g) === 'cubos') for (const s of g.shots) if (s.kind === 'cubo' && !s.mine) for (const f of [...g.foes]) if (f.state !== 'dance' && near(s.x, f.x, .75) && s.y > f.y && s.y < f.y + 1.8) hitFoe(g, f, 3, s.x, true, f.x, f.y + 1.4)
  // Slippers and pots can be shot down, but not with records nor tapes: those are batted, dodged or swallowed.
  for (const s of g.shots) if (!s.mine && s.life > 0 && s.kind !== 'chist' && s.kind !== 'cubo' && s.kind !== 'temblor' && s.kind !== 'roca' && s.kind !== 'sello') { const m = g.shots.find(o => o.mine && o.life > 0 && o.kind !== 'bola' && (easy(g) || s.kind === 'burofax' || o.kind !== 'plato' && o.kind !== 'casete') && Math.hypot(o.x - s.x, o.y - s.y) < o.size + s.size + .08); if (m) { s.life = 0; if (!m.pierce) m.life = 0; g.score += 10; g.fx.push({ type: 'spark', x: s.x, y: s.y }) } }
  g.shots = g.shots.filter(s => s.life > 0 && s.y > -4)
}

/** A vent hisses for a moment before it blows. */
export const VENT = { every: 2.8, warn: .75, blow: .8 }
export const blowing = (g: Game, v: { phase: number }) => { const t = (g.time + v.phase) % VENT.every; return t > VENT.warn && t < VENT.warn + VENT.blow }
/** Height taken by each thing that crosses, its half length and speed. The trolley also takes whoever stands on the rails. */
export const SWEEP: Record<SweepKind, { y0: number; y1: number; half: number; speed: number; warn: number }> = {
  vagoneta: { y0: 0, y1: 1.5, half: 1.5, speed: 10.5, warn: 1.2 }, senal: { y0: 1.12, y1: 2.6, half: .35, speed: 11, warn: .85 }, tubo: { y0: 0, y1: .7, half: .3, speed: 11, warn: .85 },
  coche: { y0: 0, y1: 1.45, half: 1.5, speed: 12, warn: 1.25 }, carrito: { y0: 0, y1: .85, half: .4, speed: 9.5, warn: .9 }, sabana: { y0: 1.12, y1: 2.8, half: .6, speed: 8.6, warn: .9 }, ola: { y0: 0, y1: .8, half: .7, speed: 7.6, warn: .95 },
}
/** What takes everybody on the ground with it. */
export const RUNS_OVER: ReadonlySet<SweepKind> = new Set<SweepKind>(['vagoneta', 'coche', 'ola'])
const slippery = (g: Game, h: Hero) => h.y < .1 && Boolean(g.level.slicks?.some(([a, b]) => h.x > a && h.x < b))
/** The rule each big ambush has of its own: how often it comes. The first one gives you time to read the sign. */
export const RULE_EVERY: Record<AmbushRule, number> = { cubos: 2.3, frenazo: 4.8, coches: 4.4, olas: 3.8 }
const FIRST = 1.4
export const ruleOf = (g: Game) => g.ambush && !g.boss ? g.level.ambushes[g.ambush.index].rule : undefined
const pace = (g: Game, r: AmbushRule) => RULE_EVERY[r] * (easy(g) ? 1.5 : 1)
/** A gust: a second of flags and leaves as a warning, then the push. */
export const GUST = { warn: 1, blow: 1.5 }
export const windAt = (g: Game) => { const jolt = ruleOf(g) === 'frenazo' && g.ambush && g.ambush.t >= FIRST ? { every: pace(g, 'frenazo'), t: g.ambush.t - FIRST } : null; if (jolt) return { z: { from: 0, to: 0, push: Math.floor(jolt.t / jolt.every) % 2 ? 3.6 : -3.6, every: jolt.every } as WindZone, t: jolt.t % jolt.every }; const z = g.level.winds?.find(z => g.hero.x > z.from && g.hero.x < z.to); return z ? { z, t: g.time % z.every } : null }
export const gust = (g: Game) => { if (g.boss?.move === 'rafaga' && g.boss.t > .8 && g.boss.t < 3) return -2.6; const w = windAt(g); return w && !g.boss && w.t > GUST.warn && w.t < GUST.warn + GUST.blow ? w.z.push : 0 }
/** Water up to the ankles, on the lowest floor. */
export const wading = (g: Game) => Boolean(g.level.flood && g.hero.y < .1 && g.hero.x > g.level.flood[0] && g.hero.x < g.level.flood[1])
/** A barrier blinks, comes down at head height and goes up again. 0 is up, 1 is down. */
export const GATE = { every: 3.6, warn: .9, down: 1.1, y0: 1.05, y1: 2.2 }
export const barrier = (g: Game, v: { phase: number }) => { const t = (g.time + v.phase) % GATE.every - GATE.warn; return t < 0 ? 0 : t < .12 ? t / .12 : t < GATE.down ? 1 : Math.max(0, 1 - (t - GATE.down) / .3) }
/** The lights of the second floor: 0 on, 1 out. Never against a boss. */
export const DARK = { every: 9, from: 5.4 }
export const dark = (g: Game) => { const z = g.level.blackout; if (!z || g.hero.x < z[0] || g.hero.x > z[1] || g.phase !== 'play') return 0; const t = g.time % DARK.every - DARK.from; return t < 0 ? 0 : Math.min(1, t * 5, (DARK.every - DARK.from - t) * 3) }
function moveSecrets(g: Game) {
  const h = g.hero, x = h.inVan ? g.van.x : h.x, y = (h.inVan ? g.van.y : h.y) + .9
  for (const s of g.secrets) {
    if (s.found) continue
    if (s.shut) { if (g.shots.some(o => o.mine && Math.abs(o.x - s.x) < .6 + o.size && Math.abs(o.y - s.y) < .6 + o.size)) { s.shut = false; s.vy = 4; g.fx.push({ type: 'open', x: s.x, y: s.y }) } continue }
    if (s.vy) { s.vy -= 20 * STEP; const was = s.y; s.y += s.vy * STEP; const f = floorAt(g, s.x, was); if (s.y < f + .7) { s.y = f + .7; s.vy = 0 } }
    if (near(s.x, x, h.inVan ? 1.8 : .75) && near(s.y, y, 1.15)) { s.found = true; g.score += 2000; keepConga(g); g.fx.push({ type: 'secret', x: s.x, y: s.y, found: g.secrets.filter(o => o.found).length }) }
  }
}
function moveSweeps(g: Game) {
  const h = g.hero, rule = ruleOf(g), zone = rule ? undefined : g.level.sweeps.find(z => h.x > z.from && h.x < z.to), w = g.view / 2
  if (rule && g.ambush && g.ambush.t >= FIRST) {
    const t = g.ambush.t - FIRST, every = pace(g, rule), turn = Math.floor(t / every), now = t - turn * every < STEP
    // Buckets from the balconies: one where you stand and two around, each with its mark. They soak whoever is under them.
    if (rule === 'cubos' && now) for (const x of [h.x, h.x - 3 - random(g) * 2, h.x + 3 + random(g) * 2]) { addShot(g, { kind: 'cubo', mine: false, x, y: 9.4, vx: 0, vy: 0, g: 17, size: .42, life: 3 }); g.fx.push({ type: 'mark', x, y: 0 }) }
    // Cars and waves come from one side and then from the other.
    if ((rule === 'coches' || rule === 'olas') && now) { const kind = rule === 'coches' ? 'coche' : 'ola', dir = turn % 2 ? 1 : -1; g.sweeps.push({ kind, x: 0, wait: SWEEP[kind].warn, hit: false, dir }); g.fx.push({ type: 'sweep', kind, x: g.cam - dir * (w - .7), y: (SWEEP[kind].y0 + SWEEP[kind].y1) / 2 }) }
    // The train brakes for everybody.
    if (rule === 'frenazo') { const blow = gust(g); if (blow) for (const f of g.foes) if (f.state !== 'dance' && f.ground && !hole(g, f.x + blow * .12)) f.x += blow * .8 * STEP }
  }
  if (zone) { g.sweepWait -= STEP; if (g.sweepWait <= 0) { g.sweepWait = zone.every; const kind = zone.kinds[Math.floor(random(g) * zone.kinds.length)]; g.sweeps.push({ kind, x: 0, wait: SWEEP[kind].warn, hit: false }); g.fx.push({ type: 'sweep', kind, x: g.cam + w - .7, y: (SWEEP[kind].y0 + SWEEP[kind].y1) / 2 }) } }
  for (const s of g.sweeps) {
    const S = SWEEP[s.kind]; if (s.wait > 0) { s.wait -= STEP; s.x = g.cam - (s.dir ?? -1) * (w + S.half + .3); continue }
    s.x += (s.dir ?? -1) * S.speed * STEP; const b = heroBox(h)
    if (near(s.x, h.x, S.half + b.half * .7) && h.y < S.y1 - .1 && h.y + b.height > S.y0) hurt(g, s.kind)
    if (RUNS_OVER.has(s.kind)) { for (const f of [...g.foes]) if (f.state !== 'dance' && near(f.x, s.x, S.half + .2) && near(f.x, g.cam, w) && f.y < 1.2) hitFoe(g, f, 9, s.x, true, f.x, f.y + .8); for (const c of [...g.crates]) if (near(c.x, s.x, S.half + .4) && c.y < 1) breakCrate(g, c, 99) }
  }
  g.sweeps = g.sweeps.filter(s => s.wait > 0 || (s.x - g.cam) * (s.dir ?? -1) < w + 3)
}

export function step(g: Game, input: Input) {
  g.time += STEP; g.since += STEP
  const h = g.hero, L = g.level
  h.safe -= STEP; h.recoil = Math.max(0, h.recoil - STEP * 9); h.melee -= STEP; h.throwing -= STEP; h.hurt -= STEP; g.van.recoil = Math.max(0, g.van.recoil - STEP * 6); g.van.hurt -= STEP
  if (g.phase === 'play') { if (h.inVan) moveVan(g, input); else moveHero(g, input) }
  else if (g.phase === 'dead') { h.vx = 0; fall(g, h) } else { h.vx = 0; h.aim = 0; h.crouch = false; if (!h.inVan) fall(g, h) }

  // How far you can walk: a bit behind the camera, and the ends of an ambush or the arena.
  const lock = g.boss ? L.boss : g.ambush ? L.ambushes[g.ambush.index] : null, margin = h.inVan ? 1.6 : .5
  const lo = Math.max(g.back, lock?.from ?? 0) + margin, hi = (lock?.to ?? L.length) - margin, body = h.inVan ? g.van : h
  if (body.x < lo) body.x = lo; if (body.x > hi) body.x = hi
  if (h.inVan) h.x = g.van.x
  const w = g.view / 2, follow = g.boss ? h.x * .45 + (g.boss.x - 1) * .55 : h.x + h.face * g.view * .18, slack = g.ambush && !g.boss ? w * .5 : 0, goal = clamp(clamp(follow, h.x - w + 1.2, h.x + w - 1.2), (lock?.from ?? g.back) + w - slack, Math.max((lock?.from ?? g.back) + w, (lock?.to ?? L.length) - w) + slack); g.cam += (goal - g.cam) * .07
  g.back = Math.max(g.back, g.cam - w - 7)

  // Up and out of the picture: nobody comes down again.
  g.foes = g.foes.filter(f => f.state !== 'dance' || f.act < LEAVE)
  if (g.phase === 'play') {
    if (g.congaTime > 0) { g.congaTime -= STEP; if (g.congaTime <= 0) g.conga = 0 } g.heat = Math.max(0, g.heat - STEP * .3)
    for (const b of L.buckets) if (!g.boss && near(b.x, g.cam, w)) { const t = (g.time + b.phase) % 2.6; if (t < STEP) g.fx.push({ type: 'drip', x: b.x, y: 4.4 }); else if (t >= .87 && t - STEP < .87) { addShot(g, { kind: 'cubo', mine: false, x: b.x, y: 4.6, vx: 0, vy: -3, g: 16, size: .42 }); g.fx.push({ type: 'throw', kind: 'cubo', x: b.x, y: 4.6 }) } }
    for (const v of L.vents) if (near(v.x, g.cam, w + 1)) { const t = (g.time + v.phase) % VENT.every; if (t < STEP) g.fx.push({ type: 'steam', x: v.x, y: 0 }); if (blowing(g, v) && near(h.x, v.x, .4 + .32) && h.y < 2.3) hurt(g, 'vapor') }
    for (const v of L.gates ?? []) if (near(v.x, g.cam, w + 1)) { if ((g.time + v.phase) % GATE.every < STEP) g.fx.push({ type: 'gate', x: v.x, y: 2.6 }); if (barrier(g, v) > .6 && near(h.x, v.x, .4) && h.y < GATE.y1 && h.y + heroBox(h).height > GATE.y0) hurt(g, 'barra') }
    if (dark(g) > 0 && g.time % DARK.every - DARK.from < STEP) g.fx.push({ type: 'dark', x: h.x, y: h.y + 2.4 })
    moveSweeps(g); moveSecrets(g)
    { const w = windAt(g); if (w && !g.boss && w.t < STEP) g.fx.push({ type: 'wind', x: h.x, y: h.y + 2.4 }) }
    // Waits for the edge of the screen so nobody pops into view.
    L.spawns.forEach((s, i) => { if (s.back) { if (!g.spawned[i] && !g.ambush && h.x > s.x) { g.spawned[i] = true; spawnFoe(g, s.kind, FLIES.has(s.kind) ? g.cam - w - .8 : landing(g, g.cam - w - .8, h.x), s.y).back = true } return } if (!g.spawned[i] && s.x < g.cam + w + 1.2 && h.x > (s.door ? s.x - 3.6 : s.at - w)) { g.spawned[i] = true; const f = spawnFoe(g, s.kind, s.x, s.y); if (s.door) { f.state = 'recover'; f.act = .8; g.fx.push({ type: 'open', x: s.x, y: 1.2 }) } } })
    L.ambushes.forEach((a, i) => { if (!g.ambushed[i] && !g.ambush && h.x > a.x && h.x < a.to) { g.ambushed[i] = true; g.lull = 0; g.ambush = { index: i, wave: -1, t: 0 }; g.fx.push({ type: 'warning', x: h.x, y: 3 }) } })
    if (g.ambush) g.ambush.t += STEP
    // The next wave does not wait for the last two stragglers.
    // With a rule of its own on the street, each wave also gives it time to come round.
    if (g.ambush && (!ruleOf(g) || g.ambush.wave < 0 || g.ambush.t > (g.ambush.wave + 1) * 2.1) && g.foes.filter(f => f.ambush && f.state !== 'dance').length <= (easy(g) || g.ambush.wave < 0 || g.ambush.wave >= L.ambushes[g.ambush.index].waves.length - 1 ? 0 : 2)) {
      const a = L.ambushes[g.ambush.index]; g.ambush.wave++
      if (g.ambush.wave >= a.waves.length) { g.ambush = null; g.fx.push({ type: 'go', x: h.x, y: 3 }) }
      else { const line = { [-1]: 0, 1: 0 }, gap = easy(g) ? 1.8 : 1.1; for (const e of a.waves[g.ambush.wave]) { const i = line[e.side]++; spawnFoe(g, e.kind, landing(g, e.side > 0 ? Math.max(a.to + .5, sky(e) ? 0 : g.cam + w + .8) + i * gap : Math.min(a.from - .5, sky(e) ? 999 : g.cam - w - .8) - i * gap, e.side > 0 ? a.to : a.from), e.y, true) } }
    }
    // Nobody can sit out an ambush where the wave does not reach: a pigeon that can comes for you.
    if (g.ambush && (g.lull += STEP) > 14) { g.lull = 0; spawnFoe(g, 'paloma', g.cam + (h.x > g.cam ? -1 : 1) * (w + .8), 5, true) }
    for (let i = g.checkpoint + 1; i < L.checkpoints.length; i++) if (h.x > L.checkpoints[i]) { g.checkpoint = i; g.fx.push({ type: 'checkpoint', x: h.x, y: h.y + 2 }) }
    if (!g.boss && h.x > L.boss.x) { const hp = g.bossHp ?? L.boss.hp; g.boss = { x: L.boss.to + 4, y: L.boss.kind === 'helicoptero' ? 6 : 0, hp, max: L.boss.hp, move: 'enter', t: 0, low: true, hurt: 0, turn: 0, warned: false }; g.fx.push({ type: 'bossin', x: L.boss.to, y: 3 }) }
    for (const c of g.captives) { c.age += c.free ? STEP : 0; if (!c.free && near(c.x, h.x, h.inVan ? 2 : .8) && near(c.y, h.y, 1.2)) { c.free = true; g.rescued++; g.score += 1000; keepConga(g); h.load = Math.min(TUNING.load, h.load + 2); g.pickups.push({ id: g.ids++, gift: loot(g, c.gift), x: c.x + 1, y: c.y + .6, vy: 5, age: 0 }); g.fx.push({ type: 'rescue', x: c.x, y: c.y + 1.9, who: c.who, line: c.line, away: c.away }) } }
    for (const p of g.pickups) { p.age += STEP; p.vy -= 20 * STEP; const was = p.y; p.y += p.vy * STEP; const f = floorAt(g, p.x, was); if (p.y < f + .4) { p.y = f + .4; p.vy = 0 } if (p.age > .35 && near(p.x, h.x, h.inVan ? 2 : .8) && near(p.y, h.y + .6, 1.3)) { p.age = -1; gift(g, p.gift, p.x, p.y) } }
    g.pickups = g.pickups.filter(p => p.age >= 0)
  }
  for (const c of g.crates) c.hurt -= STEP
  // Whoever is in the smoke lives at half speed.
  for (const f of [...g.foes]) { if ((f.slow ?? 0) > 0 && f.state !== 'dance') { f.slow! -= STEP; if (Math.round(g.time / STEP) % 2) continue } moveFoe(g, f) }
  if (g.boss) moveBoss(g, g.boss)
  moveShots(g)
  g.foes = g.foes.filter(f => f.y > -4 && f.x > g.cam - w - (f.state === 'dance' ? 2 : 12))
  // A wandering dancer costs a whole body to draw: keep the latest ones.
  const party = g.foes.filter(f => f.state === 'dance'); if (party.length > 9) g.foes.splice(g.foes.indexOf(party[0]), 1)
}

export type Medal = 'ORO' | 'PLATA' | 'BRONCE'
export const medal = (g: Game): Medal => g.continues === 0 && g.rescued === g.captives.length ? 'ORO' : g.continues <= 1 && g.rescued >= 3 ? 'PLATA' : 'BRONCE'

/** Seals: something else to play each mission for. They are kept once won, medal or not. */
export const SEALS: Record<SealId, { name: string; how: string; won: (g: Game) => boolean }> = {
  discos: { name: 'DISCOS DE ORO', how: 'Encuentra los tres', won: g => g.secrets.every(s => s.found) },
  conga: { name: 'CONGA ×8', how: 'Llega a ×8 sin que te den', won: g => g.tally.top >= 8 },
  furgo: { name: 'FURGO ENTERA', how: 'Móntate y que no te la revienten', won: g => g.tally.rode && !g.tally.vanLost },
  bate: { name: 'BATEADOR', how: 'Cinco HOME RUN', won: g => g.tally.homers >= 5 },
  drop: { name: 'TRES DROPS', how: 'Llena el bafle y suéltalo tres veces', won: g => g.tally.drops >= 3 },
  limpio: { name: 'NI ME ROZA', how: 'Al Moscardón, sin que te dé', won: g => g.tally.bossHits === 0 && g.continues === 0 },
}
export const sealsOf = (level: Level): readonly SealId[] => ['discos', 'conga', level.seal]
export const sealsWon = (g: Game) => sealsOf(g.level).filter(s => SEALS[s].won(g))
