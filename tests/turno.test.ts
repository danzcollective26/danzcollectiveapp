import assert from 'node:assert/strict'
import { mock, test } from 'node:test'
import { ClashRoom, type RoomView } from '../src/arcade/clash/room.ts'
import { createClash } from '../src/arcade/clash/engine.ts'
import { Rollback, type InputPacket } from '../src/arcade/clash/rollback.ts'
import type { OpenLiveRoom } from '../src/arcade/letra/liveRoom.ts'
import { liveTurns, parseTurn, PLAY_MS, turnCode, turnText, WAIT_MS, type AskTurn, type Turn } from '../src/arcade/turno.ts'

const settle = async () => { for (let i = 0; i < 12; i++) await Promise.resolve() }
const server = (answers: unknown[]) => {
  const calls: string[] = []
  const rpc = (name: string) => { calls.push(name); const data = name === 'danz_live_turn' ? answers.length > 1 ? answers.shift() : answers[0] : null, p = data instanceof Error ? Promise.reject(data) : Promise.resolve({ data, error: null }); return Object.assign(p, { abortSignal: () => p }) }
  return { calls, client: { rpc } as unknown as Parameters<typeof liveTurns>[0] }
}

test('it waits in the queue, tells the place, and keeps the seat alive once in', async t => {
  mock.timers.enable({ apis: ['setTimeout'] }); t.after(() => mock.timers.reset())
  const { calls, client } = server([{ state: 'wait', place: 2 }, new Error('no network'), { state: 'in' }, { state: 'wait', place: 5 }]), seen: Turn[] = []
  const leave = liveTurns(client)('tekno-ko', 2, x => seen.push(x))
  await settle(); mock.timers.tick(WAIT_MS); await settle(); mock.timers.tick(WAIT_MS); await settle()
  assert.deepEqual(seen, [{ state: 'wait', place: 2 }, { state: 'off' }, { state: 'in' }])
  // A strange answer in the middle of a match does not stop it.
  mock.timers.tick(PLAY_MS); await settle(); assert.equal(seen.length, 3); assert.equal(calls.length, 4)
  leave(); leave(); await settle(); assert.equal(calls.filter(c => c === 'danz_live_leave').length, 1)
  mock.timers.tick(PLAY_MS * 3); await settle(); assert.equal(calls.length, 5)
})

test('answers are read with care and every wait has its words', () => {
  for (const odd of [null, 'in', {}, { state: 'wait' }, { state: 'wait', place: -3 }]) assert.deepEqual(parseTurn(odd), { state: 'off' })
  assert.equal(turnCode({ state: 'in' }), 0); assert.equal(turnText(0), '')
  assert.match(turnText(1), /Sois los siguientes/); assert.match(turnText(2), /1 partida delante/); assert.match(turnText(4), /3 partidas delante/); assert.match(turnText(-1), /mucha cola/); assert.match(turnText(-2), /comprobar/)
})

function hub(): OpenLiveRoom {
  const all: ((m: unknown) => void)[] = []
  return (_, on, ready) => { all.push(on); queueMicrotask(() => ready(true)); return { manda: m => { const c = JSON.parse(JSON.stringify(m)); for (const f of all) if (f !== on) queueMicrotask(() => f(c)) }, cierra: () => { all.splice(all.indexOf(on), 1) } } }
}
test('TEKNO K.O. starts only with a place, shows the queue to both and gives it back', async t => {
  let tell: (x: Turn) => void = () => {}, asked = 0, left = 0
  const ask: AskTurn = (_, __, on) => { asked++; tell = on; return () => { left++ } }
  const open = hub(), nothing = (_: RoomView) => {}
  const host = new ClashRoom(open, 'ABCDE', true, 'roncero', 'pista', nothing, undefined, undefined, ask), guest = new ClashRoom(open, 'ABCDE', false, 'roncero', 'pista', nothing)
  t.after(() => { host.close(); guest.close() }); await settle()
  host.ready(); await settle(); assert.equal(asked, 0, 'nobody queues until both are ready')
  guest.ready(); await settle(); assert.equal(asked, 1); assert.equal(host.view.status, 'room')
  tell({ state: 'wait', place: 1 }); await settle(); assert.deepEqual([host.view.queue, guest.view.queue], [1, 1])
  // One of them changes their mind: out of the queue.
  guest.ready(false); await settle(); assert.equal(left, 1); assert.deepEqual([host.view.queue, guest.view.queue], [0, 0])
  guest.ready(); await settle(); assert.equal(asked, 2); tell({ state: 'in' }); await settle()
  assert.deepEqual([host.view.status, guest.view.status], ['fight', 'fight']); assert.equal(left, 1)
  guest.close(); await settle(); assert.equal(host.view.status, 'left'); assert.equal(left, 2)
})

test('a tap while the fight waits for the rival is not lost', () => {
  const sent: InputPacket[] = [], net = new Rollback(createClash({ p1: 'roncero', p2: 'roncero' }), 0, p => sent.push(p)), idle = { x: 0, y: 0, a: false, b: false, c: false } as const
  while (!net.waiting) net.step(idle)
  net.step({ ...idle, a: true }); net.step(idle); const stopped = net.n
  net.receive({ t: 'i', s: 3, d: [5, 60], a: 2, n: stopped, l: 0 })
  while (net.n < stopped + 8) net.step(idle)
  for (let i = 0; i < 12; i++) net.step(idle)
  assert.ok(sent.some(p => p.d.some((v, i) => i % 2 === 0 && v & 16)))
})
