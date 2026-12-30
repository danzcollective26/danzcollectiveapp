import { expect, test, type Page } from '@playwright/test'

// Every game enters and leaves the same way: "← Juegos", its cover with one play button, the modes as posters,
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
  await lobby.getByRole('button', { name: 'Ajustes', exact: true }).click()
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

/** Each poster has its own scene, a short name and two to four words, and nothing is cut. */
const posters = (list: Element[]) => list.map(b => {
  const text = b.querySelector('b')!, note = b.querySelector('em')!, box = b.getBoundingClientRect(), t = text.getBoundingClientRect()
  return { name: text.textContent!, note: note.textContent!, scene: (b.firstElementChild as HTMLElement).style.backgroundImage, locked: b.hasAttribute('aria-disabled'), fits: text.scrollWidth <= text.clientWidth + 1 && note.getBoundingClientRect().bottom <= box.bottom + 1 && t.top >= box.top - 1, wide: box.right <= innerWidth + 1 && box.left >= -1 }
})
const explain = (said: ReturnType<typeof posters>) => {
  for (const mode of said) { expect(mode.note.trim(), mode.name).not.toBe(''); if (!mode.locked) expect(mode.note.split(/\s+/).length, mode.note).toBeLessThanOrEqual(6); expect(mode.scene, mode.name).toContain('/arcade/modos/'); expect(mode.fits, `${mode.name} fits`).toBe(true); expect(mode.wide, `${mode.name} inside`).toBe(true) }
  expect(new Set(said.map(m => m.scene)).size).toBe(said.length); expect(new Set(said.map(m => m.name)).size).toBe(said.length)
}
for (const id of ['jack', 'la-maleta', 'groove-ninja', 'kart', 'seis', 'drop-defense', 'pinball', 'mike-money', 'witzmi', 'operacion-bafle', 'collecta', 'tekno-ko']) test(`${id}: the cover plays in one tap and every mode is a poster with its own scene`, async ({ page }) => {
  const missing: string[] = []; page.on('response', r => { if (r.url().includes('/arcade/modos/') && r.status() >= 400) missing.push(r.url()) })
  await quiet(page); await page.goto(`/?seccion=arcade&juego=${id}`)
  for (const size of [{ width: 390, height: 844 }, { width: 320, height: 568 }, { width: 844, height: 390 }]) {
    await page.setViewportSize(size)
    await expect(page.locator('.lobby-play')).toBeInViewport({ ratio: 1, timeout: 20_000 })
    await page.locator('.lobby-change').click()
    explain(await page.locator('.lobby-poster').evaluateAll(posters))
    await page.goBack(); await expect(page.locator('.lobby-play')).toBeVisible()
  }
  expect(missing).toEqual([])
})

for (const [id, groups] of [['merendola', 3], ['rey-del-cano', 0], ['letra-pequena', 0]] as const) test(`${id}: the same menu inside its own page`, async ({ page }) => {
  test.setTimeout(90_000)
  await quiet(page); await page.addInitScript(() => localStorage.setItem('reydelcano1', JSON.stringify({ visto2: true, visto3: true }))); await page.goto(`/?seccion=arcade&juego=${id}`)
  const game = page.frameLocator('iframe')
  await expect(game.locator('.p-ya')).toBeInViewport({ ratio: 1, timeout: 60_000 })
  await game.locator('.p-cambiar').click()
  explain(await game.locator('.p-cartel').evaluateAll(posters))
  // A newcomer sees three modes and «Más modos», which opens the full list
  if (groups) { await expect(game.locator('.p-cartel')).toHaveCount(4); await game.locator('[data-m=mas]').click(); explain(await game.locator('.p-cartel').evaluateAll(posters)) }
  if (groups) { await game.locator('[data-m=batallas]').click(); explain(await game.locator('.p-cartel').evaluateAll(posters)); await page.goBack(); await expect(game.locator('[data-m=batallas]')).toBeVisible() }
  await page.goBack(); await expect(game.locator('.p-ya')).toBeVisible()
  await page.waitForTimeout(500); await page.goBack(); await expect(library(page)).toBeVisible()
})
