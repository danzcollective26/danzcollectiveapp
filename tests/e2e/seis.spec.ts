import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('danz-yeppo-welcome-v1', 'done')
    if (!location.search.includes('tutorial=1')) { localStorage.setItem('danz-seis-tutorial-v1', 'done'); localStorage.setItem('danz-seis-met-v1', JSON.stringify(['yeppo','panas','panas-fuerte','drop','resaca','wishlist','vinilo-rallado','luz-estrobo','doble-jack','jack-cruzado','jack-gordo','flor-negra','flor-blanca','cambio'])) }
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

test('SEIS explains the rules once and the table guides the turn', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/?seccion=arcade&juego=seis&tutorial=1')
  await page.getByRole('button', { name: 'JUGAR AHORA', exact: true }).click()
  const tut = page.getByRole('dialog', { name: 'Cómo se juega' })
  await expect(tut).toBeVisible()
  await tut.getByRole('button', { name: /SIGUIENTE/ }).click()
  await tut.getByRole('button', { name: 'SALTAR' }).click()
  await expect(tut).toBeHidden()
  expect(await page.evaluate(() => localStorage.getItem('danz-seis-tutorial-v1'))).toBeTruthy()
  const table = page.getByRole('region', { name: 'Partida de SEIS', exact: true })
  await expect(table.locator('.seis-guide')).not.toHaveText('')
  await expect(table.locator('.seis-pile .seis-color')).toContainText('COLOR')
})

test('pasa el móvil covers each hand until its owner holds the button', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/?seccion=arcade&juego=seis')
  await page.getByRole('button', { name: 'Modo: siguiente' }).click()
  await page.getByLabel('Nombre del jugador 1').fill('Ana')
  await page.getByLabel('Nombre del jugador 2').fill('Leo')
  await page.getByRole('button', { name: 'JUGAR AHORA', exact: true }).click()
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
  } else await page.locator('.seis-draw').click()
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
