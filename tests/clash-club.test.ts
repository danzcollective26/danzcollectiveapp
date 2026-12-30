import assert from 'node:assert/strict'
import test from 'node:test'
import { createCpu, cpuInput } from '../src/arcade/clash/ai.ts'
import { LINES, OWN, WHO, canDye, cardOf, countFeats, dress, newFeats, parseClub, rivalOf, signCard, starsOf, trialsOf, type ClubSave } from '../src/arcade/clash/club.ts'
import { NO_INPUT, createClash, stepClash, type ClashEvent, type ClashInput, type ClashState } from '../src/arcade/clash/engine.ts'
import { FIGHTERS, FIGHTER_IDS } from '../src/arcade/clash/fighters.ts'

const N = { ...NO_INPUT }
/** A strong blow at `first`, and one GOLPE at `then`; nothing else is pressed. */
function chain(p1: typeof FIGHTER_IDS[number], then: number, extra: number[] = []) {
  const s = createClash({ p1, p2: 'chicharro', training: true }), events: ClashEvent[] = []
  s.fighters[0].x = 600; s.fighters[1].x = 755
  for (let i = 1; i < 140; i++) {
    const input: ClashInput = i === 30 ? { ...N, x: 1, a: true } : i === then || extra.includes(i) ? { ...N, a: true } : N
    stepClash(s, [input, N]); events.push(...s.events)
  }
  return { s, events, encore: events.some(e => e.type === 'encore'), hits: events.filter(e => e.type === 'hit' && e.player === 0) }
}

test('REMATE A COMPÁS: after a strong blow, one GOLPE on the next beat lifts the rival, with all 12 fighters', () => {
  for (const id of FIGHTER_IDS) for (const at of [57, 60, 63]) {
    const { encore, hits } = chain(id, at)
    assert.ok(encore && hits.length === 2 && hits[1].encore, `${id} a ${at}: ${encore} ${hits.length}`)
    assert.ok(hits[1].value! > hits[0].value!, `${id}: el remate pega más que el fuerte`)
  }
})

test('REMATE A COMPÁS: out of time, or hammering the button, it never comes out', () => {
  for (const id of FIGHTER_IDS) {
    for (const at of [46, 50, 53, 67, 70]) assert.ok(!chain(id, at).encore, `${id} a ${at}`)
    assert.ok(!chain(id, 60, [48, 52, 56]).encore, `${id} machacando`)
  }
})

test('hitting the same button on every beat still loses against the hard CPU', () => {
  let wins = 0, games = 0
  for (const [i, p1] of FIGHTER_IDS.entries()) for (let seed = 0; seed < 3; seed++) {
    const s = createClash({ p1, p2: FIGHTER_IDS[(i + 1 + seed * 4) % 12] }), cpu = createCpu(1, 'dificil', seed * 31 + 7)
    for (let n = 0; n < 40000 && s.phase !== 'over'; n++) {
      const [me, rival] = s.fighters, toward = rival.x > me.x ? 1 : -1
      stepClash(s, [{ ...N, x: toward, a: Math.abs(rival.x - me.x) <= 185 && s.frame % 30 < 3 }, cpuInput(cpu, s)])
    }
    games++; if (s.winner === 0) wins++
  }
  assert.ok(wins / games <= 0.25, `gana ${wins} de ${games}`)
})

const report = (me: typeof FIGHTER_IDS[number], more = {}) => ({ me, foe: FIGHTER_IDS.find(id => id !== me && id !== rivalOf(me))!, won: true, lost: 1, level: 1, feats: newFeats(), ...more })

test('the card counts wins, losses and rivals, and each trial gives its prize once', () => {
  let save: ClubSave = {}, news: number[]
  for (const expected of [[], [], [0], []]) { ({ save, news } = signCard(save, report('mesm'))); assert.deepEqual(news, expected) }
  assert.equal(cardOf(save, 'mesm').wear.dye, 1)
  ;({ save, news } = signCard(save, report('mesm', { foe: 'monolito', won: false, feats: { own: 2, encores: 2, side: 1 } })))
  assert.deepEqual(news, [1, 2], 'las de habilidad cuentan aunque pierdas')
  ;({ save, news } = signCard(save, report('mesm', { foe: 'monolito' }))); assert.deepEqual(news, [3])
  ;({ save, news } = signCard(save, report('mesm', { lost: 0, level: 0 }))); assert.deepEqual(news, [], 'en fácil no hay oro')
  ;({ save, news } = signCard(save, report('mesm', { lost: 0, level: null }))); assert.deepEqual(news, [4])
  const card = cardOf(save, 'mesm')
  assert.deepEqual([card.wins, card.losses, card.versus.monolito, card.wear], [7, 1, [1, 1], { dye: 3, line: true, pose: true }])
  assert.equal(starsOf(save, 'mesm'), 5); assert.equal(starsOf(save, 'alpixel'), 0)
  assert.deepEqual(parseClub(JSON.stringify(save)), save)
})

test('nobody wears what they have not earned, and a broken card starts clean', () => {
  const forged = parseClub(JSON.stringify({ leonidas: { wins: -4, done: [true], wear: { dye: 3, line: true, pose: true }, versus: { nadie: [1, 2] } } }))
  assert.deepEqual(cardOf(forged, 'leonidas'), { wins: 0, losses: 0, versus: {}, done: [true, false, false, false, false], wear: { dye: 0, line: false, pose: false } })
  assert.equal(cardOf(dress(forged, 'leonidas', { dye: 1 }), 'leonidas').wear.dye, 1)
  assert.ok(!canDye(cardOf(forged, 'leonidas'), 2))
  for (const raw of [null, '', '{', '[]', '7']) assert.deepEqual(parseClub(raw), {})
})

test('each fighter has a description, a line and a trial of their own', () => {
  for (const id of FIGHTER_IDS) {
    assert.ok(WHO[id].length < 100 && LINES[id].length < 42 && LINES[id] !== FIGHTERS[id].quotes.win && trialsOf(id).length === 5, id)
    assert.equal(rivalOf(rivalOf(id)), id)
  }
  assert.equal(new Set(Object.values(OWN).map(o => o[0])).size, 12)
})

test('the own trial of each of the 12 can be done in a real fight', () => {
  // A machine that knows the game plays each one; one fight in a couple of dozen has to be enough.
  const missing: string[] = []
  for (const id of FIGHTER_IDS) {
    let best = 0
    for (let seed = 0; seed < 24 && best < OWN[id][1]; seed++) {
      const s: ClashState = createClash({ p1: id, p2: FIGHTER_IDS[(FIGHTER_IDS.indexOf(id) + 1 + seed) % 12] }), me = createCpu(0, 'dificil', seed * 17 + 3), foe = createCpu(1, 'normal', seed * 31 + 7), feats = newFeats()
      for (let n = 0; n < 40000 && s.phase !== 'over'; n++) { stepClash(s, [cpuInput(me, s), cpuInput(foe, s)]); countFeats(feats, s, s.events, 0) }
      best = Math.max(best, feats.own)
    }
    if (best < OWN[id][1]) missing.push(`${id} ${best}/${OWN[id][1]}`)
  }
  assert.deepEqual(missing, [])
})
