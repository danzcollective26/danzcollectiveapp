import type { FugaProgress } from './engine.ts'

/** Jacks and cables earned by playing LA FUGA: only looks, never an advantage. Used in every 3D mode. */
export type Jack = { id: string; name: string; tip: number; barrel: number; need: string; open: (p: FugaProgress) => boolean }
export type Cable = { id: string; name: string; jacket: readonly [string, string]; glow: number; need: string; open: (p: FugaProgress) => boolean }
const lit = (p: FugaProgress) => p.rooms.filter(Boolean).length
export const JACKS: readonly Jack[] = [
  { id: 'oro', name: 'ORO', tip: 0xffc21f, barrel: 0x241d38, need: '', open: () => true },
  { id: 'plata', name: 'PLATA', tip: 0xd7dfee, barrel: 0x123a8f, need: 'Enciende 3 salas', open: p => lit(p) >= 3 },
  { id: 'rosa', name: 'ROSA', tip: 0xff5fb8, barrel: 0xf4efe2, need: 'Lía al técnico 10 veces', open: p => p.ties >= 10 },
  { id: 'neon', name: 'NEÓN', tip: 0x5dffb0, barrel: 0x0b0716, need: 'Llega al final de la noche', open: p => p.nights >= 1 },
]
export const CABLES: readonly Cable[] = [
  { id: 'negro', name: 'NEGRO', jacket: ['#2b2540', '#4b4370'], glow: 0xd9ff3d, need: '', open: () => true },
  { id: 'azul', name: 'AZUL', jacket: ['#1236a8', '#3f7bff'], glow: 0x6fe3ff, need: 'Enciende 5 salas', open: p => lit(p) >= 5 },
  { id: 'rojo', name: 'ROJO', jacket: ['#9c1230', '#ff4b5f'], glow: 0xffe03a, need: 'Lía al técnico 25 veces', open: p => p.ties >= 25 },
  { id: 'dorado', name: 'DORADO', jacket: ['#8a5a00', '#ffc93a'], glow: 0xfff3b0, need: 'Completa 3 noches', open: p => p.nights >= 3 },
]
const KEY = 'danz-jack-skin-v1'
export function readSkin(p: FugaProgress): { jack: Jack; cable: Cable } {
  let v: { jack?: string; cable?: string } = {}
  try { v = (JSON.parse(localStorage.getItem(KEY) ?? 'null') as typeof v | null) ?? {} } catch { /* The first of each. */ }
  return { jack: JACKS.find(j => j.id === v.jack && j.open(p)) ?? JACKS[0], cable: CABLES.find(c => c.id === v.cable && c.open(p)) ?? CABLES[0] }
}
export function saveSkin(jack: string, cable: string) { try { localStorage.setItem(KEY, JSON.stringify({ jack, cable })) } catch { /* Optional preference. */ } }
/** What this progress opens that the one before did not. */
export const unlocked = (before: FugaProgress, after: FugaProgress): string[] => [
  ...JACKS.filter(j => !j.open(before) && j.open(after)).map(j => `JACK ${j.name}`), ...CABLES.filter(c => !c.open(before) && c.open(after)).map(c => `CABLE ${c.name}`),
]
