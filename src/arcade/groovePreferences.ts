export const GROOVE_PREFERENCES_KEY = 'danz-groove-visuals-v1'
export const CLUB_UNLOCK_CUTS = 20
export type GroovePreferences = { style: 'classic' | 'club'; effects: 'auto' | 'lite'; bestCuts: number; latency: number; vibration: boolean; /** 0-100. */ music: number; sounds: number }
export function parseGroovePreferences(raw: string | null): GroovePreferences {
  const fallback: GroovePreferences = { style: 'classic', effects: 'auto', bestCuts: 0, latency: 0, vibration: true, music: 100, sounds: 100 }
  try {
    const value = JSON.parse(raw ?? 'null')
    if (!value || typeof value !== 'object' || Array.isArray(value)) return fallback
    const bestCuts = Number.isSafeInteger(value.bestCuts) && value.bestCuts >= 0 && value.bestCuts <= 10000 ? value.bestCuts : 0
    const latency = Number.isFinite(value.latency) ? Math.max(0, Math.min(300, Math.round(value.latency))) : 0
    const percent = (v: unknown) => typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(100, Math.round(v))) : 100
    return { bestCuts, latency, music: percent(value.music), sounds: percent(value.sounds), style: value.style === 'club' && bestCuts >= CLUB_UNLOCK_CUTS ? 'club' : 'classic', effects: value.effects === 'lite' ? 'lite' : 'auto',
      // Until it had its own switch, soft effects also turned vibration off: keep that choice.
      vibration: typeof value.vibration === 'boolean' ? value.vibration : value.effects !== 'lite' }
  } catch { return fallback }
}
export function readGroovePreferences(): GroovePreferences { try { return parseGroovePreferences(localStorage.getItem(GROOVE_PREFERENCES_KEY)) } catch { return parseGroovePreferences(null) } }
