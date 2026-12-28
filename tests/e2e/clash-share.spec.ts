import { expect, test, type Page } from '@playwright/test'
import { cpuInput, createCpu } from '../../src/arcade/clash/ai.ts'
import { createClash } from '../../src/arcade/clash/engine.ts'
import { advance, encodeTape, finale, newTape, record } from '../../src/arcade/clash/replay.ts'

const setup = (page: Page) => page.addInitScript(() => {
  localStorage.setItem('danz-yeppo-welcome-v1', 'done')
  Element.prototype.requestFullscreen = () => Promise.reject(new DOMException('Unsupported', 'NotSupportedError'))
})
/** A whole fight between two machines, as it travels in a link. */
function code() {
  const terms = { daily: null, easy: false }, s = createClash({ p1: 'mesm', p2: 'monolito' }), a = createCpu(0, 1, 3), b = createCpu(1, 1, 8), tape = newTape(['mesm', 'monolito'], 'puerta', terms)
  while (s.phase !== 'over') { const p1 = cpuInput(a, s), p2 = cpuInput(b, s); record(tape, p1, p2); advance(s, terms, p1, p2) }
  return { ver: encodeTape(finale(tape)!.tape), winner: s.winner === 0 ? 'M$M' : 'MONOLITO' }
}

test('a replay link shows the K.O. and then it is your turn', async ({ page }) => {
  test.setTimeout(90_000)
  const { ver, winner } = code()
  await setup(page)
  await page.goto(`/test?seccion=arcade&juego=tekno-ko&ver=${ver}`)
  await expect(page.getByText('Te han enviado el final de esta pelea.')).toBeVisible()
  await page.getByRole('button', { name: 'VER EL K.O.' }).click()
  await expect(page.getByText('REPETICIÓN')).toBeVisible()
  expect(page.url()).not.toContain('ver=')
  const end = page.getByRole('dialog', { name: 'Fin de la repetición' })
  await expect(end.getByRole('heading', { name: `GANA ${winner}` })).toBeVisible({ timeout: 60_000 })
  await end.getByRole('button', { name: `TE TOCA CONTRA ${winner}` }).click()
  await expect(page.locator('.clash-controls')).toBeVisible()
  await expect(page.locator('.clash-level')).toHaveText(/CPU/)
})

test('a broken or old replay link says so and lets you play', async ({ page }) => {
  await setup(page)
  await page.goto('/test?seccion=arcade&juego=tekno-ko&ver=AQAAAAA')
  await expect(page.getByRole('alert')).toContainText('otra versión')
  await page.getByRole('button', { name: 'JUGAR' }).click()
  await expect(page.getByRole('button', { name: /JUGAR AHORA/ })).toBeVisible()
})

test('the big screen invites, lets two people pick and starts the fight', async ({ page }) => {
  test.setTimeout(60_000)
  await setup(page)
  await page.goto('/test?seccion=arcade&juego=tekno-ko&pantalla=grande')
  await expect(page.locator('.clash-night-call')).toHaveText('PULSA UN BOTÓN')
  await expect(page.locator('.clash-night-qr img')).toBeVisible()
  await page.keyboard.press('KeyF', { delay: 60 })
  const pick = page.getByRole('dialog', { name: 'Elegir luchador' })
  await expect(pick).toBeVisible()
  await page.keyboard.press('KeyK', { delay: 60 })
  await expect(pick.getByText('GOLPE: LISTO')).toHaveCount(2)
  await page.keyboard.press('KeyF', { delay: 60 }); await page.keyboard.press('KeyK', { delay: 60 })
  await expect(page.locator('.clash-night[data-phase="fight"]')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: /JUGAR AHORA/ })).toBeVisible()
})
