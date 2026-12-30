/**
 * LA MALETA · rules and physics, without any drawing.
 * You drop round gear into the DJ's flight case; two equal pieces fuse into the next one.
 * Everything runs on a fixed step and a seeded queue, so the case of the day is the same for everybody.
 * Units: the case is 10 wide; x goes right, y goes up, the floor is y = 0.
 */
export type Level = 0 | 1 | 2 | 3 | 4 | 5 | 6
export const PIECES: readonly { name: string; r: number; points: number }[] = [
  { name: 'CHAPA', r: .5, points: 1 },
  { name: 'SINGLE', r: .72, points: 3 },
  { name: 'LP', r: .99, points: 7 },
  { name: 'BOMBO', r: 1.32, points: 15 },
  { name: 'ALTAVOZ', r: 1.72, points: 32 },
  { name: 'BOLA DE ESPEJOS', r: 2.18, points: 70 },
  { name: 'YEPPO', r: 2.7, points: 150 },
]
export const TOP: Level = 6
export const CASE = { w: 10, h: 12 }
/** Where the held piece waits, above the rim. */
export const HAND_Y = CASE.h + 1.9
export const STEP = 1 / 120
/** Two Yeppos together leave the case dancing: this is what they pay. */
export const DOUBLE_YEPPO = 500
/** Seconds a piece may rest above the rim before the case no longer closes. */
export const OVERFLOW = 1.8
export const COMBO_WINDOW = 1.4
/** Fusions needed to load one MENEO (a shake of the case). */
export const SHAKE_NEED = 14
/** MENEO: the case crouches for a moment and then takes three blows. `SHAKE_BLOWS` are seconds before the end. */
export const SHAKE_TIME = 1.65, SHAKE_BLOWS = [1.3, .88, .46] as const
/** Seconds of calm when the obstacles change: until then nothing sticking out counts. */
export const CALM = 4
const GRAVITY = -34, COOLDOWN = 0.42, ITERATIONS = 8, SWELL = 0.22

/** A `junk` piece never fuses and leaves when a fusion happens beside it; a `glass` one breaks if something different falls on it. */
export type Kind = 'plain' | 'junk' | 'glass'
/**
 * What the mode with obstacles puts inside the case. A bar is a thick segment (a pin when both ends are the same point); it may slide along
 * `move` and back, or turn around its middle. `tilt` leans the case from side to side and `belt` drags whatever touches the floor,
 * changing direction. Everything depends only on the time of the game.
 */
export type Bar = { x1: number; y1: number; x2: number; y2: number; r: number; move?: { x: number; y: number; every: number }; spin?: number; /** A bumper: throws whatever touches it at this speed. */ kick?: number }
export type Twist = { bars?: readonly Bar[]; tilt?: { power: number; every: number }; belt?: { speed: number; every: number }; /** Small pieces it throws out when it comes in, to make itself room. */ clears?: number }
export type Placed = { x1: number; y1: number; x2: number; y2: number; r: number; cx: number; cy: number; vx: number; vy: number; w: number }
const wave = (time: number, every: number) => Math.sin(time / every * Math.PI * 2), slope = (time: number, every: number) => Math.cos(time / every * Math.PI * 2) * Math.PI * 2 / every
export function placeBar(b: Bar, time: number): Placed {
  const k = b.move ? wave(time, b.move.every) : 0, v = b.move ? slope(time, b.move.every) : 0, mx = b.move?.x ?? 0, my = b.move?.y ?? 0
  const cx = (b.x1 + b.x2) / 2 + mx * k, cy = (b.y1 + b.y2) / 2 + my * k, hx = (b.x2 - b.x1) / 2, hy = (b.y2 - b.y1) / 2, a = (b.spin ?? 0) * time, c = Math.cos(a), s = Math.sin(a), dx = hx * c - hy * s, dy = hx * s + hy * c
  return { x1: cx - dx, y1: cy - dy, x2: cx + dx, y2: cy + dy, r: b.r, cx, cy, vx: mx * v, vy: my * v, w: b.spin ?? 0 }
}
/** Seconds a bar takes to reach its thickness. */
export const GROW = 1.4
/** The bars of a case right now. They grow when they come in, so a piece that was there is pushed aside, not shot away. */
export const barsOf = (g: Pick<Game, 'twist' | 'twistAt' | 'time'>) => (g.twist?.bars ?? []).map(b => { const age = g.time - g.twistAt, at = placeBar(b, age); at.r *= Math.min(1, age / GROW); return at })
/** Sideways pull of a leaning case, and speed of the belt right now. Both start still, so the first piece falls straight. */
export const tiltAt = (t: Twist['tilt'], time: number) => t ? t.power * wave(time, t.every) : 0
export const beltAt = (b: Twist['belt'], time: number) => b ? b.speed * Math.max(-1, Math.min(1, wave(time, b.every) * 3)) : 0
/** What a gig of LA GIRA changes: counted pieces, foam on both sides, junk at fixed turns and fragile pieces. */
export type Rules = Mods & { seed: number; pieces: number; start?: readonly { kind: Kind; level: Level; x: number; y?: number; /** It must reach the end in one piece: if it breaks, the gig is over. */ keep?: boolean }[] }
/** Something that changes at a piece: from `at` on, the case has this inside. */
export type Turn = { at: number; name: string; text: string; twist: Twist }
/** What can be different in a case: foam, fragile pieces, junk (at fixed turns or one every `each`), a lower roof, a cheaper MENEO and things that happen. */
export type Mods = { pad?: number; glass?: number; junk?: readonly number[]; each?: number; /** How high you can pack, instead of the rim. */ top?: number; /** Fusions that load the MENEO. */ need?: number; turns?: readonly Turn[] }
/** Seconds of calm after the last piece before the gig is lost. A loaded MENEO buys some more. */
export const LAST_WAIT = 2.6, LAST_SHAKE = 7
/** Speed at which a blow from above breaks a fragile piece. */
const BREAK = 9
export type Piece = { id: number; kind: Kind; level: Level; x: number; y: number; vx: number; vy: number; a: number; w: number; age: number; over: number; squash: number; from: number; size?: number; /** Colour of a ball of LA BOLA. */ tone?: number; /** Which drop it came from; what is born of a fusion takes the newest. */ n?: number; keep?: boolean; /** PESADA or DOBLE, see shots.ts. */ effect?: number; /** The two halves of a DOBLE share it: they never join in the air. */ pair?: number }
export type Event =
  | { type: 'drop'; level: Level; x: number }
  | { type: 'hit'; level: Level; x: number; y: number; speed: number }
  | { type: 'merge'; level: Level; x: number; y: number; points: number; combo: number; first: boolean }
  | { type: 'double'; x: number; y: number; points: number; combo: number }
  | { type: 'out'; x: number; y: number } | { type: 'break'; level: Level; x: number; y: number }
  | { type: 'shake' } | { type: 'blow'; n: number } | { type: 'toss'; level: Level; x: number; y: number } | { type: 'ready' } | { type: 'tight'; first: boolean } | { type: 'over' } | { type: 'won' } | { type: 'short' } | { type: 'twist'; index: number } | { type: 'in'; x: number; y: number; tone: number; plus?: boolean } | { type: 'split'; x: number; y: number; tone: number } | { type: 'join'; x: number; y: number; tone: number } | { type: 'lost'; x: number; y: number }
/** What a level of LA BOLA asks for instead of one ball of a colour: several at once in the box, some in a row without a miss, or some in the golden box. */
export type Ask = { type: 'set'; tones: readonly number[] } | { type: 'row'; n: number } | { type: 'gold'; n: number }
export type Game = {
  pieces: Piece[]; phase: 'playing' | 'over' | 'won' | 'short'; time: number; score: number; combo: number; comboAt: number
  current: Level; next: Level; handX: number; cooldown: number; drops: number; merges: number; best: Level
  shake: number; shaking: number; seed: number; ids: number; danger: number; events: Event[]
  rules: Rules | null; /** The rules, or what is special in LA DE HOY. */ mods: Mods | null; /** The drop that set off the chain in course. */ chainOf: number; /** Fragile pieces lost that had to reach the end. */ broken: number; pad: number; currentKind: Kind; nextKind: Kind; made: number[]; chain: number; thrown: number; doubles: number; idle: number
  /** Obstacles, one after another every `change` pieces. `twistAt` is when the current one came in. */
  course: readonly Twist[]; change: number; twist: Twist | null; twistAt: number
  /** LA BOLA (shots.ts): balls thrown at a box on the floor. */
  shots?: { queue: readonly number[]; goal: number; ask?: Ask; inside: number[]; /** Balls in without a miss, and balls in the golden box. */ row: number; golds: number; size: number; box: { x: number; w: number; move?: { x: number; every: number } }; plus?: { x: number; w: number } }
}

/** The queue depends only on the seed and on how many pieces have been dropped. */
export function queueAt(seed: number, index: number): Level {
  let h = (seed ^ Math.imul(index + 1, 0x9e3779b1)) >>> 0
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0; h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0; h = (h ^ (h >>> 16)) >>> 0
  const roll = h / 4294967296
  // The first pieces are small so the first fusion comes within seconds.
  if (index < 3) return (index === 2 ? 1 : 0) as Level
  return (roll < 0.34 ? 0 : roll < 0.64 ? 1 : roll < 0.87 ? 2 : 3) as Level
}
export const daySeed = (d: Date) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()

export function kindAt(rules: Mods & { seed?: number } | null, index: number, seed = rules?.seed ?? 0): Kind {
  if (!rules) return 'plain'
  if (rules.junk?.includes(index) || rules.each && index % rules.each === rules.each - 1) return 'junk'
  let h = Math.imul(seed ^ Math.imul(index + 1, 0x45d9f3b), 0x85ebca6b) >>> 0; h = Math.imul(h ^ (h >>> 15), 0xc2b2ae35) >>> 0; h = (h ^ (h >>> 16)) >>> 0
  return index > 2 && h / 4294967296 < (rules.glass ?? 0) ? 'glass' : 'plain'
}
/** Junk is always the size of an LP. */
const JUNK_SIZE: Level = 2
/** What comes at a turn. */
export const pieceAt = (g: Pick<Game, 'seed' | 'mods'>, index: number): { kind: Kind; level: Level } => { const kind = kindAt(g.mods, index, g.seed); return { kind, level: kind === 'junk' ? JUNK_SIZE : queueAt(g.seed, index) } }
/** Pieces you can still drop. */
export const left = (g: Pick<Game, 'rules' | 'drops' | 'shots'>) => g.shots ? g.shots.queue.length - g.drops : g.rules ? Math.max(0, g.rules.pieces - g.drops) : Infinity

/** How high you can pack, and the fusions that load the MENEO. */
export const topOf = (g: Pick<Game, 'mods'>) => g.mods?.top ?? CASE.h
export const needOf = (g: Pick<Game, 'mods'>) => g.mods?.need ?? SHAKE_NEED
export function createGame(seed: number, rules: Rules | null = null, course: readonly Twist[] = [], change = Infinity, mods: Mods | null = rules): Game {
  const a = pieceAt({ seed, mods }, 0), b = pieceAt({ seed, mods }, 1)
  const g: Game = {
    pieces: [], phase: 'playing', time: 0, score: 0, combo: 0, comboAt: -9, current: a.level, next: b.level, handX: CASE.w / 2, cooldown: 0, drops: 0, merges: 0, best: 0,
    shake: 0, shaking: 0, seed, ids: 1, danger: 0, events: [],
    rules, mods, chainOf: 0, broken: 0, pad: mods?.pad ?? 0, currentKind: a.kind, nextKind: b.kind, made: PIECES.map(() => 0), chain: 0, thrown: 0, doubles: 0, idle: 0,
    course, change, twist: course[0] ?? null, twistAt: 0,
  }
  g.twist = twistOf(g)
  for (const o of rules?.start ?? []) Object.assign(add(g, o.level, o.x, o.y ?? PIECES[o.level].r, o.kind), { age: 1, keep: o.keep })
  return g
}
/** What the case has inside at this piece. */
export function twistOf(g: Game): Twist | null {
  const turns = g.mods?.turns; if (turns) return turns.filter(t => t.at <= g.drops).at(-1)?.twist ?? null
  return g.course.length ? g.course[Math.floor(g.drops / g.change) % g.course.length] : null
}
export const takeEvents = (g: Game) => { const out = g.events; g.events = []; return out }
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
/** Radius of the piece in hand. */
export const heldRadius = (g: Pick<Game, 'current' | 'shots'>) => g.shots?.size ?? PIECES[g.current].r
export function aim(g: Game, x: number) { const r = heldRadius(g); g.handX = clamp(x, g.pad + r, CASE.w - g.pad - r) }

function add(g: Game, level: Level, x: number, y: number, kind: Kind = 'plain'): Piece {
  const p: Piece = { id: g.ids++, kind, level, x, y, vx: 0, vy: 0, a: 0, w: 0, age: 0, over: 0, squash: 0, from: PIECES[level].r }
  g.pieces.push(p); return p
}
export function drop(g: Game): boolean {
  if (g.phase !== 'playing' || g.cooldown > 0 || left(g) === 0) return false
  aim(g, g.handX)
  const p = add(g, g.current, g.handX, HAND_Y, g.currentKind); p.vy = -6
  // A hair of spin, different every time but always the same for the same case.
  p.w = ((g.drops * 7) % 5 - 2) * 0.35; p.n = g.drops + 1
  g.events.push({ type: 'drop', level: g.current, x: g.handX })
  g.drops++; g.idle = 0; if (tightens(g) && tightAt(g.drops) > tightAt(g.drops - 1)) g.events.push({ type: 'tight', first: g.drops === TIGHT_FROM }); g.current = g.next; g.currentKind = g.nextKind; const next = pieceAt(g, g.drops + 1); g.next = next.level; g.nextKind = next.kind; g.cooldown = COOLDOWN; aim(g, g.handX)
  return true
}
/** MENEO: three blows that mix the pile, and each one throws out the small piece that is highest. Needs its fusions. */
export function shake(g: Game): boolean {
  if (g.phase !== 'playing' || g.shake < needOf(g) || g.pieces.length === 0) return false
  g.shake = 0; g.shaking = SHAKE_TIME; g.idle = 0; g.events.push({ type: 'shake' })
  return true
}
/** Without counted pieces the case ends up tightening: from this piece on, foam comes in from both sides, a little every so many pieces. */
export const TIGHT_FROM = 100, TIGHT_EVERY = 20
const TIGHT_STEP = .22, TIGHT_MOST = 2.2
export const tightAt = (drops: number) => drops < TIGHT_FROM ? 0 : Math.min(TIGHT_MOST, (Math.floor((drops - TIGHT_FROM) / TIGHT_EVERY) + 1) * TIGHT_STEP)
const tightens = (g: Pick<Game, 'rules' | 'course' | 'shots'>) => !g.rules && !g.shots && !g.course.length
export const mult = (combo: number) => Math.min(3, Math.max(1, combo))
/** The highest piece below `level` leaves the case. */
function tossSmall(g: Game, level: number) {
  const small = g.pieces.filter(p => p.level < level && p.kind === 'plain').sort((a, b) => b.y - a.y)[0]; if (!small) return
  g.pieces = g.pieces.filter(p => p !== small); g.events.push({ type: 'toss', level: small.level, x: small.x, y: small.y })
}
/** Every piece jumps its own way, the small ones more, so the pile turns over instead of moving as one block. */
function blow(g: Game, n: number) {
  g.events.push({ type: 'blow', n })
  const side = n % 2 ? -1 : 1, roll = (id: number, k: number) => { const h = Math.imul(id * 31 + n * 7 + k, 0x9e3779b1) >>> 0; return (h >>> 8) % 1000 / 1000 }
  for (const p of g.pieces) { const light = 1.2 - p.level * .07; p.vy += (7 + roll(p.id, 1) * 10) * light; p.vx += (side * (3 + roll(p.id, 2) * 9) + (roll(p.id, 3) - .5) * 8) * light; p.over = 0 }
  tossSmall(g, 2)
}

/** A fused piece swells to its size instead of appearing inside its neighbours. */
export const radius = (p: Piece) => { if (p.size) return p.size; const r = PIECES[p.level].r; return p.age >= SWELL ? r : p.from + (r - p.from) * (p.age / SWELL) }
const mass = (p: Piece) => PIECES[p.level].r ** 2
function impulse(g: Game, x: number, y: number, reach: number, power: number, skip: Piece | null) {
  for (const p of g.pieces) {
    if (p === skip) continue
    const dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy) || 1, k = 1 - (d - PIECES[p.level].r) / reach
    if (k > 0) { p.vx += dx / d * power * k; p.vy += (dy / d * 0.7 + 0.3) * power * k }
  }
}

/** A fusion throws out the junk beside it or beside the two that joined. */
function toss(g: Game, spots: readonly { x: number; y: number; r: number }[]) {
  g.pieces = g.pieces.filter(p => {
    if (p.kind !== 'junk' || !spots.some(o => Math.hypot(p.x - o.x, p.y - o.y) < o.r + PIECES[p.level].r + 0.25)) return true
    g.thrown++; g.events.push({ type: 'out', x: p.x, y: p.y }); return false
  })
}
function fuse(g: Game) {
  const list = g.pieces
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = list[i], b = list[j]
    if (a.level !== b.level || a.kind === 'junk' || b.kind === 'junk' || a.age < 0.04 || b.age < 0.04) continue
    if (Math.hypot(a.x - b.x, a.y - b.y) > radius(a) + radius(b) + 0.03) continue
    const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2, newest = Math.max(a.n ?? 0, b.n ?? 0), near = (r: number) => [{ x, y, r }, { x: a.x, y: a.y, r: radius(a) }, { x: b.x, y: b.y, r: radius(b) }]
    // A chain is what one piece sets off: a newer piece starts another, however fast it comes.
    g.combo = g.time - g.comboAt < COMBO_WINDOW && newest <= g.chainOf ? g.combo + 1 : 1; if (g.combo === 1) g.chainOf = newest; g.comboAt = g.time; g.merges++; g.idle = 0; g.chain = Math.max(g.chain, g.combo)
    if (g.shake < needOf(g) && ++g.shake === needOf(g)) g.events.push({ type: 'ready' })
    g.pieces = list.filter(p => p !== a && p !== b)
    if (a.level === TOP) {
      const points = DOUBLE_YEPPO * mult(g.combo); g.score += points; g.doubles++; toss(g, near(PIECES[TOP].r))
      g.events.push({ type: 'double', x, y, points, combo: g.combo }); impulse(g, x, y, 7, 15, null)
      return true
    }
    const level = (a.level + 1) as Level, points = PIECES[level].points * mult(g.combo), nr = PIECES[level].r
    const first = level > g.best; if (first) g.best = level
    g.made[level]++; toss(g, near(nr))
    g.score += points
    const p = add(g, level, clamp(x, g.pad + nr, CASE.w - g.pad - nr), Math.max(nr, y))
    p.a = (a.a + b.a) / 2; p.vx = (a.vx + b.vx) / 2; p.vy = Math.max(0, (a.vy + b.vy) / 2) + 2.2; p.squash = 1; p.from = PIECES[a.level].r; p.n = newest
    impulse(g, p.x, p.y, nr + 1.6, 4 + level, p)
    g.events.push({ type: 'merge', level, x: p.x, y: p.y, points, combo: g.combo, first })
    return true
  }
  return false
}

/** `sx` and `sy`: how fast the surface itself moves, for bars and the belt. */
type Contact = { a: Piece; b: Piece | null; nx: number; ny: number; speed: number; sx: number; sy: number }
export function step(g: Game) {
  // After a won gig the pile keeps settling under the lid.
  if (g.phase !== 'playing' && g.phase !== 'won') return
  const dt = STEP
  g.time += dt; g.cooldown = Math.max(0, g.cooldown - dt)
  if (tightens(g)) { const want = (g.mods?.pad ?? 0) + tightAt(g.drops); if (g.pad < want) g.pad = Math.min(want, g.pad + dt * .16) }
  const was = g.shaking; g.shaking = Math.max(0, g.shaking - dt)
  SHAKE_BLOWS.forEach((at, n) => { if (was > at && g.shaking <= at) blow(g, n) })
  const turnNow = twistOf(g)
  if (g.phase === 'playing' && turnNow !== g.twist) { g.twist = turnNow; g.twistAt = g.time; g.events.push({ type: 'twist', index: g.mods?.turns ? g.mods.turns.findIndex(t => t.twist === turnNow) : g.course.indexOf(turnNow!) }); for (let i = 0; i < (turnNow?.clears ?? 0); i++) tossSmall(g, 3) }
  const age = g.time - g.twistAt, lean = tiltAt(g.twist?.tilt, age), belt = beltAt(g.twist?.belt, age), bars = barsOf(g)
  const list = g.pieces, px: number[] = [], py: number[] = [], before: number[] = []
  for (const p of list) {
    p.age += dt; p.squash = Math.max(0, p.squash - dt * 3.2)
    p.vx += lean * dt; p.vy += GRAVITY * dt
    const speed = Math.hypot(p.vx, p.vy); if (speed > 42) { p.vx *= 42 / speed; p.vy *= 42 / speed }
    px.push(p.x); py.push(p.y); before.push(Math.min(speed, 42)); p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.w * dt
  }
  // Positions first: pieces and walls push each other apart until the pile holds.
  const contacts = new Map<string, Contact>()
  const touch = (a: Piece, b: Piece | null, nx: number, ny: number, key: string, sx = 0, sy = 0) => {
    if (!contacts.has(key)) contacts.set(key, { a, b, nx, ny, sx, sy, speed: (a.vx - (b?.vx ?? sx)) * nx + (a.vy - (b?.vy ?? sy)) * ny })
    else { const c = contacts.get(key)!; c.nx = nx; c.ny = ny; c.sx = sx; c.sy = sy }
  }
  for (let k = 0; k < ITERATIONS; k++) {
    for (let i = 0; i < list.length; i++) {
      const a = list[i], ra = radius(a), ma = mass(a)
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j], rr = ra + radius(b), dx = a.x - b.x, dy = a.y - b.y
        if (Math.abs(dx) >= rr || Math.abs(dy) >= rr) continue
        const d = Math.hypot(dx, dy); if (d >= rr) continue
        const nx = d > 1e-6 ? dx / d : 0, ny = d > 1e-6 ? dy / d : 1, mb = mass(b), push = (rr - d) / (ma + mb)
        a.x += nx * push * mb; a.y += ny * push * mb; b.x -= nx * push * ma; b.y -= ny * push * ma
        touch(a, b, nx, ny, `${a.id}-${b.id}`)
      }
    }
    for (const p of list) {
      const r = radius(p)
      for (const [i, b] of bars.entries()) {
        const ex = b.x2 - b.x1, ey = b.y2 - b.y1, long = ex * ex + ey * ey, t = long ? clamp(((p.x - b.x1) * ex + (p.y - b.y1) * ey) / long, 0, 1) : 0
        const qx = b.x1 + ex * t, qy = b.y1 + ey * t, dx = p.x - qx, dy = p.y - qy, d = Math.hypot(dx, dy), rr = r + b.r
        if (d >= rr) continue
        const nx = d > 1e-6 ? dx / d : 0, ny = d > 1e-6 ? dy / d : 1
        p.x = qx + nx * rr; p.y = qy + ny * rr
        touch(p, null, nx, ny, `${p.id}b${i}`, b.vx - b.w * (qy + ny * b.r - b.cy), b.vy + b.w * (qx + nx * b.r - b.cx))
      }
      if (p.x < g.pad + r) { p.x = g.pad + r; touch(p, null, 1, 0, `${p.id}l`) } else if (p.x > CASE.w - g.pad - r) { p.x = CASE.w - g.pad - r; touch(p, null, -1, 0, `${p.id}r`) }
      if (p.y < r) { p.y = r; touch(p, null, 0, 1, `${p.id}f`, belt) }
    }
  }
  for (const [i, p] of list.entries()) {
    p.vx = (p.x - px[i]) / dt; p.vy = (p.y - py[i]) / dt
    // Undoing an overlap must never fire a small piece out of the case.
    const speed = Math.hypot(p.vx, p.vy), most = Math.max(3, before[i])
    if (speed > most) { p.vx *= most / speed; p.vy *= most / speed }
  }
  // Then velocities: a small bounce for real blows, and friction that makes the round things roll.
  for (const c of contacts.values()) {
    const { a, b, nx, ny, sx, sy } = c, ma = mass(a), mb = b ? mass(b) : Infinity, ra = radius(a), rb = b ? radius(b) : 0
    const ia = 1 / ma, ib = b ? 1 / mb : 0
    if (c.speed < -2.4) {
      const now = (a.vx - (b?.vx ?? sx)) * nx + (a.vy - (b?.vy ?? sy)) * ny, want = Math.min(6, -c.speed * 0.16), j = Math.max(0, want - now) / (ia + ib)
      a.vx += nx * j * ia; a.vy += ny * j * ia; if (b) { b.vx -= nx * j * ib; b.vy -= ny * j * ib }
      if (c.speed < -5) {
        const loud = -c.speed; a.squash = Math.max(a.squash, Math.min(0.8, loud / 40)); if (b) b.squash = Math.max(b.squash, Math.min(0.5, loud / 60))
        g.events.push({ type: 'hit', level: a.level, x: a.x - nx * ra, y: a.y - ny * ra, speed: loud })
      }
    }
    const tx = -ny, ty = nx, slip = (a.vx - (b?.vx ?? sx)) * tx + (a.vy - (b?.vy ?? sy)) * ty - a.w * ra - (b ? b.w * rb : 0)
    // Solid discs: a third of the slip goes into the slide and the rest into the spin.
    const j = clamp(-slip / (3 * (ia + ib)), -0.5 / (ia + ib), 0.5 / (ia + ib))
    a.vx += tx * j * ia; a.vy += ty * j * ia; a.w -= 2 * j * ia / ra
    if (b) { b.vx -= tx * j * ib; b.vy -= ty * j * ib; b.w -= 2 * j * ib / rb }
  }
  for (const p of list) { p.vx *= 0.9985; p.w *= 0.996 }
  while (fuse(g)) { /* A fusion can complete another one. */ }
  // Fragile pieces: only something that falls on them breaks them, never their own landing. Joining its equal saves it.
  for (const { a, b, ny, speed } of contacts.values()) {
    if (!b || speed > -BREAK || g.shaking > 0) continue
    const low = ny > 0.35 ? b : ny < -0.35 ? a : null
    if (low?.kind !== 'glass' || low.age < 0.9 || !g.pieces.includes(low)) continue
    g.pieces = g.pieces.filter(p => p !== low); if (low.keep && g.phase === 'playing') { g.broken++; g.phase = 'short'; g.events.push({ type: 'short' }) } g.events.push({ type: 'break', level: low.level, x: low.x, y: low.y })
  }
  if (g.phase !== 'playing') return
  let worst = 0; const top = topOf(g), calm = g.shaking > 0 || g.twistAt > 0 && g.time - g.twistAt < CALM
  for (const p of g.pieces) {
    const out = p.y + PIECES[p.level].r * 0.35 > top && p.age > 0.9
    p.over = out ? calm ? p.over : p.over + dt : Math.max(0, p.over - dt * 3); worst = Math.max(worst, p.over)
  }
  g.danger = Math.min(1, worst / OVERFLOW)
  if (worst >= OVERFLOW) { g.phase = 'over'; g.events.push({ type: 'over' }) }
  else if (left(g) === 0) { g.idle += dt; if (g.danger === 0 && g.idle > (g.shake >= needOf(g) ? LAST_SHAKE : LAST_WAIT)) { g.phase = 'short'; g.events.push({ type: 'short' }) } }
}
/** The gig is done: the case closes. */
export function win(g: Game) { if (g.phase === 'playing') { g.phase = 'won'; g.danger = 0; g.events.push({ type: 'won' }) } }

/** Where the held piece would first touch something, for the guide line. */
export function landing(g: Game, bars = barsOf(g)): number {
  const r = heldRadius(g); let y = r
  if (!g.shots) for (const p of g.pieces) {
    const rr = r + PIECES[p.level].r, dx = Math.abs(p.x - g.handX)
    if (dx < rr && p.age > 0.25 && !(p.age < 1.2 && p.vy < -2.5)) y = Math.max(y, p.y + Math.sqrt(rr * rr - dx * dx))
  }
  for (const b of bars) {
    const rr = r + b.r
    for (const [x, at] of [[b.x1, b.y1], [b.x2, b.y2]]) { const dx = Math.abs(x - g.handX); if (dx < rr) y = Math.max(y, at + Math.sqrt(rr * rr - dx * dx)) }
    const right = b.x2 >= b.x1 ? 1 : -1, ex = (b.x2 - b.x1) * right, ey = (b.y2 - b.y1) * right, long = Math.hypot(ex, ey); if (ex < 1e-6) continue
    const t = (g.handX - (right > 0 ? b.x1 : b.x2) + ey / long * rr) / ex; if (t >= 0 && t <= 1) y = Math.max(y, (right > 0 ? b.y1 : b.y2) + ey * t + ex / long * rr)
  }
  return Math.min(y, HAND_Y)
}

/** The way down of the held piece when something moves in the case: it leans with it and the bars will not wait where they are now. */
export function fall(g: Game): { x: number; y: number }[] {
  const r = heldRadius(g), t = g.twist, ball = Boolean(g.shots), age = g.time - g.twistAt, dt = STEP, heavy = ball && Math.floor((g.shots!.queue[g.drops] ?? 0) / 10) === 1 ? .25 : 1, gravity = ball ? -21 : GRAVITY, fastest = ball ? 15 : 42
  let x = g.handX, y = HAND_Y, vx = 0, vy = ball ? -4 : -6; const path = [{ x, y }], still = ball ? [] : g.pieces.filter(p => !(p.age < 1.2 && p.vy < -2.5)), low = g.pad + r, high = CASE.w - g.pad - r
  for (let k = 1; k < 220; k++) {
    vx += tiltAt(t?.tilt, age + k * dt) * heavy * dt; vy += gravity * dt; const v = Math.hypot(vx, vy); if (v > fastest) { vx *= fastest / v; vy *= fastest / v }
    x += vx * dt; y += vy * dt; if (x < low || x > high) { x = clamp(x, low, high); vx = 0 } if (y <= r) { path.push({ x, y: r }); break }
    if (!ball) vx *= .9985; if (k % 6 === 0) path.push({ x, y })
    if (still.some(p => Math.hypot(p.x - x, p.y - y) < r + PIECES[p.level].r)) { path.push({ x, y }); break }
    if (t?.bars?.some(b => { const at = placeBar(b, age + k * dt), ex = at.x2 - at.x1, ey = at.y2 - at.y1, long = ex * ex + ey * ey, q = long ? clamp(((x - at.x1) * ex + (y - at.y1) * ey) / long, 0, 1) : 0; return Math.hypot(x - at.x1 - ex * q, y - at.y1 - ey * q) < r + b.r })) { path.push({ x, y }); break }
  }
  return path
}

export type Records = { best: number; level: Level; daily: { day: number; best: number } | null }
export const NO_RECORDS: Records = { best: 0, level: 0, daily: null }
export function parseRecords(raw: string | null): Records {
  try {
    const v = JSON.parse(raw ?? 'null') as Partial<Records> | null, whole = (n: unknown) => Number.isSafeInteger(n) && Number(n) >= 0 ? Number(n) : 0
    if (!v || typeof v !== 'object') return NO_RECORDS
    return { best: whole(v.best), level: Math.min(TOP, whole(v.level)) as Level, daily: v.daily && whole(v.daily.day) ? { day: whole(v.daily.day), best: whole(v.daily.best) } : null }
  } catch { return NO_RECORDS }
}
export function record(r: Records, g: Pick<Game, 'score' | 'best'>, day: number | null): Records {
  return {
    best: day === null ? Math.max(r.best, g.score) : r.best, level: Math.max(r.level, g.best) as Level,
    // Finishing yesterday's after midnight does not touch today's.
    daily: day === null || r.daily && r.daily.day > day ? r.daily : { day, best: Math.max(g.score, r.daily?.day === day ? r.daily.best : 0) },
  }
}
