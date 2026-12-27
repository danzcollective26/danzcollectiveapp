import { NO_INPUT, TUNING, beamAt, moverAt, surface, type Game, type Input } from '../src/arcade/butano/engine.ts'

/** A plain autopilot: follows a route, jumps what comes and waits when a ladder is busy. */
export type Leg = { go: number } | { climb: number } | { cross: number; to: number } | { hop: number; at?: number } | { lift: number; to: number }
export const PLANS: Record<string, Leg[]> = {
  fachada: [{ climb: 0 }, { climb: 1 }, { climb: 2 }, { climb: 3 }, { climb: 4 }, { go: 146 }],
  patio: [{ climb: 0 }, { cross: 0, to: 1 }, { climb: 1 }, { hop: 4 }, { hop: 5 }, { climb: 2 }, { cross: 1, to: 6 }, { climb: 3 }, { cross: 2, to: 9 }, { climb: 4 }, { go: 46 }],
  azotea: [{ climb: 0 }, { go: 14 }, { hop: 2 }, { go: 346 }, { climb: 3 }, { climb: 4 }, { go: 14 }, { cross: 0, to: 5 }, { go: 346 }, { climb: 7 }, { climb: 8 }, { go: 246 }],
  c1: [{ climb: 0 }, { climb: 1 }, { climb: 2 }, { climb: 3 }, { climb: 4 }, { go: 214 }],
  c2: [{ climb: 0 }, { climb: 1 }, { climb: 2 }, { cross: 0, to: 5 }, { climb: 3 }, { climb: 4 }, { go: 46 }],
  c3: [{ climb: 0 }, { climb: 1 }, { hop: 3 }, { climb: 2 }, { climb: 3 }, { climb: 4 }, { go: 146 }],
  c4: [{ climb: 0 }, { climb: 1 }, { climb: 2 }, { climb: 3 }, { climb: 4 }, { go: 130 }],
  c5: [{ climb: 0 }, { climb: 1 }, { cross: 0, to: 3 }, { climb: 2 }, { climb: 3 }, { climb: 4 }, { go: 160 }],
  c6: [{ climb: 0 }, { climb: 2 }, { climb: 3 }, { climb: 5 }, { climb: 6 }, { go: 252 }],
  c7: [{ hop: 1, at: 98 }, { hop: 2 }, { hop: 3 }, { climb: 0 }, { hop: 5 }, { hop: 6 }, { hop: 7 }, { climb: 1 }, { hop: 9 }, { hop: 10 }, { hop: 11 }, { go: 272 }],
  c8: [{ climb: 0 }, { climb: 2 }, { go: 12 }, { hop: 3 }, { hop: 4 }, { go: 348 }, { climb: 5 }, { climb: 6 }, { go: 12 }, { cross: 0, to: 7 }, { go: 348 }, { climb: 8 }, { go: 206 }],
  c9: [{ climb: 0 }, { climb: 1 }, { cross: 0, to: 3 }, { climb: 2 }, { climb: 3 }, { hop: 6 }, { hop: 7 }, { climb: 4 }, { go: 216 }],
  c10: [{ climb: 0 }, { climb: 1 }, { cross: 0, to: 3 }, { climb: 2 }, { climb: 3 }, { cross: 1, to: 6 }, { climb: 4 }, { go: 190 }],
  c11: [{ climb: 0 }, { hop: 1 }, { climb: 1 }, { hop: 4 }, { climb: 2 }, { hop: 5 }, { climb: 3 }, { hop: 8 }, { climb: 4 }, { go: 146 }],
  c12: [{ climb: 0 }, { climb: 2 }, { go: 12 }, { cross: 0, to: 3 }, { go: 348 }, { climb: 5 }, { climb: 7 }, { go: 348 }, { cross: 1, to: 5 }, { go: 12 }, { climb: 8 }, { go: 250 }],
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
