import { NO_INPUT, TUNING, beamAt, bouncerY, chargeSpeed, dueling, moverAt, printAt, surface, type Game, type Input } from '../src/arcade/butano/engine.ts'

/** A plain autopilot for the three classic screens (the career has its own below): follows a route, jumps what comes and waits when a ladder is busy. */
export type Leg = { go: number } | { climb: number } | { cross: number; to: number } | { hop: number; at?: number } | { lift: number; to: number }
export const PLANS: Record<string, Leg[]> = {
  fachada: [{ climb: 0 }, { climb: 1 }, { climb: 2 }, { climb: 3 }, { climb: 4 }, { go: 146 }],
  patio: [{ climb: 0 }, { cross: 0, to: 1 }, { climb: 1 }, { hop: 4 }, { hop: 5 }, { climb: 2 }, { cross: 1, to: 6 }, { climb: 3 }, { cross: 2, to: 9 }, { climb: 4 }, { go: 46 }],
  azotea: [{ climb: 0 }, { go: 14 }, { hop: 2 }, { go: 346 }, { climb: 3 }, { climb: 4 }, { go: 14 }, { cross: 0, to: 5 }, { go: 346 }, { climb: 7 }, { climb: 8 }, { go: 246 }],
}

export function createBot(skill = 1) {
  let leg = 0, holding = 0, stage = -1, mark = 0, dodge = 0
  const pilot = createPilot()
  return (g: Game): Input => {
    if (STEPS[g.level.id]) return pilot(g)
    const p = g.player, level = g.level, plan = PLANS[level.id], out: Input = { ...NO_INPUT }
    const key = g.loop * 10 + g.stage
    if (key !== stage || g.levelTime < 0.02) { stage = key; leg = 0; mark = 0 }
    const jump = (hold = 0.3) => { out.jumpPressed = true; out.jump = true; holding = hold }
    if (holding > 0) { holding -= 1 / 120; out.jump = true }
    // Knocked down to a lower floor: pick up the plan from there.
    const floorOf = (l: Leg) => 'climb' in l ? level.ladders[l.climb].lower : -1
    const resume = () => {
      const back = plan.findIndex(l => floorOf(l) === p.floor)
      if (back >= 0) { leg = back; return }
      const near = plan.findIndex(l => ('cross' in l || 'hop' in l) && ('cross' in l ? l.to : l.hop) === p.floor)
      if (near >= 0) { leg = near + 1; return }
      const top = plan.findIndex(l => 'climb' in l && level.ladders[l.climb].upper === p.floor)
      if (top >= 0) leg = top + 1
    }
    if (p.floor !== null && p.stun <= 0) {
      const cur = plan[leg]
      if (cur && 'climb' in cur && p.floor === level.ladders[cur.climb].upper) leg++
      else if (cur && 'climb' in cur && p.floor !== floorOf(cur)) resume()
      else if (cur && !('climb' in cur) && !('go' in cur)) {
        const to = 'hop' in cur ? cur.hop : cur.to
        if (p.floor === to) leg++
        else if (p.y > surface(level.floors[to], p.x) + 30) resume()
      }
    }
    if (p.floor !== null || p.mover !== null) dodge = 0
    const cur = plan[Math.min(leg, plan.length - 1)]
    const towards = (x: number, slack = 3) => { if (p.x < x - slack) out.right = true; else if (p.x > x + slack) out.left = true; return Math.abs(p.x - x) <= slack }
    const threat = g.hazards.find(h => {
      if (h.mode === 'away' || h.kind === 'zapatilla' || p.floor === null) return false
      const same = h.floor === p.floor || (h.mode === 'air' && h.y > p.y - 40 && h.y < p.y + 6)
      const dx = h.x - p.x
      return same && Math.abs(dx) < 27 * skill && (h.mode === 'walk' || dx * h.dir < 0)
    })
    const slipper = g.hazards.some(h => h.kind === 'zapatilla' && h.spin > 0.35 && Math.abs(h.x0 - p.x) < 24 && Math.abs(h.x1 - p.y) < 40)
    if (g.horns >= TUNING.hornsNeed && g.hazards.filter(h => Math.hypot(h.x - p.x, h.y - p.y) < 90 && h.mode !== 'away').length >= 2) out.hornsPressed = true
    if (p.ladder !== null) { const l = level.ladders[p.ladder]; const above = g.hazards.some(h => h.mode !== 'away' && h.floor === l.upper && Math.abs(h.x - l.x) < 34 && (h.mode === 'walk' || (l.x - h.x) * h.dir > 0)); const high = surface(level.floors[l.upper], l.x); if (!(above && p.y - high < 34)) out.up = true; return out }
    if (p.floor === null && p.mover === null) {
      if (dodge) { out.right = dodge > 0; out.left = dodge < 0; return out }
      if ('hop' in cur || 'cross' in cur) { const f = 'hop' in cur ? level.floors[cur.hop] : null; const x = f ? Math.max(f.x0 + 12, Math.min(f.x1 - 12, p.x)) : mark; towards(x, 4) }
      return out
    }
    if ('climb' in cur) {
      const l = level.ladders[cur.climb]
      const busy = g.hazards.some(h => (h.ladder === l.id || h.pending === l.id))
      if (busy && Math.abs(p.x - l.x) < 50) { const f = level.floors[p.floor ?? 0]; towards(Math.max(f.x0 + 8, Math.min(f.x1 - 8, l.x + (l.x < 180 ? 46 : -46)))) }
      else if (towards(l.x, 6)) out.up = true
    } else if ('go' in cur) { if (towards(cur.go, 5)) leg = Math.min(plan.length - 1, leg + 1) }
    else if ('hop' in cur) {
      const f = level.floors[cur.hop], from = level.floors[p.floor ?? 0], right = cur.at !== undefined ? f.x0 >= cur.at : f.x0 > from.x1
      const edge = cur.at ?? (right ? from.x1 - 2 : from.x0 + 2)
      out.right = right; out.left = !right
      if (cur.at !== undefined && Math.abs(p.x - edge) > 6) { out.right = p.x < edge; out.left = !out.right } else if (right ? p.x > edge - 4 : p.x < edge + 4) jump(0.35)
    } else if ('cross' in cur) {
      const at = moverAt(level, cur.cross, g.levelTime), to = level.floors[cur.to], right = to.x0 > 180
      if (p.mover === null) {
        const from = level.floors[p.floor ?? 0], edge = right ? from.x1 - 6 : from.x0 + 6
        const gap = right ? at.x - at.w / 2 - from.x1 : from.x0 - (at.x + at.w / 2)
        mark = at.x
        if (towards(edge, 4) && gap < 38 && Math.abs(at.y - p.y) < 14) { out.right = right; out.left = !right; jump(0.35) }
      } else {
        const gap = right ? to.x0 - (at.x + at.w / 2) : at.x - at.w / 2 - to.x1
        const edge = right ? at.x + at.w / 2 - 6 : at.x - at.w / 2 + 6
        mark = right ? to.x0 + 20 : to.x1 - 20
        if (towards(edge, 4) && gap < 42 && Math.abs(at.y - to.y0) < 16) { out.right = right; out.left = !right; jump(0.35) }
      }
    }
    // Lasers: stop short until there is time to walk past.
    const beam = (level.beams ?? []).find(b => { const y = surface(level.floors[b.floor], b.x), d = b.x - p.x; return Math.abs(p.y - y) < 40 && Math.abs(d) < 34 && Math.abs(d) > 6 && (out.right ? d > 0 : out.left ? d < 0 : false) && beamAt(level, b.id, g.levelTime).until < 0.6 })
    if (beam) { out.right = false; out.left = false; if (Math.abs(beam.x - p.x) < 20) { out.left = beam.x > p.x; out.right = !out.left } }
    // Something is about to drop off the ledge above: let it land first.
    const drop = g.hazards.find(h => {
      if (h.y > p.y - 40 || h.y < p.y - 110 || h.mode === 'walk' || h.mode === 'away' || h.kind === 'zapatilla') return false
      if (h.mode === 'air') return Math.abs(h.x + h.vx * 0.3 - p.x) < 44
      const f = h.floor === null ? null : level.floors[h.floor]; if (!f || h.mode !== 'roll') return false
      const edge = h.dir > 0 ? f.x1 : f.x0
      return edge > 0 && edge < 360 && Math.abs(edge - h.x) < 44 && Math.abs(edge + h.dir * 26 - p.x) < 40
    })
    if (drop && !threat && !beam && p.floor !== null && !out.up) {
      const f = level.floors[p.floor], land = drop.mode === 'air' ? drop.x + drop.vx * 0.3 : (drop.dir > 0 ? level.floors[drop.floor!].x1 : level.floors[drop.floor!].x0) + drop.dir * 26
      out.jumpPressed = false; out.jump = false; holding = 0
      const right = p.x > land ? p.x < f.x1 - 10 : p.x < f.x0 + 10
      out.right = right; out.left = !right
    }
    if (threat && p.floor !== null) { jump(0.3); const away = threat.x > p.x; if (threat.mode === 'walk') { out.right = away; out.left = !away; dodge = away ? 1 : -1 } }
    else if (slipper && p.mover === null) { const f = level.floors[p.floor ?? 0]; const goRight = p.x < (f.x0 + f.x1) / 2; out.up = false; out.right = goRight; out.left = !goRight }
    return out
  }
}

/**
 * The career's autopilot. A plan is a list of steps, each tied to the platform it starts from (`f` floor, `m`
 * moving platform), so after a fall it picks up from wherever it landed. It jumps when a dry run of the jump lands.
 */
type Step = { on: string } & ({ climb: number } | { walk: number } | { get: number } | { door: number } | { jump: string; at?: number } | { pad: number; to: string } | { drop: -1 | 1 } | { goal: true })
const rise = (...ids: string[]): Step[] => ids.slice(0, -1).map((on, i) => ({ on, jump: ids[i + 1] }))
export const STEPS: Record<string, Step[]> = {
  c1: [{ on: 'f0', walk: 200 }, { on: 'f1', walk: 60 }, { on: 'f2', climb: 0 }, { on: 'f3', walk: 200 }, { on: 'f4', walk: 330 }, { on: 'f5', climb: 1 }, { on: 'f6', climb: 2 }, { on: 'f7', goal: true }],
  c2: [{ on: 'f0', pad: 0, to: 'f1' }, { on: 'f2', pad: 1, to: 'f3' }, { on: 'f1', pad: 1, to: 'f3' }, { on: 'f3', pad: 2, to: 'f4' }, { on: 'f5', pad: 3, to: 'f6' }, { on: 'f4', pad: 3, to: 'f6' }, { on: 'f6', pad: 4, to: 'f7' }, { on: 'f7', goal: true }],
  c3: [...rise('f0', 'f1', 'f2', 'f3', 'm0', 'f4', 'f5'), { on: 'f5', goal: true }, { on: 'm1', jump: 'f4' }],
  c4: [{ on: 'f0', jump: 'm*0', at: 150 }, { on: 'm*0', jump: 'f1' }, { on: 'f1', jump: 'm*4' }, { on: 'm*4', jump: 'f2' }, { on: 'f2', climb: 0 }, { on: 'f3', goal: true }],
  c5: [...rise('f0', 'm0', 'm1', 'm2', 'f1', 'm3', 'm4', 'f2', 'm5', 'm6', 'f3'), { on: 'f3', climb: 0 }, { on: 'f4', goal: true }],
  c6: [{ on: 'f0', walk: 200 }, { on: 'f1', walk: 340 }, { on: 'f2', get: 0 }, { on: 'f2', walk: 60 }, { on: 'f3', walk: 60 }, { on: 'f4', get: 1 }, { on: 'f4', walk: 200 }, { on: 'f5', walk: 300 }, { on: 'f6', climb: 0 }, { on: 'f7', climb: 1 }, { on: 'f8', goal: true }],
  c7: [{ on: 'f0', jump: 'f1', at: 96 }, ...rise('f1', 'f2', 'f3'), { on: 'f3', climb: 0 }, ...rise('f4', 'f5', 'f6', 'f7'), { on: 'f7', climb: 1 }, ...rise('f8', 'f9', 'f10', 'f11'), { on: 'f11', goal: true }],
  c8: [{ on: 'f0', door: 2 }, { on: 'f3', get: 2 }, { on: 'f3', door: 6 }, { on: 'f6', get: 3 }, { on: 'f6', door: 10 }, { on: 'f2', get: 1 }, { on: 'f2', drop: -1 }, { on: 'f0', door: 0 }, { on: 'f4', door: 4 }, { on: 'f1', get: 0 }, { on: 'f1', door: 8 }, { on: 'f5', door: 12 }, { on: 'f7', goal: true }],
  c9: [...rise('f0', 'm0', 'm1', 'm2', 'm3', 'f1', 'm4', 'm5', 'm6', 'm7', 'f2'), { on: 'f2', climb: 0 }, { on: 'f3', goal: true }],
  c10: [{ on: 'f0', climb: 0 }, ...rise('f1', 'm0', 'm1', 'f2', 'm2', 'f3', 'm3', 'm4', 'f4'), { on: 'f4', climb: 1 }, { on: 'f5', goal: true }],
  c11: [{ on: 'f0', climb: 0 }, { on: 'f2', jump: 'f1' }, { on: 'f1', climb: 1 }, { on: 'f3', jump: 'f4' }, { on: 'f4', climb: 2 }, { on: 'f6', jump: 'f5' }, { on: 'f5', climb: 3 }, { on: 'f7', jump: 'f8' }, { on: 'f8', climb: 4 }, { on: 'f9', goal: true }],
  c12: [{ on: 'f0', pad: 0, to: 'f1' }, { on: 'f1', get: 0 }, { on: 'f1', walk: 200 }, { on: 'f2', walk: 330 }, { on: 'f3', get: 1 }, { on: 'f3', door: 0 }, { on: 'f4', get: 2 }, { on: 'f4', jump: 'm*0' }, { on: 'm*0', jump: 'f5' }, { on: 'f5', get: 3 }, { on: 'f5', climb: 0 }, { on: 'f6', goal: true }],
}
/** The best a jump button can do: where and when each platform is. */
type Place = { x0: number; x1: number; y: (x: number) => number; on: boolean }
function place(g: Game, id: string, ahead = 0): Place {
  const l = g.level, n = Number(id.slice(1))
  if (id[0] === 'f') { const f = l.floors[n]; return { x0: f.x0, x1: f.x1, y: x => surface(f, x), on: true } }
  if (id[0] === 'b') { const b = l.bouncers[n], y = bouncerY(l, n); return { x0: b.x - b.w / 2, x1: b.x + b.w / 2, y: () => y, on: g.bouncers[n].uses > 0 } }
  const m = l.movers[n], a = moverAt(l, n, g.levelTime + ahead)
  return { x0: a.x - a.w / 2, x1: a.x + a.w / 2, y: () => a.y, on: m.kind === 'impresa' ? printAt(m, g.levelTime + ahead).on && printAt(m, g.levelTime + ahead + 0.5).on : g.planks[n] >= 0 }
}
/** `m*4` is any platform of the reel that starts at 4. */
const same = (step: string, id: string) => step === id || (step.startsWith('m*') && id[0] === 'm' && Math.floor(Number(id.slice(1)) / 4) === Math.floor(Number(step.slice(2)) / 4))
const choices = (g: Game, to: string) => to.startsWith('m*') ? [0, 1, 2, 3].map(i => `m${Number(to.slice(2)) + i}`) : [to]
const aim = (q: Place, x: number) => Math.max(q.x0 + 10, Math.min(q.x1 - 10, x))
/** Would a jump right now, steering at the target, land on it? */
function lands(g: Game, id: string, all: string[]): boolean {
  const p = g.player, f = g.level.float ?? 1, dt = 1 / 60; let x = p.x, y = p.y, vx = p.vx, vy = -TUNING.jump
  for (let t = dt; t < 2.2; t += dt) {
    const q = place(g, id, t), to = aim(q, x), want = x < to - 3 ? 98 : x > to + 3 ? -98 : 0
    vx += Math.max(-TUNING.air * dt, Math.min(TUNING.air * dt, want - vx)); vy = Math.min(TUNING.maxFall, vy + (vy >= 0 ? TUNING.fall : TUNING.gravity) * f * dt)
    const from = y; x += vx * dt; y += vy * dt
    if (vy <= 0) continue
    for (const o of all) { const r = place(g, o, t); if (r.on && x > r.x0 - 3 && x < r.x1 + 3 && from <= r.y(x) + 2 && y >= r.y(x)) return o === id && x > r.x0 && x < r.x1 }
  }
  return false
}
function createPilot() {
  let leg = 0, key = -1, target = '', via = '', tick = 0, holding = 0
  return (g: Game): Input => {
    const p = g.player, l = g.level, plan = STEPS[l.id], out: Input = { ...NO_INPUT }
    if (g.stage + g.loop * 20 !== key || g.levelTime < 0.02) { key = g.stage + g.loop * 20; leg = 0; target = ''; via = '' }
    tick++; holding = Math.max(0, holding - 1 / 120); if (holding > 0) out.jump = true
    const towards = (x: number, slack = 4) => { if (p.x < x - slack) out.right = true; else if (p.x > x + slack) out.left = true; return Math.abs(p.x - x) <= slack }
    const jump = () => { out.jumpPressed = true; out.jump = true; holding = 0.8 }
    if (p.ladder !== null) { const q = l.ladders[p.ladder], high = surface(l.floors[q.upper], q.x), above = g.hazards.some(h => h.mode !== 'away' && h.floor === q.upper && Math.abs(h.x - q.x) < 34 && (h.mode === 'walk' || (q.x - h.x) * h.dir > 0)); out.up = !(above && p.y - high < 34); return out }
    // The pigeon in person: wait for her, jump so as to come down on top, run to her when she sees stars.
    const d = g.duel
    if (d && d.left > 0 && dueling(g) && (p.floor === l.goal.floor || (p.floor === null && p.y < l.floors[l.goal.floor].y0 + 20))) {
      const speed = d.mode === 'carga' ? chargeSpeed(g) * d.dir : d.mode === 'anda' ? 30 * d.dir : 0, soon = d.x + speed * 0.45 / (l.float ?? 1), down = ['anda', 'aviso', 'carga', 'mareo'].includes(d.mode)
      const egg = g.hazards.find(h => h.kind === 'zapatilla' && h.spin > 0.3 && Math.abs(h.x0 - p.x) < 26)
      if (p.floor === null) { if (down) towards(d.x + speed * 0.05, 3); return out }
      if (egg) { const right = p.x < 90 || (p.x >= egg.x0 && p.x < 316); out.right = right; out.left = !right }
      else if (down && Math.abs(soon - p.x) < 34) { towards(soon, 3); jump() }
      else if (d.mode === 'mareo') towards(d.x, 3)
      return out
    }
    if (p.floor === null && p.mover === null) {
      if (via && p.bouncing && p.vy < 0 && p.knock <= 0 && g.time > 0 && p.y < place(g, via).y(p.x)) via = ''
      const id = via || target; if (id) towards(aim(place(g, id), p.x), 3)
      return out
    }
    const here = p.floor !== null ? `f${p.floor}` : `m${p.mover}`; target = ''; via = ''
    const done = (q: Step) => 'get' in q && g.items[q.get]
    if (!plan[leg] || !same(plan[leg].on, here) || done(plan[leg])) {
      const ahead = plan.findIndex((q, i) => i >= leg && i <= leg + 2 && same(q.on, here) && !done(q)), back = plan.findLastIndex((q, i) => i <= leg && same(q.on, here) && !done(q))
      const any = ahead >= 0 ? ahead : back >= 0 ? back : plan.findIndex(q => same(q.on, here) && !done(q))
      if (any < 0) { out.right = p.x < 180; out.left = !out.right; return out }
      // Fell back to a floor visited several times: take up the first errand there that is still pending.
      leg = any; while (leg > 0 && same(plan[leg - 1].on, here) && !done(plan[leg - 1])) leg--
    }
    const cur = plan[leg], floor = p.floor !== null ? l.floors[p.floor] : null
    const threat = g.hazards.find(h => { if (h.mode === 'away' || h.kind === 'zapatilla') return false; const dx = h.x - p.x, near = h.mode === 'air' ? h.y > p.y - 40 && h.y < p.y + 6 : h.floor !== null && h.floor === p.floor || h.mode !== 'walk' && Math.abs(h.y + h.r - p.y) < 14; return near && Math.abs(dx) < 27 && (h.mode === 'walk' || dx * h.dir < 0) })
    const slipper = g.hazards.some(h => h.kind === 'zapatilla' && h.spin > 0.35 && Math.abs(h.x0 - p.x) < 24 && Math.abs(h.x1 - p.y) < 40)
    if (g.horns >= TUNING.hornsNeed && g.hazards.some(h => Math.hypot(h.x - p.x, h.y - p.y) < 90 && h.mode !== 'away')) out.hornsPressed = true
    const all = [...l.floors.map(f => `f${f.id}`), ...l.movers.map(m => `m${m.id}`), ...l.bouncers.map(b => `b${b.id}`)].filter(id => id !== here)
    const leap = (to: string, from?: number) => {
      const q = place(g, to), me = place(g, here), rest = from ?? Math.max(me.x0 + 7, Math.min(me.x1 - 7, aim(q, p.x)))
      towards(rest, 5)
      if (tick % 4 === 0 && lands(g, to, all)) { const go = aim(place(g, to, 0.3), p.x); out.left = out.right = false; towards(go, 3); jump(); target = to; return true }
      return false
    }
    if ('climb' in cur) {
      const q = l.ladders[cur.climb], busy = g.hazards.some(h => h.ladder === q.id || h.pending === q.id)
      if (busy && Math.abs(p.x - q.x) < 50 && floor) towards(Math.max(floor.x0 + 8, Math.min(floor.x1 - 8, q.x + (q.x < (floor.x0 + floor.x1) / 2 ? 46 : -46))))
      else if (towards(q.x, 6)) out.up = true
    } else if ('walk' in cur) {
      const foot = l.floors.find(f => f.chute && floor && !floor.chute && f.id !== floor.id && Math.abs((f.y1 > f.y0 ? f.y1 : f.y0) - surface(floor, f.y1 > f.y0 ? f.x1 : f.x0)) < 5 && Math.sign((f.x0 + f.x1) / 2 - (f.y1 > f.y0 ? f.x1 : f.x0)) === Math.sign(cur.walk - (f.y1 > f.y0 ? f.x1 : f.x0)))
      const x = foot ? (foot.y1 > foot.y0 ? foot.x1 : foot.x0) : 0, right = foot ? foot.y1 < foot.y0 : false
      if (foot && (right ? p.x > x + 4 : p.x < x - 4) && Math.abs(p.x - x) < 300) towards(right ? x - 5 : x + 5, 1); else towards(cur.walk, 1)
    } else if ('get' in cur) towards(l.items[cur.get].x, 2)
    else if ('goal' in cur) towards(l.goal.x, 2)
    else if ('drop' in cur) { out.right = cur.drop > 0; out.left = cur.drop < 0 }
    else if ('door' in cur) { if (towards(l.doors![cur.door].x, 6)) out.up = true; const drop = p.floor === null; if (drop) out.up = false }
    else if ('jump' in cur) { for (const to of choices(g, cur.jump)) if (leap(to, cur.at)) return out }
    else if ('pad' in cur) {
      const b = l.bouncers[cur.pad], me = place(g, here), y = bouncerY(l, b.id), under = p.y - y < 40 && Math.abs(p.x - b.x) < b.w / 2 + 6
      if (under && p.y - y > 0) towards(b.x + (p.x < b.x ? -1 : 1) * (b.w / 2 + 22), 2)
      else if (leap(`b${b.id}`, Math.max(me.x0 + 7, Math.min(me.x1 - 7, b.x + (p.x < b.x ? -1 : 1) * (b.w / 2 + 22))))) { via = `b${b.id}`; target = cur.to; return out }
    }
    const beam = (l.beams ?? []).find(b => { const d = b.x - p.x; return b.floor === p.floor && Math.abs(d) < 34 && Math.abs(d) > 6 && (out.right ? d > 0 : out.left ? d < 0 : false) && beamAt(l, b.id, g.levelTime).until < 0.6 })
    if (beam) { out.right = false; out.left = false; if (Math.abs(beam.x - p.x) < 20) { out.left = beam.x > p.x; out.right = !out.left } }
    if (threat) { jump(); holding = 0.3; if (threat.mode === 'walk') { const away = threat.x > p.x; out.right = away; out.left = !away; target = '' } else if (floor) target = here }
    else if (slipper && floor) { const right = p.x < (floor.x0 + floor.x1) / 2; out.up = false; out.right = right; out.left = !right }
    return out
  }
}
