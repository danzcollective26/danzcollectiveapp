import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { atajo } from '../src/entrada.ts'
import { hotelCard } from '../vite.config.ts'
import { dropInvite, forgetInvite, inviteLink, invitedRoom, keepInvite, keptInvite, shareInvite } from '../src/arcade/invite.ts'

const set = (name: string, value: unknown) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true })
const page = (search = '') => {
  const data = new Map<string, string>(), w = { location: { origin: 'https://danz.example', href: `https://danz.example/${search}`, search }, history: { state: null, replaceState: (_: unknown, __: string, url: URL) => { w.location.href = String(url); w.location.search = url.search } } }
  set('window', w); set('localStorage', { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => data.set(k, v), removeItem: (k: string) => data.delete(k) })
  return w
}

test('the link opens the game inside the room, and the address forgets it once read', () => {
  const w = page('?seccion=arcade&juego=tekno-ko&sala=ABCDE')
  assert.equal(inviteLink('tekno-ko', 'ABCDE'), 'https://danz.example/?seccion=arcade&juego=tekno-ko&sala=ABCDE')
  assert.equal(inviteLink('merendola', 'ABCDE'), 'https://danz.example/merendola?sala=ABCDE')
  assert.equal(invitedRoom(), 'ABCDE'); forgetInvite(); assert.equal(invitedRoom(), ''); assert.match(w.location.href, /juego=tekno-ko$/)
})

test('it goes out through the share sheet, or the clipboard where there is none', async () => {
  page(); const sent: ShareData[] = [], copied: string[] = [], clipboard = { writeText: async (t: string) => { copied.push(t) } }
  set('navigator', { share: async (d: ShareData) => { sent.push(d) }, clipboard })
  assert.equal(await shareInvite('seis', 'K7QXP'), 'shared'); assert.match(sent[0]!.url!, /sala=K7QXP$/); assert.doesNotMatch(sent[0]!.text!, /http/)
  set('navigator', { share: async () => { throw Object.assign(new Error(), { name: 'AbortError' }) }, clipboard })
  assert.equal(await shareInvite('seis', 'K7QXP'), 'cancelled'); assert.equal(copied.length, 0)
  set('navigator', { clipboard }); assert.equal(await shareInvite('seis', 'K7QXP'), 'copied'); assert.match(copied[0]!, /sala=K7QXP$/)
  set('navigator', {}); assert.equal(await shareInvite('seis', 'K7QXP'), 'failed')
})

test('an invitation waits for the account for an hour, and only for a known game', () => {
  page(); keepInvite('seis', 'K7QXP', 1000)
  assert.deepEqual(keptInvite(2000), { game: 'seis', room: 'K7QXP' }); assert.equal(keptInvite(1000 + 3_600_001), null)
  localStorage.setItem('danz-invite-v1', JSON.stringify({ game: 'toString', room: 'X', at: 1000 })); assert.equal(keptInvite(2000), null)
  keepInvite('hotel', 'bolera', 1000); dropInvite(); assert.equal(keptInvite(2000), null)
})

test('the hotel has its own address, which opens the same app in the room and shows its own picture in a chat', () => {
  page(); assert.equal(inviteLink('hotel', 'club'), 'https://danz.example/hotel?sala=club')
  assert.equal(atajo('/hotel', '?sala=club'), '/?seccion=arcade&juego=hotel&sala=club'); assert.equal(atajo('/hotel/', ''), '/?seccion=arcade&juego=hotel')
  assert.equal(atajo('/hotel', '?sala=a%26seccion%3Dadmin'), '/?seccion=arcade&juego=hotel&sala=a%26seccion%3Dadmin')
  for (const other of ['/', '/test', '/hoteles', '/maleta']) assert.equal(atajo(other, '?sala=club'), null)
  const card = hotelCard(readFileSync(new URL('../index.html', import.meta.url), 'utf8'))
  assert.match(card, /og:title" content="Te esperan en HOTEL DANZ"/); assert.match(card, /og:image" content="https:\/\/danzcollectiveapp\.vercel\.app\/arcade\/hotel-danz\/compartir-v1\.jpg"/)
  assert.match(card, /name="danz-shell"/)
})
