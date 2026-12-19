// Motor puro de AFTERDANZ (prototipo). Sin DOM ni temporizadores: cada acción
// devuelve un estado nuevo, así la IA, las pruebas y un futuro modo online usan
// exactamente las mismas reglas.
import { CARDS, deckList, LEADERS, type CardDef, type Effect, type Faction } from './cards.ts'

export type Mode = 'escaramuza' | 'batalla'
export type Side = 0 | 1
export type Unit = {
  uid: number; card: string; attack: number; health: number; damage: number
  tempAttack: number; canAttack: boolean; summonedThisTurn: boolean; frozen: boolean
}
export type Player = {
  faction: Faction; refuge: number; deck: string[]; hand: string[]; discard: string[]
  board: (Unit | null)[]; ecoBase: number; vinyls: number; eco: number
  ritmo: number; dropUsed: boolean; pinchoThisTurn: boolean; fatigue: number
}
export type Mudo = { health: number; damage: number; attack: number }
export type LogEntry = { side: Side | null; text: string }
export type GameEvent =
  | { kind: 'play'; side: Side; card: string }
  | { kind: 'pinchar'; side: Side }
  | { kind: 'attack'; side: Side; from: number; to: Target; amount: number }
  | { kind: 'destroy'; side: Side; slot: number; card: string }
  | { kind: 'refuge'; side: Side; amount: number }
  | { kind: 'drop'; side: Side; name: string }
  | { kind: 'mudo'; text: string }
  | { kind: 'turn'; side: Side }
  | { kind: 'end'; winner: Side }
export type State = {
  mode: Mode; players: [Player, Player]; turn: Side; round: number; seed: number; nextUid: number
  mudo: Mudo | null; winner: Side | null; log: LogEntry[]; events: GameEvent[]
}
export type Target = { kind: 'unit'; side: Side; slot: number } | { kind: 'refuge'; side: Side } | { kind: 'mudo' }
export type Action =
  | { type: 'play'; hand: number; slot?: number; target?: Target }
  | { type: 'pinchar'; hand: number }
  | { type: 'attack'; slot: number; target: Target }
  | { type: 'drop' }
  | { type: 'end' }

export const SLOTS = 5
export const HAND_LIMIT = 8
export const MUDO_ROUNDS = [4, 7, 10, 13, 16]
export const RULES: Record<Mode, { refuge: number; startEco: number; dropAt: number; hand: number }> = {
  escaramuza: { refuge: 12, startEco: 3, dropAt: 6, hand: 4 },
  batalla: { refuge: 20, startEco: 1, dropAt: 10, hand: 5 },
}
const ECO_CAP = 10

// ── utilidades ───────────────────────────────────────────────────
function rand(state: State) {
  // mulberry32: determinista para pruebas y repeticiones.
  let t = (state.seed = (state.seed + 0x6d2b79f5) | 0)
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
function shuffle<T>(state: State, list: T[]) {
  for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(rand(state) * (i + 1)); [list[i], list[j]] = [list[j], list[i]] }
  return list
}
const clone = (s: State): State => structuredClone(s)
export const cardOf = (id: string): CardDef => { const c = CARDS[id]; if (!c) throw new Error(`Carta desconocida: ${id}`); return c }
export const other = (side: Side): Side => (side === 0 ? 1 : 0)
export const power = (u: Unit) => u.attack + u.tempAttack
export const life = (u: Unit) => u.health - u.damage
const log = (s: State, side: Side | null, text: string) => { s.log.push({ side, text }); if (s.log.length > 60) s.log.shift() }
export const dropAt = (s: State) => RULES[s.mode].dropAt

export function createGame(factions: [Faction, Faction], mode: Mode, seed = Date.now() % 2147483647): State {
  const rules = RULES[mode]
  const mk = (faction: Faction): Player => ({ faction, refuge: rules.refuge, deck: [], hand: [], discard: [], board: Array(SLOTS).fill(null), ecoBase: 0, vinyls: 0, eco: 0, ritmo: 0, dropUsed: false, pinchoThisTurn: false, fatigue: 0 })
  const s: State = { mode, players: [mk(factions[0]), mk(factions[1])], turn: 0, round: 0, seed: seed | 0, nextUid: 1, mudo: null, winner: null, log: [], events: [] }
  for (const side of [0, 1] as Side[]) {
    const p = s.players[side]
    p.deck = shuffle(s, deckList(p.faction, mode))
    for (let i = 0; i < rules.hand + side; i++) draw(s, side)
  }
  log(s, null, 'Empieza la noche.')
  startTurn(s, 0)
  return s
}

function draw(s: State, side: Side) {
  const p = s.players[side]
  const card = p.deck.shift()
  if (!card) { p.fatigue++; hitRefuge(s, side, p.fatigue); log(s, side, `Mazo vacío: ${p.fatigue} de daño al refugio.`); return }
  if (p.hand.length >= HAND_LIMIT) { p.discard.push(card); log(s, side, `Mano llena: ${cardOf(card).name} va al descarte.`); return }
  p.hand.push(card)
}

function hitRefuge(s: State, side: Side, amount: number) {
  if (amount <= 0 || s.winner !== null) return
  s.players[side].refuge -= amount
  s.events.push({ kind: 'refuge', side, amount })
  if (s.players[side].refuge <= 0) { s.players[side].refuge = 0; s.winner = other(side); s.events.push({ kind: 'end', winner: other(side) }); log(s, null, `Cae el refugio. Gana ${LEADERS[s.players[other(side)].faction].name}.`) }
}

function addRitmo(s: State, side: Side, n: number) { const p = s.players[side]; p.ritmo = Math.min(dropAt(s), p.ritmo + n) }

export function ecoMax(p: Player) { return Math.min(ECO_CAP + 2, p.ecoBase + p.vinyls) }

function startTurn(s: State, side: Side) {
  s.turn = side
  if (side === 0) {
    s.round++
    if (MUDO_ROUNDS.includes(s.round) && !s.mudo) { s.mudo = { health: 4, damage: 0, attack: 4 }; log(s, null, 'La marea del Silencio trae un Mudo a la pista.'); s.events.push({ kind: 'mudo', text: 'Llega un Mudo' }) }
  }
  const p = s.players[side]
  p.ecoBase = Math.min(ECO_CAP, p.ecoBase === 0 ? RULES[s.mode].startEco : p.ecoBase + 1)
  p.eco = ecoMax(p)
  p.pinchoThisTurn = false
  for (const u of p.board) if (u) {
    u.summonedThisTurn = false; u.tempAttack = 0
    u.canAttack = !u.frozen
    if (u.frozen) u.frozen = false
    if (cardOf(u.card).keywords?.includes('regenera')) u.damage = 0
  }
  if (!(s.round === 1 && side === 0)) draw(s, side)
  s.events.push({ kind: 'turn', side })
}

function endTurn(s: State) {
  const side = s.turn
  for (const u of s.players[side].board) if (u) u.tempAttack = 0
  if (side === 1 && s.mudo) mudoStrikes(s)
  if (s.winner === null) startTurn(s, other(side))
}

function mudoStrikes(s: State) {
  const count = (side: Side) => s.players[side].board.filter(Boolean).length
  const a = count(0), b = count(1)
  if (!s.mudo) return
  if (a === b) {
    log(s, null, 'El Mudo grita en el silencio: 1 de daño a cada refugio.')
    hitRefuge(s, 0, 1); hitRefuge(s, 1, 1)
    return
  }
  const side: Side = a > b ? 0 : 1
  const board = s.players[side].board
  let best = -1
  board.forEach((u, i) => { if (u && (best < 0 || power(u) > power(board[best]!))) best = i })
  const u = board[best]!
  log(s, side, `El Mudo ataca a ${cardOf(u.card).name}.`)
  s.events.push({ kind: 'mudo', text: `El Mudo ataca a ${cardOf(u.card).name}` })
  u.damage += s.mudo.attack
  s.mudo.damage += power(u)
  if (life(u) <= 0) destroy(s, side, best, null)
  if (s.mudo.health - s.mudo.damage <= 0) { s.mudo = null; log(s, null, 'El Mudo se deshace en niebla.') }
}

function destroy(s: State, side: Side, slot: number, killer: Side | null) {
  const u = s.players[side].board[slot]
  if (!u) return
  s.players[side].board[slot] = null
  if (!cardOf(u.card).token) s.players[side].discard.push(u.card)
  s.events.push({ kind: 'destroy', side, slot, card: u.card })
  if (killer !== null && killer !== side) addRitmo(s, killer, 2)
}

function cleanup(s: State) {
  for (const side of [0, 1] as Side[]) s.players[side].board.forEach((u, i) => { if (u && life(u) <= 0) destroy(s, side, i, other(side)) })
}

// ── consultas para la interfaz y la IA ───────────────────────────
export function playCost(s: State, side: Side, id: string) {
  const c = cardOf(id)
  return Math.max(0, c.cost - (c.from && s.players[side].faction === 'flor' ? 1 : 0))
}
export function needsTarget(id: string): 'enemyUnit' | 'ally' | null {
  for (const e of cardOf(id).onPlay ?? []) {
    if (e.kind === 'damage' && e.target === 'enemyUnit') return 'enemyUnit'
    if (e.kind === 'freeze') return 'enemyUnit'
    if (e.kind === 'buffAlly') return 'ally'
  }
  return null
}
export function bloomSlots(s: State, side: Side, id: string) {
  const from = cardOf(id).from
  if (!from) return []
  return s.players[side].board.flatMap((u, i) => (u && u.card === from ? [i] : []))
}
export function freeSlots(s: State, side: Side) { return s.players[side].board.flatMap((u, i) => (u ? [] : [i])) }
export function guardSlots(s: State, side: Side) { return s.players[side].board.flatMap((u, i) => (u && cardOf(u.card).keywords?.includes('guardia') ? [i] : [])) }

export function canPlay(s: State, side: Side, hand: number) {
  const p = s.players[side], id = p.hand[hand]
  if (!id || s.winner !== null || s.turn !== side) return false
  const c = cardOf(id)
  if (playCost(s, side, id) > p.eco) return false
  if (c.type === 'superviviente') return c.from ? bloomSlots(s, side, id).length > 0 : freeSlots(s, side).length > 0
  const need = needsTarget(id)
  if (need === 'enemyUnit') return s.players[other(side)].board.some(Boolean)
  if (need === 'ally') return p.board.some(Boolean)
  return true
}

export function attackTargets(s: State, side: Side, slot: number): Target[] {
  const u = s.players[side].board[slot]
  if (!u || !u.canAttack || s.turn !== side || s.winner !== null) return []
  const foe = other(side), guards = guardSlots(s, foe)
  if (guards.length) return guards.map(i => ({ kind: 'unit', side: foe, slot: i }))
  const list: Target[] = s.players[foe].board.flatMap((v, i) => (v ? [{ kind: 'unit' as const, side: foe, slot: i }] : []))
  list.push({ kind: 'refuge', side: foe })
  if (s.mudo) list.push({ kind: 'mudo' })
  return list
}

export const sameTarget = (a: Target, b: Target) => a.kind === b.kind && (a.kind === 'mudo' || ((a as { side: Side }).side === (b as { side: Side }).side && (a.kind === 'refuge' || (a as { slot: number }).slot === (b as { slot: number }).slot)))

export function legalActions(s: State): Action[] {
  if (s.winner !== null) return []
  const side = s.turn, p = s.players[side], out: Action[] = []
  p.hand.forEach((id, i) => {
    if (!canPlay(s, side, i)) return
    const c = cardOf(id), need = needsTarget(id)
    const slots = c.type === 'superviviente' ? (c.from ? bloomSlots(s, side, id) : freeSlots(s, side).slice(0, 1)) : [undefined]
    const targets: (Target | undefined)[] = need === 'enemyUnit'
      ? s.players[other(side)].board.flatMap((u, j) => (u ? [{ kind: 'unit' as const, side: other(side), slot: j }] : []))
      : need === 'ally' ? p.board.flatMap((u, j) => (u ? [{ kind: 'unit' as const, side, slot: j }] : [])) : [undefined]
    // Un superviviente con objetivo puede entrar aunque no haya objetivo.
    const t = targets.length ? targets : [undefined]
    for (const slot of slots) for (const target of t) out.push({ type: 'play', hand: i, slot, target })
  })
  if (!p.pinchoThisTurn) p.hand.forEach((_, i) => out.push({ type: 'pinchar', hand: i }))
  p.board.forEach((_, i) => attackTargets(s, side, i).forEach(target => out.push({ type: 'attack', slot: i, target })))
  if (canDrop(s, side)) out.push({ type: 'drop' })
  out.push({ type: 'end' })
  return out
}
export const canDrop = (s: State, side: Side) => s.turn === side && s.winner === null && !s.players[side].dropUsed && s.players[side].ritmo >= dropAt(s)

// ── aplicar acciones ─────────────────────────────────────────────
export function apply(prev: State, action: Action): State {
  if (prev.winner !== null) return prev
  const s = clone(prev)
  s.events = []
  const side = s.turn, p = s.players[side]
  switch (action.type) {
    case 'end': endTurn(s); break
    case 'pinchar': {
      if (p.pinchoThisTurn || !p.hand[action.hand]) return prev
      const [id] = p.hand.splice(action.hand, 1)
      p.vinyls++; p.eco++; p.pinchoThisTurn = true
      log(s, side, `Pincha ${cardOf(id).name} como vinilo: +1 de Eco para siempre.`)
      s.events.push({ kind: 'pinchar', side })
      break
    }
    case 'play': {
      if (!canPlay(s, side, action.hand)) return prev
      const id = p.hand[action.hand], c = cardOf(id)
      let slot = action.slot
      if (c.type === 'superviviente') {
        const valid = c.from ? bloomSlots(s, side, id) : freeSlots(s, side)
        if (slot === undefined) slot = valid[0]
        if (slot === undefined || !valid.includes(slot)) return prev
      }
      const need = needsTarget(id)
      if (need && action.target && !validEffectTarget(s, side, need, action.target)) return prev
      if (c.type === 'tactica' && need && !action.target) return prev
      p.eco -= playCost(s, side, id)
      p.hand.splice(action.hand, 1)
      if (c.type === 'superviviente') {
        if (c.from) p.discard.push(p.board[slot!]!.card)
        const keys = c.keywords ?? []
        p.board[slot!] = { uid: s.nextUid++, card: id, attack: c.attack!, health: c.health!, damage: 0, tempAttack: 0, canAttack: keys.includes('prisa') || !!c.from, summonedThisTurn: true, frozen: false }
        log(s, side, c.from ? `${c.name} florece.` : `Baja ${c.name}.`)
      } else {
        p.discard.push(id)
        log(s, side, `Juega ${c.name}.`)
      }
      s.events.push({ kind: 'play', side, card: id })
      for (const e of c.onPlay ?? []) runEffect(s, side, e, action.target)
      addRitmo(s, side, 1)
      cleanup(s)
      break
    }
    case 'attack': {
      const targets = attackTargets(s, side, action.slot)
      if (!targets.some(t => sameTarget(t, action.target))) return prev
      const u = p.board[action.slot]!
      u.canAttack = false
      const amount = power(u)
      s.events.push({ kind: 'attack', side, from: action.slot, to: action.target, amount })
      if (p.faction === 'graves') for (const v of p.board) if (v && v !== u) v.tempAttack += 1 // Retumbe de Mamut
      const t = action.target
      if (t.kind === 'refuge') { log(s, side, `${cardOf(u.card).name} golpea el refugio: ${amount}.`); hitRefuge(s, t.side, amount) }
      else if (t.kind === 'mudo' && s.mudo) {
        s.mudo.damage += amount; u.damage += s.mudo.attack
        log(s, side, `${cardOf(u.card).name} ataca al Mudo.`)
        if (s.mudo.health - s.mudo.damage <= 0) { s.mudo = null; draw(s, side); addRitmo(s, side, 2); log(s, side, 'Destruye al Mudo y roba 1.') }
      } else if (t.kind === 'unit') {
        const v = s.players[t.side].board[t.slot]!
        const before = life(v)
        v.damage += amount; u.damage += power(v)
        log(s, side, `${cardOf(u.card).name} ataca a ${cardOf(v.card).name}.`)
        if (cardOf(u.card).keywords?.includes('arrollar') && amount > before) hitRefuge(s, t.side, amount - before)
      }
      cleanup(s)
      break
    }
    case 'drop': {
      if (!canDrop(s, side)) return prev
      p.dropUsed = true
      const leader = LEADERS[p.faction]
      log(s, side, `¡DROP! ${leader.name}: ${leader.dropName}.`)
      s.events.push({ kind: 'drop', side, name: leader.dropName })
      if (p.faction === 'graves') { for (const v of s.players[other(side)].board) if (v) v.damage += 3; if (s.mudo) s.mudo.damage += 3 }
      else for (let i = 0; i < SLOTS; i++) {
        const v = p.board[i]
        if (!v) continue
        const next = Object.values(CARDS).find(c => c.from === v.card)
        if (next) { p.discard.push(v.card); p.board[i] = { ...v, uid: s.nextUid++, card: next.id, attack: next.attack!, health: next.health!, damage: 0, canAttack: true }; for (const e of next.onPlay ?? []) runEffect(s, side, e, undefined) }
        else { v.attack += 2; v.health += 2 }
      }
      if (s.mudo && s.mudo.health - s.mudo.damage <= 0) s.mudo = null
      cleanup(s)
      break
    }
  }
  return s
}

function validEffectTarget(s: State, side: Side, need: 'enemyUnit' | 'ally', t: Target) {
  if (t.kind !== 'unit') return false
  return need === 'ally' ? t.side === side && !!s.players[side].board[t.slot] : t.side === other(side) && !!s.players[t.side].board[t.slot]
}

function runEffect(s: State, side: Side, e: Effect, target: Target | undefined) {
  const p = s.players[side], foe = s.players[other(side)]
  switch (e.kind) {
    case 'damage':
      if (e.target === 'enemyRefuge') hitRefuge(s, other(side), e.amount)
      else if (e.target === 'allEnemyUnits') for (const u of foe.board) { if (u) u.damage += e.amount }
      else if (target?.kind === 'unit' && target.side !== side) { const u = foe.board[target.slot]; if (u) u.damage += e.amount }
      break
    case 'healRefuge': p.refuge = Math.min(RULES[s.mode].refuge, p.refuge + e.amount); break
    case 'healAllies': for (const u of p.board) if (u) u.damage = 0; break
    case 'buffAll': for (const u of p.board) if (u) { if (e.permanent) { u.attack += e.attack; u.health += e.health } else u.tempAttack += e.attack }; break
    case 'buffAlly': if (target?.kind === 'unit' && target.side === side) { const u = p.board[target.slot]; if (u) { u.attack += e.attack; u.health += e.health } } break
    case 'draw': for (let i = 0; i < e.amount; i++) draw(s, side); break
    case 'eco': p.eco += e.amount; break
    case 'summon':
      for (let i = 0; i < e.count; i++) {
        const slot = freeSlots(s, side)[0]
        if (slot === undefined) break
        const c = cardOf(e.card)
        p.board[slot] = { uid: s.nextUid++, card: c.id, attack: c.attack!, health: c.health!, damage: 0, tempAttack: 0, canAttack: false, summonedThisTurn: true, frozen: false }
      }
      break
    case 'freeze': if (target?.kind === 'unit' && target.side !== side) { const u = foe.board[target.slot]; if (u) { u.frozen = true; u.canAttack = false } } break
  }
}
