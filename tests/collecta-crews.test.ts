import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cleanAlias, formatSeconds, normalizeCode, sendDaily, validAlias, validCode } from '../src/arcade/arena/crews.ts'

test('crew codes use the unambiguous alphabet', () => {
  assert.equal(normalizeCode(' ab-c2 3d9 '), 'ABC23D')
  assert.ok(validCode('ABC23D'))
  assert.ok(!validCode('ABCI0O'))
})

test('aliases stay short and plain', () => {
  assert.equal(cleanAlias('<Ñu> 🎧 dj'), 'Ñu dj')
  assert.ok(validAlias('Ñu dj'))
  assert.ok(!validAlias('x'))
  assert.ok(!validAlias('a'.repeat(13)))
})

test('times read well and losses are never sent', async () => {
  assert.equal(formatSeconds(42), '42 s')
  assert.equal(formatSeconds(95), '1:35')
  const client = { auth: { getUser: async () => { throw new Error('must not be called') } } }
  assert.equal(await sendDaily(client as never, { day: 20261220, won: false, seconds: 60, stars: 0, tries: 2 }), false)
  assert.equal(await sendDaily(client as never, null), false)
})
