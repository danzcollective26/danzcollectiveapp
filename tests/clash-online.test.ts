import assert from 'node:assert/strict'
import { test } from 'node:test'
import { FIGHTER_IDS } from '../src/arcade/clash/fighters.ts'
import { clashSignature, createClash, type ClashEvent, type ClashInput, type PlayerId } from '../src/arcade/clash/engine.ts'
import { MAX_AHEAD, Rollback, isPacket, packInput, unpackInput } from '../src/arcade/clash/rollback.ts'
import { AWAY, ClashRoom, GONE, KEPT, RETURN, cleanCode, savedSeat, type RoomView } from '../src/arcade/clash/room.ts'
import { Cap } from '../src/arcade/clash/cap.ts'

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
  const a = await pair(t); a.host.ready(); a.guest.ready(); a.clock.t += GONE + 1; a.host.beat(); assert.equal(a.host.view.status, 'fight', 'the other phone may still be loading'); a.clock.t += 30000; a.host.beat(); assert.equal(a.host.view.status, 'fight', 'a cut can still come back'); a.clock.t += RETURN; a.host.beat(); assert.deepEqual([a.host.view.status, a.guest.view.status], ['left', 'left'])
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

test('a phone whose page goes away in a fight comes back to the very same fight', async t => {
  const store = new Map<string, string>(), before = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) } })
  t.after(() => { if (before) Object.defineProperty(globalThis, 'localStorage', before); else delete (globalThis as { localStorage?: unknown }).localStorage })
  for (const who of ['host', 'guest'] as const) for (const at of [1, 40, 700, 2600]) {
    const { open, clock, host, guest } = await pair(t); host.ready(); guest.ready()
    const hands = [masher(at + 11), masher(at + 12)], stays = who === 'host' ? guest : host, goes = who === 'host' ? host : guest
    for (let i = 0; i < at; i++) { host.step(hands[0]!()); guest.step(hands[1]!()) }
    assert.equal(host.view.status, 'fight', `the fight is still on at ${at}`)
    goes.beat(); const seat = savedSeat(clock.t)!; assert.equal(seat.host, who === 'host'); assert.equal(savedSeat(clock.t + RETURN + 1), null)
    // The page dies without a goodbye; the other phone runs on for a moment and then waits.
    const dead = goes as unknown as { closed: boolean; timer: ReturnType<typeof setInterval>; live: { cierra: () => void } }; dead.closed = true; clearInterval(dead.timer); dead.live.cierra()
    for (let i = 0; i < 200; i++) stays.step(hands[who === 'host' ? 1 : 0]!())
    clock.t += 20000; stays.beat(); assert.deepEqual([stays.view.status, stays.view.quiet, stays.net!.waiting], ['fight', true, true])
    const back = new ClashRoom(open, seat.code, seat.host, 'monolito', 'pista', () => {}, () => clock.t, undefined, null, seat); t.after(() => back.close()); await settle()
    assert.deepEqual([back.view.status, back.view.match, back.view.fighters], ['fight', stays.view.match, stays.view.fighters])
    const [p1, p2] = who === 'host' ? [back, stays] : [stays, back]
    for (let i = 0; i < 12000 && (p1.view.status === 'fight' || p2.view.status === 'fight'); i++) { p1.step(hands[0]!()); p2.step(hands[1]!()) }
    assert.deepEqual([p1.view.status, p2.view.status], ['over', 'over'], `${who} at ${at}`); assert.equal(clashSignature(p1.net!.state), clashSignature(p2.net!.state)); assert.deepEqual(p1.view.wins, p2.view.wins)
    p1.ready(); p2.ready(); assert.deepEqual([p1.view.status, p2.view.status], ['fight', 'fight'], 'and they can play again')
    p1.close(); assert.equal(savedSeat(clock.t), null, 'leaving on purpose leaves no way back')
  }
})

test('coming back when nobody is there any more ends by itself', async t => {
  const { open, clock, host, guest } = await pair(t); host.ready(); guest.ready()
  const seat = { code: 'ABCDE', host: true, id: (host as unknown as { id: string }).id, rival: (guest as unknown as { id: string }).id, match: 1, fighters: host.view.fighters, stage: host.view.stage, wins: host.view.wins, at: clock.t }
  host.close(); assert.equal(guest.view.status, 'left')
  const back = new ClashRoom(open, seat.code, true, 'monolito', 'pista', () => {}, () => clock.t, undefined, null, seat); t.after(() => back.close()); await settle()
  assert.equal(back.view.status, 'left')
  const alone = new ClashRoom(hub(), seat.code, true, 'monolito', 'pista', () => {}, () => clock.t, undefined, null, seat); t.after(() => alone.close()); await settle()
  assert.equal(alone.view.status, 'connecting'); clock.t += RETURN + 1; alone.beat(); assert.equal(alone.view.status, 'left')
})

test('a fast screen paints sixty times a second and the rest paint every time', () => {
  for (const [hz, want] of [[60, 60], [90, 90], [100, 100], [120, 60], [144, 72], [240, 60]] as const) {
    const cap = new Cap(); let painted = 0
    for (let i = 1; i <= hz * 3; i++) if (!cap.skip(i * 1000 / hz) && i > hz * 2) painted++
    assert.ok(Math.abs(painted - want) <= 2, `${hz} Hz paints ${painted}`)
  }
})

test('two people open the same link at once: one plays, the other is told and gets in when there is room', async t => {
  const open = hub(), clock = { t: 0 }, room = (host: boolean) => { const r = new ClashRoom(open, 'ABCDE', host, 'roncero', 'pista', () => {}, () => clock.t, AWAY); t.after(() => r.close()); return r }
  const b = room(false), c = room(false); await settle(); const a = room(true); await settle()
  for (let i = 0; i < 4; i++) for (const r of [a, b, c]) r.beat()
  assert.deepEqual([b.view.status, c.view.status].sort(), ['full', 'room']); assert.equal(a.view.status, 'room')
  const [inside, outside] = b.view.status === 'room' ? [b, c] : [c, b]
  a.ready(); inside.ready(); outside.ready(); assert.deepEqual([a.view.status, inside.view.status, outside.view.status], ['fight', 'fight', 'full'])
  inside.close(); assert.equal(a.view.status, 'left')
})

test('a guest who reloads before the fight gets in again', async t => {
  const { open, clock, host, guest } = await pair(t), dead = guest as unknown as { closed: boolean; timer: ReturnType<typeof setInterval>; live: { cierra: () => void } }
  dead.closed = true; clearInterval(dead.timer); dead.live.cierra()
  const again = new ClashRoom(open, 'ABCDE', false, 'roncero', 'pista', () => {}, () => clock.t, AWAY); t.after(() => again.close()); await settle()
  host.beat(); assert.equal(again.view.status, 'full'); clock.t += GONE + 1; host.beat(); host.beat(); again.beat(); host.beat()
  assert.deepEqual([host.view.status, again.view.status], ['room', 'room'])
})

test('if both reload in the middle of a fight nobody has it any more, and they are told at once', async t => {
  const open = hub(), seat = (host: boolean) => ({ code: 'ABCDE', host, id: host ? 'AAAAAAAAAA' : 'BBBBBBBBBB', rival: host ? 'BBBBBBBBBB' : 'AAAAAAAAAA', match: 1, fighters: ['roncero', 'mesm'] as RoomView['fighters'], stage: 'pista' as const, wins: [0, 0] as [number, number], at: 0 })
  const [a, b] = [true, false].map(host => { const r = new ClashRoom(open, 'ABCDE', host, 'roncero', 'pista', () => {}, () => 0, undefined, null, seat(host)); t.after(() => r.close()); return r }) as [ClashRoom, ClashRoom]
  await settle(); a.beat(); b.beat(); assert.deepEqual([a.view.status, b.view.status], ['left', 'left'])
})

/** A store for the seat of each phone, so that a page can go away and come back. */
function store(t: { after: (f: () => void) => void }) {
  const kept = new Map<string, string>(), before = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, v), removeItem: (k: string) => kept.delete(k) } })
  t.after(() => { if (before) Object.defineProperty(globalThis, 'localStorage', before); else delete (globalThis as { localStorage?: unknown }).localStorage })
  return kept
}
/** The page dies without a goodbye. */
const die = (room: ClashRoom) => { const r = room as unknown as { closed: boolean; timer: ReturnType<typeof setInterval>; live: { cierra: () => void } }; r.closed = true; clearInterval(r.timer); r.live.cierra() }
const seatOf = (room: ClashRoom, now: number) => { (room as unknown as { keep: () => void }).keep(); return savedSeat(now)! }

test('whoever invites can reload while waiting and the link still works', async t => {
  store(t); const open = hub(), clock = { t: 1000 }, now = () => clock.t
  const host = new ClashRoom(open, 'ABCDE', true, 'chicharro', 'puerta', () => {}, now); await settle()
  const seat = seatOf(host, clock.t); assert.equal(seat.rest, true); die(host); clock.t += 5 * 60000; assert.ok(savedSeat(clock.t)); assert.equal(savedSeat(clock.t + KEPT), null)
  const back = new ClashRoom(open, seat.code, seat.host, 'chicharro', 'pista', () => {}, now, undefined, null, seat); t.after(() => back.close()); await settle()
  assert.deepEqual([back.view.status, back.view.stage], ['waiting', 'puerta'])
  const guest = new ClashRoom(open, 'ABCDE', false, 'roncero', 'pista', () => {}, now, AWAY); t.after(() => guest.close()); await settle()
  assert.deepEqual([back.view.status, guest.view.status], ['room', 'room'])
})

test('after a fight either of them can go away to share it, or reload, and play again with the same score', async t => {
  store(t)
  for (const who of [0, 1]) {
    const { open, clock, host, guest } = await pair(t), hands = [masher(5), masher(6)]; host.ready(); guest.ready()
    for (let i = 0; i < 9000 && (host.view.status !== 'over' || guest.view.status !== 'over'); i++) { host.step(hands[0]!()); guest.step(hands[1]!()) }
    clock.t += 60000; host.beat(); guest.beat(); assert.deepEqual([host.view.status, guest.view.status], ['over', 'over'], 'a minute in another app is not a goodbye')
    const goes = who ? guest : host, stays = who ? host : guest, seat = seatOf(goes, clock.t), wins = [...stays.view.wins]; die(goes); clock.t += 100000; stays.beat(); assert.equal(stays.view.quiet, true)
    const back = new ClashRoom(open, seat.code, seat.host, 'monolito', 'pista', () => {}, () => clock.t, undefined, null, seat); t.after(() => back.close()); await settle(); stays.beat(); back.beat()
    assert.equal(back.view.status, 'room'); assert.deepEqual(back.view.wins, wins); assert.equal(stays.view.quiet, false)
    back.ready(); stays.ready(); assert.deepEqual([back.view.status, stays.view.status, back.view.match, stays.view.match], ['fight', 'fight', 2, 2])
    back.close(); stays.close()
  }
})

test('two versions of the game: both are told, and once updated the room is still there', async t => {
  store(t); const { open, host, guest, clock } = await pair(t); host.close(); guest.close()
  const a = new ClashRoom(open, 'FGHJK', true, 'chicharro', 'pista', () => {}, () => clock.t); t.after(() => a.close()); await settle()
  let said: { v: number }[] = []; const ear = open('clash-FGHJK', m => { if ((m as { t?: string }).t === 'h') said.push(m as { v: number }) }, () => {})
  a.beat(); const hello = said.at(-1)!; said = []; ear.manda({ ...hello, id: 'OLDPHONE11', host: false, to: '', v: 1 })
  assert.equal(a.view.status, 'old'); assert.equal(said.length, 1, 'the other one hears which version this is')
  const seat = seatOf(a, clock.t); assert.equal(seat.code, 'FGHJK')
  ear.manda({ ...hello, id: 'OLDPHONE11', host: false, to: '' }); assert.equal(a.view.status, 'room', 'they came back updated')
})

test('leaving at the K.O., or with a round lost, does not save anybody from the defeat', async t => {
  const play = async (until: (s: { fighters: { rounds: number }[] }) => boolean) => { const p = await pair(t), hands = [masher(5), masher(6)]; p.host.ready(); p.guest.ready(); for (let i = 0; i < 9000 && !until(p.host.net!.state); i++) { p.host.step(hands[0]!()); p.guest.step(hands[1]!()) } for (let i = 0; i < 6; i++) { p.host.step(hands[0]!()); p.guest.step(hands[1]!()) } return p }
  const end = await play(s => s.fighters.some(f => f.rounds >= 2)), won = end.host.net!.sure.fighters.findIndex(f => f.rounds >= 2)
  assert.equal(end.host.view.status, 'fight', 'the K.O. is still being shown'); const loser = won ? end.host : end.guest, winner = won ? end.guest : end.host
  assert.equal(loser.verdict(loser.view.me), won); loser.close(); assert.deepEqual([winner.view.status, winner.view.walk, winner.view.wins[won as PlayerId]], ['left', won, 1])
  const half = await play(s => s.fighters.some(f => f.rounds > 0)); half.host.close(); assert.deepEqual([half.guest.view.walk, half.guest.view.wins], [1, [0, 1]])
  const early = await play(() => true); early.host.close(); assert.deepEqual([early.guest.view.walk, early.guest.view.why], [null, 'bye'])
  // A cut is nobody's fault.
  const cut = await play(s => s.fighters.some(f => f.rounds > 0)); die(cut.host); cut.clock.t += RETURN + LOADED; cut.guest.beat(); assert.deepEqual([cut.guest.view.status, cut.guest.view.walk, cut.guest.view.why], ['left', null, 'lost'])
  cut.guest.wait(); assert.equal(cut.guest.view.status, 'waiting')
})
const LOADED = 30001

test('the phone that loses the network says so, and the other one is not blamed', async t => {
  let ready: (r: boolean) => void = () => {}
  const room = new ClashRoom((_n, _m, r) => { ready = r; queueMicrotask(() => r(true)); return { manda() {}, cierra() {} } }, 'ABCDE', true, 'roncero', 'pista', () => {}, () => 0, undefined, null, { rest: true, code: 'ABCDE', host: true, id: 'AAAAAAAAAA', rival: 'BBBBBBBBBB', match: 1, fighters: ['roncero', 'mesm'], stage: 'pista', wins: [1, 0], at: 0 })
  t.after(() => room.close()); await settle(); assert.deepEqual([room.view.status, room.view.cut], ['room', false]); ready(false); assert.equal(room.view.cut, true); ready(true); assert.equal(room.view.cut, false)
})

test('a room with nobody else in it closes by itself after ten minutes', async t => {
  const clock = { t: 0 }, room = new ClashRoom(hub(), 'ABCDE', true, 'roncero', 'pista', () => {}, () => clock.t); t.after(() => room.close()); await settle()
  clock.t = KEPT - 1; room.beat(); assert.equal(room.view.status, 'waiting'); clock.t = KEPT + 1; room.beat(); assert.equal(room.view.status, 'idle')
})

test('a slow phone does not leave the fast one in fits and starts', () => {
  for (const [slow, most] of [[5, .06], [4, .12]] as const) {
    const wire: { at: number; to: number; p: unknown }[] = [], fighters = { p1: 'mesm', p2: 'roncero' } as const, hands = [masher(3), masher(4)]
    let time = 0, waited = 0
    const phones = ([0, 1] as PlayerId[]).map(me => new Rollback(createClash(fighters), me, p => { wire.push({ at: time + 3, to: me ? 0 : 1, p: JSON.parse(JSON.stringify(p)) }) }))
    for (; time < 5000; time++) {
      for (let i = wire.length - 1; i >= 0; i--) if (wire[i]!.at <= time) { const [m] = wire.splice(i, 1); phones[m!.to]!.receive(m!.p as never) }
      phones.forEach((ph, i) => { if (i === 1 && time % (slow + 1) === 0) return; ph.step(hands[i]!()); if (i === 0 && ph.waiting) waited++ })
    }
    assert.ok(waited / time < most, `${slow}: waited ${(waited / time * 100).toFixed(1)} %`)
  }
})
