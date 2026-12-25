import { NO_INPUT, TUNING, moverAt, surface, type Game, type Input } from '../src/arcade/butano/engine.ts'

/** A plain autopilot: follows a route, jumps what comes and waits when a ladder is busy. */
export type Leg = { go: number } | { climb: number } | { cross: number; to: number } | { hop: number } | { lift: number; to: number }
export const PLANS: Record<string, Leg[]> = {
  fachada: [{ climb: 0 }, { climb: 1 }, { climb: 2 }, { climb: 3 }, { climb: 4 }, { go: 146 }],
  patio: [{ climb: 0 }, { cross: 0, to: 1 }, { climb: 1 }, { hop: 4 }, { hop: 5 }, { climb: 2 }, { cross: 1, to: 6 }, { climb: 3 }, { cross: 2, to: 9 }, { climb: 4 }, { go: 46 }],
  azotea: [{ climb: 0 }, { go: 14 }, { hop: 2 }, { go: 346 }, { climb: 3 }, { climb: 4 }, { go: 14 }, { cross: 0, to: 5 }, { go: 346 }, { climb: 7 }, { climb: 8 }, { go: 246 }],
}

export function createBot(skill = 1) {
  let leg = 0, holding = 0, stage = -1, mark = 0, dodge = 0
  return (g: Game): Input => {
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
      if (near >= 0) leg = near + 1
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
      const f = level.floors[cur.hop], from = level.floors[p.floor ?? 0], right = f.x0 > from.x1
      const edge = right ? from.x1 - 2 : from.x0 + 2
      out.right = right; out.left = !right
      if (right ? p.x > edge - 4 : p.x < edge + 4) jump(0.35)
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
    if (threat && p.floor !== null) { jump(0.3); const away = threat.x > p.x; if (threat.mode === 'walk') { out.right = away; out.left = !away; dodge = away ? 1 : -1 } }
    else if (slipper && p.mover === null) { const f = level.floors[p.floor ?? 0]; const goRight = p.x < (f.x0 + f.x1) / 2; out.up = false; out.right = goRight; out.left = !goRight }
    return out
  }
}
