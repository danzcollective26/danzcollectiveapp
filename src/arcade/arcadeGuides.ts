import type { GuideStep } from './arcadeProgress'

/** First-run guides and result lines for each ARCADANZ game. Short, in DANZ's voice. */
export const JACK_GUIDE: GuideStep[] = [
  { icon: '👆', title: 'Desliza', text: 'Desliza en cualquier parte de la pantalla para girar el cable. No hace falta levantar el dedo.' },
  { icon: '🔌', title: 'Conecta', text: 'Come las caras para alargar el cable y sumar puntos. Cada 50 puntos sube la velocidad.' },
  { icon: '💥', title: 'Ni paredes ni nudos', text: 'Si chocas con el borde o contigo, se acaba la fiesta. En el laberinto, ojo con las paredes.' },
]

export const GROOVE_GUIDE: GuideStep[] = [
  { icon: '🔪', title: 'Corta', text: 'Desliza el dedo a través de los vinilos para cortarlos. Varios de un trazo suman combo.' },
  { icon: '🟡', title: 'Dorados', text: 'Los dorados dan bonus y ralentizan el tiempo un instante.' },
  { icon: '🛑', title: 'Rojos, no', text: 'Los rojos te quitan flow. Si el flow se vacía, Party Over.' },
]

export const COLLECTA_GUIDE: GuideStep[] = [
  { icon: '🕹️', title: 'Muévete', text: 'Flechas o joystick: tú eliges. Cada jugador desde su lado del móvil.' },
  { icon: '💿', title: 'Suelta discos', text: 'En Arena, el disco explota en cruz. Rompe cajas, pilla mejoras y encierra al rival.' },
  { icon: '🧾', title: 'Pasa el marrón', text: 'En Persecución, quien lleva la factura pilla al otro para pasársela. Gana quien menos la tenga al final.' },
]

export const DANZPORTER_GUIDE: GuideStep[] = [
  { icon: '🏁', title: 'Gas y giro', text: 'GAS para acelerar y el joystick para girar. FRENO si te pasas en la curva.' },
  { icon: '💨', title: 'Derrapa', text: 'Mantén DERRAPE en la curva y suéltalo al salir: cuanto más largo, más turbo.' },
  { icon: '🔧', title: 'Boxes', text: 'Si el kart se daña, entra en BOXES para repararlo. Tres vueltas y a por la marca.' },
]

const pick = (lines: string[], seed: number) => lines[Math.abs(seed) % lines.length]

export function jackResultLine(score: number, best: number) {
  if (score > best && score > 0) return pick(['Récord nuevo. El cable ya pide su propio camerino.', 'Eso es un récord. Que lo apunten en la cabina.'], score)
  if (score === 0) return pick(['Cero. Hasta el cable se ha quedado mirando.', 'Ni una cara. Respira y otra.'], best)
  if (score < best / 2) return pick(['Calentando. La buena viene ahora.', 'Te has enredado pronto. Otra y sin nudos.'], score)
  return pick(['Casi lo tienes. Una más.', 'Buen cable. Un poco más de calma en las curvas.'], score)
}
