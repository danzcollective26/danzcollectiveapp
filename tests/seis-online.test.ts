import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inviteLink } from '../src/arcade/invite.ts'
import { cleanAlias, cleanCode, entryCue, freshEntries, logLine, present, roomError, secondsLeft, seatNames, toState, validCode, type RoomView } from '../src/arcade/seis/online.ts'

const view: RoomView = {
  id: 'r', code: 'K7QXP', game: 'seis', status: 'playing', seats: 3, bots: true, version: 4, round: 1,
  deadline: '2026-12-13T10:00:45.000Z', now: '2026-12-13T10:00:00.000Z', host: true, me: 1,
  players: [{ alias: 'ANA', seat: 0, me: false, host: true, wins: 2, left: false }, { alias: 'BEA', seat: 1, me: true, host: false, wins: 0, left: false }],
  game_state: {
    phase: 'seis', current: 0, actor: 1, direction: 1, color: 2, lock: null, discard: [12, 3], deck: 60, step: 9, winner: null, capped: false,
    seats: [{ seat: 0, bot: false, cards: 5, shield: false, skip: false, blind: false, said: false }, { seat: 1, bot: false, cards: 1, shield: false, skip: false, blind: false, said: false }, { seat: 2, bot: true, cards: 6, shield: true, skip: false, blind: false, said: false }],
    hand: [27], legal: [], wish: [], strobe: [], give: null, log: [{ n: 1, seat: 0, a: 'p12', top: 12, color: 2, cards: [5, 2, 6] }, { n: 2, seat: 2, a: 'd', top: 12, color: 2, cards: [5, 2, 7] }],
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
  assert.deepEqual(seatNames(view), ['ANA', 'BEA', 'VINILO TORCIDO'])
  assert.equal(toState({ ...view, game_state: null }), null)
})

test('codes, names, links and the turn clock are cleaned for the phone', () => {
  assert.equal(cleanCode(' k7-qxp9 '), 'K7QXP')
  assert.equal(validCode('K7QXP'), true)
  assert.equal(validCode('K7QX0'), false, 'sin 0 ni O ni I ni 1 para no confundir')
  assert.equal(cleanAlias(' <laura@> '), 'LAURA')
  assert.equal(inviteLink('seis', 'K7QXP', 'https://danz.example'), 'https://danz.example/?seccion=arcade&juego=seis&sala=K7QXP')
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
  assert.equal(roomError('55000', 'Room not playing'), 'La partida ya ha terminado.')
  assert.equal(roomError('55000', 'Room busy'), 'La mesa está ocupada; prueba en un momento.')
  assert.match(roomError('40001'), /ha cambiado/)
})

test('other people\'s moves are replayed once, in order, with their own sound', () => {
  const log = view.game_state!.log
  assert.deepEqual(freshEntries(log, 0, 1).map(entry => entry.n), [1, 2])
  assert.deepEqual(freshEntries(log, 1, 1).map(entry => entry.n), [2], 'lo ya visto no se repite')
  assert.deepEqual(freshEntries(log, 0, 2).map(entry => entry.n), [1], 'tus propias jugadas no se repiten')
  assert.equal(entryCue({ ...log[0], a: 'p12' }), 'card')
  assert.equal(entryCue({ ...log[0], a: 'p75' }), 'special')
  assert.equal(entryCue({ ...log[0], a: 'd' }), 'draw')
  assert.equal(entryCue({ ...log[0], a: 's' }), 'seis')
})

test('someone who leaves mid-game keeps their name but Yeppo plays the seat', () => {
  const gone: RoomView = { ...view, players: [{ ...view.players[0], left: true }, view.players[1]], game_state: { ...view.game_state!, seats: view.game_state!.seats.map(seat => seat.seat === 0 ? { ...seat, bot: true } : seat) } }
  assert.equal(seatNames(gone)[0], 'ANA (YEPPO)')
  assert.deepEqual(present(gone).map(player => player.alias), ['BEA'])
})
