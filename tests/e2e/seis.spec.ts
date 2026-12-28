import { pickMode, startMode } from './consoleMenus'
import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('danz-yeppo-welcome-v1', 'done')
    if (!location.search.includes('tutorial=1')) { localStorage.setItem('danz-seis-tutorial-v1', 'done'); localStorage.setItem('danz-seis-lesson-v1', '1'); localStorage.setItem('danz-seis-met-v1', JSON.stringify(['yeppo','panas','panas-fuerte','drop','resaca','wishlist','vinilo-rallado','luz-estrobo','doble-jack','jack-cruzado','jack-gordo','flor-negra','flor-blanca','cambio'])) }
    sessionStorage.setItem('danz-yeppo-visit-peek-v1', 'done')
    Element.prototype.requestFullscreen = () => Promise.reject(new DOMException('Unavailable', 'NotSupportedError'))
  })
})

test('SEIS opens from the library, deals a hand and returns', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/?seccion=arcade&juego=seis')
  const menu = page.getByRole('dialog', { name: 'Menú de SEIS', exact: true })
  await expect(menu).toBeVisible()
  await expect(menu.getByRole('heading', { name: 'SEIS', exact: true })).toBeVisible()
  await menu.getByRole('button', { name: 'JUGAR AHORA', exact: true }).click()
  const table = page.getByRole('region', { name: 'Partida de SEIS', exact: true })
  await expect(table).toBeVisible()
  await expect(table.locator('.seis-play')).toHaveCount(7)
  const playable = table.locator('.seis-play:not([disabled])')
  if (await playable.count()) {
    await playable.first().click()
    await expect(table.locator('.seis-info')).toBeVisible()
    await table.getByRole('button', { name: 'JUGAR ESTA CARTA', exact: true }).click()
  } else await table.getByRole('button', { name: 'ROBAR', exact: true }).click()
  await expect(table.locator('.seis-yeppo')).not.toHaveText('')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await table.getByRole('button', { name: 'SALIR', exact: true }).click()
  await page.getByRole('button', { name: 'Volver a la biblioteca ARCADANZ', exact: true }).click()
  await expect(page.getByLabel('Biblioteca ARCADANZ')).toBeVisible()
  await expect(page).not.toHaveURL(/juego=/)
})

test('the mobile lab opens the real SEIS table', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/test')
  await page.getByRole('button', { name: /PROBAR SEIS/ }).click()
  await expect(page).toHaveURL(/juego=seis/)
  await page.getByRole('button', { name: 'JUGAR AHORA', exact: true }).click()
  await expect(page.locator('.seis-play')).toHaveCount(7)
})

test('newcomers get one card to touch per turn and can still open the rules', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/?seccion=arcade&juego=seis&tutorial=1')
  await expect(page.locator('.lobby-now b')).toHaveText('APRENDE')
  await expect(page.locator('.seis-lobby-chip')).toContainText('sin cartas')
  await page.getByRole('button', { name: 'JUGAR AHORA', exact: true }).click()
  const table = page.getByRole('region', { name: 'Partida de SEIS', exact: true })
  await expect(table.locator('.seis-play')).toHaveCount(5)
  await expect(page.getByRole('dialog', { name: 'Cómo se juega' })).toHaveCount(0)
  await expect(table.locator('.seis-coach')).toContainText('quedarte sin cartas')
  await expect(table.locator('.seis-play.is-ok')).toHaveCount(1)
  await expect(table.locator('.seis-play.is-ok')).toHaveAccessibleName('ROSA 7')
  await table.getByRole('button', { name: 'Cómo se juega', exact: true }).click()
  const tut = page.getByRole('dialog', { name: 'Cómo se juega' })
  await expect(tut).toBeVisible()
  await tut.getByRole('button', { name: 'SALTAR' }).click()
  await expect(tut).toBeHidden()
  await table.locator('.seis-play.is-ok').click()
  await table.getByRole('button', { name: 'JUGAR ESTA CARTA', exact: true }).click()
  await expect(table.locator('.seis-play')).toHaveCount(4)
  await expect(table.locator('.seis-coach')).toContainText('repites número', { timeout: 10_000 })
  await expect(table.locator('.seis-play.is-ok')).toHaveCount(1)
})

test('SEIS keeps opening on the guided game until it is finished or another mode is picked', async ({ page }) => {
  await page.goto('/?seccion=arcade&juego=seis&tutorial=1')
  const mode = page.locator('.lobby-now b')
  await page.getByRole('button', { name: 'JUGAR AHORA', exact: true }).click()
  await expect(page.locator('.seis-play').first()).toBeVisible()
  await page.reload()
  await expect(mode).toHaveText('APRENDE')
  await pickMode(page, 'CONTRA LA IA')
  await page.reload()
  await expect(mode).toHaveText('CONTRA LA IA')
})

test('pasa el móvil covers each hand until its owner holds the button', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/?seccion=arcade&juego=seis')
  await startMode(page, 'PASA EL MÓVIL')
  await page.getByLabel('Nombre del jugador 1').fill('Ana')
  await page.getByLabel('Nombre del jugador 2').fill('Leo')
  await page.locator('.lobby-done').click()
  const cover = page.getByRole('dialog', { name: 'Pasa el móvil a ANA' })
  await expect(cover).toBeVisible()
  await expect(page.locator('.seis-play')).toHaveCount(0)
  await cover.getByRole('button', { name: /SOY ANA/ }).focus()
  await page.keyboard.press('Enter')
  await expect(cover).toBeHidden()
  await expect(page.locator('.seis-owner')).toContainText('MANO DE ANA')
  await expect(page.locator('.seis-play')).toHaveCount(7)
  await expect(page.locator('.seis-snitch')).toHaveCount(0)
  const playable = page.locator('.seis-play:not([disabled])')
  if (await playable.count()) {
    await playable.first().click()
    await page.getByRole('button', { name: 'JUGAR ESTA CARTA', exact: true }).click()
  } else await page.locator('.seis-deck').click()
  for (let i = 0; i < 5 && !(await page.locator('.seis-pass').count()); i += 1) {
    const choice = page.locator('.seis-choices button').first()
    if (await choice.count()) await choice.click()
  }
  const next = page.locator('.seis-pass')
  await expect(next).toBeVisible()
  await expect(page.locator('.seis-play')).toHaveCount(0)
  await expect(next).toContainText('ANA')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('the landscape table keeps messages, deck, colour and hand apart, with a single ROBAR', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 })
  await page.goto('/?seccion=arcade&juego=seis&tutorial=1')
  await page.getByRole('button', { name: 'JUGAR AHORA', exact: true }).click()
  const table = page.getByRole('region', { name: 'Partida de SEIS', exact: true })
  await expect(table.locator('.seis-coach')).toBeVisible()
  await expect(table.getByText('ROBAR', { exact: true })).toHaveCount(1)
  const boxes = await Promise.all(['.seis-rivals', '.seis-deck', '.seis-color', '.seis-yeppo', '.seis-coach', '.seis-top'].map(async name => ({ name, box: (await table.locator(name).boundingBox())! })))
  for (const [i, a] of boxes.entries()) for (const b of boxes.slice(i + 1)) {
    const apart = a.box.x + a.box.width <= b.box.x + 1 || b.box.x + b.box.width <= a.box.x + 1 || a.box.y + a.box.height <= b.box.y + 1 || b.box.y + b.box.height <= a.box.y + 1
    expect(apart, `${a.name} over ${b.name}`).toBe(true)
  }
  for (const { name, box } of boxes) expect(box.x >= 0 && box.x + box.width <= 844, name).toBe(true)
  // The deck answers over its whole face, also next to the glow of the pile.
  const hit = await table.locator('.seis-deck').evaluate(deck => { const r = deck.getBoundingClientRect(); return [0.1, 0.5, 0.9].every(k => deck.contains(document.elementFromPoint(r.left + r.width * k, r.top + r.height / 2))) })
  expect(hit).toBe(true)
})

test('online con amigos opens from the menu and from an invite link, and asks to sign in', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/?seccion=arcade&juego=seis')
  await page.getByRole('button', { name: 'JUGAR CON UN AMIGO' }).click()
  await expect(page.getByRole('heading', { name: 'SEIS ONLINE' })).toBeVisible()
  await expect(page.getByText(/iniciar sesión/)).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('button', { name: 'JUGAR AHORA', exact: true })).toBeVisible()
  await page.goto('/?seccion=arcade&juego=seis&sala=K7QXP')
  await expect(page.getByRole('heading', { name: 'SEIS ONLINE' })).toBeVisible()
})
