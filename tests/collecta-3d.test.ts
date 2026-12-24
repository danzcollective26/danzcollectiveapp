import test from 'node:test'
import assert from 'node:assert/strict'
import { fitFrustum, shouldTurn } from '../src/arcade/collecta3d/framing.ts'
import { worldDirection } from '../src/arcade/versusView.ts'
import { createArena } from '../src/arcade/arena/engine.ts'
import { dailySetup } from '../src/arcade/arena/collectaSession.ts'
import { parseStyle } from '../src/arcade/arena/style.ts'

test('la pista se gira solo cuando así las casillas salen más grandes', () => {
  assert.equal(shouldTurn(382, 515, 9.9, 7.9), true, 'móvil en vertical')
  assert.equal(shouldTurn(312, 230, 9.9, 7.9), false, 'móvil muy corto')
  assert.equal(shouldTurn(676, 376, 9.9, 7.9), false, 'apaisado')
  assert.equal(shouldTurn(382, 515, 880 / 60, 10), true, 'persecución en vertical')
})
test('el encuadre deja todos los puntos dentro y toca los bordes', () => {
  const points = [[-4, -3, 0], [4, -3, 0], [-4, 3, -2], [4, 3, -2], [1, 3.6, -1.5]].map(([x, y, z]) => ({ x, y, z })), tanX = .18, tanY = .23
  const eye = fitFrustum(points, tanX, tanY)
  const reach = points.map(p => Math.max(Math.abs(p.x - eye.x) / ((eye.z - p.z) * tanX), Math.abs(p.y - eye.y) / ((eye.z - p.z) * tanY)))
  assert.ok(reach.every(r => r <= 1 + 1e-9)); assert.ok(Math.max(...reach) > .999)
})
test('con la pista girada, arriba en el mando de cada extremo es avanzar hacia el rival', () => {
  // Turned view: map +x points to the top of the phone and map +y to its right.
  assert.equal(worldDirection('up', 0, true), 'right'); assert.equal(worldDirection('right', 0, true), 'down')
  assert.equal(worldDirection('up', 1, true), 'left'); assert.equal(worldDirection('right', 1, true), 'up')
})
test('el reto diario siempre se puede cerrar con tres estrellas sin perder ronda', () => {
  for (let i = 0; i < 180; i++) {
    const setup = dailySetup(new Date(2026, 11, 1 + i)), crates = [1, 2].map(round => createArena(setup.seed!, round, [], setup.rules).tiles.filter(t => t === 2).length)
    assert.ok(crates[0] + crates[1] >= setup.crateGoal!, `${setup.title} en ${setup.rules.stage}: ${crates} para ${setup.crateGoal}`)
  }
})
test('la imagen del juego es 3D salvo que se elija arcade retro', () => {
  assert.equal(parseStyle(null), '3d'); assert.equal(parseStyle('otra'), '3d'); assert.equal(parseStyle('retro'), 'retro')
})
