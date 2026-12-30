import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bouncerY, surface } from '../src/arcade/butano/engine.ts'
import { CAREER } from '../src/arcade/butano/career.ts'
import { ROUTE, signWidth, type Level } from '../src/arcade/butano/levels.ts'

type Box = [name: string, x0: number, y0: number, x1: number, y1: number]
/** Everything that stands still in front of the wall, in board pixels (half the logical size). */
function furniture(l: Level): Box[] {
  const y = (floor: number, x: number) => surface(l.floors[floor], x) / 2, out: Box[] = []
  const stand = (name: string, x: number, floor: number, half: number, tall: number) => out.push([name, x / 2 - half, y(floor, x) - tall, x / 2 + half, y(floor, x)])
  for (const f of l.floors) for (let x = f.x0; x < f.x1; x += 4) { const top = surface(f, x) / 2; out.push([`floor ${f.id}`, x / 2, top - (f.chute ? 4 : 1), x / 2 + 2, top + (f.chute ? 9 : 7)]) }
  for (const q of l.ladders) out.push([`ladder ${q.id}`, q.x / 2 - 6, y(q.upper, q.x), q.x / 2 + 6, y(q.lower, q.x)])
  for (const b of l.bouncers) out.push([`pad ${b.id}`, b.x / 2 - b.w / 4 - 2, bouncerY(l, b.id) / 2 - 3, b.x / 2 + b.w / 4 + 2, y(b.floor, b.x)])
  for (const m of l.movers) if (m.kind === 'tabla' || m.kind === 'impresa') out.push([`slab ${m.id}`, m.x / 2 - m.w / 4, m.y / 2 - 1, m.x / 2 + m.w / 4, m.y / 2 + 6])
  for (const i of l.items) { const c = y(i.floor, i.x) - i.lift / 2; out.push([`item ${i.id}`, i.x / 2 - 7, c - 7, i.x / 2 + 7, c + 7]) }
  for (const d of l.doors ?? []) stand(`door ${d.id}`, d.x, d.floor, 9, 28)
  for (const b of l.beams ?? []) stand(`beam ${b.id}`, b.x, b.floor, 5, 40)
  for (const b of l.crowd ?? (l.bau ? [l.bau] : [])) stand('Bau', b.x, b.floor, 10, 30)
  stand('start', l.start.x, l.start.floor, 10, 31); stand('fountain', l.fountain.x, l.fountain.floor, 5, 16); stand('goal', l.goal.x, l.goal.floor, 12, 38)
  if (l.boss.kind === 'vecina') out.push(['vecina', 34, 0, 147, 35]); else if (l.boss.kind !== 'paloma') stand('boss', l.boss.x, l.boss.floor, 20, 50)
  if (l.helper) stand('helper', l.helper.x, l.helper.floor, 19, 50)
  if (l.friend) stand('friend', l.goal.x + l.friend.side * 42, l.goal.floor, 11, 30)
  return out
}

test('BUTANO: every sign can be read: whole, and with nothing standing in front of it', () => {
  const covered: string[] = []
  for (const l of [...ROUTE, ...CAREER]) for (const s of l.signs ?? []) {
    const x1 = s.x + signWidth(s.text), y1 = s.y + 10
    if (s.x < 0 || s.y < 0 || x1 > 180 || y1 > 282) covered.push(`${l.id} «${s.text}» off the board`)
    for (const [name, a, b, c, d] of furniture(l)) if (a < x1 && c > s.x && b < y1 && d > s.y) { covered.push(`${l.id} «${s.text}» ${s.x},${s.y} w${signWidth(s.text)} · ${name}`); break }
  }
  assert.deepEqual(covered, [])
})
