import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cleanAlias, cleanCode, logLine, roomError, roomLink, secondsLeft, seatNames, toState, validCode, type RoomView } from '../src/arcade/seis/online.ts'

const view: RoomView = {
  id: 'r', code: 'K7QXP', game: 'seis', status: 'playing', seats: 3, bots: true, version: 4, round: 1,
  deadline: '2026-12-13T10:00:45.000Z', now: '2026-12-13T10:00:00.000Z', host: true, me: 1,
  players: [{ alias: 'ANA', seat: 0, me: false, host: true }, { alias: 'BEA', seat: 1, me: true, host: false }],
  game_state: {
    phase: 'seis', current: 0, actor: 1, direction: 1, color: 2, lock: null, discard: [12, 3], deck: 60, step: 9, winner: null, capped: false,
    seats: [{ seat: 0, bot: false, cards: 5, shield: false, skip: false, blind: false, said: false }, { seat: 1, bot: false, cards: 1, shield: false, skip: false, blind: false, said: false }, { seat: 2, bot: true, cards: 6, shield: true, skip: false, blind: false, said: false }],
    hand: [27], legal: [], wish: [], strobe: [], give: null, log: [{ seat: 0, a: 'p12' }, { seat: 2, a: 'd' }],
  },
}

test('the server view becomes a table where other hands are only card backs', () => {
  const state = toState(view)!
  assert.deepEqual(state.players[1].hand, [27])
  assert.deepEqual(state.players[0].hand, [-1, -1, -1, -1, -1])
  assert.equal(state.players[2].ai, true)
  assert.equal(state.players[2].shield, true)
  assert.equal(state.color, 'rosa')
  assert.equal(state.caller, 1, 'en la fase SEIS canta quien tiene una carta, no quien tiene el turno')
  assert.deepEqual(seatNames(view), ['ANA', 'BEA', 'LIMA SUELTA'])
  assert.equal(toState({ ...view, game_state: null }), null)
})

test('codes, names, links and the turn clock are cleaned for the phone', () => {
  assert.equal(cleanCode(' k7-qxp9 '), 'K7QXP')
  assert.equal(validCode('K7QXP'), true)
  assert.equal(validCode('K7QX0'), false, 'sin 0 ni O ni I ni 1 para no confundir')
  assert.equal(cleanAlias(' <laura@> '), 'LAURA')
  assert.equal(roomLink('https://danz.example', 'K7QXP'), 'https://danz.example/?seccion=arcade&juego=seis&sala=K7QXP')
  const fetched = Date.parse('2026-12-13T10:00:05.000Z') // el móvil va 5 s adelantado
  assert.equal(secondsLeft(view, fetched + 10_000, fetched), 35)
  assert.equal(secondsLeft({ ...view, deadline: null }, fetched, fetched), null)
})

test('each move in the log reads as a sentence and errors are explained', () => {
  const names = ['ANA', 'BEA', 'LIMA SUELTA']
  assert.match(logLine(names, { seat: 0, a: 'p12' }), /^ANA juega /)
  assert.equal(logLine(names, { seat: 2, a: 'd' }), 'LIMA SUELTA roba.')
  assert.equal(logLine(names, { seat: 1, a: 's' }), '¡BEA canta SEIS!')
  assert.equal(logLine(names, { seat: 1, a: 'a0' }), 'BEA hace panas con ANA.')
  assert.equal(logLine(names, { seat: 0, a: 'y-' }), 'ANA no exige nada.')
  assert.equal(roomError('53400'), 'Esa mesa ya está llena.')
  assert.equal(roomError('P0002'), 'No hay ninguna mesa con ese código.')
  assert.equal(roomError('55000', 'Room already playing'), 'Esa mesa ya ha empezado.')
})
