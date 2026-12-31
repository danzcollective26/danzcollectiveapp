/**
 * TEKNO K.O. — where the recorded voices go. Nobody has recorded yet, so RECORDED is empty, nothing is asked
 * for and the game sounds the same. To add somebody: leave the files in public/arcade/voces/<fighter>/ with
 * the names of docs/TEKNO_KO_VOCES.md and write here which ones there are.
 */
import type { ClashEvent, PlayerId } from './engine'
import type { FighterDef } from './fighters'

type Id = FighterDef['id']
export type Speaker = Id | 'club'
export type Clip = string
export const RECORDED: Partial<Record<Speaker, readonly Clip[]>> = {}
export const voiceUrl = (who: Speaker, clip: Clip) => `/arcade/voces/${who}/${clip}.m4a`

export interface Line { who: Speaker; clip: Clip; /** The one that matters most is heard. */ rank: number }
/** One moan every so many blows, or they tire. */
const EVERY = 3

/** Who speaks at this moment, if anybody. `count` goes up with every blow. */
export function lineFor(list: readonly ClashEvent[], cast: readonly [Id, Id], count: { hits: number }, recorded = RECORDED): Line | null {
  let best: Line | null = null
  const say = (who: Speaker, clip: string, rank: number) => {
    const takes = (recorded[who] ?? []).filter(c => c === clip || c.startsWith(`${clip}-`)); if (!takes.length || best && best.rank >= rank) return
    best = { who, clip: takes[count.hits % takes.length], rank }
  }
  const other = (p: PlayerId) => cast[p === 0 ? 1 : 0]
  for (const e of list) {
    if (e.type === 'super') say(cast[e.player], 'drop', 5)
    else if (e.type === 'timeup') say('club', 'tiempo', 4.5)
    else if (e.type === 'ko') { say('club', e.value === -1 ? 'empate' : 'ko', 4); if (e.value !== -1) say(other(e.player), 'caida', 3.5) }
    else if (e.type === 'over') say(cast[e.player], 'gana', 4)
    else if (e.type === 'round') say('club', `ronda${e.value ?? 1}`, 3)
    else if (e.type === 'fight') say('club', 'a-bailar', 3)
    else if (e.type === 'hit' && ++count.hits % EVERY === 0) say(other(e.player), 'quejido', 1)
    else if (e.type === 'swing' && e.slot !== 'jab' && e.slot !== 'throw') say(cast[e.player], 'golpe', 0.5)
  }
  return best
}

export interface Voices { load(who: Speaker): void; /** True when it is going to be heard. */ say(line: Line): boolean }
/** One voice at a time: a more important one cuts the other. A file that is missing or broken is silence. */
export function createVoices(ctx: AudioContext, to: AudioNode, recorded = RECORDED): Voices {
  const clips = new Map<string, AudioBuffer>(), asked = new Set<Speaker>()
  let now: { src: AudioBufferSourceNode; rank: number } | null = null
  return {
    load(who) {
      if (asked.has(who)) return
      asked.add(who)
      for (const clip of recorded[who] ?? []) void fetch(voiceUrl(who, clip)).then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))).then(b => ctx.decodeAudioData(b)).then(b => { clips.set(`${who}/${clip}`, b) }).catch(() => undefined)
    },
    say({ who, clip, rank }) {
      const buffer = clips.get(`${who}/${clip}`); if (!buffer || now && now.rank >= rank) return false
      now?.src.stop()
      const src = ctx.createBufferSource(), mine = { src, rank }; src.buffer = buffer; src.connect(to); src.onended = () => { if (now === mine) now = null }; now = mine; src.start()
      return true
    },
  }
}
