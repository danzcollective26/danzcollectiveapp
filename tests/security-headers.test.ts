import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const config = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8')) as { rewrites: unknown[]; headers: { source: string; headers: { key: string; value: string }[] }[] }

test('every route gets the baseline security headers', () => {
  const all = config.headers.find(rule => rule.source === '/(.*)')
  assert.ok(all, 'a catch-all header rule exists')
  const value = (key: string) => all.headers.find(h => h.key === key)?.value
  assert.equal(value('X-Content-Type-Options'), 'nosniff')
  assert.equal(value('Referrer-Policy'), 'strict-origin-when-cross-origin')
  assert.equal(value('X-Frame-Options'), 'SAMEORIGIN')
  // The kart head studio uses the front camera; everything else stays off.
  assert.match(value('Permissions-Policy') ?? '', /camera=\(self\)/)
  assert.match(value('Permissions-Policy') ?? '', /microphone=\(self\)/)
})

test('the /test lab rewrites are kept', () => {
  // The two of the lab, the two invitations to DANZ and the short addresses of HOTEL DANZ, LA MALETA and MERENDOLA BLINDADA, with their own link previews.
  assert.deepEqual(config.rewrites.map((r: { source: string }) => r.source).sort(), ['/hotel', '/invita', '/invitacion', '/maleta', '/merendola', '/test', '/test/'])
})
