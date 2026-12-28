import { expect, test, type Page } from '@playwright/test'

// Every game enters and leaves the same way: "← Juegos", modes in sight, one play button,
// and the phone's Back button going one step at a time (panel, pause, menu, library).
const quiet = async (page: Page) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.addInitScript(() => { localStorage.setItem('danz-yeppo-welcome-v1', 'done'); Element.prototype.requestFullscreen = () => Promise.reject(new DOMException('Unsupported', 'NotSupportedError')) })
}
const open = async (page: Page, game: string) => {
  await quiet(page); await page.goto('/?seccion=arcade')
  await page.locator('.arcade-choice').filter({ hasText: game }).first().click()
}
const library = (page: Page) => page.getByLabel('Biblioteca ARCADANZ')

for (const [name, id] of [['SEIS', 'seis'], ['MIKE&MONEY', 'mike-money'], ['Drop Defense', 'drop-defense']] as const) test(`${name}: Back closes the panel, pauses, returns to the menu and only then leaves`, async ({ page }) => {
  test.slow()
  await open(page, name)
  const lobby = page.locator('.arcade-lobby'), play = lobby.locator('.lobby-play')
  await expect(lobby.locator('.arcade-menu-back')).toHaveText('←Juegos')
  await expect(play).toHaveText(/JUGAR AHORA/)
  await lobby.getByRole('button', { name: 'Cómo jugar', exact: true }).click()
  await expect(lobby.locator('.lobby-sheet')).toBeVisible()
  await page.goBack()
  await expect(lobby.locator('.lobby-sheet')).toHaveCount(0)
  await expect(page).toHaveURL(new RegExp(`juego=${id}`))
  await play.click()
  await expect(lobby).toHaveCount(0)
  for (let i = 0; i < 4 && !await lobby.count(); i++) { await page.goBack(); await page.waitForTimeout(400) }
  await expect(lobby).toBeVisible()
  await expect(page).toHaveURL(new RegExp(`juego=${id}`))
  await page.goBack()
  await expect(library(page)).toBeVisible()
  await expect(page).not.toHaveURL(/juego=/)
})

test('leaving with the on-screen button does not leave a game behind for Back', async ({ page }) => {
  await open(page, 'SEIS')
  await page.locator('.lobby-play').click()
  await page.getByRole('region', { name: 'Partida de SEIS', exact: true }).getByRole('button', { name: 'SALIR', exact: true }).click()
  await page.locator('.arcade-menu-back').click()
  await expect(library(page)).toBeVisible()
  await expect(page).not.toHaveURL(/juego=/)
  await page.goBack().catch(() => null)
  await page.waitForTimeout(500)
  await expect(page.locator('.arcade-lobby')).toHaveCount(0)
})

test('Idle Studio opens on its real screen', async ({ page }) => {
  await quiet(page); await page.goto('/?seccion=arcade&juego=idle-studio')
  await expect(page.getByRole('dialog', { name: 'Crea tu personaje' })).toBeVisible({ timeout: 15_000 })
  await expect(page.getByText('Se ha ido la luz')).toHaveCount(0)
})

for (const id of ['jack', 'la-maleta', 'groove-ninja', 'kart', 'seis', 'drop-defense', 'pinball', 'mike-money', 'witzmi', 'operacion-bafle']) test(`${id}: every mode says what it is before choosing, with room for the text`, async ({ page }) => {
  await quiet(page); await page.goto(`/?seccion=arcade&juego=${id}`)
  const modes = page.locator('.lobby-dock .lobby-modes [data-mode]')
  await expect(modes.first()).toBeVisible({ timeout: 20_000 })
  const said = await modes.evaluateAll(list => list.map(b => ({ text: b.querySelector('em')?.textContent ?? '', fits: b.scrollHeight <= b.clientHeight + 1 })))
  for (const mode of said) { expect(mode.text.length).toBeGreaterThan(15); expect(mode.fits).toBe(true) }
  expect(new Set(said.map(m => m.text)).size).toBe(said.length)
  await expect(page.locator('.lobby-play')).toBeInViewport({ ratio: 1 })
})
