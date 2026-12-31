import { FIGHTERS } from '../src/arcade/clash/fighters.ts'
import { fightOnly } from '../src/arcade/clash/room.ts'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cpuInput, createCpu } from '../src/arcade/clash/ai.ts'
import { dailyFor, startDailyRound } from '../src/arcade/clash/daily.ts'
import { clashSignature, createClash, type ClashState } from '../src/arcade/clash/engine.ts'
import { Player, advance, cutIntro, decodeTape, encodeTape, finale, framesOf, newTape, record, type Tape, type Terms } from '../src/arcade/clash/replay.ts'

function fight(terms: Terms, fighters: Tape['fighters'], skip: number, seed: number): { tape: Tape; end: ClashState } {
  const s = createClash({ p1: fighters[0], p2: fighters[1] }), a = createCpu(0, 1.2, seed), b = createCpu(1, 1, seed + 9), tape = newTape(fighters, 'puerta', terms)
  if (terms.daily) startDailyRound(s, terms.daily)
  for (let n = 0; s.phase !== 'over' && n < 18000; n++) {
    if (skip && n === skip && cutIntro(s)) tape.skip = n
    const p1 = cpuInput(a, s), p2 = cpuInput(b, s)
    record(tape, p1, p2); advance(s, terms, p1, p2)
  }
  return { tape, end: s }
}

test('a fight told only with buttons ends exactly the same after travelling in a link', () => {
  const sizes: number[] = []
  for (let seed = 1; seed <= 12; seed++) {
    const { tape, end } = fight({ daily: null, easy: seed % 2 === 0 }, seed % 3 ? ['mesm', 'monolito'] : ['tomyhawk', 'alpixel'], seed % 4 ? 20 + seed : 0, seed * 31)
    const last = finale(tape); assert.ok(last); assert.equal(last.winner, end.winner)
    for (const whole of [tape, last.tape]) {
      const code = encodeTape(whole), back = decodeTape(code)
      assert.ok(back && back !== 'old'); assert.deepEqual(back, whole)
      const p = new Player(back); while (p.n < framesOf(back)) p.step()
      assert.equal(clashSignature(p.state), clashSignature(end))
      if (whole !== tape) { sizes.push(code.length); assert.ok(last.ko > 300 && last.ko < framesOf(back)) }
    }
  }
  console.log('link sizes', sizes.join(' '))
  assert.ok(Math.max(...sizes) < 1800)
})

test('the daily rule is part of the replay', () => {
  for (const day of ['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']) {
    const daily = dailyFor(day), { tape, end } = fight({ daily, easy: true }, daily.fighters, 0, daily.seed)
    const back = decodeTape(encodeTape(tape)); assert.ok(back && back !== 'old'); assert.equal(back.day, day)
    assert.equal(finale(finale(back)!.tape)?.winner, end.winner, daily.rule)
  }
})

test('broken, foreign or old links never open a fight', () => {
  const { tape } = fight({ daily: null, easy: false }, ['roncero', 'juanfranela'], 0, 5), code = encodeTape(tape)
  for (const bad of ['', 'hola que tal', code.slice(0, -4), `${code}AAAA`, 'A'.repeat(20000), '%%%']) assert.ok(!decodeTape(bad) || decodeTape(bad) === 'old', bad.slice(0, 20))
  assert.equal(decodeTape(`B${code.slice(1)}`), 'old')
  // Cut in the middle of the fight: it opens, but there is no end to show.
  assert.equal(finale({ ...tape, runs: [[5, 60], [5, 60]] }), null)
})

test('changing a phrase, a name or a colour keeps the fights already sent; changing a number does not', () => {
  const of = (change: object) => JSON.stringify({ ...FIGHTERS.mesm, ...change }, fightOnly), now = of({})
  assert.equal(of({ name: 'Otro', color: '#000000', quotes: { intro: 'a', win: 'b', super: 'c' }, perk: { ...FIGHTERS.mesm.perk, name: 'x', how: 'y' } }), now)
  assert.notEqual(of({ walk: FIGHTERS.mesm.walk + 0.1 }), now)
  const { moves } = FIGHTERS.mesm
  assert.notEqual(of({ moves: { ...moves, jab: { ...moves.jab, level: 'low' } } }), now)
})
