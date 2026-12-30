import assert from 'node:assert/strict'
import { mock, test } from 'node:test'
import { directo } from '../src/arcade/directo.ts'
// @ts-expect-error the server is plain JavaScript
import { Portero, Sala } from '../cloudflare/salas/worker.js'

const { salas: SALAS, peticiones: PETICIONES } = Portero.topes

const settle = async () => { for (let i = 0; i < 20; i++) await Promise.resolve() }
type Fake = { readyState: number; name: string; onopen: unknown; onmessage: unknown; onclose: unknown; send(d: string): void; close(): void }
/** Both servers in memory. `reach` says what a phone finds when it calls Cloudflare. */
function world() {
  const sockets = new Set<Fake>(), channels = new Set<{ name: string; on: (m: unknown) => void }>(), sent: string[] = [], turns: string[] = []
  const phone = (reach: () => 'in' | 'full' | 'down', alive = async () => true) => {
    const socket = (url: string) => {
      const call = (f: unknown, e: object) => { if (typeof f === 'function') f(e) }
      const s: Fake = { readyState: 0, name: url.split('/sala/')[1]!, onopen: null, onmessage: null, onclose: null,
        send: d => { if (d === 'p') { queueMicrotask(() => { if (s.readyState === 1) call(s.onmessage, { data: 'p' }) }); return } sent.push(d); for (const o of sockets) if (o !== s && o.name === s.name) queueMicrotask(() => call(o.onmessage, { data: d })) },
        close: () => { s.readyState = 3; sockets.delete(s) } }
      const how = reach()
      queueMicrotask(() => {
        if (how === 'down') { s.readyState = 3; call(s.onclose, { code: 1006 }); return }
        if (how === 'full') { s.readyState = 3; call(s.onclose, { code: 4001 }); return }
        s.readyState = 1; sockets.add(s); call(s.onopen, {})
      })
      return s
    }
    const client = {
      channel: (name: string) => {
        const me = { name, on: (_: unknown) => {} }
        const c = { me, on: (_t: string, _f: unknown, cb: (m: { payload: unknown }) => void) => { me.on = p => cb({ payload: p }); return c }, subscribe: (cb: (s: string) => void) => { channels.add(me); queueMicrotask(() => cb('SUBSCRIBED')); return c },
          send: (m: { payload: unknown }) => { for (const o of channels) if (o !== me && o.name === name) queueMicrotask(() => o.on(m.payload)); return Promise.resolve('ok') } }
        return c
      },
      removeChannel: (c: { me: { name: string; on: () => void } }) => { channels.delete(c.me); return Promise.resolve('ok') },
      rpc: (n: string) => { turns.push(n); const p = Promise.resolve({ data: { state: 'wait', place: 1 }, error: null }); return Object.assign(p, { abortSignal: () => p }) },
    }
    return directo(client as never, 'wss://x', socket as never, alive)
  }
  const join = (d: ReturnType<typeof directo>, name: string) => { const got: unknown[] = [], ready: boolean[] = []; return { got, ready, room: d.open(name, m => got.push(m), r => ready.push(r)) } }
  return { phone, join, sent, turns, channels, sockets }
}

test('two phones talk through Cloudflare and start without queue', async () => {
  const w = world(), a = w.phone(() => 'in'), b = w.phone(() => 'in'), x = w.join(a, 'clash-ABCDE'), y = w.join(b, 'clash-ABCDE'); await settle()
  assert.deepEqual([x.ready, y.ready], [[true], [true]])
  x.room.manda({ a: 1 }); await settle(); assert.deepEqual(y.got, [{ a: 1 }]); assert.deepEqual(x.got, []); assert.equal(w.sent.length, 1)
  const turns: string[] = []; a.ask('tekno-ko', 2, t => turns.push(t.state)); await settle(); assert.deepEqual(turns, ['in']); assert.deepEqual(w.turns, [])
  x.room.cierra(); y.room.cierra(); await settle(); assert.equal(w.channels.size, 0); assert.equal(w.sockets.size, 0)
})

test('with Cloudflare full for today everybody goes to Supabase and its queue', async () => {
  const w = world(), a = w.phone(() => 'full'), b = w.phone(() => 'full'), x = w.join(a, 'merendola-ABCDE'), y = w.join(b, 'merendola-ABCDE'); await settle()
  assert.deepEqual([x.ready, y.ready], [[true], [true]]); x.room.manda(1); await settle(); assert.deepEqual(y.got, [1])
  const turns: string[] = [], leave = a.ask('merendola', 2, t => turns.push(t.state)); await settle(); assert.deepEqual(turns, ['wait']); leave()
  // The match channel goes where its room is.
  const m = w.join(a, 'merendola-ABCDE-1-0'); await settle(); assert.deepEqual(m.ready, [true]); assert.equal(w.sockets.size, 0)
  for (const r of [x, y, m]) r.room.cierra()
})

test('if only one phone cannot reach Cloudflare, the whole room moves and nobody stays alone', async t => {
  mock.timers.enable({ apis: ['setTimeout', 'setInterval'] }); t.after(() => mock.timers.reset())
  const w = world(), good = w.phone(() => 'in'), other = w.phone(() => 'in'), blocked = w.phone(() => 'down')
  const x = w.join(good, 'clash-ABCDE'), z = w.join(other, 'clash-ABCDE'), y = w.join(blocked, 'clash-ABCDE'); await settle(); mock.timers.tick(400); await settle()
  assert.deepEqual(y.ready, [true]); y.room.manda('hola'); await settle()
  assert.deepEqual(x.got, ['hola']); assert.deepEqual(x.ready, [true, false, true]); assert.equal(w.sockets.size, 0)
  x.room.manda('qué tal'); await settle(); assert.deepEqual(y.got, ['qué tal']); assert.deepEqual(z.got, ['hola', 'qué tal'])
  for (const r of [x, y, z]) r.room.cierra()
})

test('a cut in the middle of a match comes back to the same place', async t => {
  mock.timers.enable({ apis: ['setTimeout', 'setInterval'] }); t.after(() => mock.timers.reset())
  const w = world(); let reach: 'in' | 'down' = 'in'
  const x = w.join(w.phone(() => reach, async () => false), 'clash-ABCDE'); await settle()
  reach = 'down'; for (const s of [...w.sockets]) { s.readyState = 3; w.sockets.delete(s); (s.onclose as (e: object) => void)({ code: 1006 }) }
  for (let i = 0; i < 4; i++) { mock.timers.tick(5000); await settle() }
  assert.deepEqual(x.ready, [true, false]); reach = 'in'; mock.timers.tick(5000); await settle(); assert.deepEqual(x.ready, [true, false, true]); x.room.cierra()
})

test('if Cloudflare goes down in the middle of a match, the room and its match go on through Supabase', async t => {
  mock.timers.enable({ apis: ['setTimeout', 'setInterval'] }); t.after(() => mock.timers.reset())
  const w = world(); let reach: 'in' | 'down' = 'in'; const a = w.phone(() => 'in'), b = w.phone(() => reach)
  const x = w.join(a, 'clash-ABCDE'), y = w.join(b, 'clash-ABCDE'), mx = w.join(a, 'clash-ABCDE-1-0'), my = w.join(b, 'clash-ABCDE-1-0'); await settle()
  // Only the second phone loses it: it takes the other one along, room and match.
  reach = 'down'; for (const s of [...w.sockets].filter((_, i) => i % 2)) { s.readyState = 3; w.sockets.delete(s); (s.onclose as (e: object) => void)({ code: 1006 }) }
  for (let i = 0; i < 8; i++) { mock.timers.tick(1000); await settle() }
  y.room.manda('sigo'); await settle(); assert.deepEqual(x.got, ['sigo'])
  my.room.manda('tiro'); await settle(); mx.room.manda('gol'); await settle()
  assert.deepEqual(mx.got, ['tiro']); assert.deepEqual(my.got, ['gol']); assert.equal(w.sockets.size, 0)
  for (const r of [x, y, mx, my]) r.room.cierra()
})

test('a connection that dies without a word is noticed before the room gives up', async t => {
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] }); t.after(() => mock.timers.reset())
  const w = world(), x = w.join(w.phone(() => 'in'), 'clash-ABCDE'); await settle()
  for (let i = 0; i < 20; i++) { mock.timers.tick(1000); await settle() }
  assert.deepEqual(x.ready, [true]); for (const s of w.sockets) s.send = () => {}
  for (let i = 0; i < 11; i++) { mock.timers.tick(1000); await settle() }
  assert.deepEqual(x.ready, [true, false, true]); x.room.cierra()
})

test('the doorman opens rooms until there are too many or the day is nearly spent, and never closes one', async () => {
  const saved = new Map<string, unknown>(), storage = { get: async (k: string) => saved.get(k), put: async (k: string, v: unknown) => { saved.set(k, structuredClone(v)) } }
  const door = new Portero({ storage }), ask = async (path: string, d = door) => (await d.fetch(new Request(`https://p${path}`))).json() as Promise<{ si: boolean; peticiones: number }>
  for (let i = 0; i < SALAS; i++) assert.equal((await ask(`/abre?sala=clash-${i}`)).si, true)
  assert.equal((await ask('/abre?sala=clash-otra')).si, false); assert.equal((await ask('/abre?sala=clash-3')).si, true)
  await ask('/gasta?sala=clash-3&m=40&s=10&fin=1'); assert.equal((await ask('/abre?sala=clash-otra')).si, true)
  await ask(`/gasta?sala=clash-0&m=${PETICIONES * 20}&s=60&fin=0`); await ask('/gasta?sala=clash-1&m=0&s=0&fin=1')
  assert.equal((await ask('/abre?sala=clash-nueva')).si, false); assert.equal((await ask('/abre?sala=clash-0')).si, true)
  // It remembers the day's use after a rest.
  assert.ok((await ask('/estado', new Portero({ storage }))).peticiones >= PETICIONES)
  assert.equal(Portero.base('merendola-ABCDE-1-0'), 'merendola-ABCDE'); assert.equal(Portero.base('cano-a-b-c'), 'cano-a-b-c')
})

test('the hotel never takes more than half of the free plan', async () => {
  const door = new Portero({ storage: { get: async () => undefined, put: async () => {} } }), ask = async (path: string) => (await (await door.fetch(new Request(`https://p${path}`))).json() as { si: boolean }).si
  for (let i = 0; i < SALAS / 2; i++) assert.equal(await ask(`/abre?sala=hotel-${i}`), true)
  assert.equal(await ask('/abre?sala=hotel-otra'), false); assert.equal(await ask('/abre?sala=clash-uno'), true)
  await ask('/gasta?sala=hotel-1&m=0&s=0&fin=1'); await ask(`/gasta?sala=hotel-2&m=${PETICIONES * 10}&s=60&fin=0`)
  assert.equal(await ask('/abre?sala=hotel-tarde'), false); assert.equal(await ask('/abre?sala=clash-dos'), true)
})

test('una sala que se duerme entre mensajes no pierde la cuenta de lo gastado', async () => {
  Object.assign(globalThis, { WebSocketRequestResponsePair: class {} })
  const box = new Map<string, unknown>(), pedido: string[] = []
  const ws = { readyState: 1, send() {}, close() {}, deserializeAttachment: () => 'hotel-abc' }
  const env = { PORTERO: { idFromName: () => 1, get: () => ({ fetch: async (u: string) => { pedido.push(u); return Response.json({ si: true }) } }) } }
  const despierta = async () => { let p: Promise<unknown> = Promise.resolve(); const s = new Sala({ storage: { get: async (k: string) => box.get(k), put: async (k: string, v: unknown) => void box.set(k, v) }, getWebSockets: () => [ws], setWebSocketAutoResponse() {}, blockConcurrencyWhile: (f: () => Promise<unknown>) => { p = f() } } as any, env as any); await p; return s }
  const ahora = Date.now; let t = ahora(); Date.now = () => t
  try {
    let s = await despierta()
    for (let i = 0; i < 40; i++) { t += 100; await s.webSocketMessage(ws as any, 'x') }
    // a los 90 s de silencio despierta otra sala, sin memoria
    t += 90_000; s = await despierta(); await s.webSocketMessage(ws as any, 'x')
  } finally { Date.now = ahora }
  assert.equal(pedido.length, 1); const q = new URL(pedido[0]!).searchParams
  assert.equal(q.get('m'), '41'); assert.equal(q.get('fin'), '0'); assert.ok(Number(q.get('s')) >= 4 && Number(q.get('s')) <= 20)
})
