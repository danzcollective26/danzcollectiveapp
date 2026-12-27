import { expect, test, type Page } from '@playwright/test'

// In-page Supabase double: the league functions answer from memory, the rules themselves are covered by tests/rey-del-cano-database.test.ts.
const league = async (page: Page) => {
  const calls: string[] = []
  await page.route('https://danz-test.supabase.co/**', route => {
    const name = new URL(route.request().url()).pathname.split('/').pop()!
    if (name.startsWith('cano_')) calls.push(name)
    return name === 'cano_apunta' ? route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify('llave-de-prueba-0000') })
      : route.fulfill({ status: name.startsWith('cano_') ? 200 : 503, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: name === 'cano_liga' ? JSON.stringify({ pendiente: true, apodo: 'Ana' }) : '{}' })
  })
  return calls
}
// Software WebGL draws a frame every few seconds here, so the 3D loop rests while the menus are checked. The first-visit question is already answered.
const still = (page: Page) => page.addInitScript(() => { (window as unknown as { __quieto: number }).__quieto = 1; localStorage.setItem('reydelcano1', JSON.stringify({ visto2: true, visto3: true })) })
const open = async (page: Page) => {
  await still(page)
  await page.goto('/?seccion=arcade&juego=rey-del-cano')
  const game = page.frameLocator('iframe[title="Rey del Caño"]')
  await expect(game.locator('#menu')).toBeVisible({ timeout: 45_000 })
  return game
}

test('Rey del Caño opens from the test lab and leaves to where it came from', async ({ page }) => {
  test.slow(); await league(page); await still(page)
  // The game scripts share one scope: a repeated name silently drops a whole file, such as the live match.
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/test')
  await page.getByRole('button', { name: /PROBAR REY DEL CAÑO/ }).click()
  const game = page.frameLocator('iframe[title="Rey del Caño"]')
  await expect(game.locator('#menu')).toBeVisible({ timeout: 45_000 })
  expect(errors).toEqual([])
  await game.getByRole('button', { name: 'Juegos' }).click()
  await expect(page.locator('.cano-game')).toHaveCount(0)
})

test('the league is offered inside the app and joining goes through its own functions', async ({ page }) => {
  test.slow(); const calls = await league(page), game = await open(page)
  await game.getByRole('button', { name: /^Liga/ }).click()
  await game.getByLabel('Apodo').fill('Ana'); await game.getByLabel(/PIN/).fill('1234')
  await game.getByRole('button', { name: /^Apuntarme/ }).click()
  await expect(game.getByText(/está en la lista/)).toBeVisible()
  expect(calls).toContain('cano_apunta'); expect(calls).toContain('cano_liga')
})

test('the phone back button steps through the game before leaving it', async ({ page }) => {
  test.slow(); await league(page); const game = await open(page)
  await game.getByRole('button', { name: /^Historia/ }).click()
  await expect(game.getByRole('heading', { name: 'Historia' })).toBeVisible()
  await page.goBack()
  await expect(game.getByRole('button', { name: /^Historia/ })).toBeVisible()
  await expect(page.locator('.cano-game')).toBeVisible()
})
