import assert from "node:assert/strict"
import { test } from "node:test"
import { HotelNet, type HotelDesk } from "../src/arcade/hotel/net.ts"
import { DEFAULT_LOOK, NADIE, type Wire } from "../src/arcade/hotel/wire.ts"

globalThis.window ??= globalThis as never
const asienta = async () => { for (let i = 0; i < 60; i++) await Promise.resolve() }
type Fake = { url: string; readyState: number; onopen: any; onmessage: any; onclose: any; send(d: string): void; close(): void }

/** Un Supabase y un Cloudflare de juguete, con las personas que hagan falta. */
function hotel() {
  const canales = new Set<any>(), enchufes = new Set<Fake>(), por = { supabase: 0, cloudflare: 0 }
  const sala = (topic: string) => [...canales].filter((c) => c.topic === topic)
  const sync = (topic: string) => queueMicrotask(() => sala(topic).forEach((c) => c.oye.filter((o: any) => o.t === "presence").forEach((o: any) => o.cb())))
  const persona = (id: string, at: number | null, llega = () => true) => {
    const client = {
      realtime: { setAuth: async () => {} },
      channel: (topic: string) => {
        const c: any = { topic, id, oye: [], meta: null }
        c.on = (t: string, f: any, cb: any) => { c.oye.push({ t, e: f.event, cb }); return c }
        c.subscribe = (cb?: (s: string) => void) => { canales.add(c); cb && queueMicrotask(() => cb("SUBSCRIBED")); return c }
        c.track = async (m: any) => { c.meta = at === null ? { ...m } : { ...m, at }; sync(topic) }
        c.presenceState = () => Object.fromEntries(sala(topic).filter((o) => o.meta).map((o) => [o.id, [o.meta]]))
        c.send = async (m: any) => { por.supabase++; for (const o of sala(topic)) if (o !== c) o.oye.filter((h: any) => h.e === m.event).forEach((h: any) => queueMicrotask(() => h.cb({ payload: m.payload }))) }
        return c
      },
      removeChannel: async (c: any) => { canales.delete(c); sync(c.topic) },
    }
    const socket = (url: string) => {
      const s: Fake = { url, readyState: 0, onopen: null, onmessage: null, onclose: null, close: () => { s.readyState = 3; enchufes.delete(s) },
        send: (d) => { if (d === "p") { queueMicrotask(() => s.onmessage?.({ data: "p" })); return } por.cloudflare++; for (const o of enchufes) if (o !== s && o.url === s.url) queueMicrotask(() => o.onmessage?.({ data: d })) } }
      queueMicrotask(() => { if (!llega()) { s.readyState = 3; s.onclose?.({ code: 1006 }); return } s.readyState = 1; enchufes.add(s); s.onopen?.() })
      return s
    }
    const oido: Wire[] = [], ve = { manda: null as string | null, gente: [] as string[] }, desk = { watch: null, censo: NADIE, go: async () => { desk.watch?.({ state: "in", room: 1 }) } } as any
    const net = new HotelNet(client as never, desk as HotelDesk, "club", { id, name: id, look: DEFAULT_LOOK }, { onStatus() {}, onMembers: (l, host) => { ve.manda = host; ve.gente = l.map((m) => m.id) }, onWire: (_, m) => oido.push(m), onSay() {} }, "wss://x", socket)
    net.connect()
    return { net, oido, ve }
  }
  return { persona, por, enchufes, voz: (e: string, payload: unknown) => [...canales].filter((c) => c.topic.endsWith(":voz")).forEach((c) => c.oye.filter((o: any) => o.e === e).forEach((o: any) => o.cb({ payload }))) }
}
const st = (drink: number): Wire => ({ t: "st", dance: true, b: 0, drink, busy: false })
const bebidas = (l: Wire[]) => l.flatMap((m) => (m.t === "st" ? [m.drink] : []))

test("la sala va por la línea rápida cuando están todos en ella, y a solas no se abre", async () => {
  const h = hotel(), ana = h.persona("a".repeat(12), 1); await asienta(); assert.equal(h.enchufes.size, 0)
  const beto = h.persona("b".repeat(12), 2); await asienta(); await asienta()
  assert.equal(h.enchufes.size, 2); const antes = h.por.supabase
  ana.net.send(st(1)); beto.net.send(st(2)); await asienta()
  assert.deepEqual(bebidas(beto.oido), [1]); assert.deepEqual(bebidas(ana.oido), [2]); assert.equal(h.por.supabase, antes); assert.equal(h.por.cloudflare, 2)
  // se va quien la llevaba: los demás siguen en la misma línea
  const caro = h.persona("c".repeat(12), 3); await asienta(); await asienta()
  // el saludo de quien llega, aún sin línea, va por Supabase
  const luego = h.por.supabase, url = [...h.enchufes][0]!.url; ana.net.close(); await asienta(); await asienta()
  assert.equal(h.enchufes.size, 2); assert.ok([...h.enchufes].every((s) => s.url === url))
  beto.net.send(st(3)); await asienta(); assert.deepEqual(bebidas(caro.oido).at(-1), 3); assert.equal(h.por.supabase, luego)
  beto.net.close(); caro.net.close(); await asienta(); assert.equal(h.enchufes.size, 0)
})

test("si uno no llega a Cloudflare, la sala entera se oye por Supabase sin repetir nada", async () => {
  const h = hotel(), ana = h.persona("a".repeat(12), 1), beto = h.persona("b".repeat(12), 2, () => false); await asienta(); await asienta()
  ana.net.send(st(1)); beto.net.send(st(2)); await asienta()
  assert.deepEqual(bebidas(beto.oido), [1]); assert.deepEqual(bebidas(ana.oido), [2]); assert.equal(h.por.cloudflare, 0)
  ana.net.close(); beto.net.close()
})

test("al echar a alguien, la sala cambia de clave", async () => {
  const h = hotel(), ana = h.persona("a".repeat(12), 1), beto = h.persona("b".repeat(12), 2); await asienta(); await asienta()
  const vieja = [...h.enchufes][0]!.url
  h.voz("fuera", { i: "z".repeat(12) }); await asienta(); await asienta()
  assert.equal(h.enchufes.size, 2); assert.ok([...h.enchufes].every((s) => s.url !== vieja && s.url === [...h.enchufes][0]!.url))
  ana.net.send(st(4)); await asienta(); assert.deepEqual(bebidas(beto.oido), [4])
  ana.net.close(); beto.net.close()
})

test("un móvil con la hora atrasada no se queda con la partida de quien ya estaba", async () => {
  const real = Date.now, a = "a".repeat(12), b = "b".repeat(12), h = hotel()
  const ana = h.persona(a, null); await asienta(); await asienta(); assert.equal(ana.ve.manda, a)
  try { Date.now = () => real() - 3_600_000; const beto = h.persona(b, null); await asienta(); await asienta(); await asienta(); assert.equal(ana.ve.manda, a); assert.equal(beto.ve.manda, a); beto.net.close() } finally { Date.now = real; ana.net.close() }
})

test("a quien echan no se le hace caso aunque siga conectado", async () => {
  const b = "b".repeat(12), h = hotel(), ana = h.persona("a".repeat(12), 1), beto = h.persona(b, 2); await asienta(); await asienta(); assert.deepEqual(ana.ve.gente.length, 2)
  h.voz("fuera", { i: b }); await asienta(); await asienta(); assert.equal(ana.ve.gente.includes(b), false)
  const antes = ana.oido.length; beto.net.send(st(4)); await asienta(); assert.equal(ana.oido.length, antes)
  ana.net.close(); beto.net.close()
})
