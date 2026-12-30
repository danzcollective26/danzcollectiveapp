import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

/* Several phones in one process: each has its own engine, clock and network code, joined by a pretend channel that can be cut. */
const FAST = 100
const source = ['motor.js', 'red.js', 'sala.js'].map(name => readFileSync(new URL(`../public/arcade/letra-pequena/${name}`, import.meta.url), 'utf8'))
type Wire = { phone: Phone; name: string; on: (m: unknown) => void; ready: (r: boolean) => void; up: boolean }
type Phone = { id: string; mute: boolean; net: any; engine: any; room: any; end: Promise<string>; asked?: () => void }
const wait = (ms: number) => new Promise(r => setTimeout(r, ms / FAST))

function phones(count: number) {
  const wires: Wire[] = []
  const make = (id: string): Phone => {
    const start = Date.now()
    class Clock extends Date { static now() { return Math.floor(start + (Date.now() - start) * FAST) } }
    const world: any = { console, crypto, TextEncoder, structuredClone, queueMicrotask, Date: Clock, clearTimeout, clearInterval, setTimeout: (f: () => void, ms = 0, ...a: []) => setTimeout(f, ms / FAST, ...a), setInterval: (f: () => void, ms: number) => setInterval(f, Math.max(1, ms / FAST)) }
    world.globalThis = world; vm.createContext(world); source.forEach(code => vm.runInContext(code, world))
    return { id, mute: false, net: world.Red, engine: world.Motor, room: world.Sala, end: Promise.resolve('') }
  }
  const open = (phone: Phone) => (name: string, on: Wire['on'], ready: Wire['ready']) => {
    const wire: Wire = { phone, name, on, ready, up: false }; wires.push(wire); setTimeout(() => { wire.up = true; ready(true) }, 1)
    return {
      manda(m: unknown) { const text = JSON.stringify(m); if (!phone.mute) for (const o of wires) if (o !== wire && o.name === name && o.up) setTimeout(() => { if (!o.phone.mute && o.up) o.on(JSON.parse(text)) }, 60 / FAST) },
      cierra() { wire.up = false; wires.splice(wires.indexOf(wire), 1) },
    }
  }
  const list = [...'abcd'].slice(0, count).map(make)
  const cut = (phone: Phone, ms: number) => { phone.mute = true; setTimeout(() => { phone.mute = false; wires.filter(w => w.phone === phone).forEach(w => w.ready(true)) }, ms / FAST) }
  return { list, open, cut }
}

/** Plays the shared game with quick random answers until it ends, and starts again if the network code asks for it. */
function follow(p: Phone) {
  let run = 0
  p.end = new Promise(done => p.net.al(() => {}, (g: any) => {
    const mine = ++run, M = p.engine, net = p.net, me = net.R.yo, G = M.create(g.P.map((q: any) => ({ ch: q.c, nick: q.n })), g.s >>> 0, false, g.R), think = () => wait(500 + Math.random() * 2000)
    const answer: Record<string, (d: any) => unknown> = { roll: d => d.solo || Math.random() < .6 ? { k: 'limpio' } : { k: 'truco', d: 7 }, claim: d => Math.max(G.S[d.i].t, 1 + Math.floor(Math.random() * 3)), chivato: d => d.L[0], fantasma: d => ({ k: 'susto', q: d.L[0] }) }
    const io = new Proxy({}, { get: (_t, k: string) => async (...a: any[]) => {
      if (mine !== run) return new Promise(() => {})
      const value = k === 'ask' ? await net.decide({ claim: a[1].o, doubt: a[1].p, dudaCarta: a[1].v }[a[0] as string] ?? a[1].p, a[0], a[1], async () => { if (a[0] === 'roll' && G.round > 1) p.asked?.(); await think(); return (answer[a[0]] ?? (() => Math.random() < .5))(a[1]) })
        : k === 'vigila' ? await net.vigila(a[3], async () => { await think(); return false }) : k === 'corrillo' ? await net.corrillo(a[0], async () => 0)
        : net.atrasado() ? undefined : await wait(k === 'step' ? 170 : 700)
      return mine === run ? value : new Promise(() => {})
    } })
    void me; void M.run(G, io).then(() => { net.acaba(); done(JSON.stringify([G.seed, G.round, G.P, G.S.map((s: any) => [s.o, s.f]), G.rec])) })
  }))
}
async function match(count: number, plan: (list: Phone[], cut: (p: Phone, ms: number) => void) => void) {
  const { list, open, cut } = phones(count)
  for (const [i, p] of list.entries()) { p.net.id = p.id; p.net.presta(p.room(open(p))); await p.net.entra('ABCD', { nick: p.id, ch: Object.keys(p.engine.CHARS)[i] }, i === 0); follow(p) }
  await wait(9000); list[0].net.empieza({ s: 77 + count, R: 6 }); plan(list, cut)
  const ends = await Promise.all(list.map(p => p.end)); list.forEach(p => p.net.sal()); return ends
}

const inHisTurn = (ms: number) => (list: Phone[], cut: (p: Phone, ms: number) => void) => { let once = false; list[1].asked = () => { if (!once) { once = true; cut(list[1], ms) } } }
for (const [count, ms] of [[2, 25_000], [4, 40_000], [2, 120_000], [4, 120_000]]) test(`${count} phones end with the same game after a ${ms / 1000} s cut nobody noticed`, { timeout: 60_000, concurrency: true }, async () => {
  const ends = await match(count, inHisTurn(ms))
  assert.ok(ends.every(e => e === ends[0]))
})

test('someone who arrives during a match waits for the next one and cannot start another', { timeout: 30_000 }, async () => {
  const { list, open } = phones(3), [a, b, late] = list
  for (const [i, p] of [a, b].entries()) { p.net.id = p.id; p.net.presta(p.room(open(p))); await p.net.entra('WXYZ', { nick: p.id, ch: Object.keys(p.engine.CHARS)[i] }, i === 0); p.net.al(() => {}, () => {}) }
  await wait(9000); a.net.empieza({ s: 1, R: 6 }); await wait(3000); const running = b.net.R.g.t
  late.net.id = 'late'; late.net.presta(late.room(open(late))); await late.net.entra('WXYZ', { nick: 'late', ch: 'mike' }, false); late.net.al(() => {}, () => {}); await wait(3000)
  assert.equal(late.net.enMarcha(), true); assert.equal(late.net.R, null)
  late.net.empieza({ s: 2, R: 6 }); await wait(3000)
  assert.equal(a.net.R.g.t, running); assert.equal(b.net.R.g.t, running)
  for (const p of list) p.net.sal()
})
