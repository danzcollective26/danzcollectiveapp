import { expect, test, type Browser } from '@playwright/test'
import { RealtimeHub } from './helpers/realtimeHub'
import { sentLink, stubShare } from './helpers/share'
import { Turns } from './helpers/turns'
import { mockSupabase } from './helpers/supabase'

const phone = async (browser: Browser, hub: RealtimeHub, url: string, turns = new Turns()) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: 'reduce' })
  await hub.attach(context)
  const page = await context.newPage(); await mockSupabase(page); await turns.serve(page); await stubShare(page)
  // The flat look: this browser has no graphics card for two 3D stages.
  await page.addInitScript(() => localStorage.setItem('danz-clash-setup-v1', JSON.stringify({ mode: 'arcade', look: 'retro', muted: true })))
  // The development server has no rewrites: /tekno is this page of public/.
  await page.goto(url.replace(/^\/tekno(?=\?)/, '/tekno/index.html')); return page
}

test('two phones meet with one tap and a link, fight the same fight and say goodbye', async ({ browser }, info) => {
  test.setTimeout(80_000)
  const hub = new RealtimeHub(), a = await phone(browser, hub, '/?seccion=arcade&juego=tekno-ko')
  await a.getByRole('button', { name: 'CON UN AMIGO' }).click(); await a.screenshot({ path: info.outputPath('friend.png') })
  await a.getByRole('button', { name: 'INVITAR A UN AMIGO' }).click()
  await expect(a.getByText('Esperando a tu amigo')).toBeVisible()
  const code = (await a.locator('.clash-code b').textContent())!, link = await sentLink(a)
  expect(link).toBe(`/tekno?sala=${code}`)
  await a.locator('.clash-online').scrollIntoViewIfNeeded(); await a.screenshot({ path: info.outputPath('room.png') })
  // The invitation link goes straight into the room.
  const b = await phone(browser, hub, link)
  await expect(b.getByText('Tu rival ha llegado')).toBeVisible({ timeout: 15_000 }); await expect(b).not.toHaveURL(/sala=/)
  await b.getByRole('button', { name: /^M\$M/ }).first().click()
  await expect(a.locator('.clash-select-side-1 figcaption')).toContainText('M$M')
  await b.getByRole('button', { name: 'LISTO', exact: true }).click(); await expect(a.getByText('Tu rival está listo.')).toBeVisible()
  await a.screenshot({ path: info.outputPath('ready.png') })
  await a.getByRole('button', { name: 'LISTO', exact: true }).click()
  for (const p of [a, b]) await expect(p.locator('.clash-fight canvas')).toBeVisible({ timeout: 30_000 })
  await expect(a.locator('.clash-side-0 .clash-name')).toContainText('TÚ'); await expect(b.locator('.clash-side-1 .clash-name')).toContainText('TÚ')
  const life = (p: typeof a, i: number) => p.locator(`[data-hp="${i}"]`).evaluate(el => Number((el as HTMLElement).style.getPropertyValue('--v') || 1))
  // Player A walks in and hits until the rival has lost life on both phones.
  await a.keyboard.down('KeyD')
  await expect.poll(async () => { await a.keyboard.press('KeyF', { delay: 60 }); return Math.max(await life(a, 1), await life(b, 1)) }, { timeout: 40_000, intervals: [80] }).toBeLessThan(1)
  await a.keyboard.up('KeyD'); await expect.poll(async () => await life(a, 1) - await life(b, 1), { timeout: 10_000 }).toBe(0)
  await a.screenshot({ path: info.outputPath('fight.png') })
  // Leaving asks first and the fight goes on; the other one is told.
  await b.getByRole('button', { name: 'Pausa' }).click(); await expect(b.getByText('Contra un amigo no hay pausa.')).toBeVisible()
  await b.getByRole('button', { name: 'ABANDONAR' }).click()
  await expect(a.getByRole('dialog', { name: 'Combate cortado' })).toContainText('TU RIVAL SE HA IDO')
  await a.screenshot({ path: info.outputPath('left.png') })
  await a.getByRole('button', { name: 'SALIR AL MENÚ' }).click(); await expect(a.getByRole('button', { name: 'INVITAR A UN AMIGO' })).toBeVisible()
  await a.context().close(); await b.context().close()
})

test('with the online full, the fight waits its turn on both phones and starts by itself', async ({ browser }, info) => {
  test.setTimeout(80_000)
  const hub = new RealtimeHub(), turns = new Turns(1); turns.playing.add('another match')
  const a = await phone(browser, hub, '/?seccion=arcade&juego=tekno-ko', turns)
  await a.getByRole('button', { name: 'CON UN AMIGO' }).click(); await a.getByRole('button', { name: 'INVITAR A UN AMIGO' }).click()
  await expect(a.getByText('Esperando a tu amigo')).toBeVisible()
  const b = await phone(browser, hub, await sentLink(a), turns)
  await expect(b.getByText('Tu rival ha llegado')).toBeVisible({ timeout: 15_000 })
  for (const p of [a, b]) await p.getByRole('button', { name: 'LISTO', exact: true }).click()
  for (const p of [a, b]) await expect(p.getByText('Sois los siguientes')).toBeVisible()
  await a.screenshot({ path: info.outputPath('queue.png') }); await expect(a.locator('.clash-fight')).toHaveCount(0)
  // The other match ends: nobody has to press anything.
  turns.playing.delete('another match')
  for (const p of [a, b]) await expect(p.locator('.clash-fight canvas')).toBeVisible({ timeout: 30_000 })
  expect(turns.playing.size).toBe(1)
  await a.getByRole('button', { name: 'Pausa' }).click(); await a.getByRole('button', { name: 'ABANDONAR' }).click()
  await expect.poll(() => turns.playing.size).toBe(0)
  await a.context().close(); await b.context().close()
})

test('a page that reloads in the middle of a duel comes back to it', async ({ browser }, info) => {
  test.setTimeout(80_000)
  const hub = new RealtimeHub(), a = await phone(browser, hub, '/?seccion=arcade&juego=tekno-ko')
  await a.getByRole('button', { name: 'CON UN AMIGO' }).click(); await a.getByRole('button', { name: 'INVITAR A UN AMIGO' }).click()
  const b = await phone(browser, hub, await sentLink(a)); await expect(b.getByText('Tu rival ha llegado')).toBeVisible({ timeout: 15_000 })
  for (const p of [a, b]) await p.getByRole('button', { name: 'LISTO', exact: true }).click()
  for (const p of [a, b]) await expect(p.locator('.clash-fight canvas')).toBeVisible({ timeout: 30_000 })
  const life = (p: typeof a, i: number) => p.locator(`[data-hp="${i}"]`).evaluate(el => Number((el as HTMLElement).style.getPropertyValue('--v') || 1))
  const hit = async () => { const from = await life(a, 1); await a.keyboard.down('KeyD'); await expect.poll(async () => { await a.keyboard.press('KeyF', { delay: 60 }); return life(a, 1) }, { timeout: 30_000, intervals: [80] }).toBeLessThan(from); await a.keyboard.up('KeyD') }
  await hit(); await b.goto('about:blank')
  await expect(a.getByText('TIEMPO PARA VOLVER')).toBeVisible(); await a.screenshot({ path: info.outputPath('waiting.png') })
  await b.goto('/?seccion=arcade&juego=tekno-ko')
  await expect(b.locator('.clash-fight canvas')).toBeVisible({ timeout: 30_000 }); await expect(b.locator('.clash-side-1 .clash-name')).toContainText('TÚ')
  await expect(a.getByText('TIEMPO PARA VOLVER')).toBeHidden({ timeout: 15_000 })
  await expect.poll(async () => await life(b, 1) < 1 && await life(a, 1) === await life(b, 1), { timeout: 15_000 }).toBe(true)
  await hit(); await expect.poll(async () => await life(a, 1) - await life(b, 1), { timeout: 10_000 }).toBe(0); await b.screenshot({ path: info.outputPath('back.png') })
  await a.context().close(); await b.context().close()
})

test('reloading in the room keeps the seat, and so does the friend who closed the page for a moment', async ({ browser }) => {
  test.setTimeout(80_000)
  const hub = new RealtimeHub(), a = await phone(browser, hub, '/?seccion=arcade&juego=tekno-ko')
  await a.getByRole('button', { name: 'CON UN AMIGO' }).click(); await a.getByRole('button', { name: 'INVITAR A UN AMIGO' }).click()
  const b = await phone(browser, hub, await sentLink(a)); await expect(b.getByText('Tu rival ha llegado')).toBeVisible({ timeout: 15_000 })
  const code = await a.locator('.clash-code b').textContent().catch(() => null)
  await b.goto('about:blank'); await b.goto('/?seccion=arcade&juego=tekno-ko')
  await expect(b.getByText('Tu rival ha llegado')).toBeVisible({ timeout: 30_000 })
  await a.goto('about:blank'); await a.goto('/?seccion=arcade&juego=tekno-ko')
  await expect(a.getByText('Tu rival ha llegado')).toBeVisible({ timeout: 30_000 })
  if (code && await a.locator('.clash-code b').count()) expect(await a.locator('.clash-code b').textContent()).toBe(code)
  for (const p of [a, b]) await p.getByRole('button', { name: 'LISTO', exact: true }).click()
  for (const p of [a, b]) await expect(p.locator('.clash-fight canvas')).toBeVisible({ timeout: 30_000 })
  await expect(a.locator('.clash-signal')).toBeVisible()
  await a.context().close(); await b.context().close()
})
