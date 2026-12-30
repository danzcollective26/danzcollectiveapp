import { NO_PERKS, type Perks } from './taller.ts'
import { heatRules } from './heat.ts'
import { BOSS_INFO, buildMap, CITY_QUIPS, cityById, MAP, MIKE_LINES, QUIPS, type BossId, type City, type CityId, type EnemyKind, type Obstacle } from './cities.ts'

/**
 * MIKE&MONEY · engine. Pure, seeded and fixed-step so it runs the same in the browser and in tests.
 * Mike shoots by himself; the player only moves, picks upgrades and fires the DROP.
 */
export const STEP = 1 / 60
export const MAX_SLOTS = 6
export const MAX_LEVEL = 5
/** A maxed weapon plus its matching extra becomes a special version: one level above the maximum. */
export const FUSION_LEVEL = MAX_LEVEL + 1

export type WeaponId = 'fajo' | 'lluvia' | 'cadena' | 'monedas' | 'impresora' | 'maletin' | 'guardas'
export type PassiveId = 'reloj' | 'zapatillas' | 'iman' | 'inversion' | 'agua'
export type UpgradeId = WeaponId | PassiveId

export const WEAPONS: Record<WeaponId, { name: string; text: string }> = {
  fajo: { name: 'Fajo de billetes', text: 'Rápido y directo: apunta siempre al más cercano.' },
  lluvia: { name: 'Lluvia de billetes', text: 'Una ráfaga en todas direcciones para cuando te rodean.' },
  cadena: { name: 'Cadena dorada', text: 'Golpea a quien se acerca y rompe lo que te lanzan.' },
  monedas: { name: 'Monedas', text: 'Cada rebote pega más fuerte: cuantos más zombis, mejor.' },
  impresora: { name: 'Impresora', text: 'Dispara sola y los zombis se paran a por ella, no a por ti.' },
  maletin: { name: 'Maletín', text: 'Explota al caer. A los jefes les hace cuatro veces más.' },
  guardas: { name: 'Guardaespaldas', text: 'Apartan zombis y, cada poco, paran un golpe por ti.' },
}
export const PASSIVES: Record<PassiveId, { name: string; text: string }> = {
  reloj: { name: 'Reloj dorado', text: 'Todas las armas disparan un 8 % más rápido.' },
  zapatillas: { name: 'Zapatillas nuevas', text: 'Mike corre un 8 % más.' },
  iman: { name: 'Imán', text: 'Recoges billetes un 30 % más lejos.' },
  inversion: { name: 'Inversión', text: 'Todas las armas pegan un 12 % más.' },
  agua: { name: 'Agua', text: '+20 de vida máxima, te curas 30 y recuperas vida más rápido.' },
}

export const FUSIONS: Record<WeaponId, { with: PassiveId; name: string; text: string }> = {
  fajo: { with: 'inversion', name: 'Cajero loco', text: 'Cinco billetes por disparo que atraviesan zombis.' },
  lluvia: { with: 'reloj', name: 'Tormenta de pasta', text: 'Dieciséis billetes en círculo, casi sin parar.' },
  cadena: { with: 'zapatillas', name: 'Cadenón', text: 'Cinco eslabones más pesados y más lejos.' },
  monedas: { with: 'iman', name: 'Tragaperras', text: 'Tres monedas a la vez que no dejan de rebotar.' },
  impresora: { with: 'reloj', name: 'Fábrica de moneda', text: 'Las impresoras disparan a tres sitios a la vez.' },
  maletin: { with: 'inversion', name: 'Maletín nuclear', text: 'Una explosión enorme que barre media calle.' },
  guardas: { with: 'agua', name: 'Seguridad privada', text: 'Cinco escoltas que pegan mucho más fuerte.' },
}

export type Mike = { x: number; y: number; r: number; hp: number; maxHp: number; speed: number; invuln: number; rooted: number; rootImmune: number; level: number; xp: number; xpNext: number; money: number; face: number }
export type Enemy = {
  id: number; kind: EnemyKind | 'boss'; boss?: BossId; x: number; y: number; vx: number; vy: number; r: number
  hp: number; maxHp: number; speed: number; dmg: number; age: number; cd: number; state: string; timer: number
  leader?: number; lost?: number; /** Busy with a printer instead of Mike. */ lured?: boolean; wind?: number; aimX?: number; aimY?: number; raged?: boolean; hits: Record<string, number>; value: number; segment?: number; flash: number
}
export type Shot = { id: number; from: 'mike' | 'zombi'; kind: string; x: number; y: number; vx: number; vy: number; r: number; dmg: number; life: number; pierce: number; bounces: number; hit: number[]; tx?: number; ty?: number; t?: number; total?: number; radius?: number }
export type Pickup = { id: number; kind: 'billete' | 'agua' | 'caja'; x: number; y: number; value: number }
export type Turret = { x: number; y: number; life: number; cd: number }
export type Warning = { x: number; y: number; r: number; t: number; total: number; dmg: number }
/** The DROP on its way out from where Mike fired it: everything it reaches is swept once. */
export type Wave = { x: number; y: number; t: number; rx: number; ry: number; bosses: number[] }
/** `mike` marks the lines he says himself. */
export type GameEvent = { mike?: boolean; type: 'kill' | 'hit' | 'hurt' | 'quip' | 'boss' | 'rage' | 'bossdown' | 'situation' | 'legend' | 'level' | 'ready' | 'windup' | 'drop' | 'boom' | 'pickup' | 'chest' | 'win' | 'lose'; x: number; y: number; text?: string; color?: string; r?: number; items?: UpgradeId[]
  /** A fallen zombi: who it was and where the blow came from; `blast` for an explosion. */
  id?: number; kind?: Enemy['kind']; fromX?: number; fromY?: number; blast?: boolean
  /** How many an explosion took down. */
  n?: number }

export type Game = {
  city: City; rnd: () => number; time: number; phase: 'playing' | 'levelup' | 'won' | 'lost'
  mike: Mike; enemies: Enemy[]; shots: Shot[]; pickups: Pickup[]; turrets: Turret[]; warnings: Warning[]; obstacles: Obstacle[]
  weapons: { id: WeaponId; level: number; cd: number }[]; passives: { id: PassiveId; level: number }[]
  choices: UpgradeId[]; pendingLevels: number; drop: number; kills: number; nextId: number; spawnAcc: number
  patternsDone: number; legendCd: Record<number, number>; minibossSpawned: boolean; bossSpawned: boolean; bossAlive: boolean; winAt: number; events: GameEvent[]
  view: { w: number; h: number }; input: { x: number; y: number }; quipCd: number; chainAngle: number; guardAngle: number
  /** Mike's own lines: cooldown, next money milestone, and the shared gap for street-stall legends. */
  mikeCd: number; moneyMark: number; minorGap: number; legendGap: number
  dragonPath: { x: number; y: number }[]
  /** Permanent upgrades bought with the money of earlier runs. */
  perks: Perks; bailUsed: boolean
  wave: Wave | null
  /** Level of JALEO, 1 to 5. */
  heat: number
  /** This run's situations: the city's own, in an order and at times of their own. */
  plan: City['patterns']; miniAt: number
  /** Times the cards can still be changed, and seconds until the bodyguards can stop another blow. */
  rerolls: number; guardCd: number
  /** The money to the cent; `mike.money` is what is shown and kept, always whole. */
  purse: number
}
/** How many times a run lets you ask for other cards. */
export const REROLLS = 2

export function seeded(seed: number) { let s = (seed >>> 0) || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647 }

/** Neighbouring situations may swap places and none keeps its minute. The first one stays: it is the one that teaches. */
function planOf(city: City, rnd: () => number): City['patterns'] {
  const list = [...city.patterns]
  for (let i = 1; i + 1 < list.length; i++) if (rnd() < 0.5) [list[i], list[i + 1]] = [list[i + 1], list[i]]
  return list.map((p, i) => ({ ...p, at: city.patterns[i].at + (i ? (rnd() - 0.5) * 16 : 0) })).sort((a, b) => a.at - b.at)
}

export function createGame(cityId: CityId, seed = Date.now(), perks: Perks = NO_PERKS, heat = 1): Game {
  const dice = seeded(seed ^ 0x5eed), rnd = seeded(seed), city = cityById(cityId), life = 100 + 8 * perks.chaleco
  // MM41: spawnAcc starts at 6, so a first handful of zombis walks in right away.
  const g: Game = {
    city, rnd, time: 0, phase: 'playing',
    mike: { x: MAP / 2, y: MAP / 2 + 70, r: 16, hp: life, maxHp: life, speed: 178 * (1 + 0.03 * perks.suelas), invuln: 0, rooted: 0, rootImmune: 0, level: 1, xp: 0, xpNext: 8, money: 0, face: 1 },
    enemies: [], shots: [], pickups: [], turrets: [], warnings: [], obstacles: buildMap(cityId, rnd),
    weapons: [{ id: 'fajo', level: 1, cd: 0.3 }], passives: [], choices: [], pendingLevels: 0, drop: 0, kills: 0, nextId: 1, spawnAcc: 6,
    patternsDone: 0, legendCd: {}, minibossSpawned: false, bossSpawned: false, bossAlive: false, winAt: 0, events: [],
    view: { w: 560, h: 900 }, input: { x: 0, y: 0 }, quipCd: 2, chainAngle: 0, guardAngle: 0, dragonPath: [], mikeCd: 4, moneyMark: 40, minorGap: 0, legendGap: 0,
    perks, bailUsed: false, wave: null, heat, plan: planOf(city, dice), miniAt: city.miniboss.at + (dice() - 0.5) * 24, rerolls: REROLLS, guardCd: 0, purse: 0,
  }
  // Three slow pesados walk in straight away, so the first seconds are not empty.
  for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + (i - 1) * 0.7; addEnemy(g, 'pesado', g.mike.x + Math.cos(a) * 330, g.mike.y + Math.sin(a) * 330) }
  return g
}

const passive = (g: Game, id: PassiveId) => g.passives.find(p => p.id === id)?.level ?? 0
const cooldownMult = (g: Game) => 1 - 0.08 * passive(g, 'reloj')
const damageMult = (g: Game) => (1 + 0.12 * passive(g, 'inversion')) * (1 + 0.04 * g.perks.fajos)
const pickupRadius = (g: Game) => 135 * (1 + 0.3 * passive(g, 'iman')) * (1 + 0.12 * g.perks.cartera)
const minuteOf = (g: Game) => g.time / 60

/* ───────────── Spawning ───────────── */

const BASE: Record<EnemyKind, { hp: number; speed: number; r: number; dmg: number; value: number }> = {
  pesado: { hp: 11, speed: 46, r: 13, dmg: 5, value: 1 },
  prestame: { hp: 9, speed: 98, r: 11, dmg: 3, value: 2 },
  selfi: { hp: 15, speed: 58, r: 12, dmg: 6, value: 2 },
  patinete: { hp: 12, speed: 310, r: 12, dmg: 11, value: 2 },
  guia: { hp: 22, speed: 70, r: 13, dmg: 7, value: 3 },
  excursion: { hp: 10, speed: 74, r: 11, dmg: 6, value: 1 },
  mochila: { hp: 75, speed: 36, r: 19, dmg: 13, value: 8 },
  foto: { hp: 13, speed: 62, r: 12, dmg: 0, value: 2 },
  timbre: { hp: 17, speed: 205, r: 13, dmg: 9, value: 2 },
  taichi: { hp: 20, speed: 40, r: 13, dmg: 9, value: 2 },
}

function addEnemy(g: Game, kind: EnemyKind, x: number, y: number): Enemy {
  const b = BASE[kind], m = minuteOf(g)
  const hp = Math.round(b.hp * g.city.hp * (1 + 0.16 * m))
  const e: Enemy = { id: g.nextId++, kind, x, y, vx: 0, vy: 0, r: b.r, hp, maxHp: hp, speed: b.speed * g.city.speed * heatRules(g.heat).speed * (1 + 0.03 * m), dmg: Math.round(b.dmg * (1 + 0.08 * m)), age: 0, cd: 1 + g.rnd() * 2, state: 'go', timer: 0, hits: {}, value: b.value, flash: 0 }
  g.enemies.push(e)
  return e
}

/**
 * A point just outside the visible rectangle (MM40). Before, zombis appeared on a circle around the screen's
 * half-diagonal, so on a tall phone the ones at the sides started far off-screen and the first half-minute looked empty.
 */
function edgePoint(g: Game, extra = 60, r = 16) {
  const hw = g.view.w / 2 + extra * 0.6 + 20, hh = g.view.h / 2 + extra * 0.6 + 20
  const reach = (a: number) => Math.min(hw / Math.max(1e-6, Math.abs(Math.cos(a))), hh / Math.max(1e-6, Math.abs(Math.sin(a))))
  const radius = Math.hypot(hw, hh)
  for (let i = 0; i < (r > 16 ? 40 : 8); i++) {
    const a = g.rnd() * Math.PI * 2, d = reach(a), x = g.mike.x + Math.cos(a) * d, y = g.mike.y + Math.sin(a) * d
    if (x > 30 && y > 30 && x < MAP - 30 && y < MAP - 30 && !blocked(g, x, y, r)) return { x, y, a }
  }
  const a = g.rnd() * Math.PI * 2
  return { x: clamp(g.mike.x + Math.cos(a) * radius, 30, MAP - 30), y: clamp(g.mike.y + Math.sin(a) * radius, 30, MAP - 30), a }
}

function spawnOne(g: Game, kind: EnemyKind) {
  const p = edgePoint(g)
  const e = addEnemy(g, kind, p.x, p.y)
  if (kind === 'patinete') aimScooter(g, e)
  if (kind === 'timbre') e.state = g.rnd() < 0.5 ? 'cw' : 'ccw'
}

function aimScooter(g: Game, e: Enemy) {
  const a = Math.atan2(g.mike.y - e.y, g.mike.x - e.x) + (g.rnd() - 0.5) * 0.5
  e.vx = Math.cos(a) * e.speed; e.vy = Math.sin(a) * e.speed; e.state = 'cross'
}

function excursion(g: Game, count: number) {
  const p = edgePoint(g, 90)
  const leader = addEnemy(g, 'guia', p.x, p.y)
  let prev = leader
  for (let i = 0; i < count; i++) { const f = addEnemy(g, 'excursion', p.x - Math.cos(p.a) * 24 * (i + 1), p.y - Math.sin(p.a) * 24 * (i + 1)); f.leader = prev.id; prev = f }
  return leader
}

function runPatterns(g: Game) {
  const list = g.plan
  while (g.patternsDone < list.length && g.time >= list[g.patternsDone].at) {
    const p = list[g.patternsDone++]
    if (p.label) g.events.push({ type: 'situation', x: g.mike.x, y: g.mike.y, text: p.label, color: g.city.palette.accent })
    if (p.type === 'ring') {
      const radius = Math.min(g.view.w, g.view.h) * 0.62 + 40
      for (let i = 0; i < p.count; i++) { const a = (i / p.count) * Math.PI * 2, x = clamp(g.mike.x + Math.cos(a) * radius, 30, MAP - 30), y = clamp(g.mike.y + Math.sin(a) * radius, 30, MAP - 30); addEnemy(g, p.kind, x, y) }
      g.events.push({ type: 'quip', x: g.mike.x, y: g.mike.y - 60, text: '¡Te rodean!', color: '#ffd23f', mike: true })
    } else if (p.type === 'stampede') {
      const a = g.rnd() * Math.PI * 2, radius = Math.hypot(g.view.w, g.view.h) / 2 + 40
      for (let i = 0; i < p.count; i++) {
        const off = (i - p.count / 2) * 46, x = g.mike.x + Math.cos(a) * radius - Math.sin(a) * off, y = g.mike.y + Math.sin(a) * radius + Math.cos(a) * off
        const e = addEnemy(g, p.kind, clamp(x, 30, MAP - 30), clamp(y, 30, MAP - 30))
        if (p.kind === 'patinete') { e.vx = -Math.cos(a) * e.speed; e.vy = -Math.sin(a) * e.speed; e.state = 'cross' } else e.state = i % 2 ? 'cw' : 'ccw'
      }
      g.events.push({ type: 'quip', x: g.mike.x, y: g.mike.y - 60, text: p.kind === 'patinete' ? '¡Estampida de patinetes!' : '¡Carrera de bicis!', color: '#ffd23f', mike: true })
    } else excursion(g, p.count)
  }
}

function spawnBoss(g: Game, id: BossId) {
  const info = BOSS_INFO[id], p = edgePoint(g, 20, id === 'dragon' ? 16 : info.r)
  const { bossHp, angry } = heatRules(g.heat), hp = Math.round(info.hp * bossHp * (1 + 0.02 * (g.mike.level - 1)))
  const e: Enemy = { id: g.nextId++, kind: 'boss', boss: id, x: p.x, y: p.y, vx: 0, vy: 0, r: info.r, hp, maxHp: hp, speed: 60, dmg: id === 'dragon' ? 22 : id === 'tapon' ? 16 : 14, age: 0, cd: 2, state: 'chase', timer: 3, hits: {}, value: 30, flash: 0, raged: angry || undefined }
  g.enemies.push(e)
  if (id === 'dragon') { g.dragonPath = Array.from({ length: 200 }, () => ({ x: p.x, y: p.y })); for (let i = 1; i <= 12; i++) { const s = addEnemySegment(g, e, i); s.x = p.x; s.y = p.y } }
  g.events.push({ type: 'boss', x: e.x, y: e.y, text: info.name })
}

function addEnemySegment(g: Game, head: Enemy, index: number): Enemy {
  const s: Enemy = { id: g.nextId++, kind: 'boss', boss: 'dragon', x: head.x, y: head.y, vx: 0, vy: 0, r: index === 12 ? 20 : 28, hp: 1, maxHp: 1, speed: 0, dmg: 16, age: 0, cd: 0, state: 'segment', timer: 0, hits: {}, value: 0, segment: index, leader: head.id, flash: 0 }
  g.enemies.push(s)
  return s
}

/** City legends: walking up to a landmark tells its story, and some leave a small gift. */
function legends(g: Game, dt: number) {
  for (const k in g.legendCd) g.legendCd[k] = Math.max(0, g.legendCd[k] - dt)
  g.minorGap = Math.max(0, g.minorGap - dt); g.legendGap = Math.max(0, g.legendGap - dt)
  g.obstacles.forEach((o, i) => {
    const lg = g.city.legends.find(l => l.look === o.look)
    if (!lg || g.legendGap > 0 || (g.legendCd[i] ?? 0) > 0 || (lg.minor && g.minorGap > 0)) return
    const ox = o.kind === 'circle' ? o.x : o.x + o.w / 2, oy = o.kind === 'circle' ? o.y : o.y + o.h / 2
    if (Math.hypot(g.mike.x - ox, g.mike.y - oy) > lg.radius + (o.kind === 'circle' ? o.r : Math.max(o.w, o.h) / 2)) return
    g.legendCd[i] = lg.cooldown
    if (lg.minor) g.minorGap = 18
    g.legendGap = 4  // one story at a time, so the bubbles don't pile up
    const n = Math.floor(g.rnd() * lg.lines.length)
    g.events.push({ type: 'legend', x: ox, y: oy - 60, text: lg.lines[n], color: '#bfe6ff' })
    if (lg.gift === 'coin') for (let j = 0; j < 5; j++) { const a = (j / 5) * Math.PI * 2; g.pickups.push({ id: g.nextId++, kind: 'billete', x: g.mike.x + Math.cos(a) * 34, y: g.mike.y + Math.sin(a) * 34, value: 4 }) }
    if (lg.gift === 'heal') g.mike.hp = Math.min(g.mike.maxHp, g.mike.hp + 15)
  })
}

function director(g: Game, dt: number) {
  runPatterns(g)
  legends(g, dt)
  if (!g.minibossSpawned && g.time >= g.miniAt) { g.minibossSpawned = true; spawnBoss(g, g.city.miniboss.id) }
  if (!g.bossSpawned && g.time >= g.city.duration) { g.bossSpawned = true; g.bossAlive = true; spawnBoss(g, g.city.boss) }
  const living = g.enemies.length
  // During the final boss the crowd thins out so the fight stays readable.
  const rate = (g.city.spawnBase + g.city.spawnRamp * minuteOf(g)) * heatRules(g.heat).crowd * (g.bossSpawned ? 0.35 : 1)
  if (living >= g.city.cap) return
  g.spawnAcc += rate * dt
  const pool = g.city.waves.filter(w => w.at <= g.time), total = pool.reduce((s, w) => s + w.weight, 0)
  while (g.spawnAcc >= 1) {
    g.spawnAcc -= 1
    let pick = g.rnd() * total
    const w = pool.find(x => (pick -= x.weight) < 0) ?? pool[0]
    spawnOne(g, w.kind)
  }
}

/* ───────────── Geometry ───────────── */

export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
function blocked(g: Game, x: number, y: number, r: number) {
  return g.obstacles.some(o => o.kind === 'circle' ? Math.hypot(o.x - x, o.y - y) < o.r + r : x > o.x - r && x < o.x + o.w + r && y > o.y - r && y < o.y + o.h + r)
}
/**
 * Obstacles never move, so each game keeps them in a coarse grid (MM41): pushing a crowd of 200 out of
 * walls looks at the few obstacles around each body instead of every obstacle on the map.
 */
const GRID = 240, grids = new WeakMap<Obstacle[], Map<number, Obstacle[]>>()
function nearObstacles(g: Game, x: number, y: number) {
  let grid = grids.get(g.obstacles)
  if (!grid) {
    grid = new Map()
    for (const o of g.obstacles) {
      const x0 = o.kind === 'circle' ? o.x - o.r : o.x, x1 = o.kind === 'circle' ? o.x + o.r : o.x + o.w
      const y0 = o.kind === 'circle' ? o.y - o.r : o.y, y1 = o.kind === 'circle' ? o.y + o.r : o.y + o.h
      for (let i = Math.floor((x0 - 80) / GRID); i <= Math.floor((x1 + 80) / GRID); i++) for (let j = Math.floor((y0 - 80) / GRID); j <= Math.floor((y1 + 80) / GRID); j++) {
        const k = i * 4096 + j, cell = grid.get(k); if (cell) cell.push(o); else grid.set(k, [o])
      }
    }
    grids.set(g.obstacles, grid)
  }
  return grid.get(Math.floor(x / GRID) * 4096 + Math.floor(y / GRID)) ?? NONE
}
const NONE: Obstacle[] = []

function pushOut(g: Game, b: { x: number; y: number; r: number }) {
  for (const o of nearObstacles(g, b.x, b.y)) {
    if (o.kind === 'circle') {
      const dx = b.x - o.x, dy = b.y - o.y, d = Math.hypot(dx, dy), min = o.r + b.r
      if (d < min && d > 0.0001) { b.x = o.x + dx / d * min; b.y = o.y + dy / d * min }
    } else {
      const cx = clamp(b.x, o.x, o.x + o.w), cy = clamp(b.y, o.y, o.y + o.h), dx = b.x - cx, dy = b.y - cy, d = Math.hypot(dx, dy)
      if (d < b.r) {
        if (d > 0.0001) { b.x = cx + dx / d * b.r; b.y = cy + dy / d * b.r }
        else { const l = b.x - o.x, r = o.x + o.w - b.x, t = b.y - o.y, bt = o.y + o.h - b.y, m = Math.min(l, r, t, bt); if (m === l) b.x = o.x - b.r; else if (m === r) b.x = o.x + o.w + b.r; else if (m === t) b.y = o.y - b.r; else b.y = o.y + o.h + b.r }
      }
    }
  }
  b.x = clamp(b.x, b.r, MAP - b.r); b.y = clamp(b.y, b.r, MAP - b.r)
}

function nearest(g: Game, x: number, y: number, range: number, skip: number[] = []) {
  let best: Enemy | null = null, bd = range * range
  for (const e of g.enemies) {
    if (e.hp <= 0 || skip.includes(e.id) || e.state === 'segment') continue
    const d = (e.x - x) ** 2 + (e.y - y) ** 2
    if (d < bd) { bd = d; best = e }
  }
  return best
}

/* ───────────── Weapons ───────────── */

/** What each weapon does at levels 1 to 5 and in its special version. The game and the cards read the same numbers. */
export const STATS = {
  fajo: { n: [1, 1, 2, 2, 3, 5], dmg: [12, 14, 15, 16, 17, 19], pierce: [0, 0, 0, 1, 1, 3] },
  lluvia: { n: [6, 7, 8, 10, 12, 16], dmg: [7, 8, 9, 11, 13, 16], every: [1.9, 1.75, 1.6, 1.45, 1.3, 0.9] },
  cadena: { n: [1, 2, 3, 3, 4, 5], dmg: [8, 10, 12, 14, 17, 24], reach: [72, 72, 72, 84, 84, 98] },
  monedas: { n: [1, 1, 1, 1, 1, 3], dmg: [10, 12, 14, 16, 19, 21], bounces: [2, 3, 4, 5, 6, 9], every: [1.5, 1.4, 1.3, 1.2, 1.05, 0.95] },
  impresora: { n: [1, 1, 1, 1, 1, 3], dmg: [6, 7, 8, 9, 11, 13], life: [4, 4.5, 5, 5.5, 6.5, 7], every: [7.5, 7, 6.5, 6, 5.5, 5] },
  maletin: { dmg: [20, 24, 28, 32, 38, 56], reach: [62, 70, 78, 86, 96, 150], every: [2.5, 2.3, 2.1, 1.9, 1.7, 1.5] },
  guardas: { n: [2, 2, 3, 3, 4, 5], dmg: [11, 13, 15, 18, 22, 32], shield: [14, 13, 12, 10, 9, 6] },
} as const
/** A briefcase does this many times more to a boss, a coin hits this much harder after each bounce, and a printer calls zombis from this far. */
export const BOSS_BLAST = 4, BOUNCE_GAIN = 1.18, LURE = 150

function shoot(g: Game, s: Omit<Shot, 'id' | 'hit'>) { g.shots.push({ ...s, id: g.nextId++, hit: [] }) }

function fireWeapons(g: Game, dt: number) {
  const m = g.mike, cdm = cooldownMult(g), dm = damageMult(g)
  g.guardCd = Math.max(0, g.guardCd - dt); g.chainAngle += dt * 3.4; g.guardAngle -= dt * 1.9
  for (const w of g.weapons) {
    const L = w.level
    if (w.id === 'cadena' || w.id === 'guardas') continue
    w.cd -= dt
    if (w.cd > 0) continue
    if (w.id === 'fajo') {
      const t = nearest(g, m.x, m.y, 460); w.cd = 0.5 * cdm
      if (!t) { w.cd = 0.1; continue }
      const n = STATS.fajo.n[L - 1], base = Math.atan2(t.y - m.y, t.x - m.x)
      for (let i = 0; i < n; i++) { const a = base + (i - (n - 1) / 2) * 0.16; shoot(g, { from: 'mike', kind: 'billete', x: m.x, y: m.y, vx: Math.cos(a) * 540, vy: Math.sin(a) * 540, r: 7, dmg: STATS.fajo.dmg[L - 1] * dm, life: 1, pierce: STATS.fajo.pierce[L - 1], bounces: 0 }) }
    } else if (w.id === 'lluvia') {
      w.cd = STATS.lluvia.every[L - 1] * cdm
      const n = STATS.lluvia.n[L - 1], off = g.rnd() * Math.PI
      for (let i = 0; i < n; i++) { const a = off + (i / n) * Math.PI * 2; shoot(g, { from: 'mike', kind: 'billete', x: m.x, y: m.y, vx: Math.cos(a) * 400, vy: Math.sin(a) * 400, r: 7, dmg: STATS.lluvia.dmg[L - 1] * dm, life: 0.75, pierce: L >= FUSION_LEVEL ? 1 : 0, bounces: 0 }) }
    } else if (w.id === 'monedas') {
      const t = nearest(g, m.x, m.y, 420); w.cd = STATS.monedas.every[L - 1] * cdm
      if (!t) { w.cd = 0.2; continue }
      const base = Math.atan2(t.y - m.y, t.x - m.x), n = STATS.monedas.n[L - 1]
      for (let i = 0; i < n; i++) { const a = base + (i - (n - 1) / 2) * 0.35; shoot(g, { from: 'mike', kind: 'moneda', x: m.x, y: m.y, vx: Math.cos(a) * 480, vy: Math.sin(a) * 480, r: 6, dmg: STATS.monedas.dmg[L - 1] * dm, life: 1.4, pierce: 0, bounces: STATS.monedas.bounces[L - 1] }) }
    } else if (w.id === 'impresora') {
      w.cd = STATS.impresora.every[L - 1] * cdm
      g.turrets.push({ x: m.x, y: m.y, life: STATS.impresora.life[L - 1], cd: 0 })
    } else if (w.id === 'maletin') {
      const t = nearest(g, m.x, m.y, 380); w.cd = STATS.maletin.every[L - 1] * cdm
      if (!t) { w.cd = 0.3; continue }
      shoot(g, { from: 'mike', kind: 'maletin', x: m.x, y: m.y, vx: 0, vy: 0, r: 10, dmg: STATS.maletin.dmg[L - 1] * dm, life: 0.65, pierce: 99, bounces: 0, tx: t.x, ty: t.y, t: 0, total: 0.65, radius: STATS.maletin.reach[L - 1] })
    }
  }
  // Printers shoot like a small fajo.
  for (const tu of g.turrets) {
    tu.life -= dt; tu.cd -= dt
    if (tu.cd > 0) continue
    const lv = g.weapons.find(w => w.id === 'impresora')?.level ?? 1, t = nearest(g, tu.x, tu.y, 380)
    tu.cd = 0.36
    if (!t) continue
    const base = Math.atan2(t.y - tu.y, t.x - tu.x), n = STATS.impresora.n[lv - 1]
    for (let i = 0; i < n; i++) { const a = base + (i / n) * Math.PI * 2; shoot(g, { from: 'mike', kind: 'billete', x: tu.x, y: tu.y, vx: Math.cos(a) * 500, vy: Math.sin(a) * 500, r: 6, dmg: STATS.impresora.dmg[lv - 1] * dm, life: 0.9, pierce: 0, bounces: 0 }) }
  }
  g.turrets = g.turrets.filter(t => t.life > 0)
}

/** Orbit weapons: positions are derived from the angle so the renderer can draw the same thing. */
export function orbiters(g: Game) {
  const out: { x: number; y: number; r: number; kind: 'cadena' | 'guarda'; dmg: number }[] = [], dm = damageMult(g)
  for (const w of g.weapons) {
    if (w.id === 'cadena') { const n = STATS.cadena.n[w.level - 1], rad = STATS.cadena.reach[w.level - 1]; for (let i = 0; i < n; i++) { const a = g.chainAngle + (i / n) * Math.PI * 2; out.push({ x: g.mike.x + Math.cos(a) * rad, y: g.mike.y + Math.sin(a) * rad, r: 15, kind: 'cadena', dmg: STATS.cadena.dmg[w.level - 1] * dm }) } }
    if (w.id === 'guardas') { const n = STATS.guardas.n[w.level - 1]; for (let i = 0; i < n; i++) { const a = g.guardAngle + (i / n) * Math.PI * 2; out.push({ x: g.mike.x + Math.cos(a) * 118, y: g.mike.y + Math.sin(a) * 118, r: 20, kind: 'guarda', dmg: STATS.guardas.dmg[w.level - 1] * dm }) } }
  }
  return out
}

/* ───────────── Damage ───────────── */

function damage(g: Game, e: Enemy, amount: number, push = 0, fromX = g.mike.x, fromY = g.mike.y, blast = false) {
  if (e.hp <= 0) return
  // Dragon segments pass half the damage to the head.
  if (e.state === 'segment') { const head = g.enemies.find(h => h.id === e.leader); if (head) { e.flash = 0.08; damage(g, head, amount * 0.5, 0, fromX, fromY, blast) } return }
  e.hp -= amount; e.flash = 0.08
  if (push && e.kind !== 'boss') { const a = Math.atan2(e.y - fromY, e.x - fromX); e.x += Math.cos(a) * push; e.y += Math.sin(a) * push }
  if (e.kind === 'boss') charge(g, amount * 0.02)
  if (e.hp <= 0) kill(g, e, fromX, fromY, blast)
}

/** Fills the DROP and says so once, when it gets to the top. */
function charge(g: Game, amount: number) {
  const before = g.drop; g.drop = Math.min(100, before + amount)
  if (before < 100 && g.drop >= 100) g.events.push({ type: 'ready', x: g.mike.x, y: g.mike.y })
}

function kill(g: Game, e: Enemy, fromX: number, fromY: number, blast: boolean) {
  g.kills++; charge(g, e.kind === 'boss' ? 25 : 1.1)
  g.events.push({ type: 'kill', x: e.x, y: e.y, color: e.kind === 'boss' ? '#ffd23f' : '#9be564', r: e.r, id: e.id, kind: e.kind, fromX, fromY, blast })
  const value = e.value
  if (e.kind === 'boss') {
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; g.pickups.push({ id: g.nextId++, kind: 'billete', x: e.x + Math.cos(a) * 40, y: e.y + Math.sin(a) * 40, value: 4 }) }
    g.pickups.push({ id: g.nextId++, kind: 'agua', x: e.x, y: e.y, value: 40 })
    // Intermediate bosses leave a safe full of upgrades.
    if (e.boss !== g.city.boss) g.pickups.push({ id: g.nextId++, kind: 'caja', x: e.x, y: e.y + 30, value: 1 })
    if (e.boss === 'dragon') for (const s of g.enemies) if (s.leader === e.id && s.state === 'segment') s.hp = 0
    g.events.push({ type: 'bossdown', x: e.x, y: e.y, r: e.r, id: e.id })
    // MM43: the final boss's fall gets a beat of its own: the street drops with it, Mike can't be hurt,
    // and the win screen waits 1.2 s so the slow motion and the money rain play out.
    if (e.boss === g.city.boss) {
      g.bossAlive = false; g.winAt = g.time + 1.2; g.mike.invuln = 9
      for (const z of g.enemies) if (z.hp > 0 && z.kind !== 'boss') { z.hp = 0; g.events.push({ type: 'kill', x: z.x, y: z.y, color: '#9be564', r: z.r, id: z.id, kind: z.kind, fromX: e.x, fromY: e.y, blast: true }) }
    }
    return
  }
  g.pickups.push({ id: g.nextId++, kind: 'billete', x: e.x, y: e.y, value })
  if (e.kind === 'mochila' && g.rnd() < 0.25) g.pickups.push({ id: g.nextId++, kind: 'agua', x: e.x + 10, y: e.y, value: 20 })
  else if (e.kind === 'mochila' && g.rnd() < 0.08) g.pickups.push({ id: g.nextId++, kind: 'caja', x: e.x + 10, y: e.y, value: 1 })
  if (e.kind === 'guia') for (const f of g.enemies) if (f.leader === e.id) f.leader = undefined
}

function hurtMike(g: Game, amount: number, x: number, y: number) {
  const m = g.mike
  if (m.invuln > 0 || amount <= 0 || g.phase !== 'playing') return
  // The bodyguards take one for him every so often.
  const guards = g.weapons.find(w => w.id === 'guardas')
  if (guards && g.guardCd <= 0) {
    g.guardCd = STATS.guardas.shield[guards.level - 1]; m.invuln = 0.6
    g.events.push({ type: 'boom', x: m.x, y: m.y, color: '#ffd23f', r: 58 }, { type: 'quip', x: m.x, y: m.y - 60, text: '¡Golpe parado!', color: '#ffd23f', mike: true })
    return
  }
  m.hp -= amount * g.city.dmg * heatRules(g.heat).blow; m.invuln = 0.8
  g.events.push({ type: 'hurt', x, y })
  // La fianza: once per run Mike pays his way out, with a breather to escape the crowd.
  if (m.hp <= 0 && g.perks.fianza > 0 && !g.bailUsed) {
    g.bailUsed = true; m.hp = m.maxHp / 2; m.invuln = 2.5
    for (const e of g.enemies) if (e.hp > 0 && e.kind !== 'boss') { const a = Math.atan2(e.y - m.y, e.x - m.x), d = Math.hypot(e.x - m.x, e.y - m.y); if (d < 220) { e.x += Math.cos(a) * (220 - d); e.y += Math.sin(a) * (220 - d) } }
    g.events.push({ type: 'boom', x: m.x, y: m.y, color: '#ffd23f', r: 220 }, { type: 'quip', x: m.x, y: m.y - 60, text: '¡FIANZA PAGADA!', color: '#ffd23f', mike: true })
    return
  }
  if (m.hp > 0 && m.hp < m.maxHp * 0.35) mikeSays(g, MIKE_LINES.hurt, 0.5)
  if (m.hp <= 0) { m.hp = 0; g.phase = 'lost'; g.events.push({ type: 'lose', x: m.x, y: m.y, text: '¡Te han liado!' }) }
}

/* ───────────── Enemy behaviour ───────────── */

function seek(e: Enemy, tx: number, ty: number, speed = e.speed) {
  const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy) || 1
  e.vx = dx / d * speed; e.vy = dy / d * speed
}

function zombiShot(g: Game, kind: string, x: number, y: number, a: number, speed: number, dmg: number, r = 8, life = 2.2) {
  shoot(g, { from: 'zombi', kind, x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r, dmg, life, pierce: 0, bounces: 0 })
}

function ring(g: Game, e: Enemy, n: number, speed: number, kind: string, dmg: number, offset = 0) {
  for (let i = 0; i < n; i++) zombiShot(g, kind, e.x, e.y, offset + (i / n) * Math.PI * 2, speed, dmg)
}

function quip(g: Game, e: Enemy, chance = 1) {
  if (g.quipCd > 0 || g.rnd() > chance) return
  const lines = e.kind !== 'boss' && g.rnd() < 0.35 ? CITY_QUIPS[g.city.id] : QUIPS[e.boss ?? (e.kind as EnemyKind)]
  if (!lines) return
  g.quipCd = e.kind === 'boss' ? 1.5 : 2.4
  g.events.push({ type: 'quip', x: e.x, y: e.y - e.r - 14, text: lines[Math.floor(g.rnd() * lines.length)], color: e.kind === 'boss' ? '#ffd23f' : '#f3efe4' })
}

const outOfSight = (g: Game, e: Enemy) => Math.abs(e.x - g.mike.x) > g.view.w / 2 + 160 || Math.abs(e.y - g.mike.y) > g.view.h / 2 + 160
function updateEnemy(g: Game, e: Enemy, dt: number, byId: Map<number, Enemy>) {
  const m = g.mike, dist = Math.hypot(m.x - e.x, m.y - e.y)
  e.age += dt; e.cd -= dt; e.timer -= dt; e.flash = Math.max(0, e.flash - dt)
  if (dist < 260 && e.kind !== 'boss') quip(g, e, 0.004)
  switch (e.kind) {
    case 'pesado': case 'mochila': {
      // A machine that prints money is more interesting than Mike.
      const t = g.turrets.find(t => Math.hypot(t.x - e.x, t.y - e.y) < LURE); e.lured = Boolean(t)
      if (!t) seek(e, m.x, m.y); else seek(e, t.x, t.y, Math.hypot(t.x - e.x, t.y - e.y) > e.r + 22 ? e.speed : 1)
      break
    }
    case 'prestame':
      if (e.state === 'flee') { seek(e, e.x * 2 - m.x, e.y * 2 - m.y, e.speed * 1.2); if (e.timer <= 0) e.state = 'go' } else seek(e, m.x, m.y)
      break
    case 'selfi':
      if (e.state === 'aim') { e.vx = e.vy = 0; if (e.timer <= 0) { zombiShot(g, 'flash', e.x, e.y, Math.atan2(m.y - e.y, m.x - e.x), 290, Math.round(5 * (1 + 0.08 * minuteOf(g))), 9); e.state = 'go'; e.cd = 2.6 + g.rnd() } }
      else if (dist > 240) seek(e, m.x, m.y)
      else { e.vx *= 0.9; e.vy *= 0.9; if (e.cd <= 0) { e.state = 'aim'; e.timer = 0.6; quip(g, e, 0.4) } }
      break
    case 'patinete':
      if (e.state !== 'cross') aimScooter(g, e)
      if (e.age > 7 && outOfSight(g, e)) e.hp = -1
      break
    case 'guia': seek(e, m.x + Math.sin(e.age * 1.3) * 120, m.y + Math.cos(e.age * 1.1) * 120); break
    case 'excursion': {
      const lead = e.leader ? byId.get(e.leader) : undefined
      if (lead && lead.hp > 0) { const d = Math.hypot(lead.x - e.x, lead.y - e.y); seek(e, lead.x, lead.y, d > 22 ? Math.max(e.speed, lead.speed * 1.1) * Math.min(1.6, d / 22) : 0) }
      else seek(e, m.x, m.y)
      break
    }
    case 'foto': seek(e, m.x, m.y); break
    case 'timbre': {
      // Rings round Mike while closing in, then cuts through.
      const a = Math.atan2(e.y - m.y, e.x - m.x), dir = e.state === 'ccw' ? -1 : 1, want = Math.max(40, 180 - e.age * 22)
      const tx = m.x + Math.cos(a + dir * 0.5) * want, ty = m.y + Math.sin(a + dir * 0.5) * want
      // After ten seconds he rides off for good, and only goes once nobody can see him.
      if (e.age > 10) { if (e.state !== 'cross') { e.state = 'cross'; seek(e, e.x * 2 - m.x, e.y * 2 - m.y, e.speed * 1.4) } if (outOfSight(g, e) || e.age > 25) e.hp = -1 }
      else seek(e, tx, ty)
      break
    }
    case 'taichi': {
      // Slow, slow… he stops, points where he is going, and a sudden step.
      if (e.state === 'dash') { if (e.timer <= 0) { e.state = 'go'; e.cd = 2 + g.rnd() * 1.5 } }
      else if (e.state === 'aim') { e.vx = e.vy = 0; if (e.timer <= 0) { seek(e, e.aimX ?? m.x, e.aimY ?? m.y, e.speed * 7); e.state = 'dash'; e.timer = TAICHI_DASH } }
      else { seek(e, m.x, m.y, e.speed * 0.7); if (e.cd <= 0 && dist < 300) { e.state = 'aim'; e.timer = TAICHI_WARN; e.aimX = m.x; e.aimY = m.y; e.vx = e.vy = 0; quip(g, e, 0.3) } }
      break
    }
    case 'boss': updateBoss(g, e, dist, byId); break
  }
  if (e.state !== 'segment') { e.x += e.vx * dt; e.y += e.vy * dt }
  if (e.kind !== 'patinete' && e.state !== 'segment' && !(e.boss === 'dragon')) pushOut(g, e)
  // Contact with Mike.
  if (dist < e.r + m.r + 2 && e.hp > 0) {
    if (e.kind === 'foto') {
      if (m.rootImmune <= 0) { m.rooted = 0.7; m.rootImmune = 2.2; g.events.push({ type: 'quip', x: e.x, y: e.y - 26, text: '¡Clic! ¡Gracias!', color: '#ffffff' }); g.events.push({ type: 'boom', x: e.x, y: e.y, color: '#ffffff', r: 50 }); e.hp = -1 }
    } else if (e.kind === 'prestame' && e.state !== 'flee') {
      const stolen = Math.min(m.xp, 3); m.xp -= stolen; g.purse = Math.max(0, g.purse - stolen); m.money = Math.floor(g.purse)
      hurtMike(g, e.dmg, e.x, e.y); e.state = 'flee'; e.timer = 2
      g.events.push({ type: 'quip', x: e.x, y: e.y - 26, text: stolen ? `−${stolen} € ¡Gracias, crack!` : '¿Nada? Vaya…', color: '#ffd23f' })
    } else hurtMike(g, e.dmg, e.x, e.y)
  }
}

/** The taichi step: how long he points before it, and how long it lasts. */
export const TAICHI_WARN = 0.45, TAICHI_DASH = 0.35
/** Every boss burst is announced this long before it leaves. */
export const BURST_WARN = 0.6
function windUp(g: Game, e: Enemy) { e.wind = BURST_WARN; e.aimX = g.mike.x; e.aimY = g.mike.y; g.events.push({ type: 'windup', x: e.x, y: e.y, r: e.r }) }
function burst(g: Game, e: Enemy, angry: boolean) {
  if (e.boss === 'turista') ring(g, e, angry ? 12 : 8, 230, 'mapa', 9, e.age)
  else if (e.boss === 'tapon') ring(g, e, angry ? 20 : 14, 210, 'claxon', 10, e.age)
  else if (e.boss === 'dragon') ring(g, e, angry ? 24 : 18, 220, 'chispa', 11, e.age)
  // The fan goes where Mike was when the guide raised the flag.
  else for (let a = Math.atan2((e.aimY ?? 0) - e.y, (e.aimX ?? 0) - e.x), i = -2; i <= 2; i++) zombiShot(g, 'banderin', e.x, e.y, a + i * 0.2, 280, 10)
}

function updateBoss(g: Game, e: Enemy, dist: number, byId: Map<number, Enemy>) {
  const m = g.mike, angry = e.hp < e.maxHp / 2 || heatRules(g.heat).angry
  // MM43: crossing half health is announced, so the second phase reads as a change, not as a random speed-up.
  if (angry && !e.raged && e.state !== 'segment') { e.raged = true; e.cd = Math.min(e.cd, 0.8); g.events.push({ type: 'rage', x: e.x, y: e.y, r: e.r, text: BOSS_INFO[e.boss ?? 'tapon'].name }) }
  if (e.state === 'segment') {
    const head = e.leader ? byId.get(e.leader) : undefined
    if (!head || head.hp <= 0) { e.hp = 0; return }
    const p = g.dragonPath[Math.min(g.dragonPath.length - 1, (e.segment ?? 1) * 6)]
    e.x = p.x; e.y = p.y
    return
  }
  // A boss on foot can get wedged between houses. Three seconds out of reach and it comes back in from the edge
  // of the screen, so the end of a city is a fight and not a search.
  if (e.boss !== 'dragon') {
    e.lost = dist > Math.max(460, Math.hypot(g.view.w, g.view.h) / 2) ? (e.lost ?? 0) + STEP : 0
    if (e.lost > 3 && e.state !== 'charge') {
      const p = edgePoint(g, 20, e.r); e.x = p.x; e.y = p.y; e.lost = 0; e.wind = 0; e.state = 'chase'; e.cd = Math.max(e.cd, 1)
      g.events.push({ type: 'situation', x: e.x, y: e.y, text: `¡VUELVE ${BOSS_INFO[e.boss ?? 'tapon'].name}!`, color: '#ff4a3d' }, { type: 'boom', x: e.x, y: e.y, color: '#fff1c8', r: e.r * 1.6 })
    }
  }
  if (e.wind) { e.wind = Math.max(0, e.wind - STEP); if (!e.wind) burst(g, e, angry) }
  if (e.boss === 'turista') {
    seek(e, m.x, m.y, 64)
    if (e.cd <= 0) { e.cd = angry ? 2.6 : 3.6; windUp(g, e); quip(g, e) }
    if (e.timer <= 0) { e.timer = 6; for (let i = 0; i < 4; i++) addEnemy(g, 'pesado', e.x + (i - 1.5) * 30, e.y + 40) }
  } else if (e.boss === 'tapon') {
    if (e.state === 'chase') {
      seek(e, m.x, m.y, angry ? 80 : 58)
      if (e.cd <= 0) { e.state = 'aim'; e.timer = angry ? 0.6 : 0.85; e.aimX = m.x; e.aimY = m.y; quip(g, e) }
    } else if (e.state === 'aim') {
      e.vx = e.vy = 0
      if (e.timer <= 0) { e.state = 'charge'; e.timer = 0.85; const a = Math.atan2((e.aimY ?? m.y) - e.y, (e.aimX ?? m.x) - e.x); e.vx = Math.cos(a) * 560; e.vy = Math.sin(a) * 560 }
    } else if (e.state === 'charge') {
      if (e.timer <= 0) {
        e.state = 'chase'; e.cd = angry ? 1.6 : 2.4
        windUp(g, e)
        if (angry) for (let i = 0; i < 3; i++) spawnOne(g, 'patinete')
      }
    }
  } else if (e.boss === 'banderin') {
    if (dist < 220) seek(e, e.x * 2 - m.x, e.y * 2 - m.y, 90); else seek(e, m.x, m.y, 80)
    if (e.cd <= 0) { e.cd = angry ? 1.6 : 2.2; windUp(g, e); quip(g, e, 0.5) }
    if (e.timer <= 0) { e.timer = angry ? 4 : 5.5; const lead = excursion(g, angry ? 8 : 6); lead.x = e.x + 40; lead.y = e.y }
  } else if (e.boss === 'dragon') {
    // The head weaves towards Mike; the body follows its path and hurts on contact.
    const speed = angry ? 205 : 150, a = Math.atan2(m.y - e.y, m.x - e.x) + Math.sin(e.age * 2.2) * 0.8
    e.vx = Math.cos(a) * speed; e.vy = Math.sin(a) * speed
    e.x = clamp(e.x, 40, MAP - 40); e.y = clamp(e.y, 40, MAP - 40)
    // The body follows by distance, not by time, so it stays stretched out even when the head slows or turns.
    { const last = g.dragonPath[0]; if (!last || Math.hypot(e.x - last.x, e.y - last.y) >= 7) { g.dragonPath.unshift({ x: e.x, y: e.y }); g.dragonPath.length = 200 } }
    if (e.cd <= 0) {
      e.cd = angry ? 2.6 : 3.4
      const n = angry ? 8 : 5
      for (let i = 0; i < n; i++) { const r = 40 + g.rnd() * 150, b = g.rnd() * Math.PI * 2; g.warnings.push({ x: m.x + Math.cos(b) * r * (i ? 1 : 0), y: m.y + Math.sin(b) * r * (i ? 1 : 0), r: 46, t: 0, total: 1.1, dmg: 16 }) }
      quip(g, e)
    }
    if (e.timer <= 0) { e.timer = angry ? 3.8 : 5; windUp(g, e) }
  }
}

/* ───────────── Step ───────────── */

export function step(g: Game, dt = STEP) {
  if (g.phase !== 'playing') return
  const m = g.mike
  g.time += dt; g.quipCd -= dt; g.mikeCd -= dt
  if (g.mike.money >= g.moneyMark) { g.moneyMark += 60; mikeSays(g, MIKE_LINES.money) }
  m.hp = Math.min(m.maxHp, m.hp + dt * (0.4 + 0.3 * passive(g, 'agua')))
  m.invuln = Math.max(0, m.invuln - dt); m.rooted = Math.max(0, m.rooted - dt); m.rootImmune = Math.max(0, m.rootImmune - dt)
  // Movement.
  const speed = m.speed * (1 + 0.08 * passive(g, 'zapatillas')) * (m.rooted > 0 ? 0 : 1)
  const ix = clamp(g.input.x, -1, 1), iy = clamp(g.input.y, -1, 1), il = Math.hypot(ix, iy), k = il > 1 ? 1 / il : 1
  m.x += ix * k * speed * dt; m.y += iy * k * speed * dt
  if (ix < -0.1) m.face = -1; else if (ix > 0.1) m.face = 1
  pushOut(g, m)

  if (g.winAt) { if (g.time >= g.winAt) { g.phase = 'won'; g.events.push({ type: 'win', x: m.x, y: m.y, text: `¡${g.city.name} LIMPIA!` }) } } else director(g, dt)
  fireWeapons(g, dt)

  const byId = new Map(g.enemies.map(e => [e.id, e]))
  for (const e of g.enemies) if (e.hp > 0) updateEnemy(g, e, dt, byId)
  separate(g)

  // Orbiting weapons.
  for (const o of orbiters(g)) for (const e of g.enemies) {
    if (e.hp <= 0) continue
    if ((e.x - o.x) ** 2 + (e.y - o.y) ** 2 > (e.r + o.r) ** 2) continue
    const key = o.kind, last = e.hits[key] ?? -9
    if (g.time - last < (o.kind === 'guarda' ? 0.6 : 0.45)) continue
    e.hits[key] = g.time
    damage(g, e, o.dmg, o.kind === 'guarda' ? 36 : 10, m.x, m.y)
  }

  updateShots(g, dt)
  if (g.wave) sweep(g, g.wave, dt)

  // Firecracker warnings.
  for (const w of g.warnings) { w.t += dt; if (w.t >= w.total) { g.events.push({ type: 'boom', x: w.x, y: w.y, color: '#ff4a3d', r: w.r }); if (Math.hypot(m.x - w.x, m.y - w.y) < w.r + m.r) hurtMike(g, w.dmg, w.x, w.y) } }
  g.warnings = g.warnings.filter(w => w.t < w.total)

  // Pickups.
  const pr = pickupRadius(g)
  for (const p of g.pickups) {
    const d = Math.hypot(m.x - p.x, m.y - p.y)
    if (d < pr) { const s = Math.max(260, 900 - d * 4) * dt; p.x += (m.x - p.x) / (d || 1) * s; p.y += (m.y - p.y) / (d || 1) * s }
    if (d < m.r + 8) {
      p.value = -p.value
      if (p.kind === 'caja') openChest(g, p.x, p.y)
      else if (p.kind === 'agua') { m.hp = Math.min(m.maxHp, m.hp - p.value); g.events.push({ type: 'quip', x: m.x, y: m.y - 30, text: '¡Hidratado!', color: '#6bd5ff', mike: true }) }
      else { m.xp -= p.value; g.purse -= p.value * heatRules(g.heat).pay; m.money = Math.floor(g.purse); g.events.push({ type: 'pickup', x: p.x, y: p.y, r: -p.value }) }
    }
  }
  g.pickups = g.pickups.filter(p => p.value > 0)
  tidyMoney(g)

  // Stragglers far off the screen are dropped, but never a boss: losing the final boss made the city unwinnable (MM49).
  g.enemies = g.enemies.filter(e => e.hp > 0 && (e.kind === 'boss' || (Math.abs(e.x - m.x) < 2600 && Math.abs(e.y - m.y) < 2600)))

  // Level up. MM41: the crowd is ~1.7x denser, so each level needs 1.4x the experience.
  while (m.xp >= m.xpNext) { m.xp -= m.xpNext; m.level++; m.xpNext = Math.round((3 + m.level * 2.5 + m.level * m.level * 0.15) * 1.4); g.pendingLevels++ }
  // Once the final boss is down the run is won: no card gets in the way of his fall.
  if (g.pendingLevels > 0 && g.phase === 'playing' && !g.winAt) openLevelUp(g)
}

/** Too much on the street: the oldest bills join the pile next to them. Nothing is lost, and safes and water stay. */
export const MAX_PICKUPS = 400
function tidyMoney(g: Game) {
  let extra = g.pickups.length - MAX_PICKUPS
  if (extra <= 0) return
  const gone = new Set<number>()
  for (const p of g.pickups) {
    if (extra <= 0) break
    if (p.kind !== 'billete') continue
    let best: Pickup | null = null, bd = Infinity
    for (const o of g.pickups) if (o !== p && o.kind === 'billete' && !gone.has(o.id)) { const d = (o.x - p.x) ** 2 + (o.y - p.y) ** 2; if (d < bd) { bd = d; best = o } }
    if (!best) break
    best.value += p.value; gone.add(p.id); extra--
  }
  g.pickups = g.pickups.filter(p => !gone.has(p.id))
}

function separate(g: Game) {
  const cell = 40, grid = new Map<number, Enemy[]>()
  for (const e of g.enemies) { if (e.hp <= 0 || e.state === 'segment') continue; const key = Math.floor(e.x / cell) * 4096 + Math.floor(e.y / cell); const list = grid.get(key); if (list) list.push(e); else grid.set(key, [e]) }
  for (const e of g.enemies) {
    if (e.hp <= 0 || e.state === 'segment' || e.kind === 'boss') continue
    const cx = Math.floor(e.x / cell), cy = Math.floor(e.y / cell)
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      const list = grid.get((cx + dx) * 4096 + cy + dy); if (!list) continue
      for (const o of list) {
        if (o === e) continue
        const ox = e.x - o.x, oy = e.y - o.y, d = Math.hypot(ox, oy), min = e.r + o.r
        if (d < min && d > 0.001) { const push = (min - d) * (o.kind === 'boss' ? 1 : 0.5); e.x += ox / d * push; e.y += oy / d * push }
      }
    }
  }
}

function updateShots(g: Game, dt: number) {
  const m = g.mike, links = g.weapons.some(w => w.id === 'cadena') ? orbiters(g).filter(o => o.kind === 'cadena') : []
  for (const s of g.shots) {
    s.life -= dt
    if (s.kind === 'maletin') {
      s.t = (s.t ?? 0) + dt
      const k = Math.min(1, s.t / (s.total ?? 1))
      s.x += ((s.tx ?? s.x) - s.x) * Math.min(1, dt / Math.max(0.01, (s.total ?? 1) - s.t + dt))
      s.y += ((s.ty ?? s.y) - s.y) * Math.min(1, dt / Math.max(0.01, (s.total ?? 1) - s.t + dt))
      if (k >= 1) {
        s.life = -1
        const before = g.kills
        for (const e of g.enemies) if (Math.hypot(e.x - s.x, e.y - s.y) < (s.radius ?? 60) + e.r) damage(g, e, e.kind === 'boss' ? s.dmg * BOSS_BLAST : s.dmg, 28, s.x, s.y, true)
        g.events.push({ type: 'boom', x: s.x, y: s.y, color: '#ffd23f', r: s.radius, n: g.kills - before })
      }
      continue
    }
    s.x += s.vx * dt; s.y += s.vy * dt
    if (s.from === 'zombi') {
      if (links.some(o => Math.hypot(o.x - s.x, o.y - s.y) < o.r + s.r + 6)) { s.life = -1; g.events.push({ type: 'boom', x: s.x, y: s.y, color: '#ffd23f', r: 26 }); continue }
      if (Math.hypot(m.x - s.x, m.y - s.y) < m.r + s.r) { hurtMike(g, s.dmg, s.x, s.y); s.life = -1 }
      continue
    }
    for (const e of g.enemies) {
      if (e.hp <= 0 || s.hit.includes(e.id)) continue
      if ((e.x - s.x) ** 2 + (e.y - s.y) ** 2 > (e.r + s.r) ** 2) continue
      s.hit.push(e.id)
      damage(g, e, s.dmg, 6, s.x - s.vx, s.y - s.vy)
      g.events.push({ type: 'hit', x: s.x, y: s.y })
      if (s.bounces > 0) {
        s.bounces--; s.dmg *= BOUNCE_GAIN
        const next = nearest(g, s.x, s.y, 200, s.hit)
        if (next) { const a = Math.atan2(next.y - s.y, next.x - s.x), sp = Math.hypot(s.vx, s.vy); s.vx = Math.cos(a) * sp; s.vy = Math.sin(a) * sp; s.life = Math.max(s.life, 0.6); break }
        s.life = -1
      } else if (s.pierce > 0) s.pierce--
      else s.life = -1
      break
    }
  }
  g.shots = g.shots.filter(s => s.life > 0)
}

/* ───────────── Upgrades and DROP ───────────── */

/** True when the next level of this weapon is its special version. */
export const fusionReady = (g: Game, id: UpgradeId) => id in WEAPONS && g.weapons.find(w => w.id === id)?.level === MAX_LEVEL && passive(g, FUSIONS[id as WeaponId].with) > 0

export function upgradeOptions(g: Game): UpgradeId[] {
  const all: UpgradeId[] = []
  for (const id of Object.keys(WEAPONS) as WeaponId[]) { const w = g.weapons.find(x => x.id === id); if (w ? w.level < MAX_LEVEL || fusionReady(g, id) : g.weapons.length < MAX_SLOTS) all.push(id) }
  for (const id of Object.keys(PASSIVES) as PassiveId[]) { const p = g.passives.find(x => x.id === id); if (p ? p.level < MAX_LEVEL : g.passives.length < MAX_SLOTS) all.push(id) }
  return all
}

/** Odds of each card against a plain one. */
export const CARD_ODDS = { owned: 2, fuses: 1.7 }
/** Other cards for the same level, none of them repeated while there is something else to show. */
export function reroll(g: Game) {
  if (g.phase !== 'levelup' || g.rerolls <= 0 || upgradeOptions(g).length <= g.choices.length) return false
  g.rerolls--; deal(g, g.choices); return true
}
function openLevelUp(g: Game) {
  if (!deal(g)) return
  g.phase = 'levelup'
  g.events.push({ type: 'level', x: g.mike.x, y: g.mike.y, text: `NIVEL ${g.mike.level}` })
  mikeSays(g, MIKE_LINES.level, 0.6)
}
function deal(g: Game, seen: UpgradeId[] = []) {
  const all = upgradeOptions(g), fresh = all.filter(id => !seen.includes(id) || fusionReady(g, id)), pool = [...fresh]
  if (!pool.length) { g.pendingLevels = 0; g.mike.hp = Math.min(g.mike.maxHp, g.mike.hp + 20); return false }
  // Prefer new weapons early so the first minutes feel varied.
  const picks: UpgradeId[] = []
  // A special version is always on the table as soon as it is ready.
  const ready = pool.findIndex(id => fusionReady(g, id))
  if (ready >= 0) picks.push(pool.splice(ready, 1)[0])
  // What Mike already carries comes up more often, and so does the upgrade that fuses it: a run builds a plan.
  const weigh = (id: UpgradeId) => g.weapons.some(w => w.id === id) ? CARD_ODDS.owned : g.weapons.some(w => FUSIONS[w.id].with === id) && !passive(g, id as PassiveId) ? CARD_ODDS.fuses : 1
  while (picks.length < 3 && pool.length) {
    let at = g.rnd() * pool.reduce((n, id) => n + weigh(id), 0)
    const i = pool.findIndex(id => (at -= weigh(id)) < 0)
    picks.push(pool.splice(i < 0 ? pool.length - 1 : i, 1)[0])
  }
  for (const id of seen) if (picks.length < 3 && !picks.includes(id)) picks.push(id)
  g.choices = picks; return true
}

/** Mike talks too, but rarely: one line every few seconds at most. */
function mikeSays(g: Game, lines: string[], chance = 1) {
  if (g.mikeCd > 0 || g.rnd() > chance) return
  g.mikeCd = 7
  g.events.push({ type: 'quip', x: g.mike.x, y: g.mike.y - 70, text: lines[Math.floor(g.rnd() * lines.length)], color: '#d9b8ff', mike: true })
}

/** A safe: one, two or (rarely) three free upgrades, rolled like a slot machine. */
function openChest(g: Game, x: number, y: number) {
  const n = g.rnd() < 0.1 ? 3 : g.rnd() < 0.35 ? 2 : 1, items: UpgradeId[] = []
  for (let i = 0; i < n; i++) {
    const pool = upgradeOptions(g)
    if (!pool.length) { g.mike.hp = Math.min(g.mike.maxHp, g.mike.hp + 25); continue }
    const id = pool[Math.floor(g.rnd() * pool.length)]
    applyUpgrade(g, id); items.push(id)
  }
  g.events.push({ type: 'chest', x, y, items, text: n === 3 ? '¡JACKPOT!' : n === 2 ? '¡DOBLE!' : '¡PREMIO!' })
}

function applyUpgrade(g: Game, id: UpgradeId) {
  if (id in WEAPONS) { const w = g.weapons.find(x => x.id === id); if (w) w.level++; else g.weapons.push({ id: id as WeaponId, level: 1, cd: 0.2 }) }
  else {
    const p = g.passives.find(x => x.id === id); if (p) p.level++; else g.passives.push({ id: id as PassiveId, level: 1 })
    if (id === 'agua') { g.mike.maxHp += 20; g.mike.hp = Math.min(g.mike.maxHp, g.mike.hp + 30) }
  }
}

/** One line of a card: what changes and from what to what. Without `from` it is new. */
export type Gain = { label: string; from?: string; to: string }
/** What the next level of an upgrade really changes, with the same numbers the run uses. */
export function gainsOf(g: Game, id: UpgradeId): Gain[] {
  const L = levelOf(g, id), num = (v: number) => String(Math.round(v * 100) / 100).replace('.', ','), out: Gain[] = []
  const line = (label: string, table: readonly number[], show = num) => { const to = show(table[L]), from = L ? show(table[L - 1]) : undefined; if (from !== to && !(L === 0 && table[0] === 0)) out.push({ label, from, to }) }
  const dmg = (v: number) => num(Math.round(v * damageMult(g))), secs = (v: number) => `${num(v * cooldownMult(g))} s`
  if (id in WEAPONS) {
    if (L >= FUSION_LEVEL) return []
    const s = STATS[id as WeaponId], what = { fajo: 'Billetes', lluvia: 'Billetes', cadena: 'Eslabones', monedas: 'Monedas', impresora: 'Disparos', guardas: 'Escoltas', maletin: '' }[id as WeaponId]
    if ('n' in s && (L || s.n[0] > 1 || id === 'cadena')) line(what, s.n)
    if ('shield' in s) line('Para un golpe cada', s.shield, v => `${num(v)} s`)
    line('Daño', s.dmg, dmg)
    if ('bounces' in s) line('Rebotes', s.bounces)
    if ('pierce' in s) line('Atraviesa', s.pierce)
    if ('life' in s) line('Dura', s.life, v => `${num(v)} s`)
    if ('reach' in s) line(id === 'maletin' ? 'Explosión' : 'Alcance', s.reach)
    if ('every' in s) line('Cada', s.every, secs)
    return out.slice(0, 2)
  }
  const more = (label: string, each: number, sign = '+') => [{ label, from: L ? `${sign}${each * L} %` : undefined, to: `${sign}${each * (L + 1)} %` }]
  switch (id as PassiveId) {
    case 'reloj': return more('Espera entre disparos', 8, '−')
    case 'zapatillas': return more('Velocidad', 8)
    case 'iman': return more('Recoges más lejos', 30)
    case 'inversion': return more('Daño de todo', 12)
    case 'agua': return [{ label: 'Vida máxima', from: String(g.mike.maxHp), to: String(g.mike.maxHp + 20) }, { label: 'Te cura', to: '30' }]
  }
}

export function levelOf(g: Game, id: UpgradeId) { return g.weapons.find(w => w.id === id)?.level ?? g.passives.find(p => p.id === id)?.level ?? 0 }

/** Seconds nobody can hurt Mike after a card. */
export const CARD_BREATH = 0.6
export function choose(g: Game, id: UpgradeId) {
  if (g.phase !== 'levelup' || !g.choices.includes(id)) return
  applyUpgrade(g, id)
  g.pendingLevels--; g.choices = []; g.phase = 'playing'
  if (g.pendingLevels > 0) openLevelUp(g)
  // The thumb left the stick to choose: a breath to grab it again.
  else g.mike.invuln = Math.max(g.mike.invuln, CARD_BREATH)
}

/** How fast the DROP sweeps the street, in units per second. */
export const WAVE_SPEED = 1100
/** The street holds its breath this long, in real seconds, while Mike gathers himself for it. */
export const DROP_HOLD = 0.16
/** DROP · «Lo compro todo»: a wave of bodyguards clears every normal zombi on screen and slaps the bosses. */
export function fireDrop(g: Game) {
  if (g.drop < 100 || g.phase !== 'playing') return false
  const m = g.mike
  g.drop = 0; g.wave = { x: m.x, y: m.y, t: 0, rx: g.view.w / 2 + 40, ry: g.view.h / 2 + 40, bosses: [] }
  // Nothing can hurt Mike until the wave has passed.
  m.invuln = Math.max(m.invuln, Math.hypot(g.wave.rx, g.wave.ry) / WAVE_SPEED + 0.1)
  g.events.push({ type: 'drop', x: m.x, y: m.y, text: '¡LO COMPRO TODO!' })
  return true
}

function sweep(g: Game, w: Wave, dt: number) {
  w.t += dt
  const reach = w.t * WAVE_SPEED, inside = (x: number, y: number) => Math.abs(x - w.x) <= w.rx && Math.abs(y - w.y) <= w.ry && Math.hypot(x - w.x, y - w.y) <= reach
  for (const e of g.enemies) {
    if (e.hp <= 0 || e.state === 'segment' || !inside(e.x, e.y)) continue
    if (e.kind !== 'boss') damage(g, e, 99999, 0, w.x, w.y, true)
    else if (!w.bosses.includes(e.id)) { w.bosses.push(e.id); damage(g, e, e.maxHp * 0.12) }
  }
  g.shots = g.shots.filter(s => s.from === 'mike' || !inside(s.x, s.y))
  if (reach > Math.hypot(w.rx, w.ry)) g.wave = null
}

export const bosses = (g: Game) => g.enemies.filter(e => e.kind === 'boss' && e.state !== 'segment' && e.hp > 0)
