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

test('SUPERA ESTE K.O.: a link with a mark puts you in the same last round, one all', async ({ page }) => {
  test.setTimeout(60_000)
  const { ver } = code()
  await setup(page)
  await page.goto(`/test?seccion=arcade&juego=tekno-ko&ver=${ver}&nivel=2`)
  await expect(page.locator('.clash-dare')).toContainText(/\d+ PUNTOS/)
  await page.getByRole('button', { name: 'SUPERA ESTE K.O.' }).click()
  await expect(page.locator('.clash-controls')).toBeVisible()
  await expect(page.locator('.clash-level')).toHaveText(/DURO/)
  expect(page.url()).not.toMatch(/ver=|nivel=/)
})

test('LA LISTA DEL CLUB adds up the twelve and opens the card of each one', async ({ page }) => {
  await setup(page)
  await page.addInitScript(() => {
    localStorage.setItem('danz-clash-club-v1', JSON.stringify({ mesm: { wins: 5, versus: {}, done: [true, true, false, false, false], wear: { dye: 0 } } }))
    localStorage.setItem('danz-clash-arcade-v1', JSON.stringify({ climbs: {}, cleared: { mesm: 1 } }))
  })
  await page.goto('/test?seccion=arcade&juego=tekno-ko')
  await page.getByRole('button', { name: /LISTA DEL CLUB/ }).click()
  const list = page.getByRole('region', { name: 'La lista del club' })
  await expect(list.locator('.clash-roll-top')).toContainText('2 de 60 estrellas'); await expect(list.locator('.clash-roll-top')).toContainText('EN LA COLA')
  await expect(list.locator('.clash-roll-list button')).toHaveCount(12)
  await list.getByRole('button', { name: 'M$M: 2 de 5 estrellas, ARCADE completado' }).click()
  await expect(page.getByRole('region', { name: 'Carné del club de M$M' })).toBeVisible()
  await page.goBack(); await expect(list).toBeVisible()
  await page.goBack(); await expect(page.getByRole('button', { name: /JUGAR AHORA/ })).toBeVisible()
})

test('APRENDE has the class of the fighter you picked, and it goes on where it was left', async ({ page }) => {
  test.setTimeout(60_000)
  await setup(page)
  await page.addInitScript(() => {
    localStorage.setItem('danz-clash-setup-v1', JSON.stringify({ mode: 'training', fighters: ['mesm', 'roncero'], controls: ['wasd', 'arrows'], muted: true }))
    localStorage.setItem('danz-clash-class-v1', JSON.stringify({ base: 10, mesm: 1 }))
  })
  await page.goto('/test?seccion=arcade&juego=tekno-ko')
  await page.getByText('CAMBIAR', { exact: true }).first().click()
  await page.getByText('APRENDE', { exact: true }).first().click()
  await page.getByRole('button', { name: /LA DE M\$M/ }).click()
  await page.getByRole('button', { name: /JUGAR AHORA/ }).click()
  await expect(page.locator('.clash-trial')).toContainText('INVERSIÓN', { timeout: 30_000 })
})
