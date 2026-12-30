import { expect, test, type Page } from '@playwright/test'
import { sentLink, stubShare } from './helpers/share'

type Table = { mode: string; table: { draw: () => void } }
const frame = (page: Page) => page.frameLocator('iframe[title="Futbolín Backstage"]')
/** Software WebGL is slow here: the first-visit help stays closed and nothing waits for a full match. */
const quiet = (page: Page) => page.addInitScript(() => { localStorage.setItem('futbolin.tutor4', '1') })
/** Waits for the game and then stops drawing: software WebGL would take most of the test. */
const ready = async (page: Page) => {
  await expect.poll(() => page.evaluate(() => {
    const game = document.querySelector<HTMLIFrameElement>('.futbolin-game iframe')?.contentWindow as unknown as { futbolin?: Table; document: Document } | null | undefined
    if (!game?.futbolin || game.document.getElementById('carga')) return false
    game.futbolin.table.draw = () => {}; return true
  }).catch(() => false), { timeout: 60_000 }).toBe(true)
  return frame(page)
}
const mode = (page: Page) => page.evaluate(() => (document.querySelector<HTMLIFrameElement>('.futbolin-game iframe')!.contentWindow as unknown as { futbolin: Table }).futbolin.mode)

test('opens from the test lab without other servers, plays, goes back step by step and leaves', async ({ page }) => {
  test.setTimeout(120_000)
  const errors: string[] = [], outside: string[] = [], missing: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('request', r => { if (/jsdelivr|unpkg|peerjs\.com/.test(r.url())) outside.push(r.url()) })
  page.on('response', r => { if (r.url().includes('/futbolin-backstage/') && r.status() >= 400) missing.push(r.url()) })
  await quiet(page); await page.goto('/test')
  await page.getByRole('button', { name: /PROBAR EL FUTBOLÍN/ }).click()
  const game = await ready(page)
  await expect(game.locator('#carrera')).toBeInViewport({ ratio: 1, timeout: 20_000 })
  await game.locator('#rapida').click(); await game.locator('#jugarR').click()
  await expect.poll(() => mode(page), { timeout: 30_000 }).toBe('local')
  await page.goBack(); await expect(game.locator('#pausa')).toBeVisible()
  await game.locator('#pausa .salir').click(); await expect(game.locator('#menu')).toBeVisible()
  await game.locator('#fuera').click()
  await expect(page.locator('.futbolin-game')).toHaveCount(0)
  expect(errors).toEqual([]); expect(outside).toEqual([]); expect(missing).toEqual([])
})

test('the phone back button leaves from the menu', async ({ page }) => {
  test.setTimeout(120_000)
  await quiet(page); await page.goto('/?seccion=arcade'); await page.locator('.arcade-choice-futbolin').click()
  const game = await ready(page)
  await game.locator('#retosB').click(); await expect(game.locator('#retos')).toBeVisible()
  await page.goBack(); await expect(game.locator('#menu')).toBeVisible()
  await page.waitForTimeout(500); await page.goBack()
  await expect(page.locator('.futbolin-game')).toHaveCount(0)
})

test('an open table invites with an app link, and the link opens that table', async ({ page, context }) => {
  test.setTimeout(120_000)
  // The meeting server never answers here: the match between two phones is tried apart.
  await context.route(/peerjs\.com/, () => {}); await context.routeWebSocket(/peerjs\.com/, () => {})
  await stubShare(page); await quiet(page); await page.goto('/?seccion=arcade&juego=futbolin-backstage')
  const game = await ready(page)
  await game.locator('#onlineB').click(); await game.locator('#crear').click()
  await expect(game.locator('#codigo')).toHaveText(/^[A-Z2-9]{5}$/)
  const code = (await game.locator('#codigo').textContent())!, link = `/?seccion=arcade&juego=futbolin-backstage&sala=${code}`
  await game.locator('#enviar').click(); await expect.poll(() => sentLink(page)).toBe(link)
  await page.goto(link); const guest = await ready(page)
  await expect(guest.locator('#codigo')).toHaveText(code); await expect(page).not.toHaveURL(/sala=/)
})
