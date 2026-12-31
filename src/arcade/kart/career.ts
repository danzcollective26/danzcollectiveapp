import { NO_TUNE, type Tune, type VenueId } from './garage.ts'
import type { TrackId } from './engine.ts'

/**
 * MODO CARRERA: five cups (the last one always at night), each faster than the last. Results pay FICHAS (fictional arcade
 * currency, never DANZPOINTS or real prizes) that buy workshop levels, and only career races
 * use those levels. Stored on this device.
 */
export type UpgradeId = keyof Tune
/** v13: the full workshop costs 7.230 fichas (it was 9.870): about two cups less of grinding (expert review, economy). */
export const UPGRADES: { id: UpgradeId; name: string; note: string; costs: number[] }[] = [
  { id:'engine', name:'MOTOR', note:'+2,5 % de punta y +3 % de salida por nivel.', costs:[200,380,620,950] },
  { id:'turbo', name:'TURBO', note:'Turbos y derrapes empujan más y duran un 10 % más por nivel.', costs:[160,320,540,820] },
  { id:'grip', name:'NEUMÁTICOS', note:'+3 % de agarre por nivel: mejores curvas y menos patinazos.', costs:[160,320,540,820] },
  { id:'armor', name:'BLINDAJE', note:'+15 % de resistencia por nivel: menos visitas a boxes.', costs:[120,240,400,640] },
]
export type Cup = { id: string; name: string; note: string; pace: number; pay: number; events: [TrackId, boolean][]; reward: string; venue?: VenueId }
export const CUPS: Cup[] = [
  { id:'bronce', name:'COPA BRONCE', note:'La crew va suave. Aprende los circuitos.', pace:.9, pay:1, events:[['dock',false],['speedway',false],['backstage',false]], reward:'ALERÓN GT' },
  { id:'plata', name:'COPA PLATA', note:'Ya no regalan nada. Pasa por el taller.', pace:1.02, pay:1.4, events:[['vinilo',false],['terraza',false],['dock',true]], reward:'LLANTAS ORO' },
  { id:'oro', name:'COPA ORO', note:'La crew a fondo, inversos y EL OCHO.', pace:1.10, pay:1.8, events:[['backstage',true],['ocho',false],['vinilo',true]], reward:'VINILO TIGRE' },
  { id:'danz', name:'COPA DANZ', note:'La final. Con el taller a medias, se sufre.', pace:1.17, pay:2.3, events:[['terraza',true],['cuesta',false],['vinilo',false],['ocho',true]], reward:'VINILO ESTRELLAS' },
  { id:'noche', name:'COPA DE LA NOCHE', note:'Cinco carreras de noche, solo faros y farolas. La crew no perdona.', pace:1.23, pay:2.8, venue:'night', events:[['cuesta',true],['dock',false],['ocho',false],['speedway',true],['backstage',false]], reward:'NEÓN LUNA' },
]
export const POINTS = [10, 6, 3, 1], FICHAS = [300, 200, 120, 60]
export type CupRun = { cup: number; event: number; points: number[] }
/** stars: best result per cup (3 = champion, 2 = 2nd, 1 = 3rd). bought: cosmetics paid with fichas, as 'part:id'. */
export type Career = { fichas: number; tune: Tune; unlocked: number; won: string[]; podiums: string[]; active: CupRun | null; stars: Record<string, number>; bought: string[] }
export const CAREER_KEY = 'danzporter-career-v1'
export const NEW_CAREER: Career = { fichas: 0, tune: { ...NO_TUNE }, unlocked: 0, won: [], podiums: [], active: null, stars: {}, bought: [] }

const level = (v: unknown) => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 4 ? v as number : 0
export function normalizeCareer(v: unknown): Career {
  const c = v && typeof v === 'object' ? v as Record<string, unknown> : {}, t = (c.tune ?? {}) as Record<string, unknown>
  const ids = (x: unknown) => Array.isArray(x) ? [...new Set(x.filter((id): id is string => CUPS.some(cup => cup.id === id)))] : []
  const a = c.active as CupRun | null | undefined
  const active = a && Number.isInteger(a.cup) && a.cup >= 0 && a.cup < CUPS.length && Number.isInteger(a.event) && a.event >= 0 && a.event < CUPS[a.cup].events.length
    && Array.isArray(a.points) && a.points.length === 4 && a.points.every(p => Number.isInteger(p) && p >= 0 && p <= 100) ? { cup: a.cup, event: a.event, points: [...a.points] } : null
  const unlocked = Number.isInteger(c.unlocked) ? Math.max(0, Math.min(CUPS.length-1, c.unlocked as number)) : 0
  return { fichas: Number.isInteger(c.fichas) && (c.fichas as number) >= 0 ? Math.min(c.fichas as number, 999999) : 0, tune: { engine: level(t.engine), turbo: level(t.turbo), grip: level(t.grip), armor: level(t.armor) },
    unlocked, won: ids(c.won), podiums: ids(c.podiums), active: active && active.cup <= unlocked ? active : null,
    stars: Object.fromEntries(CUPS.flatMap(cup => { const n = (c.stars as Record<string, unknown> | undefined)?.[cup.id]; return Number.isInteger(n) && (n as number) >= 1 && (n as number) <= 3 ? [[cup.id, n as number]] : [] })),
    bought: Array.isArray(c.bought) ? [...new Set(c.bought.filter((x): x is string => typeof x === 'string' && /^[a-z]+:[#a-z0-9]{1,24}$/.test(x)))] : [] }
}
export function readCareer(): Career {
  try { return normalizeCareer(JSON.parse(localStorage.getItem(CAREER_KEY) ?? 'null')) } catch { return normalizeCareer(null) }
}
export function saveCareer(c: Career) { try { localStorage.setItem(CAREER_KEY, JSON.stringify(c)) } catch { /* Playable for this session. */ } }

export function startCup(c: Career, cup: number): Career {
  if (cup < 0 || cup > c.unlocked) return c
  return { ...c, active: { cup, event: 0, points: [0, 0, 0, 0] } }
}
/** The race the career is waiting on (the first event of the chosen cup when none is running). */
export function nextEvent(c: Career, cup = c.active?.cup ?? c.unlocked) {
  const run = c.active ?? { cup, event: 0, points: [0, 0, 0, 0] }, def = CUPS[run.cup], [track, reverse] = def.events[run.event]
  return { cup: run.cup, event: run.event, total: def.events.length, track, reverse, pace: def.pace, points: run.points, venue: def.venue }
}
export function upgradeCost(c: Career, id: UpgradeId): number | null {
  const at = c.tune[id], def = UPGRADES.find(u => u.id === id)!
  return at >= def.costs.length ? null : def.costs[at]
}
export function buyUpgrade(c: Career, id: UpgradeId): Career {
  const cost = upgradeCost(c, id)
  return cost === null || cost > c.fichas ? c : { ...c, fichas: c.fichas-cost, tune: { ...c.tune, [id]: c.tune[id]+1 } }
}
export type CareerOutcome = { place: number; fichas: number; done: boolean; standing?: number; champion?: boolean; reward?: string; unlockedCup?: string }
/** `order` lists car ids by finishing position (car 0 is the player). */
export function recordCareerRace(c: Career, order: number[]): { career: Career; outcome: CareerOutcome } {
  const run = c.active ?? { cup: Math.min(c.unlocked, CUPS.length-1), event: 0, points: [0, 0, 0, 0] }, cup = CUPS[run.cup]
  const points = [...run.points]; order.forEach((id, place) => { if (id >= 0 && id < 4) points[id] += POINTS[place] ?? 0 })
  // A cup you already won pays half: new cups are where the fichas are.
  const place = order.indexOf(0)+1, fichas = Math.round((FICHAS[place-1] ?? 0)*cup.pay*(c.won.includes(cup.id) ? .5 : 1))
  let next: Career = { ...c, fichas: Math.min(999999, c.fichas+fichas) }
  if (run.event+1 < cup.events.length) return { career: { ...next, active: { cup: run.cup, event: run.event+1, points } }, outcome: { place, fichas, done: false } }
  // Cup over: standings by points; the player wins ties.
  const standing = 1+points.slice(1).filter(p => p > points[0]).length, champion = standing === 1
  const bonus = champion ? Math.round(250*cup.pay) : standing <= 3 ? Math.round(100*cup.pay) : 0
  // v13: the next cup opens from 2nd place up (a 3rd of 4 used to be enough).
  const opens = standing <= 2 && run.cup+1 < CUPS.length && run.cup+1 > c.unlocked
  next = { ...next, fichas: Math.min(999999, next.fichas+bonus), active: null, unlocked: opens ? run.cup+1 : next.unlocked,
    won: champion ? [...new Set([...next.won, cup.id])] : next.won, podiums: standing <= 3 ? [...new Set([...next.podiums, cup.id])] : next.podiums,
    stars: standing <= 3 ? { ...next.stars, [cup.id]: Math.max(next.stars[cup.id] ?? 0, 4-standing) } : next.stars }
  return { career: next, outcome: { place, fichas: fichas+bonus, done: true, standing, champion, reward: champion && !c.won.includes(cup.id) ? cup.reward : undefined, unlockedCup: opens ? CUPS[run.cup+1].name : undefined } }
}

/** v13 TIENDA: any garage cosmetic that is not a cup trophy can be bought early with fichas. */
export const SHOP_PRICE = 400
/** v14: the shop has prices by part, from a cheap neon to a big spoiler, instead of 400 for everything. */
export const PART_PRICES: Record<string, number> = { glow: 300, rims: 500, livery: 700, spoiler: 900 }
export const priceOf = (key: string) => PART_PRICES[key.split(':')[0]] ?? SHOP_PRICE
export function buyCosmetic(c: Career, key: string): Career {
  const price = priceOf(key)
  return c.bought.includes(key) || c.fichas < price ? c : { ...c, fichas: c.fichas-price, bought: [...c.bought, key] }
}
