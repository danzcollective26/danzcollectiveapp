/** What the player can choose for themselves and for each room. Everything is free: it is about taste. */
export type Look = { skin: number; hair: number; tint: number; top: number; legs: number; shoes: number }
export type Paint = { wall: number; floor: number }
export type Shade = { name: string; color: string }

export const SKINS: readonly Shade[] = [{ name: 'Muy clara', color: '#f6d3b5' }, { name: 'Clara', color: '#e8b48c' }, { name: 'Media', color: '#c98a5c' }, { name: 'Oscura', color: '#8d5a3a' }, { name: 'Muy oscura', color: '#5f3b28' }]
export type HairId = 'gorra' | 'corto' | 'rizos' | 'melena' | 'trenzas' | 'cresta' | 'rapado' | 'gorro'
export const HAIRS: readonly { id: HairId; name: string }[] = [{ id: 'gorra', name: 'Gorra' }, { id: 'corto', name: 'Corto' }, { id: 'rizos', name: 'Rizos' }, { id: 'melena', name: 'Melena' }, { id: 'trenzas', name: 'Trenzas' }, { id: 'cresta', name: 'Cresta' }, { id: 'rapado', name: 'Rapado' }, { id: 'gorro', name: 'Gorro' }]
export const TINTS: readonly Shade[] = [{ name: 'Lima', color: '#c9f24e' }, { name: 'Negro', color: '#1d1922' }, { name: 'Castaño', color: '#5a3522' }, { name: 'Rubio', color: '#e0ae4e' }, { name: 'Cobre', color: '#b9502a' }, { name: 'Rosa', color: '#ff789f' }, { name: 'Azul', color: '#3f7be0' }, { name: 'Plata', color: '#c3c7d0' }]
/** The first three are real shirts of the DANZ shop, with their print. */
export type Top = { name: string; color: string; print?: 'club' | 'disco' | 'tracks'; ink?: string; kind: 'tee' | 'hoodie' | 'vest' }
export const TOPS: readonly Top[] = [
  { name: 'Sudadera DANZ', color: '#c9f24e', kind: 'hoodie' }, { name: 'Club House', color: '#f2efe4', kind: 'tee', print: 'club', ink: '#e2674a' }, { name: 'Disco Culture', color: '#35353a', kind: 'tee', print: 'disco', ink: '#f0b03a' }, { name: 'Tracks & Cocktails', color: '#f2efe4', kind: 'tee', print: 'tracks', ink: '#2c3a30' },
  { name: 'Sudadera negra', color: '#26262c', kind: 'hoodie' }, { name: 'Sudadera rosa', color: '#ff8fb0', kind: 'hoodie' }, { name: 'Chaleco de obra', color: '#ff8a2c', kind: 'vest' }, { name: 'Camiseta morada', color: '#8a63d6', kind: 'tee' },
]
export const LEGS: readonly Shade[] = [{ name: 'Negros', color: '#2a2836' }, { name: 'Vaqueros', color: '#3f5f94' }, { name: 'Beis', color: '#b89f78' }, { name: 'Verdes', color: '#5b6b41' }, { name: 'Blancos', color: '#ece8dd' }, { name: 'Rojos', color: '#c8443c' }]
export const SHOES: readonly Shade[] = [{ name: 'Blancas', color: '#ffffff' }, { name: 'Negras', color: '#17151c' }, { name: 'Lima', color: '#d9ff6b' }, { name: 'Rojas', color: '#e2413a' }, { name: 'Azules', color: '#2f7bff' }]
export const FIRST_LOOK: Look = { skin: 1, hair: 0, tint: 0, top: 0, legs: 0, shoes: 0 }
export const LOOK_SIZE: Record<keyof Look, number> = { skin: SKINS.length, hair: HAIRS.length, tint: TINTS.length, top: TOPS.length, legs: LEGS.length, shoes: SHOES.length }

/** 0 keeps what the room had. Wall paints in natural tones, as they come in a tin. */
export const WALLS: readonly Shade[] = [{ name: 'Como estaba', color: '' }, { name: 'Cal', color: '#efe9dc' }, { name: 'Arena', color: '#d9bd92' }, { name: 'Terracota', color: '#c8714e' }, { name: 'Salvia', color: '#93a888' }, { name: 'Botella', color: '#2f6350' }, { name: 'Cielo', color: '#8db8cf' }, { name: 'Marino', color: '#2f4468' }, { name: 'Malva', color: '#a78cb8' }, { name: 'Mostaza', color: '#d6a02f' }, { name: 'Carbón', color: '#3b3a40' }]
export type FloorKind = 'same' | 'planks' | 'checks' | 'terrazzo' | 'carpet' | 'concrete' | 'tiles'
export const FLOORS: readonly (Shade & { kind: FloorKind })[] = [{ name: 'Como estaba', color: '', kind: 'same' }, { name: 'Roble', color: '#bd8c58', kind: 'planks' }, { name: 'Nogal', color: '#6b4630', kind: 'planks' }, { name: 'Damero', color: '#e9e4d8', kind: 'checks' }, { name: 'Terrazo', color: '#d8d0c4', kind: 'terrazzo' }, { name: 'Moqueta', color: '#8e3b46', kind: 'carpet' }, { name: 'Hormigón', color: '#8b8a88', kind: 'concrete' }, { name: 'Barro', color: '#b8653f', kind: 'tiles' }]

const whole = (v: unknown, size: number, or: number) => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < size ? v : or
export const cleanLook = (d: Record<string, unknown>): Look => Object.fromEntries((Object.keys(FIRST_LOOK) as (keyof Look)[]).map(k => [k, whole(d[k], LOOK_SIZE[k], FIRST_LOOK[k])])) as Look
export const cleanPaint = (d: Record<string, unknown>): Paint => ({ wall: whole(d.wall, WALLS.length, 0), floor: whole(d.floor, FLOORS.length, 0) })
