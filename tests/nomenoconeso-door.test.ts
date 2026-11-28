import assert from 'node:assert/strict'
import test from 'node:test'
import { DOOR_NIGHTS, FRISK_TAP_MS, HOTSPOTS, SCAN_MS, SECURITY_MS, activeIncidents, createDoorState, reduceDoor, scanPass, troubleFor, type DoorState } from '../src/arcade/collecta/nomenoconeso/logic/door.ts'
import { PERSON_SEEDS } from '../src/arcade/collecta/nomenoconeso/data/seeds.ts'
import type { Person } from '../src/arcade/collecta/nomenoconeso/types.ts'

const cfg = DOOR_NIGHTS[0]
const seedPerson = (displayName: string): Person => ({ ...PERSON_SEEDS.find(s => s.displayName === displayName)!, cameoId: null, roll: 0 })
const open = (seed = 11) => reduceDoor(createDoorState(), { type: 'empezar', seed })
const run = (state: DoorState, ms: number) => { let s = state; for (let t = 0; t < ms; t += 100) s = reduceDoor(s, { type: 'tick', dtMs: 100 }); return s }
const withCurrent = (state: DoorState, person: Person): DoorState => ({ ...state, current: { person, arrivedAtMs: state.elapsedMs, patienceMs: 60_000 }, doorSinceMs: state.elapsedMs, scan: null, scanUntilMs: null, frisk: null })

test('opening fills the queue and the room starts with the ambient crowd', () => {
  const s = open()
  assert.equal(s.phase, 'puerta'); assert.ok(s.current)
  assert.equal(s.queue.length, cfg.startQueue - 1)
  assert.equal(s.guests.length, cfg.start.capacity)
  assert.deepEqual(open(5), open(5), 'deterministic per seed')
})

test('people keep arriving and walk out when their patience runs out', () => {
  let s = open()
  s = run(s, cfg.spawnEveryMs * 2 + 100)
  assert.ok(s.queue.length >= cfg.startQueue, 'arrivals')
  const before = s.metrics.vibe
  s = run(s, cfg.patienceMs * 1.3)
  assert.ok(s.stats.walkouts > 0); assert.ok(s.metrics.vibe < before)
  assert.ok(s.queue.length <= cfg.maxQueue)
})

test('the QR reader exposes fakes, bans and missing tickets; scanning takes time', () => {
  assert.equal(scanPass(seedPerson('La de los tacones de alarma'), 1, 1).status, 'valida')
  assert.equal(scanPass(seedPerson('El primo de alguien'), 1, 1).status, 'sin-entrada')
  assert.equal(scanPass(seedPerson('Sello de purpurina'), 1, 1).status, 'falsa')
  assert.equal(scanPass(seedPerson('Hoy vengo nuevo'), 1, 1).status, 'vetado')
  let s = withCurrent(open(), seedPerson('Sello de purpurina'))
  s = reduceDoor(s, { type: 'escanear' })
  assert.equal(s.scan, null)
  assert.equal(reduceDoor(s, { type: 'decidir', choice: 'fuera' }), s, 'no deciding mid-scan')
  s = run(s, SCAN_MS + 100)
  assert.equal(s.scan?.status, 'falsa')
  s = reduceDoor(s, { type: 'decidir', choice: 'fuera' })
  assert.equal(s.stats.fakesCaught, 1)
})

test('frisking finds the hidden item at one hotspot; each pat costs time', () => {
  let s = withCurrent(open(), seedPerson('Agua con vitamina'))
  s = reduceDoor(s, { type: 'cachear' })
  assert.ok(s.frisk && s.frisk.hidden)
  const t0 = s.elapsedMs
  for (const spot of HOTSPOTS) s = reduceDoor(s, { type: 'tocar', spot })
  assert.equal(s.frisk?.found, 'botella'); assert.equal(s.frisk?.done, true)
  assert.ok(s.elapsedMs > t0 && (s.elapsedMs - t0) % FRISK_TAP_MS === 0)
  let clean = withCurrent(open(), seedPerson('La de los tacones de alarma'))
  clean = reduceDoor(clean, { type: 'cachear' })
  for (const spot of HOTSPOTS) clean = reduceDoor(clean, { type: 'tocar', spot })
  assert.equal(clean.frisk?.found, null)
})

test('a wrong admit walks in and breaks out trouble inside; security clears it', () => {
  assert.equal(troubleFor(seedPerson('Agua con vitamina')), 'botella')
  assert.equal(troubleFor(seedPerson('La de los tacones de alarma')), null)
  let s = withCurrent(open(), seedPerson('Agua con vitamina'))
  const inside = s.guests.length
  s = reduceDoor(s, { type: 'decidir', choice: 'pasa' })
  assert.equal(s.guests.length, inside + 1); assert.equal(s.metrics.capacity, inside + 1)
  assert.equal(s.lastDecision?.correct, false)
  s = run(s, 7500)
  const [incident] = activeIncidents(s)
  assert.equal(incident?.zone, 'barra')
  const vibe = s.metrics.vibe
  s = run(s, 2000)
  assert.ok(s.metrics.vibe < vibe, 'trouble drains the vibe')
  s = reduceDoor(s, { type: 'seguridad', guestId: incident.id })
  s = run(s, SECURITY_MS + 200)
  assert.equal(activeIncidents(s).length, 0); assert.equal(s.stats.resolved, 1)
})

test('fast correct calls earn a bonus; pause freezes everything', () => {
  let s = withCurrent(open(), seedPerson('La de los tacones de alarma'))
  const score = s.metrics.score
  s = reduceDoor(s, { type: 'decidir', choice: 'pasa' })
  assert.ok(s.metrics.score > score + 10)
  const paused = reduceDoor(s, { type: 'pausar' })
  assert.deepEqual(run(paused, 5000), paused)
  assert.equal(reduceDoor(paused, { type: 'reanudar' }).phase, 'puerta')
})

test('the night ends on time with objectives, or at once on vibe 0', () => {
  let s = open(3)
  for (let i = 0; i < 40 && s.phase === 'puerta'; i++) {
    if (s.current) s = reduceDoor(s, { type: 'decidir', choice: s.current.person.prohibition ? 'fuera' : 'pasa' })
    s = run(s, 2500)
  }
  s = run(s, cfg.durationMs)
  assert.ok(s.phase === 'cierre' || s.phase === 'game-over')
  assert.ok(s.end)
  let z = withCurrent(open(), seedPerson('El tercer acto'))
  z = { ...z, metrics: { ...z.metrics, vibe: 5 } }
  z = reduceDoor(z, { type: 'decidir', choice: 'pasa' })
  assert.equal(z.phase, 'game-over'); assert.equal(z.end, 'vibe-cero')
})
