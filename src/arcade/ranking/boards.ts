/** Every shared table. The ids and rules match `arcade_boards` in the database (tests/arcade-ranking-database.test.ts). */
export type Board = { id: string; game: string; name: string; /** The same challenge for everyone, only today. */ daily?: true; unit: 'points' | 'wave' | 'time' }
const list = [
  { id: 'vinyl-cut', game: 'Groove Ninja', name: 'Vinyl Cut', unit: 'points' },
  { id: 'vinyl-cut-hoy', game: 'Groove Ninja', name: 'Noche de hoy', daily: true, unit: 'points' },
  { id: 'vinyl-cut-dificil', game: 'Groove Ninja', name: 'Noche difícil', unit: 'points' },
  { id: 'destruccion', game: 'Destrucción', name: 'La Noche', unit: 'points' },
  { id: 'jack-fuga', game: 'Jack', name: 'La Fuga', unit: 'points' },
  { id: 'jack-hoy', game: 'Jack', name: 'La Fuga de hoy', daily: true, unit: 'points' },
  { id: 'maleta-libre', game: 'La Maleta', name: 'Maleta libre', unit: 'points' },
  { id: 'maleta-hoy', game: 'La Maleta', name: 'La maleta de hoy', daily: true, unit: 'points' },
  { id: 'llaves-casa', game: '¿Y las llaves?', name: 'Volver a casa', unit: 'points' },
  { id: 'llaves-hoy', game: '¿Y las llaves?', name: 'Reto del día', daily: true, unit: 'points' },
  { id: 'pinball-antro', game: 'Pinball', name: 'El Antro', unit: 'points' },
  { id: 'pinball-amazonia', game: 'Pinball', name: 'Amazonia', unit: 'points' },
  { id: 'pinball-shango', game: 'Pinball', name: 'Shangó', unit: 'points' },
  { id: 'bafle-calle', game: 'Operación Bafle', name: 'La calle', unit: 'points' },
  { id: 'bafle-metro', game: 'Operación Bafle', name: 'El metro', unit: 'points' },
  { id: 'bafle-garaje', game: 'Operación Bafle', name: 'El garaje', unit: 'points' },
  { id: 'bafle-azotea', game: 'Operación Bafle', name: 'La azotea', unit: 'points' },
  { id: 'drop-tranquila', game: 'Drop Defense', name: 'After, tranquila', unit: 'wave' },
  { id: 'drop-normal', game: 'Drop Defense', name: 'After, normal', unit: 'wave' },
  { id: 'drop-lleno', game: 'Drop Defense', name: 'After, lleno', unit: 'wave' },
  { id: 'drop-azotea', game: 'Drop Defense', name: 'After, La Azotea', unit: 'wave' },
  { id: 'drop-parking', game: 'Drop Defense', name: 'After, El Parking', unit: 'wave' },
  { id: 'danzporter-hoy', game: 'DANZPORTER', name: 'Reto del día', daily: true, unit: 'time' },
] as const satisfies readonly Board[]
export type BoardId = typeof list[number]['id']
export const BOARDS = Object.fromEntries(list.map(b => [b.id, b])) as unknown as Record<BoardId, Board & { id: BoardId }>
export const ALL_BOARDS = list.map(b => b.id) as BoardId[]
export const isBoard = (id: string): id is BoardId => id in BOARDS

export function formatMark(id: BoardId, score: number) {
  const unit = BOARDS[id].unit
  if (unit === 'time') return `${Math.floor(score / 60000)}:${(score % 60000 / 1000).toFixed(2).padStart(5, '0').replace('.', ',')}`
  return unit === 'wave' ? `Oleada ${score}` : score.toLocaleString('es-ES')
}
