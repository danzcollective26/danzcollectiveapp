import { sentLink, stubShare } from './helpers/share'
import { Turns } from './helpers/turns'
import { expect, test, type BrowserContext, type Page, type WebSocketRoute } from '@playwright/test'

const quiet = (page: Page) => page.addInitScript(() => { localStorage.setItem('danz-yeppo-welcome-v1', 'done'); Element.prototype.requestFullscreen = () => Promise.reject(new DOMException('Unsupported', 'NotSupportedError')) })

/** A stand-in for Supabase Realtime (protocol 2.0.0): joins rooms and passes broadcasts on to everyone else. */
async function relay(context: BrowserContext, rooms: Map<string, Set<WebSocketRoute>>) {
  const text = new TextDecoder()
  await context.routeWebSocket(/\/realtime\/v1\/websocket/, ws => {
    ws.onMessage(raw => {
      if (typeof raw === 'string') {
        const [join, ref, topic, event] = JSON.parse(raw) as string[]
        if (event === 'phx_join') { if (!rooms.has(topic)) rooms.set(topic, new Set()); rooms.get(topic)!.add(ws) }
        if (event === 'phx_leave') rooms.get(topic)?.delete(ws)
        ws.send(JSON.stringify([join, ref, topic, 'phx_reply', { status: 'ok', response: { postgres_changes: [] } }]))
        return
      }
      const [, join, ref, topicSize, eventSize, metaSize, encoding] = raw, start = 7 + join + ref
      const topic = raw.subarray(start, start + topicSize), event = raw.subarray(start + topicSize, start + topicSize + eventSize), body = raw.subarray(start + topicSize + eventSize + metaSize)
      const out = Buffer.concat([Buffer.from([4, topicSize, eventSize, 0, encoding]), topic, event, body])
      for (const other of rooms.get(text.decode(topic)) ?? []) if (other !== ws) other.send(out)
    })
    ws.onClose(() => { for (const room of rooms.values()) room.delete(ws) })
  })
}
const game = (page: Page) => page.frameLocator('iframe[title="Letra pequeña"]')

test('Letra pequeña opens from the library, Back goes one step at a time and it returns there', async ({ page }) => {
  test.setTimeout(120_000)
  const errors: string[] = []; page.on('pageerror', e => errors.push(String(e)))
  await quiet(page); await page.goto('/?seccion=arcade')
  await page.locator('.arcade-choice').filter({ hasText: 'Letra pequeña' }).click()
  await expect(page).toHaveURL(/juego=letra-pequena/)
  await game(page).locator('.p-ya').click({ timeout: 60_000 })
  await expect(game(page).locator('#tirar')).toBeVisible({ timeout: 30_000 })
  await page.goBack(); await expect(game(page).getByRole('heading', { name: 'Pausa' })).toBeVisible()
  await page.goBack(); await expect(game(page).getByRole('heading', { name: 'Pausa' })).toBeHidden() // Back again: on with the game
  await expect(game(page).locator('#tirar')).toBeVisible()
  await page.goBack(); await game(page).getByRole('button', { name: 'Salir al menú' }).click(); await expect(game(page).locator('.portada')).toBeVisible()
  await game(page).locator('#casa').click()
  await expect(page.getByLabel('Biblioteca ARCADANZ')).toBeVisible()
  await expect(page.locator('.letra-game')).toHaveCount(0)
  expect(await page.locator('body').evaluate(el => el.style.overflow)).not.toBe('hidden')
  expect(errors).toEqual([])
})

test('two phones meet through the invitation link and share the same game', async ({ page, context, browser }) => {
  test.setTimeout(180_000)
  const phone = { width: 390, height: 844 }; await page.setViewportSize(phone) // two phones in every project
  const rooms = new Map<string, Set<WebSocketRoute>>(), other = await browser.newContext({ viewport: phone, hasTouch: true })
  await relay(context, rooms); await relay(other, rooms); const turns = new Turns(1); turns.playing.add('another match'); await turns.serve(context); await turns.serve(other); await quiet(page); await stubShare(page); await page.goto('/?seccion=arcade&juego=letra-pequena')
  await game(page).locator('#pamigo').click({ timeout: 60_000 })
  await game(page).locator('#ln').fill('Ana'); await game(page).getByRole('button', { name: /Invitar a mis amigos/ }).click()
  const title = game(page).getByRole('heading', { name: /^Sala [A-Z]{4}$/ }); await expect(title).toBeVisible({ timeout: 20_000 })
  const code = (await title.innerText()).slice(-4)
  const friend = await other.newPage(); await quiet(friend); const link = await sentLink(page)
  expect(link).toBe(`/?seccion=arcade&juego=letra-pequena&sala=${code}`)
  await friend.goto(link)
  // The link leaves the friend inside the room, with nothing to press.
  await expect(game(friend).locator('#velo')).toContainText('Ana', { timeout: 60_000 })
  await page.bringToFront(); await expect(game(page).locator('#velo')).toContainText('Podéis ser', { timeout: 20_000 })
  await game(page).getByRole('button', { name: 'Empezar' }).click()
  // Over Cloudflare (DANZ_DIRECTO_URL, see cloudflare/salas) there is no queue to wait in.
  if (!process.env.DANZ_DIRECTO_URL) for (const p of [page, friend]) { await p.bringToFront(); await expect(game(p).locator('#velo')).toContainText('Sois los siguientes', { timeout: 20_000 }) }
  turns.playing.delete('another match'); await page.bringToFront()
  for (const p of [page, friend]) { await p.bringToFront(); await expect(game(p).locator('#ronda')).toContainText('Ronda 1', { timeout: 20_000 }) }
  const state = (p: Page) => game(p).locator('#top img').evaluateAll(faces => faces.map(face => (face as HTMLImageElement).src))
  expect(await state(friend)).toEqual(await state(page))
  await expect(game(friend).locator('#pan')).toContainText('Ana', { timeout: 30_000 })
  await other.close()
})
