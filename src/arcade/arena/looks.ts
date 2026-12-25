import type { ArenaEvent, PickupKind, StageId } from './engine'

/** Colours and words shared by the 3D stage and its 2D fallback. Solo keeps its red alarm rim. */
export const STAGE_PALETTES: Record<StageId, { floorA: number; floorB: number; rim: number; label: string }> = {
  club: { floorA: 0x123430, floorB: 0x173f39, rim: 0x1fe0c1, label: 'PISTA PRINCIPAL' },
  almacen: { floorA: 0x2a2418, floorB: 0x342c1d, rim: 0xffb347, label: 'ALMACÉN' },
  cabina: { floorA: 0x1d1430, floorB: 0x26193d, rim: 0xb98cff, label: 'CABINA DJ' },
  barra: { floorA: 0x10263a, floorB: 0x153049, rim: 0x6fd3ff, label: 'BARRA MOJADA' },
  taquillas: { floorA: 0x232a20, floorB: 0x2c3528, rim: 0x9be36b, label: 'TAQUILLAS' },
  backstage: { floorA: 0x2a1a14, floorB: 0x34211a, rim: 0xff7a4a, label: 'BACKSTAGE' },
  escenario: { floorA: 0x2a1222, floorB: 0x35182b, rim: 0xff5fa8, label: 'ESCENARIO' },
  custom: { floorA: 0x1a1f28, floorB: 0x202733, rim: 0xe8e8e8, label: 'PISTA PROPIA' },
}
export const PICKUP_COLORS: Record<PickupKind, number> = { range: 0x92e6db, stock: 0xffdc8c, speed: 0xff9ec7, kick: 0xffb347, glove: 0xf2f2f2, remote: 0xb98cff, curse: 0x7fdc6a }
export const EVENT_TEXT: Partial<Record<ArenaEvent['kind'], string>> = { tele: '¡TAQUILLA!', kick: '¡PATADA!', throw: '¡AL AIRE!', ghost: 'A LA GRADA', revive: '¡VUELVE A PISTA!', detonate: '¡CLIC!', closing: 'LIMPIEZA CIERRA LA PISTA', light: '¡FOCO!' }
