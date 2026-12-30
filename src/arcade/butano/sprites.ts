/**
 * BUTANO · sprite sheet, typed by hand: one character is one pixel. Original characters and props in
 * the look of an early-eighties arcade board: a black screen, few colours, no gradients. The lead is
 * WiTzMi: curls, moustache, nose ring, hoops, grey zip hoodie, red strap and an orange wristband.
 */
import type { ItemKind } from './levels.ts'

export const PALETTE: Record<string, string> = {
  k: '#14081c', K: '#38244c', w: '#fcfcfc', W: '#c4ccdc',
  h: '#74401c', H: '#b87034', d: '#482410',
  s: '#fcb888', S: '#d8804c', m: '#b01838', p: '#fc7c8c',
  g: '#c0ccec', G: '#7c8cc4', t: '#3c50b8', T: '#24307c', r: '#f82c3c', o: '#fc7c14', O: '#c04408', q: '#fcb450',
  y: '#fcdc34', Y: '#d89010', c: '#3cdcfc', C: '#1878d0', b: '#98a8d0', B: '#5c6ca0',
  v: '#fc84c0', V: '#c83c8c', n: '#58d854', N: '#189048', l: '#d8fc5c', a: '#b85c30', A: '#74301c', u: '#6cc8c0', U: '#2c7c80', z: '#7c58b4', Z: '#4c3080',
  e: '#f4e4c4', E: '#c4a070',
}
export type Grid = string[]
type Part = [Grid, number, number]

/** Lays parts over each other; a dot is see-through. */
export function stack(w: number, h: number, ...parts: Part[]): Grid {
  const out = Array.from({ length: h }, () => Array<string>(w).fill('.'))
  for (const [grid, dx, dy] of parts) grid.forEach((row, y) => [...row].forEach((c, x) => { if (c !== '.' && out[y + dy]?.[x + dx] !== undefined) out[y + dy][x + dx] = c }))
  return out.map(r => r.join(''))
}
export const mirror = (g: Grid): Grid => { const w = Math.max(...g.map(r => r.length)); return g.map(r => [...r.padEnd(w, '.')].reverse().join('')) }
/** Left half typed, right half reflected: for anyone who looks straight at you. */
export const front = (g: Grid): Grid => { const w = Math.max(...g.map(r => r.length)); return g.map(r => { const l = r.padEnd(w, '.'); return l + [...l].reverse().join('') }) }

/* ---------- WiTzMi ---------- */
const HEAD: Grid = [
  '...hHh.hHh.hh...',
  '..hHhhhHhhhHhhh.',
  '.hHhdhHhdhHhdhHh',
  '.hhdhhHhhhHhhdhh',
  'hHhhHhhdhhhdHhh.',
  'hhdhhhdsshdsshd.',
  '.dhsshhhsshhhs..',
  '.sSssswkssswks..',
  '.sSssswkssswks..',
  '.wSsssssssSSss..',
  '..wsshhhhhhwhs..',
  '...ssmwwwwwwms..',
  '...sSsmppppms...',
  '....SSsssssS....',
]
const LAUGH: Grid = [
  '.sSsskksssskks..',
  '.sSskssksskssk..',
  '.wSsssssssSSss..',
  '..wsshhhhhhwhs..',
  '...ssmwwwwwwms..',
  '...sSsmmmmmms...',
  '....SSmppppS....',
]
const OUCH: Grid = [
  '.sSsksksssksk...',
  '.sSsskssssskS...',
  '.wSsksksssksk...',
  '..wsssssssswss..',
  '...sshhhhhhhs...',
  '...sSssmmmsss...',
  '....SSsmmmsS....',
]
const YAWN: Grid = [
  '.sSssssssssssss.',
  '.sSskkksskkkss..',
  '.wSsssssssSSss..',
  '..wsshhhhhhwhs..',
  '...sssmmmmssss..',
  '...sSsmppmsss...',
  '....SSsmmssS....',
]
const NAPE: Grid = [
  '...hHh.hHh.hh...',
  '..hHhhhHhhhHhhh.',
  '.hHhdhHhdhHhdhHh',
  '.hhdhhHhhhHhhdhh',
  'hHhhHhhdhHhdHhhh',
  'hhdhHhhdhHhhdhhd',
  '.dhhdhhHhhdhhhd.',
  '.sddhhhhhhhhdds.',
  '.sdddhhhhhhdd.s.',
  '.wSddddddddddSw.',
  '..wSsddddddsSw..',
  '....sSssssSs....',
]
const withFace = (face: Grid) => [...HEAD.slice(0, 7), ...face]
const TORSO: Grid = [
  '..GggwwggG..',
  '.GgggwwgggG.',
  '.GggggWgggG.',
  '.GggggWgggG.',
  '.GggGgWgGgG.',
  '.GgGggWggGG.',
  '..GGGGGGGG..',
]
const LEGS = {
  stand: ['..tttttttt..', '..ttT.tTt...', '..tt...tt...', '..tt...tt...', '..www..www..'],
  a: ['..tttttttt..', '.ttTt.tTtt..', 'ttt.....ttt.', 'tw.......tww', 'w.........w.'],
  b: ['..tttttttt..', '..tTttTtt...', '...ttttt....', '..tt.tt.....', '.ww..www....'],
  jump: ['..tttttttt..', '.tTtttttttt.', 'ttt....Tttw.', 'tw......www.', 'ww..........'],
  fall: ['..tttttttt..', '..tTt..tTtt.', '..tt....ttt.', '.www.....ww.', '..........w.'],
  sit: ['..tttttttt..', '.tttTtttttww', '.ttttttttwww'],
} satisfies Record<string, Grid>
const STRAP = { hang: ['r', 'r', 'k', 'r', 'r'], fly: ['...rr', 'rrkr.', 'r....'], up: ['r', 'k', 'r', 'r'] } satisfies Record<string, Grid>
const ARM = {
  down: ['.g', 'gg', 'Gg', 'Gg', 'oo', 'ss'], downFar: ['G.', 'GG', 'GG', 'GG', 'ss'],
  back: ['..gg', '.ggG', 'ggG.', 'os..'], fore: ['gg...', 'Ggg..', '.Gggo', '...ss'],
  up: ['s.s..', 'sss..', '.oo..', '.gg..', '.Ggg.', '..Ggg', '...gg'], upFar: ['..s.s', '..sss', '..ss.', '..gg.', '.ggG.', 'ggG..', 'gg...'],
  out: ['.....ggg', 'soggggGG', 'ss......'], outFar: ['ggg.....', 'GGggggss', '......ss'],
  mouth: ['...ss', '..Gss', 'gggG.', 'gg...'],
} satisfies Record<string, Grid>
const FRAME: [number, number] = [26, 32]
/** Every frame is 26 × 32 with the feet on the last row and the body centred on x = 13. */
const hero = (head: Grid, hx: number, hy: number, legs: Grid, back: Part[], over: Part[], drop = 0): Grid => {
  const feet = 32 - legs.length, body = feet - 6 + drop
  return stack(...FRAME, ...back.map(([g, x, y]): Part => [g, x, y + body]), [legs, 7, feet], [TORSO, 7, body], [head, 5 + hx, body - 13 + hy], ...over.map(([g, x, y]): Part => [g, x, y + body]))
}
const climbing: Grid = stack(...FRAME,
  [['..tttttttt..', '..tTt..tTt..', '..tt...www..', '..tt........', '.www........'], 7, 27],
  [['ss', 'ss', 'oo', 'gg', 'gg', 'gG', 'gg', '.gg'], 4, 11], [['ss', 'ss', 'gg', 'gg', 'gg', 'gg', 'gg'], 20, 16],
  [TORSO.map(r => r.replace(/[wW]/g, 'g')), 7, 21], [['.GggggggG.', '..GggggG..', '...GGGG...'], 8, 21], [NAPE, 5, 9], [STRAP.hang, 17, 27])

export const WITZMI = {
  idle: hero(HEAD, 0, 0, LEGS.stand, [[ARM.downFar, 18, 1], [STRAP.hang, 7, 7]], [[ARM.down, 6, 1]]),
  blink: hero(withFace(['.sSsssssssssss..', '.sSsskkssskks...', ...HEAD.slice(9)]), 0, 0, LEGS.stand, [[ARM.downFar, 18, 1], [STRAP.hang, 7, 7]], [[ARM.down, 6, 1]]),
  run: [
    hero(HEAD, 1, 0, LEGS.a, [[ARM.fore, 17, 1], [STRAP.fly, 3, 6]], [[ARM.back, 4, 1]]),
    hero(HEAD, 1, 1, LEGS.b, [[ARM.downFar, 17, 1], [STRAP.fly, 4, 6]], [[ARM.down, 7, 1]], -1),
    hero(HEAD, 1, 0, LEGS.a, [[mirror(ARM.fore), 3, 1], [STRAP.fly, 3, 6]], [[ARM.fore, 13, 1]]),
    hero(HEAD, 1, 1, LEGS.b, [[ARM.downFar, 17, 1], [STRAP.fly, 4, 6]], [[ARM.down, 9, 1]], -1),
  ],
  jump: hero(HEAD, 0, 0, LEGS.jump, [[ARM.upFar, 19, -4], [STRAP.hang, 6, 6]], [[ARM.back, 4, 1]]),
  /** Knees bent for a blink after touching down. */
  land: hero(HEAD, 0, 2, LEGS.sit, [[ARM.outFar, 17, 1], [STRAP.up, 6, 4]], [[ARM.out, 1, 2]]),
  fall: hero(HEAD, 0, 0, LEGS.fall, [[ARM.outFar, 17, 0], [STRAP.up, 6, 2]], [[ARM.out, 1, 0]]),
  climb: [climbing, mirror(climbing)],
  hurt: hero(withFace(OUCH), -1, 0, LEGS.fall, [[ARM.outFar, 17, -1], [STRAP.up, 6, 2]], [[ARM.out, 1, -1]]),
  stun: hero(withFace(OUCH), 0, 0, LEGS.sit, [[ARM.downFar, 18, 1]], [[ARM.down, 6, 1]]),
  horns: [
    hero(withFace(LAUGH), 0, 0, LEGS.stand, [[ARM.upFar, 19, -4], [STRAP.hang, 7, 7]], [[ARM.up, 2, -4]]),
    hero(withFace(LAUGH), 0, 0, LEGS.stand, [[ARM.upFar, 19, -5], [STRAP.hang, 7, 7]], [[ARM.up, 2, -5]], -1),
  ],
  sleepy: hero(withFace(YAWN), 0, 1, LEGS.stand, [[ARM.mouth, 16, -2], [STRAP.hang, 7, 7]], [[ARM.down, 6, 1]]),
}

/* ---------- The gas man: 34 × 36, feet on the last row ---------- */
const CAPTAIN: Grid = front([
  '......ssss',
  '....ssssss',
  '...sswssss',
  '...sssssss',
  '..Ksssssss',
  '..KKKKKKKs',
  '..KskkKKss',
  '.SKsswksss',
  '.SKssssSSS',
  '.SsKKKKKKS',
  '..KKKKKKKK',
  '..sKKsmmmm',
  '...sssssss',
])
const BELLOW: Grid = front(['.SsKKKKKKS', '..KKKKmmmm', '..sKKmmmmm', '...ssmpppp'])
const SUIT: Grid = front([
  '....ooooqs',
  '..oooooooq',
  '.ooooooooo',
  '.ooooooooO',
  '.ooooooooO',
  '.wwwwwwwww',
  '.WWWWWWWWW',
  '.ooooooooO',
  '.OoooooooO',
  '..OOOOOOOO',
  '..KKKKKKKy',
  '..oooooooo',
])
export const BOOTS: Grid = front(['..ooooooo.', '..ooooooO.', '..oooooo..', '..Oooooo..', '..WWWWWW..', '..KKKKKK..', '.kKKKKKK..', 'KKKKKKKK..'])
export const SLEEVE = {
  low: ['.oooo', 'ooooo', 'ooooO', 'oooO.', 'oooO.', 'wwww.', 'oooO.', 'ssss.', 'ssss.', '.ss..'],
  beat: ['..oooo', '.ooooo', 'oooooO', 'oooooo', 'wwwwoo', '.oooss', '..osss', '....ss'],
  high: ['.ssss', '.ssss', '.oooo', '.wwww', '.oooO', '.oooO', '.oooO', 'ooooO', 'oooO.', '.ooO.'],
} satisfies Record<string, Grid>
/** Upright butane bottle, 12 × 15. */
export const BOTTLE: Grid = ['....WWWW....', '...OwwwwO...', '...O.WW.O...', '..OOOOOOOO..', '.oqooooooOO.', 'oqqoooooooOO', 'oqooooooooOO', 'oqooooooooOO', 'wwwwwwwwwwWW', 'wwwwwwwwwwWW', 'oqooooooooOO', 'oqooooooooOO', 'oqooooooooOO', '.oooooooooO.', '..OOOOOOOO..']
const gas = (mouth: boolean, bob: number, arms: Part[]): Grid => stack(38, 50, [BOOTS, 9, 42], [SUIT, 9, 31 + bob], [CAPTAIN, 9, 19 + bob], ...(mouth ? [[BELLOW, 9, 28 + bob] as Part] : []), ...arms)
export const GASMAN = {
  idle: [gas(false, 0, [[SLEEVE.low, 5, 33], [mirror(SLEEVE.low), 28, 33]]), gas(false, 1, [[SLEEVE.beat, 5, 34], [mirror(SLEEVE.beat), 27, 34]])],
  windup: [gas(true, 0, [[SLEEVE.high, 5, 25], [mirror(SLEEVE.high), 28, 25], [BOTTLE, 13, 4]]), gas(true, 0, [[SLEEVE.high, 5, 24], [mirror(SLEEVE.high), 28, 24], [BOTTLE, 13, 3]])],
  throw: [gas(true, 1, [[SLEEVE.beat, 5, 34], [mirror(SLEEVE.low), 28, 35]])],
}

/* ---------- The neighbour, from the waist up: 28 × 26 ---------- */
const CURLERS: Grid = front(['....ccC.', '..ccCccC', '.ccC.VVV', '.cCVVVVV', 'ccCVsVss', 'cCVsssss', '.CVskkss', '..ssswks', '..yssssS', '..yssvvs', '...sssmm', '....ssss'])
const SHOUT: Grid = front(['..Vskksk', '..ssswks', '..yssssS', '..yssmmm', '...ssmpp', '....smmm'])
const ROBE: Grid = front(['....vvws', '..vvvvvw', '.vvvvvvv', '.vVvvwvv', '.vVvvvvv', '.vVvvvvV', '.vVwvvvV'])
export const SLIPPER: Grid = ['...VVVV...', '.VvvwvvVww', 'Vvvvwvvwww', '.WWWWWWWW.']
const lady = (shout: boolean, arms: Part[]): Grid => stack(28, 28, [ROBE, 6, 21], [CURLERS, 6, 9], ...(shout ? [[SHOUT, 6, 15] as Part] : []), ...arms)
export const NEIGHBOUR = {
  idle: [lady(false, [[['.vv', 'vvV', 'vvV', '.ss'], 4, 23], [['vv.', 'Vvv', 'Vvv', 'ss.'], 21, 23]])],
  windup: [lady(true, [[['.vv', 'vvV', 'vvV', '.ss'], 4, 23], [['..ss', '..ss', '.vvv', '.vv.', 'vvv.', 'vv..'], 20, 13], [SLIPPER, 18, 9]]), lady(true, [[['.vv', 'vvV', 'vvV', '.ss'], 4, 23], [['..ss', '..ss', '.vvv', '.vv.', 'vvv.', 'vv..'], 20, 12], [SLIPPER, 18, 8]])],
  throw: [lady(true, [[['.vv', 'vvV', 'vvV', '.ss'], 4, 23], [['vvv..', '.vvvv', '...ss'], 21, 23]])],
}

/* ---------- Things that come at you ---------- */
const ROLL: Grid = ['...oooo...', '.ooqqqooo.', '.oqwwooOo.', 'oqwOOOOooO', 'oqwOWWOooO', 'ooOOWWOwoO', 'oooOOOOwoO', '.oooowwoO.', '.ooooooOO.', '...OOOO...']
export const turn = (g: Grid): Grid => g[0].split('').map((_, x) => g.map(r => r[x]).reverse().join(''))
export const ROLLING = [ROLL, turn(ROLL), turn(turn(ROLL)), turn(turn(turn(ROLL)))]
export const TUMBLE = [BOTTLE, turn(BOTTLE), turn(turn(BOTTLE)), turn(turn(turn(BOTTLE)))]
export const SPIN = [SLIPPER, turn(SLIPPER), mirror(SLIPPER), turn(mirror(SLIPPER))]
export const PIGEON = [
  ['.........bbb..', '........bbwkY.', '........bbbbY.', '........nNb...', '..BBBBbbNnb...', 'BBbbbbBBbb....', '.BBBBBbbbb....', '...bbbbbb.....', '.....p.p......', '....pp.pp.....'],
  ['..........bbb.', '.........bbwkY', '.........bbbbY', '........nNb...', '..BBBBbbNnb...', 'BBbbbbBBbb....', '.BBBBBbbbb....', '...bbbbbb.....', '......pp......', '.....pppp.....'],
]
export const FLYING = [
  ['...BB.........', '...BBB...bbb..', '...BBBB.bbwkY.', '....BBBBbbbbY.', '..bbbBBBNnb...', 'BBbbbbbbbb....', '...bbbbbb.....'],
  ['.........bbb..', '........bbwkY.', '........bbbbY.', '..bbbbbbNnb...', 'BBbbBBBbbb....', '...BBBBbb.....', '...BBB........', '...BB.........'],
]
export const CAT = [
  ['..z.............', '.zz.......z..z..', '.z........zzzz..', '.z.......zzlzzl.', '.zz......zzzzzz.', '..zzzzzzzzzzpz..', '...zzzzzzzzzzz..', '...zzZzzZzzzz...', '...zzzzzzzzz....', '...zz.zz.zz.z...', '..zz.zz...z.zz..'],
  ['................', '.z........z..z..', 'zz........zzzz..', 'z........zzlzzl.', 'zz.......zzzzzz.', '.zzzzzzzzzzzpz..', '...zzzzzzzzzzz..', '...zzZzzZzzzz...', '...zzzzzzzzz....', '....zzz..zzz....', '....zz....zz....'],
]
export const POT: Grid = ['...rr..r..', '..rrrrrrr.', '.nrrnnrrn.', 'nnnNnnNnnn', '.nNnnnNnn.', '...nNNn...', 'aaaaaaaaaa', 'AaaaaaaaaA', '.aaaaaaaA.', '.AaaaaaaA.', '..aaaaaA..', '..AAAAAA..']

/* ---------- Pickups and furniture ---------- */
export const ITEMS: Record<ItemKind, Grid> = {
  movil: ['.WWWWWW.', 'WkkkkkkW', 'WkccccCW', 'WkcwccCW', 'WkwcccCW', 'WkccccCW', 'WkccccCW', 'WkCCCCCW', 'WkkkkkkW', 'WkkwwkkW', '.WWWWWW.'],
  cartera: ['.aaaaaaaaaa.', 'aqaaaaaaaaaA', 'aaaaaaaaaaaA', 'aaaaaaAAAAAA', 'aaaaaAqyyqaA', 'aaaaaAqyyqaA', 'aaaaaaAAAAAA', 'aqaaaaaaaaaA', '.AAAAAAAAAA.'],
  gafas: ['VV........VV', 'V..........V', 'vvvvv..vvvvv', 'vwVVvvvvwVVv', 'vVVVv..vVVVv', 'vVVVv..vVVVv', '.vvv....vvv.'],
  llave: ['.yyyy.', 'yy..yY', 'yy..yY', '.yyyY.', '..yY..', '..yY..', '..yY..', '..yyyy', '..yY..', '..yyyy', '..YY..'],
  // In its sleeve: a bare disc is what gets thrown at you.
  vinilo: ['.kkkkkkkkkk..', 'kllllllllllk.', 'klwwwwwwwllkK', 'klwvvvvvwllKK', 'klwvyyyvwllKKK', 'klwvyyyvwllKKK', 'klwvyyyvwllKK', 'klwvvvvvwllkK', 'klwwwwwwwllk.', 'kllllllllllk.', '.kkkkkkkkkk..'].map(r => r.padEnd(14, '.')),
  cable: ['..........yy', '.........yyY', '..nnnn..yyY.', '.nNNNNnnKY..', 'nN....NnnN..', 'nN.....nN...', 'nNnnn..nN...', '.nNNNnnN....', '...KyNNN....', '..yyY.......', '.yyY........', 'yyY.........'],
  factura: ['wwwwwwwww', 'wWWWWWwww', 'wwwwwwwww', 'wKKwwwKKw', 'wwwwwwwww', 'wKKKwwKKw', 'wwwwwwwww', 'wwwwwrrrw', 'wwwwwrrrw', 'wwwwwwwww', 'w.ww.ww.w'],
  pizza: ['.aaaaaaaaaa.', 'aqqqqqqqqqqa', '.yyrryyyyyy.', '.yyrryyrryy.', '..yyyyyrry..', '..yynyyyyy..', '...yyyyny...', '...yrryyy...', '....rryy....', '....yyyy....', '.....yy.....'],
  pase: ['.v......v.', '..v....v..', '...v..v...', '....vv....', '.wwwKKwww.', '.wwwwwwww.', '.wVVVVVVw.', '.wwwwwwww.', '.wwCCCCww.', '.wwCCCCww.', '.wwwwwwww.', '.wKKKKKKw.', '.wwwwwwww.'],
  mechero: ['....o...', '...oy...', '...yyo..', '...ywy..', '...oyo..', '..WWWb..', '..WbWbK.', '.nnnnnN.', '.nlnnnN.', '.nlnnnN.', '.nnnnnN.', '.nnnnnN.', '.NNNNNN.'],
  casete: ['CCCCCCCCCCCC', 'CwwwwwwwwwwC', 'CwrrrrrrrrwC', 'CwwwwwwwwwwC', 'CwKKKKKKKKwC', 'CwKwKKKKwKwC', 'CwKKKKKKKKwC', 'CwwwwwwwwwwC', 'CCCbbbbbbCCC', 'CCbKbbbbKbCC'],
  copa: ['.........', 'WW.....WW', 'W.qqqqq.W', 'W.owwoo.W', 'W.owwow.W', 'W.oooww.W', 'W.OOOOO.W', 'WWWWWWWWW', '.WWWWWWW.'],
  pasaporte: ['mmmmmmmmm', 'mrrrrrrrm', 'mrryyyrrm', 'mryrrryrm', 'mryyyyyrm', 'mryrrryrm', 'mrryyyrrm', 'mrrrrrrrm', 'mryyyyyrm', 'mrrrrrrrm', 'mmmmmmmmm'],
  cafe: ['...w..w...', '..w..w....', '...w..w...', '..........', '.aaaaaaa..', '.wwwwwww..', '.wwwwwwwW.', '.wrwrwww.W', '.wrrrwww.W', '.wwrwwwwW.', '.wwwwwww..', '..WWWWW...'],
}
export const FOUNTAIN: Grid = ['WWWWWWWW.', 'WbbbbbbW.', '.WWWWWW..', '..KKKK...', '..KBBK...', '..KwwK...', '..KWWK...', '..KBBK...', '..KBBK...', '..KBBK...', '..KBBK...', '..KBBK...', '..KBBK...', '..KBBK...', '.KKKKKK..']
export const JET = [['..cc..', '.c..c.', 'w....c', '.....w'], ['.cwc..', 'c...c.', '....w.', '.....c']]
export const HEART: Grid = ['.rr.rr.', 'rwrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...']

export const HORNS: Grid = ['.kk......kk.', 'kssk....kssk', 'kssk....kssk', 'kssk....kssk', 'ksskkkkkkssk', 'kssksskssksk', 'kssksskssksk', 'ksskkSkkSkskkk', 'kssssssssskssk', 'kssssssssssssk', '.kssssssssssk.', '.kSsssssssSk..', '..kSSsssSSk...', '..koooooook...', '..kSssssSk....']

/** Paints a grid once and keeps it. `edge` adds a one-pixel dark outline so nobody melts into the wall. */
const sheet = new Map<Grid, HTMLCanvasElement>(), flipped = new Map<Grid, HTMLCanvasElement>()
export function sprite(g: Grid, flip = false, edge = true): HTMLCanvasElement {
  const from = flip ? flipped : sheet, had = from.get(g)
  if (had) return had
  const src = flip ? mirror(g) : g, w = Math.max(...src.map(r => r.length)), h = src.length
  const c = document.createElement('canvas'); c.width = w + 2; c.height = h + 2
  const x = c.getContext('2d')!, at = (i: number, j: number) => { const v = src[j]?.[i]; return v !== undefined && v !== '.' }
  if (edge) { x.fillStyle = PALETTE.k; for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) if (!at(i, j) && (at(i - 1, j) || at(i + 1, j) || at(i, j - 1) || at(i, j + 1))) x.fillRect(i + 1, j + 1, 1, 1) }
  src.forEach((r, j) => [...r].forEach((v, i) => { if (v !== '.') { x.fillStyle = PALETTE[v] ?? '#f0f'; x.fillRect(i + 1, j + 1, 1, 1) } }))
  from.set(g, c)
  return c
}
