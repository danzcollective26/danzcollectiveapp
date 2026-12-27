/** IDLE STUDIO · EL EDIFICIO: what each floor is, who works there and what it costs. */
export type FloorId = 'envios' | 'musica' | 'moda' | 'video' | 'primos' | 'sello' | 'azotea'
export type CastId = 'luitzmi' | 'chicharro' | 'roncero' | 'juanfran' | 'cosa' | 'alpi' | 'mike' | 'jokano' | 'leon' | 'tomy' | 'baul' | 'mono' | 'amanda' | 'crowd0' | 'crowd1' | 'crowd2' | 'crowd3' | 'crowd4' | 'crowd5' | 'crowd6' | 'vip' | 'jefe'

export type FloorDef = {
  id: FloorId
  name: string
  /** Neon colour of the floor, used by its sign, its lights and its buttons. */
  color: string
  /** Loops to build it. The first two are there from the start. */
  build: number
  /** Cost of the first upgrade and Loops per second at level 1. */
  cost: number
  rate: number
  product: string
  /** What the room gains at levels 10, 25 and 50. */
  extras: readonly [string, string, string]
  lines: readonly { who: string; text: string }[]
}

export const FLOORS: readonly FloorDef[] = [
  { id: 'envios', name: 'Envíos', color: '#ffb347', build: 0, cost: 16, rate: 0, product: 'Cajas', extras: ['Cinta transportadora', 'Estanterías hasta el techo', 'Muelle de carga dorado'], lines: [{ who: 'Baul', text: 'Con cuidado, que esto suena.' }, { who: 'Mono', text: 'Sin lista no se pasa. Ni las cajas.' }] },
  { id: 'musica', name: 'Música', color: '#a77bff', build: 0, cost: 14, rate: 1, product: 'Vinilos', extras: ['Chicharro y la cabina de voz', 'Monitores y sintes', 'Pared de discos de oro'], lines: [{ who: 'Luitzmi', text: 'Eso no es un bajo. Es el vecino.' }, { who: 'Chicharro', text: 'El archivo se llama final-final-3.' }, { who: 'Luitzmi', text: 'Si suena a lata, es el estilo.' }] },
  { id: 'moda', name: 'Moda', color: '#ff6f9f', build: 400, cost: 220, rate: 4.5, product: 'Camisetas', extras: ['Juanfran y la mesa de corte', 'Maniquís y espejo', 'Escaparate con la colección'], lines: [{ who: 'Roncero', text: 'Esa manga es una decisión.' }, { who: 'Juanfran', text: 'Esto no es una arruga, es volumen.' }] },
  { id: 'video', name: 'Vídeo', color: '#4fd6ff', build: 12000, cost: 4800, rate: 26, product: 'Clips', extras: ['Alpi y la segunda cámara', 'Plató con ciclorama', 'Sala de montaje'], lines: [{ who: 'Cosa', text: 'Corta antes de que respire.' }, { who: 'Alpi', text: 'El trípode está emocional.' }] },
  { id: 'primos', name: 'Los Primos', color: '#ff8a3c', build: 150000, cost: 60000, rate: 190, product: 'Inventos 3D', extras: ['Jokano y otra impresora', 'Pared de filamentos', 'Granja de impresión'], lines: [{ who: 'Mike', text: 'Si no sabes para qué sirve, es edición limitada.' }, { who: 'Jokano', text: 'El trofeo es al segundo puesto. El primero no vino.' }] },
  { id: 'sello', name: 'Sello', color: '#ffd24a', build: 1400000, cost: 500000, rate: 1100, product: 'Discos firmados', extras: ['Tomy y el archivo', 'Sofá y tocadiscos', 'Pared de platino'], lines: [{ who: 'León', text: 'Firma aquí. Y aquí. Y aquí.' }, { who: 'Tomy', text: 'El disco sale el viernes. O el otro.' }] },
  { id: 'azotea', name: 'Azotea', color: '#d9ff6b', build: 13000000, cost: 4000000, rate: 7000, product: 'Entradas', extras: ['Barra de Amanda', 'Pista de luces', 'Pantalla gigante'], lines: [{ who: 'Amanda', text: 'La última y nos vamos. Mentira.' }, { who: 'Mono', text: 'Aforo completo. Tú sí, pasa.' }] },
]
export const TOP = FLOORS.length - 1
export const MILESTONES = [10, 25, 50, 75, 100, 150, 200] as const

/** Look of a room: 0 just opened, then one step at 10, 25 and 50. */
export const stageOf = (level: number) => level >= 50 ? 3 : level >= 25 ? 2 : level >= 10 ? 1 : 0

export type City = { name: string; line: string }
export const CITIES: readonly City[] = [
  { name: 'Madrid', line: 'Aquí empezó todo.' },
  { name: 'Ibiza', line: 'Atardecer y persianas a medio bajar.' },
  { name: 'Berlín', line: 'Nieve, hormigón y cola en la puerta.' },
]
