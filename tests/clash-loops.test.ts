import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createCpu, cpuInput } from '../src/arcade/clash/ai.ts'
import { NO_INPUT, createClash, stepClash, type ClashInput } from '../src/arcade/clash/engine.ts'
import { FIGHTER_IDS } from '../src/arcade/clash/fighters.ts'

const input = (partial: Partial<ClashInput>): ClashInput => ({ ...NO_INPUT, ...partial })

test('no blind loop of two to five buttons beats the hard CPU, with a steady or an uneven thumb', () => {
  // g GOLPE, f forward, b sweep, e ESPECIAL, v forward + ESPECIAL, u rising, d DROP, . back, , low guard.
  const loops: [string, number, number][] = [
    ['gf', 8, 2], ['gfd..', 7, 2], ['gfd,,', 8, 0], ['gfd..', 6, 0], ['gfud', 8, 2], ['gfu', 11, 2], ['gfv', 9, 2], ['gfv..', 8, 2], ['gfe', 9, 2],
    ['gfb', 9, 2], ['gb', 9, 2], ['gfuv', 10, 2], ['ggfu.', 9, 2], ['gbv,,', 8, 2], ['gfgu', 9, 2], ['gf', 30, 0], ['gf', 15, 0], ['gfe', 15, 0], ['f', 30, 0],
  ]
  for (const [loop, every, uneven] of loops) {
    let wins = 0, games = 0
    for (const p1 of FIGHTER_IDS) for (const p2 of FIGHTER_IDS) {
      if (p1 === p2) continue
      const s = createClash({ p1, p2 }), cpu = createCpu(1, 'dificil', ++games * 131 + 90007)
      let dice = games * 7919, turn = 0, left = 0, length = 0, key = ''
      const random = () => { dice = (Math.imul(dice ^ (dice >>> 15), 2246822519) + 0x9e3779b9) | 0; return ((dice ^ (dice >>> 13)) >>> 0) / 4294967296 }
      for (let frame = 0; frame < 30000 && s.phase !== 'over'; frame++) {
        const [me, rival] = s.fighters, toward = rival.x > me.x ? 1 : -1, away = -toward as -1 | 1
        let press = input({ x: toward })
        if (left > 0 || Math.abs(rival.x - me.x) <= 172) {
          if (left <= 0) { key = loop[turn++ % loop.length]; left = length = Math.max(5, every + Math.round((random() * 2 - 1) * uneven)) }
          const down = length - left-- < 3
          press = key === '.' ? input({ x: away }) : key === ',' ? input({ x: away, y: 1 })
            : input({ x: key === 'f' || key === 'v' ? toward : 0, y: key === 'b' || key === 'u' ? 1 : 0, a: down && 'gfb'.includes(key), b: down && 'evu'.includes(key), c: down && key === 'd' })
        }
        stepClash(s, [press, cpuInput(cpu, s)])
      }
      if (s.winner === 0) wins++
    }
    assert.ok(wins / games <= 0.25, `«${loop}» every ${every}±${uneven} wins ${wins} of ${games}`)
  }
})
