import assert from 'node:assert/strict'
import { test } from 'node:test'
import { NO_INPUT, type ClashInput } from '../src/arcade/clash/engine.ts'
import { FIGHTER_IDS } from '../src/arcade/clash/fighters.ts'
import { PICK, RESULT, fightersOf, newNight, settle, stepNight, toShow, type Night } from '../src/arcade/clash/night.ts'
import { merge, readPad } from '../src/arcade/clash/pads.ts'

const N = NO_INPUT, A: ClashInput = { ...N, a: true }, B: ClashInput = { ...N, b: true }, dice = () => 0.4
const start = () => { const n = newNight(); toShow(n, dice); stepNight(n, [N, N], dice); return n }
/** A tap: down and up. */
const tap = (n: Night, p1: ClashInput, p2: ClashInput = N) => { stepNight(n, [p1, p2], dice); stepNight(n, [N, N], dice) }
const wait = (n: Night, frames: number) => { for (let i = 0; i < frames; i++) stepNight(n, [N, N], dice) }

test('any button turns the show into the pick, and two ready players fight', () => {
  const n = start(); assert.equal(n.phase, 'show'); assert.notEqual(...fightersOf(n))
  tap(n, A); assert.equal(n.phase, 'pick'); assert.deepEqual(n.seats.map(s => s.taken), [true, false])
  tap(n, N, A); assert.ok(n.seats[1].taken && !n.seats[1].ready)
  const from = n.seats[0].at; tap(n, { ...N, x: 1 }); tap(n, { ...N, y: 1 }); assert.notEqual(n.seats[0].at, from)
  tap(n, A); tap(n, B); assert.equal(n.seats[0].ready, false)
  tap(n, A); tap(n, N, A); assert.equal(n.phase, 'fight'); assert.equal(n.cpu, null)
})

test('the winner stays with the same fighter and the streak grows', () => {
  const n = start(); tap(n, A, A); tap(n, A, A); assert.equal(n.phase, 'fight')
  settle(n, 1); assert.equal(n.streak, 1); const [, champ] = fightersOf(n)
  wait(n, RESULT); assert.equal(n.phase, 'pick'); assert.deepEqual(n.seats.map(s => s.taken), [false, true])
  tap(n, N, { ...N, x: 1 }); assert.equal(fightersOf(n)[1], champ)
  tap(n, A); tap(n, A, A); assert.equal(n.phase, 'fight')
  settle(n, 1); assert.equal(n.streak, 2); assert.deepEqual(n.best, { id: champ, streak: 2 })
  wait(n, RESULT); tap(n, A); tap(n, A, A); settle(n, 0); assert.equal(n.streak, 1); assert.equal(n.champ, 0); assert.equal(n.best?.streak, 2)
})

test('somebody alone fights the machine, and an empty seat goes back to the show', () => {
  const n = start(); tap(n, A); wait(n, PICK); assert.equal(n.phase, 'fight'); assert.equal(n.cpu, 1); assert.notEqual(...fightersOf(n))
  settle(n, 1); assert.equal(n.champ, null); wait(n, RESULT + PICK + 2); assert.equal(n.phase, 'show')
  // The champion leaves without saying anything.
  tap(n, A); wait(n, PICK); settle(n, 0); assert.equal(n.champ, 0); wait(n, RESULT + PICK + 2); assert.equal(n.phase, 'show'); assert.equal(n.champ, null)
  assert.equal(n.best?.streak, 1)
  settle(n, 'draw'); assert.equal(n.champ, null)
})

test('a pad says the same as the keyboard', () => {
  const pad = (axes: number[], ...on: number[]) => readPad({ axes, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: on.includes(i), touched: false, value: 0 })) })
  assert.deepEqual(pad([0, 0]), N)
  assert.deepEqual(pad([0.9, 0.9], 0), { x: 1, y: 1, a: true, b: false, c: false })
  assert.deepEqual(pad([0.1, -0.5], 14, 1, 5), { x: -1, y: 0, a: false, b: true, c: true })
  assert.deepEqual(merge({ ...N, x: 1 }, { ...N, x: 1, c: true }), { ...N, x: 1, c: true })
  assert.equal(FIGHTER_IDS.length, 12)
})
