import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { enlaceGeneral, enlacePersonal, entrada, leeInvitacion, nombre } from '../src/invitacion.ts'
import { androidBrowserLink, inAppBrowser } from '../src/auth/inApp.ts'
import { INVITA, INVITACION, linkCard } from '../vite.config.ts'

test('a personal invitation keeps both names out of what reaches a server', () => {
  const url = new URL(enlacePersonal('https://danz.example', { para: ' Núria & Bau ', de: 'Dani', a: 'arcade' }))
  assert.equal(url.pathname + url.search, '/invitacion'); assert.doesNotMatch(url.href.split('#')[0]!, /ria|Dani/)
  assert.deepEqual(leeInvitacion(url.pathname, url.hash), { kind: 'personal', para: 'Núria & Bau', de: 'Dani', a: 'arcade' })
})

test('the general one, a personal one that lost its names and any other address', () => {
  assert.equal(enlaceGeneral('https://danz.example'), 'https://danz.example/invita')
  assert.deepEqual(leeInvitacion('/invita', ''), { kind: 'general' }); assert.deepEqual(leeInvitacion('/invitacion/', ''), { kind: 'general' })
  for (const other of ['/', '/invitados', '/hotel', '/invita/x']) assert.equal(leeInvitacion(other, '#para=Ana'), null)
})

test('a name cannot carry an address or markup, and an unknown destination opens the front page', () => {
  assert.equal(nombre('<b>https://malo.com/x</b>'), 'bhttpsmalocomxb'); assert.equal(nombre('a'.repeat(90)).length, 24)
  const read = leeInvitacion('/invitacion', '#para=Ana&a=admin'); assert.ok(read?.kind === 'personal' && read.a === 'inicio')
  assert.equal(entrada('inicio'), '/'); assert.equal(entrada('noches'), '/?seccion=noches')
})

const IG_ANDROID = 'Mozilla/5.0 (Linux; Android 15; Pixel 9; wv) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36 Instagram 400.0.0.0 Android'
const IG_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Instagram 400.0.0.0'
test('the browser inside Instagram is told apart, and Android gets a way out that keeps the pass', () => {
  assert.equal(inAppBrowser(IG_ANDROID), 'Instagram'); assert.equal(inAppBrowser(IG_IPHONE), 'Instagram')
  assert.equal(inAppBrowser(IG_ANDROID.replace(/; wv| Instagram.*/g, '')), null)
  assert.equal(androidBrowserLink(IG_ANDROID, 'https://danz.example/?seccion=cuenta#pase=ABC'), 'intent://danz.example/?seccion=cuenta#pase=ABC#Intent;scheme=https;action=android.intent.action.VIEW;end')
  assert.equal(androidBrowserLink(IG_IPHONE, 'https://danz.example/'), null)
})

test('each kind has its own preview in a chat', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
  for (const card of [INVITA, INVITACION]) {
    const page = linkCard(html, card)
    assert.ok(page.includes(`content="${card.title}"`) && page.includes(`https://danzcollectiveapp.vercel.app${card.image}`) && page.includes('name="danz-shell"'))
    assert.ok(readFileSync(new URL(`../public${card.image}`, import.meta.url)).length > 0)
  }
})
