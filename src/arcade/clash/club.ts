/**
 * TEKNO K.O. — the club card of each fighter: what you have won with them, how it goes against each
 * rival, and five trials that give two colours, a line, a pose and the gold. It lives on this phone.
 */
import { levelName, type Difficulty } from './ai.ts'
import type { ClashEvent, ClashState, PlayerId } from './engine.ts'
import { FIGHTERS, FIGHTER_IDS, type FighterDef } from './fighters.ts'
import { RIVALRIES } from './rivals.ts'

type Id = FighterDef['id']
export const CLUB_KEY = 'danz-clash-club-v1'
/** Who they are, in one breath. */
export const WHO: Record<Id, string> = {
  chicharro: 'Lleva la cabina y promete siempre que es la última. No sonríe ni cuando gana.',
  roncero: 'Agente del estudio, de esmoquin y sin prisa. Debajo del traje hay un hippie.',
  juanfranela: 'El sastre. Pelea con la cinta de medir y te corta un traje sin preguntarte.',
  jokannon: 'Lo que le falta lo imprime, incluido el puño. Paciencia de 214 horas.',
  luismisil: 'Nunca está: siempre anda por otra parte del mundo. Cuando vuelve, vuelve volando.',
  mesm: 'Imprime billetes con su cara y lo paga todo con ellos. Todo.',
  cosanostra: 'Te hace una oferta, la graba y la monta. No sobra un plano.',
  leonidas: 'El rey del sello. Si es imposible, le encanta.',
  bauldozer: 'Monta el club, lo desmonta y lo carga. Está en todas partes a la vez.',
  tomyhawk: 'El que hace la música. Lanza el hacha y siempre vuelve.',
  alpixel: 'Retoca hasta la verdad. Si te vende algo, cuenta los dedos.',
  monolito: 'La puerta del club es suya. No ladra: muerde.',
}
/** The second line, for whoever has earned it. */
export const LINES: Record<Id, string> = {
  chicharro: 'No sonrío. Esta es la cara de ganar.', roncero: 'Paz, amor y a la lona.', juanfranela: 'Te he tomado las medidas. En el suelo.', jokannon: 'Reimprímete y vuelve.',
  luismisil: 'Aterrizo, gano y me voy.', mesm: 'De esto no hago factura.', cosanostra: 'Corten. Esa era la buena.', leonidas: '¿Imposible? Lo hago los martes.',
  bauldozer: 'Te dejo recogido y con bridas.', tomyhawk: 'Esto va en la cara A.', alpixel: 'Te ha ganado el borrador.', monolito: 'Hoy tampoco entras.',
}
/** Colours for the clothes: name and dye. The first one is their own. */
export const DYES = [{ name: 'EL SUYO', color: null }, { name: 'NEÓN MORADO', color: '#8a3dff' }, { name: 'TURQUESA', color: '#10c7b6' }, { name: 'ORO', color: '#ffb81f' }] as const

/** The trial that belongs to each one: what to do in a single fight, and how many times. */
export const OWN: Record<Id, [text: string, times: number]> = {
  chicharro: ['Acierta 2 veces ADELANTE + ESPECIAL al compás', 2], roncero: ['Haz 2 CORTES', 2], juanfranela: ['Acierta 4 golpes desde lejos', 4], jokannon: ['Haz un combo de 5 golpes', 1],
  luismisil: ['Acierta 3 golpes desde el aire', 3], mesm: ['Compra 2 especiales con tu HYPE', 2], cosanostra: ['Haz que te bloqueen 6 golpes', 6], leonidas: ['Agarra 3 veces', 3],
  bauldozer: ['Aguanta 2 golpes sin pararte', 2], tomyhawk: ['Acierta 4 veces con el hacha', 4], alpixel: ['Atraviesa 2 veces al rival corriendo', 2], monolito: ['Bloquea 8 golpes', 8],
}
export const TRIALS_OF_CLUB = 5, WINS = 3, ENCORES = 2
export const rivalOf = (id: Id): Id => { const { pair } = RIVALRIES.find(r => r.pair.includes(id))!; return pair[0] === id ? pair[1] : pair[0] }
export const trialsOf = (id: Id): { text: string; prize: string }[] => [
  { text: `Gana ${WINS} combates`, prize: `Color ${DYES[1].name}` },
  { text: `${OWN[id][0]} en un combate`, prize: `Frase: «${LINES[id]}»` },
  { text: `Haz ${ENCORES} REMATES A COMPÁS en un combate`, prize: `Color ${DYES[2].name}` },
  { text: `Gana a ${FIGHTERS[rivalOf(id)].name}, su rival`, prize: 'Otra pose al ganar' },
  { text: 'Gana en DURO, en DIFÍCIL o a un amigo sin perder una ronda', prize: `Color ${DYES[3].name}` },
]

export interface Wear { dye: 0 | 1 | 2 | 3; line: boolean; pose: boolean }
export interface Card { wins: number; losses: number; /** Won and lost against each rival. */ versus: Partial<Record<Id, [number, number]>>; done: boolean[]; wear: Wear }
export type ClubSave = Partial<Record<Id, Card>>
export const PLAIN: Wear = { dye: 0, line: false, pose: false }
const blank = (): Card => ({ wins: 0, losses: 0, versus: {}, done: Array(TRIALS_OF_CLUB).fill(false), wear: PLAIN })
export const cardOf = (save: ClubSave, id: Id): Card => save[id] ?? blank()
export const starsOf = (save: ClubSave, id: Id) => cardOf(save, id).done.filter(Boolean).length
/** Which trial opens each colour, the line and the pose. */
const DYE_TRIAL = [null, 0, 2, 4] as const
export const canDye = (card: Card, dye: number) => { const t = DYE_TRIAL[dye]; return t === null || Boolean(t !== undefined && card.done[t]) }
export const canSay = (card: Card) => card.done[1], canPose = (card: Card) => card.done[3]
export function dress(save: ClubSave, id: Id, wear: Partial<Wear>): ClubSave {
  const card = cardOf(save, id), next = { ...card.wear, ...wear }
  return { ...save, [id]: { ...card, wear: { dye: canDye(card, next.dye) ? next.dye : 0, line: next.line && canSay(card), pose: next.pose && canPose(card) } } }
}

/** What counts for the trials during one fight. */
export interface Feats { own: number; encores: number; side: number }
export const newFeats = (): Feats => ({ own: 0, encores: 0, side: 0 })
export function countFeats(t: Feats, s: ClashState, events: ClashEvent[], me: PlayerId) {
  const f = s.fighters[me], foe = s.fighters[me ? 0 : 1], side = Math.sign(foe.x - f.x), id = f.def
  if (id === 'alpixel' && f.state === 'dash' && t.side && side && side !== t.side) t.own++
  if (side) t.side = side
  if (id === 'jokannon' && foe.combo >= 5) t.own = 1
  for (const e of events) {
    const mine = e.player === me, hit = mine && e.type === 'hit'
    if (hit && e.encore) t.encores++
    if (id === 'chicharro' ? hit && e.slot === 'special2' && e.onBeat : id === 'roncero' ? mine && e.type === 'cut' : id === 'juanfranela' ? hit && Math.abs(foe.x - f.x) >= 165
      : id === 'luismisil' ? hit && e.slot === 'air' : id === 'mesm' ? mine && e.type === 'buy' : id === 'cosanostra' ? mine && e.type === 'block' : id === 'leonidas' ? mine && e.type === 'throw'
      : id === 'bauldozer' ? mine && e.type === 'armor' : id === 'tomyhawk' ? hit && e.slot === 'special' : id === 'monolito' && !mine && e.type === 'block') t.own++
  }
}

/** The trial you were closest to in this fight: what was missing, in one line. Null when nothing was close. */
export function nearMiss(card: Card, id: Id, feats: Feats, won: boolean, clean: boolean): string | null {
  const [text, times] = OWN[id], left = times - feats.own
  if (!card.done[1] && times > 1 && left === 1) return `Te faltó 1: ${text}.`
  if (!card.done[2] && feats.encores === ENCORES - 1) return 'Te faltó 1: haz 2 REMATES A COMPÁS en un combate.'
  if (!card.done[0] && WINS - card.wins === 1) return `Te falta 1 victoria para el color ${DYES[1].name}.`
  if (!card.done[4] && won && !clean) return `Te sobró una ronda perdida. Sin perder ninguna, en DURO: color ${DYES[3].name}.`
  return null
}

export interface Report { me: Id; foe: Id; won: boolean; /** Rounds the rival took. */ lost: number; /** How hard the rival was; null for a friend. */ level: number | null; feats: Feats }
/** Writes a finished fight. `news` are the trials passed with it. A new prize is put on at once. */
export function signCard(save: ClubSave, r: Report): { save: ClubSave; news: number[] } {
  const card = cardOf(save, r.me), [w, l] = card.versus[r.foe] ?? [0, 0], wins = card.wins + (r.won ? 1 : 0), hard: Difficulty | 'amigo' = r.level === null ? 'amigo' : levelName(r.level)
  const passed = [wins >= WINS, r.feats.own >= OWN[r.me][1], r.feats.encores >= ENCORES, r.won && r.foe === rivalOf(r.me), r.won && r.lost === 0 && (hard === 'duro' || hard === 'dificil' || hard === 'amigo')]
  const news = passed.flatMap((p, i) => p && !card.done[i] ? [i] : []), wear = { ...card.wear }
  for (const i of news) { if (i === 1) wear.line = true; else if (i === 3) wear.pose = true; else wear.dye = ({ 0: 1, 2: 2, 4: 3 } as const)[i as 0 | 2 | 4] }
  return { news, save: { ...save, [r.me]: { wins, losses: card.losses + (r.won ? 0 : 1), versus: { ...card.versus, [r.foe]: r.won ? [w + 1, l] : [w, l + 1] }, done: card.done.map((d, i) => d || passed[i]), wear } } }
}

export function parseClub(raw: string | null): ClubSave {
  const save: ClubSave = {}, count = (n: unknown) => Number.isInteger(n) && (n as number) >= 0 ? n as number : 0
  try {
    const v = JSON.parse(raw ?? 'null')
    for (const id of FIGHTER_IDS) {
      const c = v?.[id]; if (!c || typeof c !== 'object') continue
      const card = blank(); card.wins = count(c.wins); card.losses = count(c.losses); card.done = card.done.map((_, i) => c.done?.[i] === true)
      for (const foe of FIGHTER_IDS) { const p = c.versus?.[foe]; if (Array.isArray(p)) card.versus[foe] = [count(p[0]), count(p[1])] }
      const dye = [0, 1, 2, 3].includes(c.wear?.dye) ? c.wear.dye as Wear['dye'] : 0
      Object.assign(save, dress({ [id]: card }, id, { dye, line: c.wear?.line === true, pose: c.wear?.pose === true }))
    }
  } catch { /* A broken card starts from zero. */ }
  return save
}
