import assert from 'node:assert/strict'
import { test } from 'node:test'
import { yeppoChatHandler, makeLimiter, cleanTurns, tidyReply, YEPPO_PERSONA, type BrainProvider } from '../supabase/functions/yeppo-chat/handler.ts'

function request(body: object, headers: Record<string, string> = {}) {
  return new Request('https://example.invalid/yeppo', {
    method: 'POST',
    headers: { Authorization: 'Bearer synthetic.valid.user.token', Origin: 'https://danzcollectiveapp.vercel.app', ...headers },
    body: JSON.stringify(body),
  })
}
const turns = [{ from: 'visitor', text: '¿Me cuentas un chiste?' }]
const verify = async () => ({ id: 'u1', anonymous: false })

test('without a token the brain stays off and nothing goes upstream', async () => {
  const handler = yeppoChatHandler({ provider: null, verify })
  assert.deepEqual(await (await handler(request({ probe: true }))).json(), { available: false })
  const res = await handler(request({ turns }))
  assert.deepEqual(await res.json(), { available: false, reason: 'unconfigured' })
})

test('the brain answers in character with only the chat, never user data', async () => {
  let seen: Array<{ role: string; content: string }> = []
  const provider: BrainProvider = { reply: async messages => { seen = messages; return '¡Epa! Ahí va uno: **pétalo** https://evil.example que te parta un rayo.' } }
  const res = await yeppoChatHandler({ provider, verify })(request({ turns }))
  const body = await res.json() as { available: boolean; text: string }
  assert.equal(body.available, true)
  assert.ok(!body.text.includes('http') && !body.text.includes('*'))
  assert.equal(seen[0].content, YEPPO_PERSONA)
  assert.deepEqual(seen.slice(1), [{ role: 'user', content: '¿Me cuentas un chiste?' }])
  assert.ok(!JSON.stringify(seen).includes('u1'))
})

test('requests need a session, an allowed origin and a well-formed chat', async () => {
  const provider: BrainProvider = { reply: async () => 'hola' }
  const handler = yeppoChatHandler({ provider, verify })
  assert.equal((await handler(request({ turns }, { Authorization: '' }))).status, 401)
  assert.equal((await handler(request({ turns }, { Origin: 'https://evil.example' }))).status, 403)
  assert.equal((await handler(request({ turns }, { Origin: 'https://danzcollectiveapp-git-claude-x-danzcollectiveapp-5608.vercel.app' }))).status, 200)
  assert.equal((await handler(request({ turns: [{ from: 'yeppo', text: 'solo yo' }] }))).status, 400)
  assert.equal((await handler(request({ turns: 'hola' }))).status, 400)
})

test('limits protect the free credits per user and overall', () => {
  const allow = makeLimiter(2, 60_000, 3, 4)
  assert.equal(allow('a', 0), true); assert.equal(allow('a', 1), true); assert.equal(allow('a', 2), false)
  assert.equal(allow('a', 70_000), true); assert.equal(allow('a', 140_000), false)
  assert.equal(allow('b', 140_000), true); assert.equal(allow('c', 140_000), false)
})

test('chat turns are trimmed and replies kept short', () => {
  const long = 'x'.repeat(900)
  const cleaned = cleanTurns([...Array(10)].map((_, i) => ({ from: i % 2 ? 'yeppo' : 'visitor', text: long })).concat([{ from: 'visitor', text: ' hola ' }]))!
  assert.equal(cleaned.length, 6); assert.equal(cleaned.at(-1)!.text, 'hola'); assert.ok(cleaned.every(t => t.text.length <= 300))
  assert.ok(tidyReply('Frase uno muy larga. '.repeat(40))!.length <= 420)
  assert.equal(tidyReply('  '), null)
})
