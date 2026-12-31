import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cpuInput, createCpu, dummyInput } from '../src/arcade/clash/ai.ts'
import { parseArcade } from '../src/arcade/clash/arcade.ts'
import { classOf, parseClasses, resumeAt } from '../src/arcade/clash/classes.ts'
import { TRIALS_OF_CLUB, cardOf, nearMiss, newFeats, type ClubSave } from '../src/arcade/clash/club.ts'
import { SEALS, dailyResult, dayAfter, nextSeal, parseDaily, sealOf } from '../src/arcade/clash/daily.ts'
import { NO_INPUT, createClash, stepClash, type ClashInput } from '../src/arcade/clash/engine.ts'
import { FIGHTER_IDS, type FighterDef } from '../src/arcade/clash/fighters.ts'
import { moveList } from '../src/arcade/clash/help.ts'
import { advance, dareOf, decodeTape, encodeTape, finale, markOf, newTape, record, startAt, type Finale } from '../src/arcade/clash/replay.ts'
import { RANKS, STARS, rollOf } from '../src/arcade/clash/roll.ts'
import { trackTrial, wantsAttack, type TrialRun } from '../src/arcade/clash/trials.ts'

const PRESS = { jab: [0, 0, 'a'], heavy: [1, 0, 'a'], low: [0, 1, 'a'], special: [0, 0, 'b'], special2: [1, 0, 'b'], antiair: [0, 1, 'b'], super: [0, 0, 'c'], throw: [1, 0, 'a'] } as const
type Key = keyof typeof PRESS
test('all 36 lessons of the fighters can be passed doing what they say', () => {
  for (const id of FIGHTER_IDS) classOf(id).forEach((lesson, index) => {
    const s = createClash({ p1: id, p2: 'roncero', training: true }), [me, rival] = s.fighters, own = lesson.steps[0]!.slot === 'own', list = classOf(id)
    let run: TrialRun = { index, lit: 0 }
    const put = (dx: number) => { me.x = 600; rival.x = 600 + dx }
    put(own && (id === 'juanfranela' || id === 'tomyhawk') ? 190 : own && id === 'alpixel' ? 130 : own && id === 'leonidas' ? 78 : 95)
    for (let n = 0; n < 1500 && run.index === index; n++) {
      const f = me.facing as 1 | -1, go = (k: Key): ClashInput => { const [x, y, b] = PRESS[k]; return { ...NO_INPUT, x: (x * f || 0) as ClashInput['x'], y, [b]: true } }
      let input: ClashInput = { ...NO_INPUT }
      if (own) {
        const t = n % 60
        if (id === 'roncero') input = { ...NO_INPUT, x: (s.frame % 90 > 7 && s.frame % 90 < 14 ? -f : 0) as ClashInput['x'] }
        else if (id === 'monolito') input = { ...NO_INPUT, x: -f as ClashInput['x'] }
        else if (id === 'luismisil') input = t < 3 || t === 14 || t === 15 ? { ...NO_INPUT, y: -1 } : t === 28 ? { ...NO_INPUT, a: true } : input
        else if (id === 'alpixel') { if (n % 90 === 0) put(130); input = [0, 1, 4, 5, 6, 7, 8, 9, 10].includes(n % 90) ? { ...NO_INPUT, x: 1 } : input }
        else if (id === 'mesm') input = me.contact === 'hit' ? n % 2 ? go('special') : input : t === 0 ? go('special2') : input
        else if (id === 'jokannon') input = n % 2 ? input : go(me.lastSlot === 'heavy' && rival.combo ? 'special' : me.lastSlot === 'jab' && rival.combo ? 'heavy' : 'jab')
        else if (id === 'bauldozer') { if (s.frame % 90 === 85) put(150); input = s.frame % 90 === 3 ? go('heavy') : input }
        else if (id === 'chicharro') { if (t === 0) put(95); input = n % 61 === 0 ? go('special2') : input }
        else input = t === 0 ? go(({ juanfranela: 'heavy', cosanostra: 'heavy', leonidas: 'throw', tomyhawk: 'special' } as Record<string, Key>)[id]!) : input
      } else if (n % 2 === 0) { if (!rival.combo && n % 200 === 0) put(95); input = go(lesson.steps[run.lit]!.slot as Key) }
      stepClash(s, [input, dummyInput(s, 1, lesson.dummy === 'bloquea' ? 'bloquea' : wantsAttack(lesson) ? 'ataca' : 'quieto')])
      run = trackTrial(run, s, list)
    }
    assert.equal(run.index, index + 1, `${id}: ${lesson.name}`)
  })
})
test('a class goes on where it was left and a finished one starts again', () => {
  const save = parseClasses(JSON.stringify({ base: 4, mesm: 3, nadie: 2, roncero: 'x' })); assert.deepEqual(save, { base: 4, mesm: 3 })
  assert.equal(resumeAt(save, 'base', 10), 4); assert.equal(resumeAt(save, 'mesm', 3), 0); assert.equal(resumeAt(save, 'alpixel', 3), 0); assert.deepEqual(parseClasses('{'), {})
})
test('every move of the twelve says what it is for', () => { for (const id of FIGHTER_IDS) for (const m of moveList(id)) if (m.slot !== 'super') assert.ok(m.what.replace('Solo suyo.', '').trim(), `${id}: ${m.name}`) })

test('the list of the club adds everybody up and gives a name at the door', () => {
  const none = rollOf({}, parseArcade(null)); assert.deepEqual([none.stars, none.crowns, none.rank, none.next], [0, 0, 'EN LA COLA', { name: 'EN LA LISTA', left: 10 }])
  const all: ClubSave = {}; for (const id of FIGHTER_IDS) all[id] = { ...cardOf({}, id), done: Array(TRIALS_OF_CLUB).fill(true) }
  const full = rollOf(all, { climbs: {}, cleared: { mesm: 0, roncero: 2 } }); assert.deepEqual([full.stars, full.crowns, full.rank, full.next], [STARS, 2, RANKS.at(-1)![1], null])
})
test('what a streak gives is for ever, and old saves keep theirs', () => {
  let save = parseDaily(null), day = '2026-12-01'
  for (let i = 0; i < 7; i++, day = dayAfter(day)) save = dailyResult(save, day, 0)
  assert.equal(sealOf(save)!.name, SEALS[1]!.name); assert.equal(nextSeal(save)!.days, 14)
  save = dailyResult(save, '2027-02-01', 3); assert.equal(save.streak, 1); assert.equal(save.best, 7); assert.equal(sealOf(save)!.days, 7)
  assert.equal(parseDaily('{"day":"2026-12-30","stars":1,"tries":1,"streak":5,"last":"2026-12-30"}').best, 5); assert.equal(dayAfter('2026-12-31'), '2027-01-01')
})
test('one short of a trial says so, and only then', () => {
  const card = cardOf({}, 'roncero'); assert.match(nearMiss(card, 'roncero', { ...newFeats(), own: 1 }, false, false)!, /Te faltó 1: Haz 2 CORTES/); assert.match(nearMiss(card, 'roncero', { ...newFeats(), encores: 1 }, true, true)!, /REMATES/)
  assert.equal(nearMiss(card, 'roncero', newFeats(), false, false), null); assert.match(nearMiss({ ...card, wins: 2 }, 'roncero', newFeats(), true, true)!, /1 victoria/)
})

const fight = (p1: FighterDef['id'], p2: FighterDef['id'], a: number, b: number): Finale => {
  const terms = { daily: null, easy: false }, s = createClash({ p1, p2 }), l = createCpu(0, a, 3), r = createCpu(1, b, 8), tape = newTape([p1, p2], 'puerta', terms)
  while (s.phase !== 'over') { const x = cpuInput(l, s), y = cpuInput(r, s); record(tape, x, y); advance(s, terms, x, y) }
  return finale(tape)!
}
test('SUPERA ESTE K.O.: the mark comes out of the link itself and the round is the same from the place of the winner', () => {
  for (const [a, b] of [[2, 0], [0, 2]] as const) {
    const f = fight('mesm', 'monolito', a, b), code = decodeTape(encodeTape(f.tape)); assert.ok(code && code !== 'old')
    const sent = finale(code)!, d = dareOf(sent, 2)!; assert.deepEqual(markOf(sent), markOf(f)); assert.ok(d.mark.points > 0 && d.mark.points <= 1600)
    assert.equal(d.fighters[0], f.winner === 0 ? 'mesm' : 'monolito'); assert.deepEqual(d.from.rounds, [1, 1]); assert.equal(d.from.hype[0], code.from!.hype[f.winner as 0 | 1])
    // Played, recorded and sent back.
    const s = createClash({ p1: d.fighters[0], p2: d.fighters[1] }); startAt(s, d.from)
    const terms = { daily: null, easy: false }, me = createCpu(0, 2, 5), foe = createCpu(1, 0, d.seed), tape = { ...newTape(d.fighters, d.stage, terms), from: d.from }
    let rounds = 0; while (s.phase !== 'over') { const x = cpuInput(me, s), y = cpuInput(foe, s); record(tape, x, y); advance(s, terms, x, y); if (s.events.some(e => e.type === 'ko' || e.type === 'timeup')) rounds++ }
    assert.equal(rounds, 1, 'one round decides'); const back = finale(tape)!; assert.equal(back.winner, s.winner); const again = decodeTape(encodeTape(back.tape)); assert.ok(again && again !== 'old'); assert.deepEqual(markOf(finale(again)!), markOf(back))
  }
})
