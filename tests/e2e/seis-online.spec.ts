import { expect, test } from '@playwright/test'
import { sentLink, stubShare } from './helpers/share'
import { installMockSession, supabaseHost } from './helpers/supabase'

/** The real dealing and validation live in tests/game-rooms-database.test.ts; here the server is a script of views. */
const players = [
  { alias: 'LAURA', seat: 0, me: true, host: true, wins: 0, left: false },
  { alias: 'PEPA', seat: 1, me: false, host: false, wins: 0, left: false },
]
const room = (over: object) => ({ id: '00000000-0000-4000-8000-000000000001', code: 'K7QXP', game: 'seis', status: 'lobby', seats: 2, bots: false, version: 1, round: 0, deadline: null, now: new Date().toISOString(), host: true, me: 0, players, game_state: null, ...over })
const seat = (n: number, cards: number) => ({ seat: n, bot: false, cards, shield: false, skip: false, blind: false, said: false })
const game = (over: object) => ({ phase: 'play', current: 0, actor: 0, direction: 1, color: 1, lock: null, discard: [12], deck: 60, step: 1, winner: null, capped: false, seats: [seat(0, 4), seat(1, 7)], hand: [11, 13, 25, 40], legal: [11, 13], wish: [], strobe: [], give: null, log: [], ...over })
const later = () => new Date(Date.now() + 45_000).toISOString()

test('a table from the code to the first card, and Back asks before leaving', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.addInitScript(() => localStorage.setItem('danz-yeppo-welcome-v1', 'done'))
  await installMockSession(page)
  let view = room({})
  const played: string[] = []
  await page.route(`${supabaseHost}/rest/v1/rpc/danz_room_*`, route => {
    const name = new URL(route.request().url()).pathname.split('/').pop(), args = route.request().postDataJSON() ?? {}
    if (name === 'danz_room_mine') return route.fulfill({ json: [] })
    if (name === 'danz_room_start') view = room({ status: 'playing', version: 2, round: 1, deadline: later(), game_state: game({}) })
    if (name === 'danz_room_act') {
      played.push(args.p_action)
      view = room({ status: 'playing', version: 3, round: 1, deadline: later(), game_state: game({ current: 1, actor: 1, step: 2, discard: [11, 12], hand: [13, 25, 40], legal: [], seats: [seat(0, 3), seat(1, 7)], log: [{ n: 1, seat: 0, a: 'p11', top: 11, color: 1, cards: [3, 7] }] }) })
    }
    return route.fulfill({ json: view })
  })
  await page.goto('/?seccion=arcade&juego=seis&sala=K7QXP')
  await page.getByLabel('TU NOMBRE EN LA MESA').fill('Laura')
  await page.screenshot({ path: info.outputPath('entry.png') })
  await page.getByRole('button', { name: 'ENTRAR EN LA MESA' }).click()
  await expect(page.getByLabel('Quién está en la mesa')).toContainText('PEPA')
  await page.screenshot({ path: info.outputPath('room.png') })
  await page.getByRole('button', { name: 'EMPEZAR PARTIDA' }).click()
  const table = page.getByRole('region', { name: 'Partida online de SEIS' })
  await expect(table.locator('.seis-play')).toHaveCount(4)
  await table.locator('.seis-play.is-ok').first().click()
  await page.screenshot({ path: info.outputPath('table.png') })
  await table.getByRole('button', { name: 'JUGAR ESTA CARTA' }).click()
  await expect(table.locator('.seis-play')).toHaveCount(3)
  expect(played).toEqual(['p11'])
  await expect(table.locator('.seis-guide')).toContainText('Turno de PEPA')
  await page.goBack()
  await expect(page.getByRole('dialog', { name: 'Salir de la mesa' })).toBeVisible()
  await page.getByRole('button', { name: 'VOLVER AL MENÚ' }).click()
  await expect(page.getByRole('button', { name: 'JUGAR AHORA', exact: true })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('one tap opens a table and sends the link, and a known name walks straight in', async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.addInitScript(() => localStorage.setItem('danz-yeppo-welcome-v1', 'done'))
  await installMockSession(page); await stubShare(page)
  await page.route(`${supabaseHost}/rest/v1/rpc/danz_room_*`, route => route.fulfill({ json: route.request().url().endsWith('danz_room_mine') ? [] : room({}) }))
  await page.goto('/?seccion=arcade&juego=seis')
  await page.screenshot({ path: info.outputPath('menu.png') })
  await page.getByRole('button', { name: 'JUGAR CON UN AMIGO' }).click()
  await page.getByLabel('TU NOMBRE EN LA MESA').fill('Laura')
  await page.screenshot({ path: info.outputPath('friend.png') })
  await page.getByRole('button', { name: 'INVITAR A MIS AMIGOS' }).click()
  await expect(page.getByLabel('Quién está en la mesa')).toContainText('PEPA')
  const link = await sentLink(page); expect(link).toBe('/?seccion=arcade&juego=seis&sala=K7QXP')
  await page.goto(link); await expect(page.getByLabel('Quién está en la mesa')).toContainText('PEPA'); await expect(page).not.toHaveURL(/sala=/)
})

test('an invitation opened without an account is waiting after signing in', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.addInitScript(() => { localStorage.setItem('danz-yeppo-welcome-v1', 'done'); localStorage.setItem('danz-invite-v1', JSON.stringify({ game: 'seis', room: 'K7QXP', at: Date.now() })) })
  await installMockSession(page); await page.goto('/?seccion=cuenta')
  await expect(page.getByText('Te esperan en SEIS')).toBeVisible(); await page.screenshot({ path: info.outputPath('waiting.png') })
  await page.getByRole('button', { name: 'ENTRAR AHORA' }).click(); await expect(page.getByRole('heading', { name: 'SEIS ONLINE' })).toBeVisible()
})
