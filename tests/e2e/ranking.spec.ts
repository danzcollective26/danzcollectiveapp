import { expect, test, type Page } from '@playwright/test'
import { installMockSession, supabaseHost } from './helpers/supabase'

/** The rules live in tests/arcade-ranking-database.test.ts; here the server is only a small memory. */
const serve = async (page: Page, taken: string[] = []) => {
  let alias: string | null = null
  const marks: Record<string, number> = {}, sent: { p_board: string; p_score: number }[] = []
  await installMockSession(page)
  await page.route(`${supabaseHost}/rest/v1/rpc/arcade_*`, route => {
    const name = new URL(route.request().url()).pathname.split('/').pop(), a = route.request().postDataJSON() ?? {}
    if (name === 'arcade_me') return route.fulfill({ json: alias })
    if (name === 'arcade_join') { if (taken.includes(a.p_alias)) return route.fulfill({ status: 409, json: { code: '23505', message: 'duplicate' } }); alias = a.p_alias; return route.fulfill({ json: alias }) }
    if (name === 'arcade_leave') { alias = null; for (const k of Object.keys(marks)) delete marks[k]; return route.fulfill({ json: true }) }
    if (name === 'arcade_save') { sent.push(a); if (alias) marks[a.p_board] = Math.max(marks[a.p_board] ?? 0, a.p_score); return route.fulfill({ json: alias !== null }) }
    const rows = [{ alias: 'Roncero', score: 2000, me: false }, { alias: 'Chicharro', score: 900, me: false }, ...(alias && marks[a.p_board] ? [{ alias, score: marks[a.p_board]!, me: true }] : [])].sort((x, y) => y.score - x.score).map((r, i) => ({ place: i + 1, ...r }))
    const mine = rows.find(r => r.me)
    return route.fulfill({ json: { total: rows.length, rows, mine: mine ? { place: mine.place, score: mine.score } : null } })
  })
  return sent
}
type Fuga = { __jackFuga: { game: { score: number; fuses: number; phase: string; phaseT: number } } }
const end = async (page: Page, score: number) => {
  await page.goto('/?seccion=arcade&juego=jack'); await page.locator('.lobby-play').click()
  await expect(page.locator('.fuga')).toHaveAttribute('data-phase', 'play', { timeout: 20_000 })
  await page.evaluate(score => { const g = (window as unknown as Fuga).__jackFuga.game; g.score = score; g.fuses = 0; g.phase = 'crash'; g.phaseT = 5000 }, score)
  const card = page.getByRole('dialog', { name: 'Fin de la fuga' }); await expect(card).toBeVisible({ timeout: 20_000 }); return card
}

test('joining from the end of a game sends that run and shows the place; nothing goes out before', async ({ page }, info) => {
  test.slow()
  const sent = await serve(page, ['Roncero']), card = await end(page, 1234)
  await card.getByRole('button', { name: 'ENTRAR EN LA CLASIFICACIÓN' }).click()
  expect(sent).toEqual([])
  const sheet = page.getByRole('dialog', { name: 'CLASIFICACIÓN' }), enter = sheet.getByRole('button', { name: 'ENTRAR CON ESTA MARCA' })
  await expect(sheet.getByText('Chicharro')).toBeVisible()
  // The keys of the game underneath (P pauses, arrows steer) are plain letters here.
  await sheet.getByLabel('Tu alias en las tablas').click(); await page.keyboard.type('Roncero')
  await expect(enter).toBeDisabled(); await sheet.getByRole('checkbox').check()
  await page.screenshot({ path: info.outputPath('join.png') })
  await enter.click(); await expect(sheet.getByText('Ese alias ya lo lleva alguien')).toBeVisible()
  await sheet.getByLabel('Tu alias en las tablas').fill('Pepa P'); await enter.click()
  await expect(sheet.locator('li[data-me]')).toContainText('Pepa P'); await expect(sheet.locator('li[data-me]')).toContainText('1234')
  expect(sent[0]).toMatchObject({ p_board: 'jack-fuga', p_score: 1234 })
  await page.screenshot({ path: info.outputPath('table.png') })
  await page.keyboard.press('Escape'); await expect(sheet).toHaveCount(0)
  await expect(card.getByRole('button', { name: '2.º DE 3 ESTA SEMANA' })).toBeVisible()
  await page.screenshot({ path: info.outputPath('end.png') })
})

test('the lobby and the library open the tables, Back closes them, and leaving erases you', async ({ page }, info) => {
  await serve(page)
  await page.goto('/?seccion=arcade&juego=operacion-bafle')
  await expect(page.getByRole('button', { name: 'CLASIFICACIÓN' })).toBeVisible(); await page.screenshot({ path: info.outputPath('lobby.png') })
  await page.getByRole('button', { name: 'CLASIFICACIÓN' }).click()
  const sheet = page.getByRole('dialog', { name: 'CLASIFICACIÓN' })
  await sheet.getByRole('button', { name: 'El metro' }).click(); await expect(sheet.getByText('Roncero')).toBeVisible()
  await page.goBack(); await expect(sheet).toHaveCount(0); await expect(page.locator('.lobby-play')).toBeVisible()
  await page.goto('/?seccion=arcade'); await page.getByRole('button', { name: 'Clasificaciones' }).click()
  await sheet.getByRole('combobox').selectOption({ label: 'Shangó' }); await expect(sheet.getByText('Roncero')).toBeVisible()
  await sheet.getByLabel('Tu alias en las tablas').fill('Pepa'); await sheet.getByRole('checkbox').check(); await sheet.getByRole('button', { name: 'ENTRAR EN LAS TABLAS' }).click()
  await expect(sheet.getByText('Sales como')).toBeVisible(); await page.screenshot({ path: info.outputPath('library.png') })
  await sheet.getByRole('button', { name: 'BORRARME' }).click(); await sheet.getByRole('button', { name: 'SÍ, BORRARME' }).click()
  await expect(sheet.getByLabel('Tu alias en las tablas')).toBeVisible()
})

test('without an account the tables lead to it and the game stays playable', async ({ page }) => {
  await page.route(`${supabaseHost}/**`, r => r.fulfill({ status: 503, json: {} }))
  await page.goto('/?seccion=arcade&juego=la-maleta')
  await page.getByRole('button', { name: 'CLASIFICACIÓN' }).click()
  await expect(page.getByRole('link', { name: 'ENTRAR EN MI CUENTA' })).toBeVisible()
  await page.getByRole('button', { name: 'Cerrar' }).click(); await expect(page.locator('.lobby-play')).toBeEnabled()
})
