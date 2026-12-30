import assert from 'node:assert/strict'
import { test } from 'node:test'
import { FIGHTER_IDS } from '../src/arcade/clash/fighters.ts'
import { clashSignature, createClash, type ClashEvent, type ClashInput, type PlayerId } from '../src/arcade/clash/engine.ts'
import { MAX_AHEAD, Rollback, isPacket, packInput, unpackInput } from '../src/arcade/clash/rollback.ts'
import { AWAY, ClashRoom, GONE, cleanCode, type RoomView } from '../src/arcade/clash/room.ts'

function random(seed: number) { return () => { seed = Math.imul(seed ^ seed >>> 15, seed | 1); seed ^= seed + Math.imul(seed ^ seed >>> 7, seed | 61); return ((seed ^ seed >>> 14) >>> 0) / 4294967296 } }
/** Somebody mashing: holds a direction for a while and taps buttons. */
function masher(seed: number) {
  const r = random(seed); let held: ClashInput = { x: 0, y: 0, a: false, b: false, c: false }, left = 0
  return (): ClashInput => { if (--left < 0) { left = 3 + Math.floor(r() * 14); held = { x: (Math.floor(r() * 3) - 1) as -1 | 0 | 1, y: r() < .75 ? 0 : r() < .5 ? 1 : -1, a: r() < .35, b: r() < .15, c: r() < .1 } } return held }
}
type Net = { delay: number; jitter: number; loss: number; late?: number }
function duel(seed: number, net: Net, frames = 16000) {
  const r = random(seed + 99), wire: { at: number; to: PlayerId; p: unknown }[] = [], shown: ClashEvent[][] = [[], []]
  let time = 0, sent = 0
  const fighters = { p1: FIGHTER_IDS[seed % 12]!, p2: FIGHTER_IDS[(seed * 5 + 1) % 12]! }
  const phones = ([0, 1] as PlayerId[]).map(me => new Rollback(createClash(fighters), me, p => { sent++; assert.ok(isPacket(p)); if (r() >= net.loss) wire.push({ at: time + net.delay + r() * net.jitter, to: me === 0 ? 1 : 0, p: JSON.parse(JSON.stringify(p)) }) }))
  const hands = [masher(seed), masher(seed + 7)]
  let waited = 0
  for (; time < frames && !shown.every(s => s.some(e => e.type === 'over')); time++) {
    for (let i = wire.length - 1; i >= 0; i--) if (wire[i]!.at <= time) { const [m] = wire.splice(i, 1); phones[m!.to]!.receive(m!.p as never) }
    phones.forEach((ph, i) => { if (i === 1 && time < (net.late ?? 0)) return; shown[i]!.push(...ph.step(hands[i]!())); if (ph.waiting) waited++ })
  }
  return { phones, shown, sent, time, waited }
}

test('buttons survive the trip', () => {
  for (let v = 0; v < 128; v++) if ((v & 3) < 3 && (v >> 2 & 3) < 3) assert.equal(packInput(unpackInput(v)), v)
  assert.ok(!isPacket({ t: 'i', s: 0, d: [999, 1], a: 0, n: 0, l: 0 })); assert.ok(!isPacket({ t: 'i', s: 0, d: [1, 1e9], a: 0, n: 0, l: 0 })); assert.ok(!isPacket(null))
})

for (const [name, net] of Object.entries({ 'good wifi': { delay: 2, jitter: 1, loss: 0 }, 'mobile data': { delay: 5, jitter: 4, loss: .03 }, 'a bad night': { delay: 8, jitter: 8, loss: .15 }, 'one phone loads 3 s later': { delay: 4, jitter: 2, loss: .01, late: 180 } } as Record<string, Net>)) test(`both phones see the same fight: ${name}`, () => {
  for (let seed = 1; seed <= 4; seed++) {
    const { phones, shown, sent, time, waited } = duel(seed, net)
    assert.ok(phones.every(p => !p.broken), 'fingerprints agree')
    assert.equal(clashSignature(phones[0]!.state), clashSignature(phones[1]!.state)); assert.equal(phones[0]!.state.phase, 'over')
    // What decides the fight is shown once, in order and the same on both.
    const firm = (e: ClashEvent[]) => e.filter(x => ['round', 'ko', 'timeup', 'over'].includes(x.type)).map(x => `${x.type}${x.value ?? ''}${x.player}`)
    assert.deepEqual(firm(shown[0]!), firm(shown[1]!)); assert.equal(firm(shown[0]!).filter(x => x.startsWith('over')).length, 1)
    // Every message is billed on its way out and on its way in.
    assert.ok(sent * 2 / (time / 60) < 60, `${(sent * 2 / (time / 60)).toFixed(0)} messages a second`)
    if (name === 'good wifi' || name === 'mobile data') assert.ok(waited / time < .02, `waited ${waited} of ${time}`)
    assert.ok(phones.every(p => p.n - p.known <= MAX_AHEAD + 1))
  }
})

test('a phone left alone waits instead of inventing the fight, and a different fight is noticed', () => {
  const alone = new Rollback(createClash({ p1: 'chicharro', p2: 'roncero' }), 0, () => {}), hand = masher(3)
  for (let i = 0; i < 300; i++) alone.step(hand())
  assert.ok(alone.waiting); assert.ok(alone.n <= MAX_AHEAD + 4)
  const { phones } = duel(2, { delay: 2, jitter: 0, loss: 0 }, 300)
  const [a, b] = phones as [Rollback, Rollback], still = { x: 0, y: 0, a: false, b: false, c: false } as const
  ;(a as unknown as { send: unknown }).send = (p: never) => b.receive(p); (b as unknown as { send: unknown }).send = (p: never) => a.receive(p)
  for (let i = 0; i < 60; i++) { a.step(still); b.step(still) }
  assert.ok(!a.broken && !b.broken); a.state.fighters[0].hp -= 1
  for (let i = 0; i < 200; i++) { a.step(still); b.step(still) }
  assert.ok(a.broken && b.broken)
})

/** A room server in memory. */
function hub() {
  const rooms = new Map<string, Set<{ get: (m: unknown) => void }>>()
  return (name: string, onMessage: (m: unknown) => void, onReady: (r: boolean) => void) => {
    const seat = { get: onMessage }, all = rooms.get(name) ?? new Set(); rooms.set(name, all); all.add(seat); queueMicrotask(() => onReady(true))
    return { manda: (m: unknown) => { const copy = JSON.parse(JSON.stringify(m)); for (const s of [...all]) if (s !== seat) s.get(copy) }, cierra: () => { all.delete(seat) } }
  }
}
const settle = () => new Promise(done => setTimeout(done, 5))
async function pair(t: { after: (f: () => void) => void }) {
  const open = hub(), clock = { t: 1000 }, seen: RoomView[] = []
  const host = new ClashRoom(open, 'ABCDE', true, 'chicharro', 'puerta', v => { seen[0] = v }, () => clock.t); await settle()
  const guest = new ClashRoom(open, 'ABCDE', false, 'roncero', 'pista', v => { seen[1] = v }, () => clock.t); await settle()
  t.after(() => { host.close(); guest.close() })
  return { open, clock, host, guest, seen }
}

test('two people meet by code, choose, start together and play again', async t => {
  const { host, guest } = await pair(t)
  assert.deepEqual([host.view.status, guest.view.status], ['room', 'room']); assert.deepEqual(guest.view.fighters, ['chicharro', 'roncero']); assert.equal(guest.view.stage, 'puerta')
  guest.choose(FIGHTER_IDS[4]!); assert.equal(host.view.fighters[1], FIGHTER_IDS[4])
  host.ready(); assert.deepEqual(guest.view.ready, [true, false]); assert.equal(host.view.status, 'room')
  guest.ready(); assert.deepEqual([host.view.status, guest.view.status, host.view.match, guest.view.match], ['fight', 'fight', 1, 1])
  const hands = [masher(5), masher(6)]
  for (let i = 0; i < 9000 && (host.view.status !== 'over' || guest.view.status !== 'over'); i++) { host.step(hands[0]!()); guest.step(hands[1]!()) }
  assert.deepEqual([host.view.status, guest.view.status], ['over', 'over']); assert.deepEqual(host.view.wins, guest.view.wins); assert.equal(host.view.wins[0] + host.view.wins[1], host.net!.state.winner === 'draw' ? 0 : 1)
  guest.ready(); host.ready(); assert.deepEqual([host.view.status, guest.view.status, guest.view.match], ['fight', 'fight', 2])
})

test('a third person is told the room is full and does not disturb', async t => {
  const { open, host } = await pair(t)
  const third = new ClashRoom(open, 'ABCDE', false, 'roncero', 'pista', () => {}); t.after(() => third.close()); await settle(); host.beat()
  assert.equal(third.view.status, 'full'); assert.equal(host.view.status, 'room')
})

test('somebody with an old version opening the link does not stop a fight in progress', async t => {
  const { open, host, guest } = await pair(t); host.ready(); guest.ready(); assert.equal(host.view.status, 'fight')
  let hello: unknown; const ear = open('clash-ABCDE', m => { if ((m as { t?: string }).t === 'h') hello = m }, () => {}); guest.beat(); assert.ok(hello)
  ear.manda({ ...(hello as object), id: 'LATECOMER1', v: 1, to: '' })
  assert.deepEqual([host.view.status, guest.view.status], ['fight', 'fight']); ear.cierra()
})

test('leaving, silence and a wrong code say so', async t => {
  const a = await pair(t); a.host.ready(); a.guest.ready(); a.clock.t += GONE + 1; a.host.beat(); assert.equal(a.host.view.status, 'fight', 'the other phone may still be loading'); a.clock.t += 30000; a.host.beat(); assert.deepEqual([a.host.view.status, a.guest.view.status], ['left', 'left'])
  const b = await pair(t); b.guest.close(); assert.equal(b.host.view.status, 'waiting')
  const c = await pair(t); c.host.ready(); c.guest.ready(); c.host.close(); assert.equal(c.guest.view.status, 'left')
  const clock = { t: 0 }, lost = new ClashRoom(hub(), 'ZZZZZ', false, 'roncero', 'pista', () => {}, () => clock.t); t.after(() => lost.close()); await settle(); clock.t = 7000; lost.beat(); assert.equal(lost.view.status, 'missing')
  assert.equal(cleanCode(' ab-c0d e'), 'ABCDE')
})

test('whoever comes by invitation waits while the friend is away sending it', async t => {
  const clock = { t: 0 }, open = hub(), guest = new ClashRoom(open, 'ABCDE', false, 'roncero', 'pista', () => {}, () => clock.t, AWAY); t.after(() => guest.close())
  await settle(); clock.t = 60000; guest.beat(); assert.equal(guest.view.status, 'waiting')
  const host = new ClashRoom(open, 'ABCDE', true, 'roncero', 'pista', () => {}, () => clock.t); t.after(() => host.close())
  await settle(); guest.beat(); host.beat(); assert.equal(guest.view.status, 'room')
  // The host's phone goes quiet again before the fight: the guest stays, for three minutes at most.
  clock.t += 60000; guest.beat(); assert.equal(guest.view.status, 'room'); clock.t += AWAY; guest.beat(); assert.equal(guest.view.status, 'left')
})
