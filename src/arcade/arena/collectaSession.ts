import { DEFAULT_RULES, LAYOUT_IDS, ROTATION, STAGES, type ArenaRules, type Mechanic, type StageDef, type StageId, type Arena } from './engine.ts'
import type { BotLevel } from './bot.ts'
import type { BossId } from './boss.ts'
import type { ChaseConfig } from '../chase/engine.ts'

/** What the next Arena match plays: free rules, a campaign level or today's challenge. All local. */
export type ArenaSetup = {
  kind: 'free' | 'campaign' | 'daily'; rules: ArenaRules; botLevel: BotLevel; seed: number
  boss?: BossId; levelId?: string; title?: string; objective?: string; boost?: { range?: number; capacity?: number; speed?: number }; crateGoal?: number; tutorial?: boolean; assist?: { range?: number; capacity?: number; speed?: number }
}
export type CollectaPrefs = { rules: ArenaRules; botLevel: BotLevel }
const PREFS_KEY = 'danz-collecta-prefs-v1', PENDING_KEY = 'danz-collecta-pending-v1', CAMPAIGN_KEY = 'danz-collecta-campaign-v1', DAILY_KEY = 'danz-collecta-daily-v1'
const store = { get(key: string, session = false) { try { return (session ? sessionStorage : localStorage).getItem(key) } catch { return null } }, set(key: string, value: string | null, session = false) { try { const s = session ? sessionStorage : localStorage; if (value === null) s.removeItem(key); else s.setItem(key, value) } catch { /* memory only */ } } }

const LEVELS: BotLevel[] = ['easy', 'normal', 'hard']
const MECHANICS: Mechanic[] = ['belts', 'ring', 'ice', 'tele', 'doors', 'lights']
export function parseRules(raw: unknown): ArenaRules {
  const data = (raw ?? {}) as Partial<ArenaRules>
  const stage = data.stage === 'rotation' || data.stage === 'custom' || STAGES.some(s => s.id === data.stage) ? data.stage! : DEFAULT_RULES.stage
  const custom = data.custom ? parseStageCode(stageCode(data.custom)) ?? undefined : undefined
  return {
    stage: stage === 'custom' && !custom ? 'rotation' : stage, ...(custom ? { custom } : {}),
    ...(Array.isArray(data.banned) ? (() => { const veto = (v: unknown) => ROTATION.includes(v as typeof ROTATION[number]) ? v as StageId : null, banned: [StageId | null, StageId | null] = [veto(data.banned[0]), veto(data.banned[1])]; return banned[0] || banned[1] ? { banned } : {} })() : {}),
    ...([3, 4].includes(Number(data.players)) ? { players: Number(data.players) as 3 | 4 } : {}),
    wins: [1, 3, 5].includes(Number(data.wins)) ? Number(data.wins) : DEFAULT_RULES.wins,
    roundMs: [60_000, 90_000, 120_000].includes(Number(data.roundMs)) ? Number(data.roundMs) : DEFAULT_RULES.roundMs,
    suddenDeath: typeof data.suddenDeath === 'boolean' ? data.suddenDeath : DEFAULT_RULES.suddenDeath,
    revenge: typeof data.revenge === 'boolean' ? data.revenge : DEFAULT_RULES.revenge,
    golden: typeof data.golden === 'boolean' ? data.golden : DEFAULT_RULES.golden,
    powerups: data.powerups === 'classic' || data.powerups === 'none' || data.powerups === 'all' ? data.powerups : DEFAULT_RULES.powerups,
  }
}
export function readPrefs(): CollectaPrefs {
  try { const data = JSON.parse(store.get(PREFS_KEY) ?? 'null'); return { rules: parseRules(data?.rules), botLevel: LEVELS.includes(data?.botLevel) ? data.botLevel : 'normal' } }
  catch { return { rules: DEFAULT_RULES, botLevel: 'normal' } }
}
export const savePrefs = (prefs: CollectaPrefs) => store.set(PREFS_KEY, JSON.stringify(prefs))
export const setPendingSetup = (setup: ArenaSetup | null) => store.set(PENDING_KEY, setup ? JSON.stringify(setup) : null, true)
/** Reading does not use it up: React may start a first render and throw it away. The match clears it once it is on screen.
 * The direct routes keep working: without a pending campaign or daily match, the saved free rules apply. */
export function takeSetup(solo: boolean): ArenaSetup {
  const raw = store.get(PENDING_KEY, true)
  try {
    const data = JSON.parse(raw ?? 'null') as ArenaSetup | null
    if (data && (data.kind === 'campaign' || data.kind === 'daily') && solo) return { ...data, rules: parseRules(data.rules) }
  } catch { /* fall back to free play */ }
  const prefs = readPrefs()
  return { kind: 'free', rules: prefs.rules, botLevel: prefs.botLevel, seed: 426 + Math.floor(Math.random() * 1000) }
}

/** Pista propia: a short code anyone can type, e.g. DZ-3-CF-4 (crates 0–5, mechanic letters, floor plan 1–7). */
const LETTER: Record<Mechanic, string> = { belts: 'C', ring: 'A', ice: 'M', tele: 'T', doors: 'P', lights: 'F' }
export function stageCode(stage: Pick<StageDef, 'crates' | 'mechanics' | 'layout'>): string {
  const index = stage.layout ? LAYOUT_IDS.indexOf(stage.layout) : -1, plan = index > 0 ? `-${index + 1}` : ''
  return `DZ-${Math.max(0, Math.min(5, Math.round(stage.crates)))}-${MECHANICS.filter(m => stage.mechanics.includes(m)).map(m => LETTER[m]).join('') || 'X'}${plan}`
}
export function parseStageCode(code: string): StageDef | null {
  const match = /^DZ-([0-5])-([CAMTPFX]{1,6})(?:-([1-7]))?$/i.exec(code.trim())
  if (!match) return null
  const letters = match[2].toUpperCase()
  const mechanics = MECHANICS.filter(m => letters.includes(LETTER[m]))
  const layout = LAYOUT_IDS[Number(match[3] ?? 1) - 1]
  return { id: 'custom', name: 'PISTA PROPIA', tagline: `Código ${stageCode({ crates: Number(match[1]), mechanics, layout })}`, crates: Number(match[1]), mechanics, layout }
}

/** Turno de noche: five venues, four nights each; the fourth is the venue's boss. */
export type CampaignLevel = { id: string; venue: string; title: string; stage: StageId | 'rotation'; bot: BotLevel; wins: number; note: string; boss?: BossId; boost?: ArenaSetup['boost']; crateGoal: number; rules?: Partial<ArenaRules>; tutorial?: boolean }
export const CAMPAIGN: CampaignLevel[] = [
  { id: '1-1', venue: 'EL ANTRO', title: 'Primera noche', stage: 'club', bot: 'easy', wins: 1, note: 'Noche guiada: aprende a moverte, soltar discos, escapar y coger mejoras.', crateGoal: 6, tutorial: true, rules: { revenge: false, suddenDeath: false, powerups: 'classic', roundMs: 120_000 } },
  { id: '1-2', venue: 'EL ANTRO', title: 'Cajas por todas partes', stage: 'club', bot: 'easy', wins: 1, note: 'Ahora con zapatillas, patada y guante.', crateGoal: 10, rules: { revenge: false } },
  { id: '1-3', venue: 'EL ANTRO', title: 'La grada mira', stage: 'club', bot: 'normal', wins: 2, note: 'Si caes, vengas desde la grada.', crateGoal: 10 },
  { id: '1-4', venue: 'EL ANTRO', title: 'JEFE · Paco el de la puerta', stage: 'club', bot: 'normal', wins: 2, note: 'Alcance 3 y catenaria: te corta el paso.', boss: 'paco', boost: { range: 3 }, crateGoal: 12 },
  { id: '2-1', venue: 'NAVE 9', title: 'Carga y descarga', stage: 'almacen', bot: 'easy', wins: 1, note: 'Las cintas llevan tus discos. Úsalas.', crateGoal: 3 },
  { id: '2-2', venue: 'NAVE 9', title: 'Taquillas del personal', stage: 'taquillas', bot: 'normal', wins: 2, note: 'Entra por una, sal por la de enfrente.', crateGoal: 10 },
  { id: '2-3', venue: 'NAVE 9', title: 'Turno doble', stage: 'almacen', bot: 'normal', wins: 2, note: 'Cintas y muerte súbita a los 45 s.', crateGoal: 5 },
  { id: '2-4', venue: 'NAVE 9', title: 'JEFE · La Carretillera', stage: 'almacen', bot: 'hard', wins: 2, note: 'Tres discos, zapatillas y una carretilla que cruza tu fila.', boss: 'carretillera', boost: { speed: 1, capacity: 3 }, crateGoal: 5 },
  { id: '3-1', venue: 'SALA AZUL', title: 'Suelo mojado', stage: 'barra', bot: 'easy', wins: 1, note: 'Si pisas el centro, resbalas hasta chocar.', crateGoal: 8 },
  { id: '3-2', venue: 'SALA AZUL', title: 'Barra libre', stage: 'barra', bot: 'normal', wins: 2, note: 'Usa el resbalón para escapar de tu onda.', crateGoal: 10 },
  { id: '3-3', venue: 'SALA AZUL', title: 'Cristales', stage: 'escenario', bot: 'normal', wins: 2, note: 'Caen focos. Mira el aviso rosa.', crateGoal: 10 },
  { id: '3-4', venue: 'SALA AZUL', title: 'JEFE · El Barman', stage: 'barra', bot: 'hard', wins: 2, note: 'Alcance 3 y copas al suelo: pisarlas invierte tus mandos.', boss: 'barman', boost: { range: 3, speed: 1 }, crateGoal: 12 },
  { id: '4-1', venue: 'BACKSTAGE', title: 'Puertas giratorias', stage: 'backstage', bot: 'normal', wins: 1, note: 'Las puertas cambian cada 4 segundos.', crateGoal: 5 },
  { id: '4-2', venue: 'BACKSTAGE', title: 'Prueba de sonido', stage: 'cabina', bot: 'normal', wins: 2, note: 'El anillo gira y cambia de sentido.', crateGoal: 10 },
  { id: '4-3', venue: 'BACKSTAGE', title: 'Camerinos', stage: 'backstage', bot: 'hard', wins: 2, note: 'La crew ya no se despista.', crateGoal: 7 },
  { id: '4-4', venue: 'BACKSTAGE', title: 'JEFE · La Road Manager', stage: 'cabina', bot: 'hard', wins: 3, note: 'Tres discos, alcance 3 y monitores que caen a tu lado.', boss: 'road', boost: { range: 3, capacity: 3 }, crateGoal: 14 },
  { id: '5-1', venue: 'EL FESTIVAL', title: 'Montaje', stage: 'escenario', bot: 'normal', wins: 2, note: 'Focos y prisas.', crateGoal: 10 },
  { id: '5-2', venue: 'EL FESTIVAL', title: 'Gira', stage: 'rotation', bot: 'hard', wins: 3, note: 'Cada ronda, una pista distinta.', crateGoal: 14 },
  { id: '5-3', venue: 'EL FESTIVAL', title: 'Cierre general', stage: 'taquillas', bot: 'hard', wins: 3, note: 'Muerte súbita sin revancha.', crateGoal: 14, rules: { revenge: false } },
  { id: '5-4', venue: 'EL FESTIVAL', title: 'JEFE FINAL · El Promotor', stage: 'escenario', bot: 'hard', wins: 3, note: 'Lo tiene todo, y se sabe los trucos de los demás.', boss: 'promotor', boost: { range: 4, capacity: 3, speed: 1 }, crateGoal: 16 },
]
/** Help from the house: after three lost tries at a night you may start it with one extra disc and sneakers. */
export const ASSIST = { capacity: 3, speed: 1 } as const
export const ASSIST_AFTER = 3
export function campaignSetup(level: CampaignLevel, assist = false): ArenaSetup {
  const rules: ArenaRules = { ...DEFAULT_RULES, stage: level.stage, wins: level.wins, ...level.rules }
  return { kind: 'campaign', rules, botLevel: level.bot, seed: 1000 + CAMPAIGN.indexOf(level) * 37, levelId: level.id, title: level.title, objective: `★ Gana · ★ Sin perder ninguna ronda · ★ Rompe ${level.crateGoal} flightcases${assist ? ' · con ayuda de la casa' : ''}`, boost: level.boost, ...(level.boss ? { boss: level.boss } : {}), crateGoal: level.crateGoal, ...(level.tutorial ? { tutorial: true } : {}), ...(assist ? { assist: { ...ASSIST } } : {}) }
}
const LOSSES_KEY = 'danz-collecta-losses-v1'
export function readLosses(): Record<string, number> { try { const data = JSON.parse(store.get(LOSSES_KEY) ?? '{}'); return data && typeof data === 'object' ? data : {} } catch { return {} } }
/** Counts lost tries per night; a win clears the count. */
export function recordCampaignTry(levelId: string, won: boolean) {
  const losses = readLosses()
  if (won) delete losses[levelId]; else losses[levelId] = (losses[levelId] ?? 0) + 1
  store.set(LOSSES_KEY, JSON.stringify(losses))
  return losses
}
export const totalStars = (progress: Record<string, number>) => Object.values(progress).reduce((a, b) => a + (Number(b) || 0), 0)
export function readCampaign(): Record<string, number> { try { const data = JSON.parse(store.get(CAMPAIGN_KEY) ?? '{}'); return data && typeof data === 'object' ? data : {} } catch { return {} } }
export const campaignUnlocked = (progress: Record<string, number>, index: number) => index === 0 || (progress[CAMPAIGN[index - 1].id] ?? 0) > 0
/** Stars: win, win without losing a round, break the level's crate goal (only counts with a win). */
export function starsFor(state: Arena, crateGoal = 10): number {
  if (state.winner !== 0 || state.phase !== 'match-over') return 0
  return 1 + (state.scores[1] === 0 ? 1 : 0) + ((state.stats?.[0].crates ?? 0) >= crateGoal ? 1 : 0)
}
export function saveCampaignResult(levelId: string, stars: number) {
  const progress = readCampaign()
  if (stars > (progress[levelId] ?? 0)) { progress[levelId] = stars; store.set(CAMPAIGN_KEY, JSON.stringify(progress)) }
  return progress
}

/** Reto diario: same stage, seed and rival for everyone on this phone today. */
export const dayKey = (date = new Date()) => date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate()
/** The third star asks for crates; open venues have far fewer of them, so the goal follows the venue. */
export const DAILY_CRATES: Partial<Record<StageId, number>> = { almacen: 6, cabina: 6, backstage: 6 }
export function dailySetup(date = new Date()): ArenaSetup {
  const seed = dayKey(date), stage = ROTATION[seed % ROTATION.length]
  return { kind: 'daily', rules: { ...DEFAULT_RULES, stage, wins: 2 }, botLevel: 'hard', seed, title: `RETO DEL ${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}`, objective: 'Gana a la crew en el menor tiempo posible.', crateGoal: DAILY_CRATES[stage] ?? 12 }
}
export type DailyRecord = { day: number; won: boolean; seconds: number; stars: number; tries: number }
export function readDaily(): DailyRecord | null { try { const data = JSON.parse(store.get(DAILY_KEY) ?? 'null'); return data && data.day === dayKey() ? data : null } catch { return null } }
export function saveDailyResult(state: Arena, seconds: number, crateGoal = 12): DailyRecord {
  const old = readDaily(), won = state.winner === 0, stars = starsFor(state, crateGoal)
  const better = !old || (won && (!old.won || seconds < old.seconds))
  const record: DailyRecord = better ? { day: dayKey(), won, seconds, stars, tries: (old?.tries ?? 0) + 1 } : { ...old!, tries: old!.tries + 1 }
  store.set(DAILY_KEY, JSON.stringify(record)); return record
}

/** Persecución preferences: map, plain tag or Marrón caliente, and items. */
const CHASE_KEY = 'danz-collecta-chase-v1'
export const DEFAULT_CHASE: ChaseConfig = { map: 'club', mode: 'tag', items: true }
export function readChasePrefs(): ChaseConfig {
  try {
    const data = JSON.parse(store.get(CHASE_KEY) ?? 'null')
    return { map: ['club', 'ropero', 'cocina', 'parking'].includes(data?.map) ? data.map : 'club', mode: data?.mode === 'hot' ? 'hot' : 'tag', items: typeof data?.items === 'boolean' ? data.items : true, ...(data?.bestOf === 3 ? { bestOf: 3 as const } : {}), ...(['easy', 'normal', 'hard'].includes(data?.cpu) ? { cpu: data.cpu as BotLevel } : {}) }
  } catch { return DEFAULT_CHASE }
}
export const saveChasePrefs = (config: ChaseConfig) => store.set(CHASE_KEY, JSON.stringify(config))

/** Primera noche: the guided steps are shown until the player finishes them once. */
const COACH_KEY = 'danz-collecta-coach-v1'
export const coachDone = () => store.get(COACH_KEY) === 'done'
export const saveCoachDone = () => store.set(COACH_KEY, 'done')
export const COACH_STEPS = [
  'Muévete: usa la cruceta o el joystick.',
  'Ponte junto a una caja y pulsa DISCO.',
  '¡Apártate! El color marca hasta dónde llega la onda.',
  'Las cajas a veces sueltan una mejora. Ve a por ella.',
  'Ya sabes lo básico. Ahora gana a la crew.',
] as const
