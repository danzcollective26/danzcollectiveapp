/** A place that is already finished, to see a city or try everything without playing for an hour first. */
import { createLocal, energyAt, step, stockRoom, type Local } from './engine.ts'
import { FIRST } from './local.ts'
import { CITIES, DECOR, DISCS } from './more.ts'

export function sample(name: string): Local {
  const g = createLocal(11), k = CITIES.findIndex(c => c.id === name)
  Object.assign(g, { loops: 5e6, earned: 5e6, goal: 34, rating: 4.4, hype: 70, city: Math.max(0, k), discs: DISCS.slice(0, 9).map(d => d.id), decor: DECOR.map(d => d.id) }); Object.assign(g.me, { legs: 4, arms: 3, magnet: 3 })
  g.rooms.forEach((r, i) => { r.level = i < FIRST ? 6 : 7; r.staff = 3; r.energy = energyAt(g, i); r.stock = i < FIRST ? 0 : stockRoom(4) }); g.done.mine = 40; g.done.tries = g.done.hands = 5; g.done.checkins = 50
  g.wins.inauguracion = g.wins.festival = 1; g.done.nights = 2
  // The night has already started: there is somebody waiting in the rooms.
  for (let t = 0; t < 14; t += 0.05) step(g, { x: 0, z: 0 }, 0.05)
  return g
}
