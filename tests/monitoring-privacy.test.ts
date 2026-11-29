import { test } from 'node:test'
import assert from 'node:assert/strict'
import { scrubEvent, scrubText, shouldReport, stripUrl } from '../src/monitoring/privacy.ts'

test('urls lose query and hash, where magic-link and OAuth tokens travel', () => {
  assert.equal(stripUrl('https://x.vercel.app/cuenta#access_token=abc&type=magiclink'), 'https://x.vercel.app/cuenta')
  assert.equal(stripUrl('https://x.vercel.app/?code=123'), 'https://x.vercel.app/')
  assert.equal(stripUrl('https://x.vercel.app/arcade'), 'https://x.vercel.app/arcade')
})

test('free text hides emails and tokens', () => {
  assert.equal(scrubText('fallo para ana@example.com'), 'fallo para [email]')
  assert.equal(scrubText('jwt eyJhbGciOi.eyJzdWIiOiIx.c2lnbmF0dXJl'), 'jwt [token]')
  assert.equal(scrubText('key ' + 'a'.repeat(40)), 'key [token]')
})

test('only real deployments report, never local runs or automated browsers', () => {
  assert.equal(shouldReport('danzcollectiveapp-preview.vercel.app', false), true)
  assert.equal(shouldReport('www.danzcollective.com', false), true)
  assert.equal(shouldReport('localhost', false), false)
  assert.equal(shouldReport('danzcollectiveapp-preview.vercel.app', true), false)
  assert.equal(shouldReport('evil.example.com', false), false)
})

test('events lose identity, cookies, headers and tokens', () => {
  const event = scrubEvent({
    user: { email: 'ana@example.com', ip_address: '1.2.3.4' },
    request: { url: 'https://x.vercel.app/?token=zzz', query_string: 'token=zzz', cookies: 'sb=1', headers: { Authorization: 'Bearer x' } },
    message: 'Error for ana@example.com',
    exception: { values: [{ value: 'bad eyJa.eyJb.c2ln' }] },
    breadcrumbs: [{ message: 'nav', data: { from: '/a?x=1', to: '/b#t=2' } }],
  })
  assert.equal(event.user, undefined)
  assert.deepEqual(event.request, { url: 'https://x.vercel.app/' })
  assert.equal(event.message, 'Error for [email]')
  assert.equal(event.exception?.values?.[0].value, 'bad [token]')
  assert.deepEqual(event.breadcrumbs?.[0].data, { from: '/a', to: '/b' })
})
