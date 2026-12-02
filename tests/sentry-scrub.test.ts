import assert from 'node:assert/strict'
import { test } from 'node:test'
import { scrubEvent, scrubUrl, sentryEnvironment } from '../src/monitoring/sentry.ts'

test('scrubbed URLs keep only the path and the section/game parameters', () => {
  assert.equal(scrubUrl('https://danzcollectiveapp.vercel.app/?seccion=pasaporte&pase=SECRET123#access_token=abc'), 'https://danzcollectiveapp.vercel.app/?seccion=pasaporte')
  assert.equal(scrubUrl('/test?juego=kart&code=xyz'), '/test?juego=kart')
  assert.equal(scrubUrl('https://x.vercel.app/cuenta?token=1'), 'https://x.vercel.app/cuenta')
})

test('events lose user, cookies, query strings and pass codes in breadcrumbs', () => {
  const event = scrubEvent({
    user: { email: 'someone@example.com' },
    request: { url: 'https://danzcollectiveapp.vercel.app/?pase=ABC', query_string: 'pase=ABC', cookies: 'sb=1', headers: { Referer: 'https://danzcollectiveapp.vercel.app/?pase=ABC' } },
    breadcrumbs: [{ data: { url: 'https://api.example/rest?apikey=1', from: '/?pase=A', to: '/?seccion=arcade&pase=B' } }],
  })
  assert.equal(event.user, undefined)
  assert.equal(event.request?.url, 'https://danzcollectiveapp.vercel.app/')
  assert.equal(event.request?.query_string, undefined)
  assert.equal(event.request?.cookies, undefined)
  assert.equal(event.request?.headers?.Referer, undefined)
  assert.deepEqual(event.breadcrumbs?.[0].data, { url: 'https://api.example/rest', from: '/', to: '/?seccion=arcade' })
})

test('monitoring only runs on production and preview hosts', () => {
  assert.equal(sentryEnvironment('localhost'), null)
  assert.equal(sentryEnvironment('127.0.0.1'), null)
  assert.equal(sentryEnvironment('danzcollectiveapp.vercel.app'), 'production')
  assert.equal(sentryEnvironment('danzcollectiveapp-git-x-danzcollectiveapp-5608.vercel.app'), 'preview')
  assert.equal(sentryEnvironment('example.com'), null)
})
