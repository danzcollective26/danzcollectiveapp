import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { mock, test } from 'node:test'

type Room = { listo: boolean; cola: number; M: unknown; tic(dt: number): void; arranca(m: unknown): void; cierra(): void }
const source = readFileSync(new URL('../public/arcade/rey-del-cano/red.js', import.meta.url), 'utf8')
const Directo = new Function('Partido', 'lim', `${source}; return Directo`)(class {}, (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))) as new (o: object) => Room

test('Rey del Caño waits its turn, tells the rival and gives the place back', t => {
  mock.timers.enable({ apis: ['setInterval'] }); t.after(() => mock.timers.reset())
  const all: ((m: unknown) => void)[] = [], started = [0, 0]; let tell: (code: number) => void = () => {}, asked = 0, left = 0
  const abre = (_: string, on: (m: unknown) => void) => { all.push(on); return { manda: (m: unknown) => { for (const f of all) if (f !== on) f(JSON.parse(JSON.stringify(m))) }, cierra: () => {} } }
  const turno = (on: (code: number) => void) => { asked++; tell = on; return () => { left++ } }
  const make = (jefe: boolean, i: number) => new Directo({ abre, turno, sala: 'x', jefe, est: null, empieza: () => { started[i]!++ }, cambia: () => {}, guarda: () => {} })
  const host = make(true, 0), guest = make(false, 1), second = () => mock.timers.tick(1000)
  host.listo = true; second(); assert.equal(asked, 0)
  guest.listo = true; second(); assert.equal(asked, 1); assert.equal(started[0], 0)
  tell(2); assert.deepEqual([host.cola, guest.cola], [2, 2]); second(); assert.equal(started[0], 0)
  // Whoever changes their mind takes both out of the queue.
  guest.listo = false; second(); second(); assert.equal(left, 1); assert.deepEqual([host.cola, guest.cola], [0, 0])
  guest.listo = true; second(); assert.equal(asked, 2); tell(0); second(); assert.ok(started[0]! >= 1)
  host.cierra(); guest.cierra(); assert.equal(left, 2)
})
