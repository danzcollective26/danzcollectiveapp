import assert from 'node:assert/strict'
import { test } from 'node:test'
import { incomoda, parseMio, porque } from '../src/arcade/hotel/cuidado.ts'
import { NORMAS } from '../src/arcade/hotel/modales.ts'
import { parseWire, PHRASES } from '../src/arcade/hotel/wire.ts'
import { HOUSE, WALKERS, linesOf } from '../src/arcade/hotel/room.ts'

test('fishing for data, pictures or meeting alone offers help; ordinary talk does not', () => {
  for (const t of ['pásame tu número', '¿tienes insta?', 'hablamos por WhatsApp', 'mándame una foto', 'manda foto', 'pon la cámara', '¿cuántos años tienes?', '¿Qué edad tienes?', '¿dónde vives?', '¿a qué cole vas?', '¿estás sola en casa?', 'no se lo digas a nadie', 'no lo cuentes a tus padres', 'es nuestro secreto', 'quedamos a solas', '¿están tus padres en casa?', 'ven solo']) assert.equal(incomoda(t), true, t)
  for (const t of ['¿jugamos?', 'dame la pelota', 'pásame la bomba', 'manda el Pato', 'vamos al club', 'hazte una foto en el fotomatón', 'qué foto más buena', '¿cuántos bolos tienes?', 'estoy solo en la bolera', 'el teléfono de recepción no suena', 'te lo digo a ti', 'nos vemos en la calle', 'he hecho un snap', 'mi casa está abierta', 'mándame a la feria', 'tengo un número: el 7', 'solo queda una silla']) assert.equal(incomoda(t), false, t)
  for (const t of [...PHRASES, ...[...HOUSE, ...WALKERS].flatMap((h) => linesOf(h.id)), ...NORMAS.slice(2)]) assert.equal(incomoda(t), false, t)
})

test('what the server says about your own account is read with care', () => {
  assert.deepEqual(parseMio(null), { muted: null, banned: null, reviewed: 0 }); assert.deepEqual(parseMio({ muted: { until: 'x' }, reviewed: -1 }), { muted: null, banned: null, reviewed: 0 })
  assert.deepEqual(parseMio({ banned: { until: '2027-01-01T00:00:00Z', why: 'raro' }, reviewed: 2 }), { muted: null, banned: { until: Date.UTC(2027, 0, 1), why: null }, reviewed: 2 })
  assert.match(porque(null), /quien modera/); assert.match(porque('aviso'), /varias personas/)
})

test('the new ready-made lines travel and the old ones keep their place', () => {
  assert.deepEqual(PHRASES.slice(0, 2), ['¡Buenas!', '¿Jugamos?']); assert.equal(PHRASES[9], 'Me piro')
  for (const p of ['¡Voy!', 'Sígueme', 'Gracias', 'Perdona']) assert.deepEqual(parseWire({ t: 'ph', i: PHRASES.indexOf(p) }), { t: 'ph', i: PHRASES.indexOf(p) })
  assert.equal(parseWire({ t: 'ph', i: PHRASES.length }), null)
})
