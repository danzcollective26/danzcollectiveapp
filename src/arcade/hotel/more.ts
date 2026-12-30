/** What there is to find in EL LOCAL besides the rooms: records, scenery, prizes, cities and things that happen. */
import type { Point } from './local.ts'

/** Records of the wall. Every one makes everything pay a little more. */
export type Disc = { id: string; title: string; by: string; back: string; ink: string; art: 0 | 1 | 2 | 3 | 4 | 5; /** Given when leaving that city. */ city?: CityId }
const COLORS = [['#d9ff6b', '#121214'], ['#ff789f', '#f3f0e8'], ['#ba9efa', '#121214'], ['#8dd8c8', '#121214'], ['#f3f0e8', '#d2342f'], ['#121214', '#d9ff6b']]
export const DISCS: readonly Disc[] = ([
  ['Final-final-3', 'Chicharro'], ['No sonrío, es mi cara', 'Chicharro'], ['Otra vez en Tokio', 'Luismi'], ['Os mando un audio', 'Luismi'], ['Paz, amor y dobladillo', 'Roncero'], ['Descalzo en el almacén', 'Roncero'],
  ['Whisky a palo seco', 'Baul'], ['¿Ese no era Baul?', 'Baul'], ['Para ayer', 'León'], ['Imposible, pero bonito', 'León'], ['De buena tinta', 'Alpi'], ['Sin factura', 'Alpi'],
  ['Una más y grabo', 'Cosa'], ['Toma 47', 'Cosa'], ['No ladra', 'Mono'], ['Tú no estás en la lista', 'Mono'], ['La hizo Tomy', 'Tomy'], ['También la hizo Tomy', 'Tomy'],
  ['Capa a capa', 'Mike'], ['Edición limitada a uno', 'Jokano'], ['La última y nos vamos', 'Amanda'], ['Volumen, no arruga', 'Juanfran'], ['Taro pide sitio', 'Taro'], ['El vecino del bajo', 'DANZ Collective'],
  ['Cierra el que no baila', 'Gira · Madrid', 'madrid'], ['Arena en los bafles', 'Gira · Ibiza', 'ibiza'], ['Ni una ventana', 'Gira · Berlín', 'berlin'], ['Siete segundos tarde', 'Gira · Tokio', 'tokio'], ['Propina con flores', 'Gira · Ciudad de México', 'mexico'], ['Taxi, nieve y maleta', 'Gira · Nueva York', 'nuevayork'],
] as readonly (readonly [string, string, CityId?])[]).map(([title, by, city], i) => ({ city, id: `d${i}`, title, by, back: COLORS[i % 6][0], ink: COLORS[i % 6][1], art: ((i * 5 + Math.floor(i / 6)) % 6) as Disc['art'] }))
export const DISC_BONUS = 0.03

/** Scenery: it is bought once, stays in the place and changes how people behave. */
export type DecorId = 'flor' | 'bafles' | 'bola' | 'humo' | 'sofa' | 'recreativa' | 'barra' | 'laser'
export type Decor = { id: DecorId; name: string; line: string; cost: number; does: 'calm' | 'hype' | 'pay'; at: Point }
export const DECOR: readonly Decor[] = [
  { id: 'sofa', name: 'Sofá de la calle', line: 'La gente aguanta un 12 % más', cost: 250, does: 'calm', at: { x: -4.75, z: 1.72 } },
  { id: 'flor', name: 'Flor de neón', line: 'Todo paga un 5 % más', cost: 900, does: 'pay', at: { x: 4.7, z: 1.75 } },
  { id: 'bafles', name: 'Muro de bafles', line: 'El DROP se llena un 20 % antes', cost: 2600, does: 'hype', at: { x: 2.7, z: 1.8 } },
  { id: 'recreativa', name: 'Recreativa', line: 'La gente aguanta un 12 % más', cost: 7000, does: 'calm', at: { x: 5.05, z: -4.7 } },
  { id: 'bola', name: 'Bola de espejos', line: 'El DROP se llena un 20 % antes', cost: 16000, does: 'hype', at: { x: -5.05, z: -4.7 } },
  { id: 'barra', name: 'Barra de Baul', line: 'La gente aguanta un 12 % más', cost: 45000, does: 'calm', at: { x: 5.05, z: -10.7 } },
  { id: 'humo', name: 'Máquina de humo', line: 'El DROP se llena un 20 % antes', cost: 120000, does: 'hype', at: { x: -5.05, z: -10.7 } },
  { id: 'laser', name: 'Torre de láser', line: 'Todo paga un 10 % más', cost: 400000, does: 'pay', at: { x: 5.05, z: -16.7 } },
]

/** Going on tour closes this place and opens a bigger night in another city. */
export type CityId = 'madrid' | 'ibiza' | 'berlin' | 'tokio' | 'mexico' | 'nuevayork'
/** `rule` is what is played differently there. */
export type City = { id: CityId; name: string; line: string; rule: string; paper: string; crowd: number; vips: number; boxes: number; hype: number }
export const CITIES: readonly City[] = [
  { id: 'madrid', name: 'Madrid', line: 'Donde empezó todo', rule: 'El barrio de siempre, sin sorpresas', paper: '#f3f0e8', crowd: 1, vips: 1, boxes: 1, hype: 1 },
  { id: 'ibiza', name: 'Ibiza', line: 'El local, en la arena', rule: 'El sol cambia de lado: donde pega, la gente aguanta la mitad', paper: '#fff0d8', crowd: 1.25, vips: 1, boxes: 1, hype: 1 },
  { id: 'berlin', name: 'Berlín', line: 'Hormigón, luz roja y ni una ventana', rule: 'El DROP dura 20 segundos, y al acabar el equipo cae rendido', paper: '#e6eaec', crowd: 1, vips: 1, boxes: 1, hype: 1.6 },
  { id: 'tokio', name: 'Tokio', line: 'Neones y suelo mojado', rule: 'La gente llega en metro: nadie, y de golpe seis', paper: '#ffe6ee', crowd: 1.1, vips: 1, boxes: 1.6, hype: 1 },
  { id: 'mexico', name: 'Ciudad de México', line: 'Papel picado y flores de cempasúchil', rule: 'El doble de VIP y propinas enormes, si no les haces esperar', paper: '#f3f3dc', crowd: 1.1, vips: 2, boxes: 1, hype: 1 },
  { id: 'nuevayork', name: 'Nueva York', line: 'Ladrillo, nieve y taxis', rule: 'El equipo no duerme nunca, pero los imprevistos llegan el doble', paper: '#ece8f6', crowd: 1.25, vips: 1.5, boxes: 1.3, hype: 1.3 },
]
export const TOUR_BONUS = 0.6

/** What can happen. All of it needs the player to go there. */
export type Kind = 'apagon' | 'rata' | 'baul' | 'paquete' | 'leon' | 'alpi' | 'cola' | 'vecino'
export const HAPPENS: Record<Kind, { title: string; line: string; seconds: number }> = {
  apagon: { title: 'Se ha ido la luz', line: 'Ponte en la marca para subir el diferencial', seconds: Infinity },
  rata: { title: '¡Una rata!', line: 'Se come las cajas. Atrápala', seconds: 34 },
  baul: { title: 'Baul está aquí también', line: 'Tócale: invita a todos y nadie se queja', seconds: 40 },
  paquete: { title: 'Paquete de Luismi', line: 'Está en otra parte del mundo. Recógelo en la entrada', seconds: 50 },
  leon: { title: 'León quiere un imposible', line: 'Habla con él si te atreves', seconds: 40 },
  alpi: { title: 'Alpi tiene un trato', line: 'Cajas muy baratas. No preguntes', seconds: 40 },
  cola: { title: 'Ha parado un autobús', line: 'Se llena la cola: a la puerta', seconds: 16 },
  // Only on the night of the neighbours.
  vecino: { title: 'Un vecino en bata', line: 'Ve a hablar con él y bajará el ruido', seconds: Infinity },
}
export const LEON = { clients: 4, seconds: 50 }
export const LUISMI = ['Tokio', 'Lima', 'Reikiavik', 'Dakar', 'Bali', 'Oslo', 'Montevideo', 'Seúl']
export const VIPS = ['La Diva del Bajo', 'El Marqués del Eco', 'DJ Siesta', 'La Jefa del Barrio', 'Don Vinilo', 'Miss Subwoofer', 'El Primo de Alguien', 'La Reina del After']

/** Counters that orders and prizes look at. */
export type Count = 'checkins' | 'picked' | 'delivered' | 'mine' | 'served' | 'collected' | 'vips' | 'drops' | 'lost' | 'woken' | 'tips' | 'solved' | 'rats' | 'orders' | 'feats' | 'tours' | 'tries' | 'hands' | 'nights'
export type Prize = { id: string; name: string; line: string; of: Count | 'discs' | 'decor' | 'rooms'; need: number; pays: number }
export const PRIZES: readonly Prize[] = [
  { id: 'p0', name: 'Primera noche', line: 'Atiende tú a 10 clientes', of: 'mine', need: 10, pays: 4 }, { id: 'p1', name: 'Callo en las manos', line: 'Atiende tú a 150 clientes', of: 'mine', need: 150, pays: 12 }, { id: 'p2', name: 'Esto ya anda', line: '100 clientes contentos', of: 'served', need: 100, pays: 8 }, { id: 'p3', name: 'Lleno absoluto', line: '1.000 clientes contentos', of: 'served', need: 1000, pays: 30 },
  { id: 'p4', name: 'Mozo de almacén', line: 'Reparte tú 100 cajas', of: 'delivered', need: 100, pays: 8 }, { id: 'p5', name: 'Espalda de acero', line: 'Reparte tú 500 cajas', of: 'delivered', need: 500, pays: 20 }, { id: 'p6', name: 'Trato de lujo', line: 'Atiende a 5 VIP', of: 'vips', need: 5, pays: 10 }, { id: 'p7', name: 'Alfombra roja', line: 'Atiende a 25 VIP', of: 'vips', need: 25, pays: 25 },
  { id: 'p8', name: 'Suéltalo', line: 'Suelta 3 DROP', of: 'drops', need: 3, pays: 8 }, { id: 'p9', name: 'Vecinos en contra', line: 'Suelta 20 DROP', of: 'drops', need: 20, pays: 25 }, { id: 'p10', name: 'Despertador', line: 'Despierta a la gente 20 veces', of: 'woken', need: 20, pays: 8 }, { id: 'p11', name: 'Aquí no se duerme', line: 'Despierta a la gente 100 veces', of: 'woken', need: 100, pays: 20 },
  { id: 'p12', name: 'Gato honorario', line: 'Atrapa 3 ratas', of: 'rats', need: 3, pays: 12 }, { id: 'p13', name: 'Apagafuegos', line: 'Resuelve 15 imprevistos', of: 'solved', need: 15, pays: 20 }, { id: 'p14', name: 'Posible', line: 'Cumple 3 imposibles de León', of: 'feats', need: 3, pays: 25 }, { id: 'p15', name: 'Buen servicio', line: '50 propinas', of: 'tips', need: 50, pays: 10 },
  { id: 'p16', name: 'Tablón limpio', line: 'Entrega 10 encargos', of: 'orders', need: 10, pays: 15 }, { id: 'p17', name: 'Profesional', line: 'Entrega 40 encargos', of: 'orders', need: 40, pays: 35 }, { id: 'p18', name: 'Cubeta', line: 'Consigue 8 discos', of: 'discs', need: 8, pays: 20 }, { id: 'p19', name: 'Discoteca entera', line: 'Consigue los 24 discos', of: 'discs', need: 24, pays: 100 },
  { id: 'p20', name: 'Con gusto', line: 'Coloca toda la decoración', of: 'decor', need: 8, pays: 60 }, { id: 'p21', name: 'No cabe más', line: 'Abre las 12 salas', of: 'rooms', need: 12, pays: 60 }, { id: 'p22', name: 'De gira', line: 'Lleva el local a otra ciudad', of: 'tours', need: 1, pays: 60 }, { id: 'p23', name: 'La vuelta al mundo', line: 'Lleva el local a 5 ciudades', of: 'tours', need: 5, pays: 200 },
  { id: 'p24', name: 'Buenas manos', line: 'Borda 10 gestos', of: 'hands', need: 10, pays: 10 }, { id: 'p25', name: 'Manos de oro', line: 'Borda 150 gestos', of: 'hands', need: 150, pays: 40 }, { id: 'p26', name: 'Una para contarla', line: 'Supera una noche especial', of: 'nights', need: 1, pays: 15 }, { id: 'p27', name: 'Leyenda de la noche', line: 'Supera 12 noches especiales', of: 'nights', need: 12, pays: 60 },
]

/** Special nights: three minutes, one thing to achieve and a trophy that stays by the door. */
export type NightId = 'inauguracion' | 'festival' | 'vecinos' | 'plomos' | 'alfombra' | 'manos'
export type NightInfo = { id: NightId; name: string; line: string; count: string; trophy: string }
export const NIGHTS: readonly NightInfo[] = [
  { id: 'inauguracion', name: 'Inauguración', line: 'Ha venido todo el barrio. Atiende a todos los que puedas', count: 'atendidos', trophy: 'La cinta cortada' },
  { id: 'manos', name: 'Hecho a mano', line: 'Hoy manda el pulso. Borda los gestos de las salas', count: 'gestos', trophy: 'La mano de oro' },
  { id: 'vecinos', name: 'Redada de vecinos', line: 'Atiende sin que el ruido llegue arriba. Si sale un vecino, ve a hablar con él', count: 'atendidos', trophy: 'La bata del 3.º B' },
  { id: 'festival', name: 'Festival', line: 'El DROP se llena volando. Suéltalo una y otra vez', count: 'DROP', trophy: 'El bafle dorado' },
  { id: 'plomos', name: 'Noche de los plomos', line: 'La luz se va y se va. Corre a subirla', count: 'apagones', trophy: 'El enchufe' },
  { id: 'alfombra', name: 'Alfombra roja', line: 'Solo vienen famosos, y todos te quieren a ti', count: 'VIP', trophy: 'El poste de terciopelo' },
]
export const NIGHT_SECONDS = 180, NIGHT_BONUS = 0.05, NIGHT_WAIT = 150

/** The night of the day: one of the six with a twist, the same for everybody. It has to be played, and missing one costs nothing. */
export type Twist = 'prisa' | 'gentio' | 'resaca'
export const TWISTS: Record<Twist, { name: string; line: string }> = {
  prisa: { name: 'Con prisa', line: 'Hoy nadie aguanta esperando' },
  gentio: { name: 'Hasta la calle', line: 'Viene la mitad más de gente' },
  resaca: { name: 'De resaca', line: 'El equipo va a medio gas' },
}
export function dailyNight(day: string): { night: NightId; twist: Twist } {
  let n = 7; for (const c of day) n = (n * 31 + c.charCodeAt(0)) >>> 0; n = Math.imul(n ^ (n >>> 13), 0x5bd1e995) >>> 0
  return { night: NIGHTS[n % NIGHTS.length].id, twist: (Object.keys(TWISTS) as Twist[])[(n >>> 8) % 3] }
}
