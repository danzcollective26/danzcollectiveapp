/**
 * DROP DEFENSE: la culpa es de Mike — pure, deterministic tower defense engine.
 * One path, fixed build pads (touch-friendly), three defenses, ten waves and Mike's ability.
 * No DANZPOINTS, no randomness: the same inputs always give the same game.
 */
export type DefenseType = 'altavoz' | 'luz' | 'barrera'
export type EnemyType = 'waterparty' | 'guysong' | 'tentacion' | 'hippies' | 'multipasao'
export type Point = { x: number; y: number }
export type DefenseBranch = 'a' | 'b'
export type Defense = { pad: number; type: DefenseType; level: 1 | 2 | 3; cooldown: number; shotAt: number; target: number | null; branch?: DefenseBranch }
export type Enemy = { id: number; type: EnemyType; distance: number; hp: number; maxHp: number; slowUntil: number; stunUntil: number }
/** Lobby modes: how busy the night is. Normal keeps the original tuning. */
export type DropDifficulty = 'tranquila' | 'normal' | 'lleno'
export const DIFFICULTIES: Record<DropDifficulty, { name: string; badge: string; note: string; lives: number; money: number; hp: number; buildMs: number; bonus: number }> = {
  tranquila: { name: 'NOCHE TRANQUILA', badge: 'PARA EMPEZAR', note: 'Más aforo, más caja y colados más blandos.', lives: 20, money: 140, hp: .8, buildMs: 9000, bonus: 1.2 },
  normal: { name: 'NOCHE DE SÁBADO', badge: 'LA DE SIEMPRE', note: 'El aforo justo y diez oleadas que aprietan.', lives: 15, money: 110, hp: 1, buildMs: 7000, bonus: 1 },
  lleno: { name: 'LLENO TOTAL', badge: 'SOLO PARA PORTEROS', note: 'Menos aforo, menos montaje y colados duros.', lives: 10, money: 100, hp: 1.25, buildMs: 6000, bonus: .9 },
}
export type DropPhase = 'ready' | 'build' | 'wave' | 'paused' | 'won' | 'lost'
export type DropState = {
  difficulty: DropDifficulty; phase: DropPhase; resumePhase: 'build' | 'wave'; elapsed: number; wave: number; money: number; lives: number
  defenses: Defense[]; enemies: Enemy[]; queue: { type: EnemyType; at: number }[]; waveStartedAt: number
  nextId: number; mike: number; mikeUntil: number; mikeLevel: number; kills: number; leaked: number; message: string; buildEndsAt: number
}

export const BOARD = { w: 640, h: 900 } as const
export const PATH: Point[] = [
  { x: 90, y: -30 }, { x: 90, y: 150 }, { x: 360, y: 150 }, { x: 360, y: 320 }, { x: 130, y: 320 },
  { x: 130, y: 500 }, { x: 520, y: 500 }, { x: 520, y: 670 }, { x: 200, y: 670 }, { x: 200, y: 820 }, { x: 560, y: 820 }, { x: 560, y: 940 },
]
/** Build pads beside the path, never on it. */
export const PADS: Point[] = [
  { x: 200, y: 75 }, { x: 250, y: 235 }, { x: 470, y: 235 }, { x: 250, y: 410 }, { x: 40, y: 410 }, { x: 330, y: 410 },
  { x: 330, y: 585 }, { x: 600, y: 585 }, { x: 420, y: 760 }, { x: 100, y: 745 }, { x: 380, y: 880 }, { x: 610, y: 330 },
]
export const DEFENSES: Record<DefenseType, { name: string; cost: number; range: number; damage: number; cooldown: number; note: string }> = {
  altavoz: { name: 'CAÑÓN BAFLE', cost: 50, range: 125, damage: 2.2, cooldown: 800, note: 'Dispara por el woofer: un objetivo, mucho daño' },
  luz: { name: 'MORTERO BOMBO', cost: 70, range: 95, damage: .85, cooldown: 1000, note: 'Cada golpe de bombo es una onda que daña a todos en su radio' },
  barrera: { name: 'AMPLI ALAMBRADA', cost: 40, range: 90, damage: 0, cooldown: 0, note: 'Amplis con alambre de cuerdas de guitarra: frena a la mitad' },
}
export const ENEMIES: Record<EnemyType, { name: string; hp: number; speed: number; reward: number }> = {
  waterparty: { name: 'WATER PARTY', hp: 6, speed: 46, reward: 8 },
  guysong: { name: 'GUY SONG', hp: 4, speed: 80, reward: 9 },
  tentacion: { name: 'TENTACIÓN', hp: 18, speed: 30, reward: 16 },
  hippies: { name: 'HIPPIES', hp: 3, speed: 56, reward: 5 },
  multipasao: { name: 'MULTIPASAO', hp: 11, speed: 42, reward: 12 },
}
export const WAVES = 10, START_LIVES = 15, START_MONEY = 110, BUILD_MS = 7000, MIKE_FULL = 12, MIKE_MS = 2500
const SEGMENTS = PATH.slice(1).map((p, i) => Math.hypot(p.x - PATH[i].x, p.y - PATH[i].y))
export const PATH_LENGTH = SEGMENTS.reduce((a, b) => a + b, 0)

export function pointAt(distance: number): Point {
  let d = Math.max(0, distance)
  for (let i = 0; i < SEGMENTS.length; i++) {
    if (d <= SEGMENTS[i]) { const a = PATH[i], b = PATH[i + 1], t = d / SEGMENTS[i]; return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t } }
    d -= SEGMENTS[i]
  }
  return { ...PATH[PATH.length - 1] }
}
/** Deterministic wave composition: the mix grows harder each wave. */
export function waveQueue(wave: number): { type: EnemyType; at: number }[] {
  const order: EnemyType[] = []
  const add = (type: EnemyType, n: number) => { for (let i = 0; i < n; i++) order.push(type) }
  add('waterparty', 3 + wave)
  if (wave >= 2) add('guysong', Math.floor(wave / 2) + 1)
  if (wave >= 3) add('hippies', wave + 1)
  if (wave >= 4) add('multipasao', Math.floor(wave / 3))
  if (wave >= 5) add('tentacion', Math.floor((wave - 3) / 2))
  // Round-robin by type so waves feel mixed rather than grouped.
  const groups = [...new Set(order)].map(type => order.filter(t => t === type)), mixed: EnemyType[] = []
  while (groups.some(g => g.length)) for (const g of groups) { const next = g.shift(); if (next) mixed.push(next) }
  const gap = Math.max(380, 900 - wave * 45)
  return mixed.map((type, i) => ({ type, at: i * gap }))
}
const hpFor = (type: EnemyType, wave: number, difficulty: DropDifficulty = 'normal') => ENEMIES[type].hp * (1 + (wave - 1) * 0.5) * DIFFICULTIES[difficulty].hp
/** Upgrade paths (block 4, as in Bloons TD 6): from level 2 each defense follows one of two branches. */
export const BRANCHES: Record<DefenseType, Record<DefenseBranch, { name: string; note: string }>> = {
  altavoz: { a: { name: 'SUBWOOFER', note: 'Más daño por golpe' }, b: { name: 'LINE ARRAY', note: 'Más alcance y cadencia' } },
  luz: { a: { name: 'DOBLE BOMBO', note: 'Más daño en el área' }, b: { name: 'GONG DE ASEDIO', note: 'Más alcance y cadencia' } },
  barrera: { a: { name: 'CUERDAS DE ACERO', note: 'Frena todavía más' }, b: { name: 'MURO DE AMPLIS', note: 'Cubre más pista' } },
}
export const defenseStats = (d: Defense) => {
  const base = DEFENSES[d.type], n = d.level - 1
  let range = base.range + n * 14, damage = base.damage * (1 + n * 0.45), cooldown = base.cooldown, slow = d.type === 'barrera' ? 0.5 - n * 0.08 : 1
  if (d.branch === 'a') { if (d.type === 'barrera') slow -= n * 0.06; else damage *= 1 + n * 0.25 }
  if (d.branch === 'b') { range += n * (d.type === 'barrera' ? 28 : 18); if (d.type !== 'barrera') cooldown *= 1 - n * 0.12 }
  return { range, damage, cooldown, slow: Math.max(0.15, slow) }
}
export const upgradeCost = (d: Defense) => Math.round(DEFENSES[d.type].cost * (d.level === 1 ? 0.9 : 1.4))

export function createDrop(difficulty: DropDifficulty = 'normal'): DropState {
  const d = DIFFICULTIES[difficulty]
  return { difficulty, phase: 'ready', resumePhase: 'build', elapsed: 0, wave: 0, money: d.money, lives: d.lives, defenses: [], enemies: [], queue: [], waveStartedAt: 0,
    nextId: 1, mike: 0, mikeUntil: 0, mikeLevel: 1, kills: 0, leaked: 0, message: 'Coloca defensas en las placas. Mike lo para todo.', buildEndsAt: 0 }
}
export function startDrop(s: DropState, difficulty: DropDifficulty = s.difficulty ?? 'normal'): DropState {
  if (s.phase === 'paused') return { ...s, phase: s.resumePhase }
  if (s.phase !== 'ready' && s.phase !== 'won' && s.phase !== 'lost') return s
  const buildMs = DIFFICULTIES[difficulty].buildMs
  return { ...createDrop(difficulty), phase: 'build', buildEndsAt: buildMs, message: `FASE DE MONTAJE. La primera oleada llega en ${buildMs / 1000} s.` }
}
export function pauseDrop(s: DropState): DropState {
  return s.phase === 'build' || s.phase === 'wave' ? { ...s, phase: 'paused', resumePhase: s.phase } : s
}
export function buildDefense(s: DropState, pad: number, type: DefenseType): DropState {
  if (!['build', 'wave'].includes(s.phase) || !PADS[pad]) return s
  const existing = s.defenses.find(d => d.pad === pad)
  if (existing) {
    if (existing.level >= 3) return { ...s, message: 'Esa defensa ya está al máximo.' }
    const cost = upgradeCost(existing)
    if (s.money < cost) return { ...s, message: `Faltan ${cost - s.money} de caja para mejorarla.` }
    return upgradeDefense(s, pad, existing.branch ?? 'a')
  }
  const cost = DEFENSES[type].cost
  if (s.money < cost) return { ...s, message: `Faltan ${cost - s.money} de caja.` }
  return { ...s, money: s.money - cost, defenses: [...s.defenses, { pad, type, level: 1, cooldown: 0, shotAt: -1e9, target: null }], message: `${DEFENSES[type].name} montado.` }
}
/** Upgrades a built defense; the first upgrade fixes its branch, later ones keep it. */
export function upgradeDefense(s: DropState, pad: number, branch: DefenseBranch): DropState {
  if (!['build', 'wave'].includes(s.phase)) return s
  const existing = s.defenses.find(d => d.pad === pad)
  if (!existing) return s
  if (existing.level >= 3) return { ...s, message: 'Esa defensa ya está al máximo.' }
  const cost = upgradeCost(existing)
  if (s.money < cost) return { ...s, message: `Faltan ${cost - s.money} de caja para mejorarla.` }
  const chosen = existing.branch ?? branch
  return { ...s, money: s.money - cost, defenses: s.defenses.map(d => d === existing ? { ...d, level: (d.level + 1) as 2 | 3, branch: chosen } : d), message: `${BRANCHES[existing.type][chosen].name} · nivel ${existing.level + 1}.` }
}
export function callWave(s: DropState): DropState {
  return s.phase === 'build' ? beginWave(s) : s
}
function beginWave(s: DropState): DropState {
  const wave = s.wave + 1
  return { ...s, phase: 'wave', wave, queue: waveQueue(wave), waveStartedAt: s.elapsed, message: `OLEADA ${wave} DE ${WAVES}` }
}
/** Mike as a hero (block 4): every use levels him up to 3. Level n stuns for 2.5 s + 0.75 s per extra level and hits for 3n. */
export const MIKE_MAX_LEVEL = 3
export function mikePower(level: number) { const n = Math.max(1, Math.min(MIKE_MAX_LEVEL, level)); return { stunMs: MIKE_MS + (n - 1) * 750, damage: 3 * n } }
export function useMike(s: DropState): DropState {
  if (s.phase !== 'wave' || s.mike < MIKE_FULL) return s
  const { stunMs, damage } = mikePower(s.mikeLevel)
  const enemies = s.enemies.map(e => ({ ...e, hp: e.hp - damage, stunUntil: s.elapsed + stunMs }))
  const mikeLevel = Math.min(MIKE_MAX_LEVEL, s.mikeLevel + 1)
  return settle({ ...s, mike: 0, mikeUntil: s.elapsed + stunMs, mikeLevel, enemies, message: mikeLevel > s.mikeLevel ? `¡MIKE LO PARA TODO! Sube a nivel ${mikeLevel}.` : '¡MIKE LO PARA TODO!' })
}
function settle(s: DropState): DropState {
  let { money, kills, mike, nextId } = s
  const survivors: Enemy[] = []
  for (const e of s.enemies) {
    if (e.hp > 0) { survivors.push(e); continue }
    money += ENEMIES[e.type].reward; kills++; mike = Math.min(MIKE_FULL, mike + 1)
    // A multipasao splits into two hippies where it falls.
    if (e.type === 'multipasao') for (const offset of [-10, 10]) survivors.push({ id: nextId++, type: 'hippies', distance: Math.max(0, e.distance + offset), hp: hpFor('hippies', s.wave, s.difficulty), maxHp: hpFor('hippies', s.wave, s.difficulty), slowUntil: 0, stunUntil: e.stunUntil })
  }
  return { ...s, enemies: survivors, money, kills, mike, nextId }
}
export function stepDrop(previous: DropState, ms: number): DropState {
  if (!['build', 'wave'].includes(previous.phase) || !Number.isFinite(ms) || ms <= 0) return previous
  const dt = Math.min(100, ms)
  let s: DropState = { ...previous, elapsed: previous.elapsed + dt }
  if (s.phase === 'build') return s.elapsed >= s.buildEndsAt ? beginWave(s) : s
  // Spawn due enemies.
  const due = s.queue.filter(q => s.elapsed - s.waveStartedAt >= q.at)
  if (due.length) {
    let nextId = s.nextId
    s = { ...s, queue: s.queue.filter(q => !due.includes(q)), enemies: [...s.enemies, ...due.map(q => ({ id: nextId++, type: q.type, distance: 0, hp: hpFor(q.type, s.wave, s.difficulty), maxHp: hpFor(q.type, s.wave, s.difficulty), slowUntil: 0, stunUntil: 0 }))] }
    s.nextId = nextId
  }
  // Move enemies (barriers slow, Mike stuns).
  const slowAt = (e: Enemy) => {
    const p = pointAt(e.distance)
    return s.defenses.filter(d => d.type === 'barrera').reduce((m, d) => Math.hypot(PADS[d.pad].x - p.x, PADS[d.pad].y - p.y) <= defenseStats(d).range ? Math.min(m, defenseStats(d).slow) : m, 1)
  }
  let lives = s.lives, leaked = s.leaked
  const moved: Enemy[] = []
  for (const e of s.enemies) {
    const factor = e.stunUntil > s.elapsed ? 0 : slowAt(e)
    const distance = e.distance + ENEMIES[e.type].speed * factor * dt / 1000
    if (distance >= PATH_LENGTH) { lives--; leaked++; continue }
    moved.push({ ...e, distance })
  }
  s = { ...s, enemies: moved, lives, leaked, message: leaked > previous.leaked ? '¡SE HA COLADO! Mira el aforo.' : s.message }
  // Defenses fire.
  const defenses = s.defenses.map(d => ({ ...d, cooldown: Math.max(0, d.cooldown - dt) }))
  let enemies = s.enemies.map(e => ({ ...e }))
  for (const d of defenses) {
    if (d.type === 'barrera' || d.cooldown > 0) continue
    const st = defenseStats(d), pad = PADS[d.pad]
    const inRange = enemies.filter(e => { const p = pointAt(e.distance); return e.hp > 0 && Math.hypot(pad.x - p.x, pad.y - p.y) <= st.range })
    if (!inRange.length) { d.target = null; continue }
    if (d.type === 'altavoz') { const front = inRange.reduce((a, b) => b.distance > a.distance ? b : a); front.hp -= st.damage; d.target = front.id }
    else { inRange.forEach(e => { e.hp -= st.damage }); d.target = null }
    d.cooldown = st.cooldown; d.shotAt = s.elapsed
  }
  s = settle({ ...s, defenses, enemies })
  if (s.lives <= 0) return { ...s, lives: 0, phase: 'lost', enemies: [], queue: [], message: 'AFORO DESBORDADO. La culpa, de Mike.' }
  if (!s.queue.length && !s.enemies.length) {
    if (s.wave >= WAVES) return { ...s, phase: 'won', message: '¡NOCHE SALVADA! Mike invita a la última.' }
    const d = DIFFICULTIES[s.difficulty ?? 'normal'], bonus = Math.round((15 + s.wave * 2) * d.bonus)
    return { ...s, phase: 'build', buildEndsAt: s.elapsed + d.buildMs, money: s.money + bonus, message: `Oleada ${s.wave} superada. +${bonus} de caja.` }
  }
  return s
}
