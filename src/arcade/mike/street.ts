/**
 * Street life that only decorates the city: pigeons that scatter when Mike walks up and traffic on
 * the avenues that brakes and honks when he is in the way. None of it touches the game state.
 */
import { MAP, ROADS, onRoad, type CityId } from './cities.ts'

export type Pigeon = { x: number; y: number; hx: number; hy: number; z: number; vx: number; vy: number; t: number; fly: boolean; face: number; ph: number; tone: number }
export type Car = { axis: 'h' | 'v'; line: number; dir: 1 | -1; pos: number; v: number; max: number; look: number; honk: number }
export type Street = { pigeons: Pigeon[]; cars: Car[] }

/** Lanes sit this far from the middle of the avenue; traffic keeps to the right. A car is about twice as long as Mike is tall. */
export const LANE = 32
const SCARE = 110, CAR_LEN = 150

export function makeStreet(city: CityId, rnd: () => number): Street {
  const pigeons: Pigeon[] = []
  for (let f = 0, tries = 0; f < Math.round(16 * (MAP / 2400) ** 2) && tries < 900; tries++) {
    const hx = 150 + rnd() * (MAP - 300), hy = 150 + rnd() * (MAP - 300)
    if (onRoad(hx, hy, 40) || Math.hypot(hx - MAP / 2, hy - MAP / 2) < 300) continue
    f++
    const n = 4 + Math.floor(rnd() * 4)
    for (let i = 0; i < n; i++) {
      const x = hx + (rnd() - 0.5) * 70, y = hy + (rnd() - 0.5) * 40
      pigeons.push({ x, y, hx: x, hy: y, z: 0, vx: 0, vy: 0, t: 0, fly: false, face: rnd() < 0.5 ? -1 : 1, ph: rnd() * 10, tone: Math.floor(rnd() * 3) })
    }
  }
  const cars: Car[] = []
  for (const r of ROADS) for (const axis of ['h', 'v'] as const) for (const dir of [1, -1] as const) {
    // Right-hand traffic: heading east or south keeps to the south or west side of the avenue.
    const line = axis === 'h' ? r + dir * LANE : r - dir * LANE
    const per = Math.round(3 * MAP / 2400)
    for (let i = 0; i < per; i++) {
      const max = 120 + rnd() * 60
      cars.push({ axis, line, dir, pos: (i / per + rnd() * 0.2) * MAP, v: max, max, look: Math.floor(rnd() * (city === 'madrid' ? 5 : 4)), honk: 0 })
    }
  }
  return { pigeons, cars }
}

export const carXY = (c: Car) => (c.axis === 'h' ? { x: c.pos, y: c.line } : { x: c.line, y: c.pos })

/** Moves the pigeons and the traffic. Returns where a car honked this step. */
export function stepStreet(s: Street, dt: number, mx: number, my: number): { x: number; y: number }[] {
  const honks: { x: number; y: number }[] = []
  for (const p of s.pigeons) {
    p.t += dt
    if (!p.fly) {
      const d = Math.hypot(p.x - mx, p.y - my)
      if (d < SCARE) {
        // Take off away from Mike, a bit upwards, each bird on its own angle.
        const a = Math.atan2(p.y - my, p.x - mx) + (p.ph % 1 - 0.5) * 0.9, sp = 150 + (p.ph % 3) * 30
        p.fly = true; p.t = 0; p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp * 0.6; p.face = p.vx < 0 ? -1 : 1
      } else if (Math.sin(p.t * 0.7 + p.ph) > 0.97) { p.face = -p.face }
    } else {
      p.x += p.vx * dt; p.y += p.vy * dt; p.z = Math.min(260, p.z + 140 * dt)
      // Back home a while later, once Mike has gone.
      if (p.t > 8 && Math.hypot(p.hx - mx, p.hy - my) > SCARE * 3) { p.fly = false; p.x = p.hx; p.y = p.hy; p.z = 0; p.t = 0 }
    }
  }
  for (const c of s.cars) {
    const { x, y } = carXY(c)
    const side = c.axis === 'h' ? my - y : mx - x, ahead = (c.axis === 'h' ? mx - x : my - y) * c.dir
    let target = c.max
    // Brake for Mike standing on the lane, and for the car in front.
    // Mike is drawn upwards from his feet, so on an east-west avenue a car hits him from a little lower down.
    const inLane = c.axis === 'h' ? side > -44 && side < 85 : Math.abs(side) < 46
    if (inLane && ahead > 0 && ahead < 190) { target = 0; if (c.honk <= 0 && c.v < 40) { honks.push({ x, y }); c.honk = 2.2 } }
    for (const o of s.cars) if (o !== c && o.axis === c.axis && o.line === c.line) { const gap = (o.pos - c.pos) * c.dir; if (gap > 0 && gap < CAR_LEN + 40) target = Math.min(target, o.v * 0.8) }
    c.honk -= dt
    c.v += (target - c.v) * Math.min(1, dt * (target < c.v ? 6 : 1.5))
    c.pos += c.v * c.dir * dt
    if (c.pos > MAP + 160) c.pos = -160
    if (c.pos < -160) c.pos = MAP + 160
  }
  return honks
}
