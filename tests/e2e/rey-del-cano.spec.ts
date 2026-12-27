import { expect, test, type Page } from '@playwright/test'
import { installMockSession } from './helpers/supabase'

// In-page Supabase double: the league functions answer from memory, the rules themselves are covered by tests/rey-del-cano-database.test.ts.
const league = async (page: Page, signedIn = false) => {
  if (signedIn) await installMockSession(page)
  const calls: string[] = []
  await page.route('https://danz-test.supabase.co/**', route => {
    const name = new URL(route.request().url()).pathname.split('/').pop()!
    if (name.startsWith('cano_')) calls.push(name)
    // Without a nickname there is no team yet; with it, the team's key comes back.
    if (name === 'cano_mia') return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(route.request().postDataJSON()?.p_apodo ? 'llave-de-prueba-0000' : null) })
    if (!name.startsWith('cano_') && signedIn) return route.fallback()
    return route.fulfill({ status: name.startsWith('cano_') ? 200 : 503, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: name === 'cano_liga' ? JSON.stringify({ pendiente: true, apodo: 'Ana' }) : '{}' })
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

test('the league asks for the app account and leads to it', async ({ page }) => {
  test.slow(); const calls = await league(page), game = await open(page)
  await game.getByRole('button', { name: /^Liga/ }).click()
  await game.getByRole('button', { name: /^Entrar con mi cuenta/ }).click()
  await expect(page.locator('.cano-game')).toHaveCount(0)
  await expect(page).toHaveURL(/seccion=cuenta/)
  expect(calls).toEqual([])
})

test('with the account open, joining takes only a nickname', async ({ page }) => {
  test.slow(); const calls = await league(page, true), game = await open(page)
  await game.getByRole('button', { name: /^Liga/ }).click()
  await game.getByLabel('Tu apodo en la liga').fill('Ana')
  await expect(game.getByLabel(/PIN/)).toHaveCount(0)
  await game.getByRole('button', { name: /^Apuntarme/ }).click()
  await expect(game.getByText(/está en la lista/)).toBeVisible()
  expect(calls).toContain('cano_mia'); expect(calls).toContain('cano_liga')
})

test('the character catalogue is searched and dresses the player', async ({ page }) => {
  test.slow(); await league(page); const game = await open(page)
  await game.locator('body').evaluate(() => { location.hash = '#plantilla' })
  await game.getByRole('button', { name: 'Empezar' }).click()
  await game.getByRole('radio', { name: 'Animales' }).click()
  await expect(game.locator('#eCat [data-per="tiburon"]')).toBeVisible()
  await game.getByLabel('Buscar personaje').fill('FONTANERO')
  await expect(game.locator('#eCat [data-per]')).toHaveCount(1)
  await game.locator('#eCat [data-per="fontanero"]').click()
  await expect(game.locator('#eCat [data-per="fontanero"]')).toHaveAttribute('aria-checked', 'true')
})

test('the phone back button steps through the game before leaving it', async ({ page }) => {
  test.slow(); await league(page); const game = await open(page)
  await game.getByRole('button', { name: /^Historia/ }).click()
  await expect(game.getByRole('heading', { name: 'Historia' })).toBeVisible()
  await page.goBack()
  await expect(game.getByRole('button', { name: /^Historia/ })).toBeVisible()
  await expect(page.locator('.cano-game')).toBeVisible()
})
