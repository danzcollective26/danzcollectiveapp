import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { mock, test } from 'node:test'
import { apoyo, ENLACE, FRASES, TURNO_MS } from '../src/arcade/apoyo.ts'

test('the reminder holds still for a while, goes round every line and never carries a phone number', () => {
  assert.equal(apoyo(0), apoyo(TURNO_MS - 1))
  assert.equal(new Set(FRASES.map((_, i) => apoyo(i * TURNO_MS))).size, FRASES.length)
  // The games write it into their pages as it is.
  for (const text of [...FRASES, ENLACE]) { assert.doesNotMatch(text, /[<>&]/); assert.doesNotMatch(text.replace(/\s/g, ''), /\d{9}/) }
})

test('Rey del Caño shows it in the dressing room until the rival arrives, and again in the queue', async t => {
  mock.timers.enable({ apis: ['setInterval'] }); t.after(() => mock.timers.reset())
  let room: Record<string, unknown> = {}, html = ''
  class Directo { est = null; listo = false; dentro = true; hay = false; cola = 0; rival = { listo: false }; M = null; cambia = () => {}; constructor(o: object) { Object.assign(this, o); room = this as never } cierra() {} }
  const store = new Map<string, string>(), localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) }
  const source = readFileSync(new URL('../public/arcade/rey-del-cano/liga.js', import.meta.url), 'utf8')
  const crearLiga = new Function('Directo', 'localStorage', `${source}; return crearLiga`)(Directo, localStorage) as (a: object) => { invitado: (match: string) => void; corta: () => void }
  const league = { yo: 1, liga: { nombre: 'x', estado: 'jugando' }, equipos: [{ id: 1, apodo: 'Ana', banda: {} }, { id: 2, apodo: 'Bea', banda: {} }], cruces: [{ id: 7, a: 1, b: 2, j: 1, res: {} }] }
  const answers: Record<string, unknown> = { cano_mia: 'llave', cano_liga: league, cano_presente: { sala: 's', rival: false } }
  const bridge = { yo: 'u', rpc: async (name: string) => ({ data: answers[name], error: null }), abre: () => {}, apoyo: () => 'Se acepta Bizum.', aviso: () => 'Sois los siguientes' }
  const liga = crearLiga({ $: () => ({}), esc: String, cab: String, caja: (h: string) => { html = h }, puente: () => bridge, vista: () => '', ir: () => {}, pinta: () => {}, monta: (b: unknown) => b })
  liga.invitado('7'); for (let i = 0; i < 40; i++) await Promise.resolve()
  assert.match(html, /todavía no ha llegado/); assert.match(html, /class="apoyo">Se acepta Bizum/)
  const again = room.cambia as () => void
  room.hay = true; again(); assert.doesNotMatch(html, /Bizum/)
  room.cola = 1; again(); assert.match(html, /Sois los siguientes/); assert.match(html, /Bizum/)
  liga.corta()
})
