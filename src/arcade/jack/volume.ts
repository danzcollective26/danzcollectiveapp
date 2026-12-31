/** Music and effects apart, for every mode of Jack. Kept in this browser. */
export type Level = 0 | 1 | 2 | 3
export type Volumes = { music: Level; fx: Level }
export const LEVEL_NAME = ['OFF', 'BAJO', 'MEDIO', 'ALTO'] as const
export const GAIN = [0, .3, .62, 1] as const
const KEY = 'danz-jack-volume-v1', OLD = 'danz-jack-mute-v1'
const level = (v: unknown): v is Level => v === 0 || v === 1 || v === 2 || v === 3
export function readVolumes(): Volumes {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Volumes> | null
    if (v && level(v.music) && level(v.fx)) return { music: v.music, fx: v.fx }
    // Whoever had the game muted keeps it muted.
    return localStorage.getItem(OLD) === 'on' ? { music: 0, fx: 0 } : { music: 3, fx: 3 }
  } catch { return { music: 3, fx: 3 } }
}
export function saveVolumes(v: Volumes) { try { localStorage.setItem(KEY, JSON.stringify(v)) } catch { /* Optional preference. */ } }
/** Louder to quieter to off, and round again. */
export const nextLevel = (v: Level): Level => (v + 3) % 4 as Level
