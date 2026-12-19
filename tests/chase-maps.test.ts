import test from 'node:test'
import assert from 'node:assert/strict'
import { CHASE_MAPS, CHASE_WIDTH, CHASE_HEIGHT, CHASE_RADIUS, DOOR_SWING, HOT_TARGET, createChase, startChase, stepChase, chaseBlocked, chaseSolids, hotFuse, type Chase, type ChaseConfig, type Vector } from '../src/arcade/chase/engine.ts'
const idle: [Vector, Vector] = [{ x: 0, y: 0 }, { x: 0, y: 0 }]
const begin = (config: Partial<ChaseConfig>) => startChase(createChase(1, { map: 'club', mode: 'tag', items: false, ...config }))
const run = (s: Chase, ms: number, input = idle) => { for (let t = 0; t < ms && s.phase === 'playing'; t += 50) s = stepChase(s, input, 50); return s }

test('every map is point-symmetric, keeps both spawns free and leaves the floor connected', () => {
  for (const map of CHASE_MAPS) {
    for (const r of map.obstacles) assert.ok(map.obstacles.some(q => Math.abs(q.x - (CHASE_WIDTH - r.x - r.w)) < .01 && Math.abs(q.y - (CHASE_HEIGHT - r.y - r.h)) < .01 && q.w === r.w && q.h === r.h), `${map.id} mirror`)
    const s = createChase(1, { map: map.id, mode: 'tag', items: false })
    for (const p of s.players) for (const t of [0, DOOR_SWING + 10]) assert.equal(chaseBlocked(p, chaseSolids(s, t)), false, `${map.id} spawn`)
    // Flood fill on a 12 px grid with every door shut: one region holds both spawns.
    const step = 12, cols = Math.floor(CHASE_WIDTH / step), rows = Math.floor(CHASE_HEIGHT / step), solids = map.obstacles
    const ok = (c: number, r: number) => { const x = c * step + 6, y = r * step + 6; return x >= CHASE_RADIUS && y >= CHASE_RADIUS && x <= CHASE_WIDTH - CHASE_RADIUS && y <= CHASE_HEIGHT - CHASE_RADIUS && !chaseBlocked({ x, y }, solids) }
    const start = [Math.floor(110 / step), Math.floor(300 / step)], seen = new Set([start.join()]), queue = [start]
    while (queue.length) { const [c, r] = queue.pop()!; for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = `${c + dc},${r + dr}`; if (!seen.has(k) && ok(c + dc, r + dr)) { seen.add(k); queue.push([c + dc, r + dr]) } } }
    assert.ok(seen.has(`${Math.floor(770 / step)},${Math.floor(300 / step)}`), `${map.id} connected`)
  }
})
test('the parking tunnel wraps the middle band of the side walls', () => {
  let s = begin({ map: 'parking' }); s.players[0] = { ...s.players[0], x: CHASE_RADIUS + 2, y: 300 }
  s = stepChase(s, [{ x: -1, y: 0 }, { x: 0, y: 0 }], 50)
  assert.ok(s.players[0].x > CHASE_WIDTH - 80)
  let t = begin({ map: 'club' }); t.players[0] = { ...t.players[0], x: CHASE_RADIUS + 2, y: 300 }
  t = stepChase(t, [{ x: -1, y: 0 }, { x: 0, y: 0 }], 50); assert.equal(t.players[0].x, CHASE_RADIUS)
})
test('items appear in symmetric pairs and act on pickup', () => {
  let s = begin({ items: true })
  s = run(s, 7100)
  assert.equal(s.items!.length, 2)
  const [a, b] = s.items!; assert.equal(a.x + b.x, CHASE_WIDTH); assert.equal(a.kind, b.kind)
  s.players[0] = { ...s.players[0], x: a.x, y: a.y }
  s = stepChase(s, idle, 16)
  assert.equal(s.items!.length, 1); assert.ok(s.events!.some(e => e.kind === 'item'))
  const kind = a.kind
  if (kind === 'vip') assert.ok((s.players[0].hiddenUntil ?? 0) > s.elapsed)
  if (kind === 'foco') assert.ok((s.players[1].slowUntil ?? 0) > s.elapsed)
  if (kind === 'cono') assert.equal(s.cones!.length, 1)
})
test('marrón caliente: tags only pass the invoice; the fuse gives the rival a point', () => {
  let s = begin({ mode: 'hot' })
  const holder = s.hunter
  s = run(s, hotFuse(1, 0) + 60)
  assert.equal(s.players[holder === 0 ? 1 : 0].score, 1); assert.equal(s.players[holder].score, 0); assert.equal(s.booms, 1)
  let t = begin({ mode: 'hot' }); t.players[0] = { ...t.players[0], x: 100 }; t.players[1] = { ...t.players[1], x: 140 }
  t = stepChase(t, idle, 16); assert.equal(t.tags, 1); assert.equal(t.players[0].score + t.players[1].score, 0)
  let u = begin({ mode: 'hot' }); u.players[0] = { ...u.players[0], score: HOT_TARGET - 1 }; u.hunter = 1
  u = run(u, hotFuse(1, 0) + 60); assert.equal(u.phase, 'over'); assert.equal(u.winner, 0)
})
test('swinging doors block while shut and never trap someone standing in them', () => {
  const s = begin({ map: 'cocina' }), door = s.config && CHASE_MAPS[2].obstacles.find(r => r.kind === 'door')!
  assert.ok(door)
  const inside = { ...s, players: [{ ...s.players[0], x: door!.x + door!.w / 2, y: door!.y + door!.h / 2 }, s.players[1]] as Chase['players'], elapsed: DOOR_SWING * (door!.door ?? 0) + 10 }
  const out = stepChase(inside, [{ x: 0, y: 1 }, { x: 0, y: 0 }], 200)
  assert.ok(out.players[0].y > inside.players[0].y)
})
test('items only appear on open floor on every map', () => {
  for (const map of CHASE_MAPS) {
    let s = begin({ map: map.id, items: true })
    for (let n = 0; n < 8; n++) { s = run(s, 7000); for (const item of s.items ?? []) assert.equal(chaseBlocked(item, map.obstacles), false, `${map.id} item`); s = { ...s, items: [] } }
  }
})
