import assert from 'node:assert/strict'
import test from 'node:test'
import { CHEERS, CUE_LEN, CUE_WAIT, WAVE_GAP, cheerOf, line, nextCue, quiet, swell, wave, type CheerKind } from '../src/arcade/pinball/cues.ts'
import { PRIORITY, type GameEvent } from '../src/arcade/pinball/scoring.ts'

/** Everything heard when these prizes arrive at these seconds. */
function heard(calls: [number, GameEvent[]][], until = 12) {
  let l = quiet(); const out: [GameEvent, number][] = [], left = [...calls]
  for (let i = 0; i <= until * 100; i++) {
    const t = i / 100
    while (left.length && left[0][0] <= t) l = line(l, left.shift()![1], t)
    const n = nextCue(l, t); l = n.line; if (n.play) out.push([n.play, t])
  }
  return out
}
test('a shot that wins three things is heard as three things, one after another', () => {
  const got = heard([[0, ['super', 'modeDone', 'mission']]])
  assert.deepEqual(got.map(g => g[0]), ['super', 'modeDone', 'mission'])
  got.slice(1).forEach((g, i) => assert.ok(g[1] - got[i][1] >= CUE_LEN[got[i][0]]! - 0.02, `${g[0]} waits its turn`))
})
test('what matters more takes over; the rest waits, is not repeated, and is forgotten when it is late', () => {
  assert.deepEqual(heard([[0, ['lanes']], [0.1, ['multiball']]]), [['lanes', 0], ['multiball', 0.1]])
  assert.deepEqual(heard([[0, ['multiball']], [0.2, ['jackpot']], [0.3, ['jackpot']]]).map(g => g[0]), ['multiball', 'jackpot'])
  assert.equal(heard([[0, ['multiball']], [0.1, ['super', 'jackpot', 'level', 'mission']]]).length, 3, 'two wait at most')
  assert.deepEqual(heard([[0, ['bonus', 'over']]]).map(g => g[0]), ['bonus', 'over'])
  assert.deepEqual(heard([[0, ['jackpot', 'mission', 'level']], [0.1, ['lostBall', 'over']]]).map(g => g[0]), ['jackpot', 'lostBall', 'over'])
  assert.ok(CUE_WAIT > Math.max(...Object.values(CUE_LEN)))
})
test('shots without a prize sound of their own never block the line', () => {
  assert.deepEqual(heard([[0, ['ramp', 'letter', 'bossHit', 'kickback']], [0.01, ['lanes']]]).map(g => g[0]), ['lanes'])
  for (const e of PRIORITY) if (!['ramp', 'letter', 'bossHit', 'kickback'].includes(e)) assert.ok(CUE_LEN[e], `${e} has a sound`)
})
test('the wave of light starts where it happened, travels, ends, and never flashes three times a second', () => {
  for (const kind of Object.keys(CHEERS) as CheerKind[]) {
    assert.ok(wave(kind, 5, 0) > 0.9); assert.equal(wave(kind, 5, 400), 0); assert.ok(wave(kind, 444, 400) > 0.9)
    assert.equal(wave(kind, CHEERS[kind].ms + 1, 300), 0); assert.equal(swell(kind, CHEERS[kind].ms), 0)
    for (const dist of [0, 200, 500]) {
      const ups: number[] = []; let on = false
      for (let t = 0; t <= CHEERS[kind].ms; t += 5) { const lit = wave(kind, t, dist) > 0.05; if (lit && !on) ups.push(t); on = lit }
      ups.forEach((t, i) => { if (i > 2) assert.ok(t - ups[i - 3] >= 1000, `${kind} at ${dist}`) })
    }
  }
  assert.ok(WAVE_GAP > 1000 / 3)
  assert.equal(cheerOf([{ event: 'letter' }, { event: 'jackpot' }]), 'jackpot'); assert.equal(cheerOf([{ event: 'lanes' }]), null)
})
