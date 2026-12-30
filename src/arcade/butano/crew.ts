import type { FriendId } from './levels.ts'
import { BOOTS, SLEEVE, front, mirror, stack, turn, type Grid } from './sprites.ts'

/**
 * BUTANO · the crew. Friendly pixel caricatures that follow the looks they already wear in TEKNO K.O. and
 * Idle Studio (helmets, beanies and printed gauntlets included), plus Taro and Yeppo. Typed by hand like
 * the rest of the sheet; `x`, `X` and `t` are the outfit and are inked per person.
 */
type Inks = Record<string, string>
const ink = (g: Grid, map: Inks): Grid => g.map(r => [...r].map(c => map[c] ?? c).join(''))

/* ---------- Friends: 20 × 30, feet on the last row ---------- */
const FACE: Grid = front(['....ssss', '..ssssss', '..ssssss', '..ssssss', '..sskwss', '.Ssskkss', '..sssssS', '..ssmsss', '..sssmmm', '...Sssss', '....SSSS'])
const BODY: Grid = front(['....xxss', '.xxxxxxx', 'xxXxxxxx', 'xxXxxxxx', 'xxXxxxxx', 'xxXxxxxx', 'ss.Xxxxx', 'ss.XXXXX'])
const LEGS: Grid = front(['...ttttt', '...ttttt', '...tttt.', '...tttt.', '...tttt.', '..wwwww.'])
const HAIR = {
  short: front(['...hhhhh', '..hhhhhh', '..hhhhhh', '..hhhsss', '..h.....']),
  messy: ['...h..hh..h.....', '..hhhhhhhhhhhh..', '.hhhhhhhhhhhhhh.', '..hhhhhhhhhhhh..', '..hhshhssshhsh..', '..h..........h..'],
  fringe: front(['...hhhhh', '..hhhhhh', '..hhhhhh', '..hhhhhh', '..hhhhhs', '..h.....']),
  fade: front(['...hhhhh', '..hhhhhh', '..hhhhhh', '..Ssssss']),
}
type Part = [Grid, number, number]
const friend = (inks: Inks, hair: Grid | null, ...extra: Part[]): Grid => ink(stack(20, 30, [LEGS, 2, 24], [BODY, 2, 16], [FACE, 2, 6], ...(hair ? [[hair, 2, 9 - hair.length] as Part] : []), ...extra), inks)
const STUBBLE: Grid = front(['..SSsmss', '..SSSmmm', '...SSSSS'])
const BEARD: Grid = front(['..HHHHHH', '..HHHmmm', '..HHHHHH', '...HHHHH'])

const TARO: Grid = [
  '....................', '....................', '....................',
  '....EE........EE....', '...EeeE......EeeE...', '...EeeeeeeeeeeeeE...', '...eeeeewwwweeeee...', '...eeeeewwwweeeee...', '..eeeKkewwwwekKeee..', '..eeekkewwwwekkeee..', '..eeeeewwwwwweeeee..',
  '..eeeewwKKKKwweeee..', '...eewwwKkkKwwwee...', '...eewwwwkkwwwwee...', '....ewwkkwwkkwwe....', '.....wwwkppkwww.....', '......wwwppwww......', '....eerrrrrrrree....',
  '...eeeerryyrreeee...', '..eeeeewwyywweeeee..', '..eeeewwwwwwwweeee..', '..eeeewwwwwwwweeee..', '..eeeewwwwwwwweeee..', '..eeeeewwwwwweeeee..', '..eeeeewwwwwweeeee..', '...eeeeewwwweeeee.ee', '...eeeewwwwwweeeeee.', '...eee.ww..ww.eee...', '...ewwwww..wwwwwe...', '...wwwww....wwwww...',
]
const YEPPO: Grid = [
  '......yyyyyyyy......', '.....yyyyyyyyyy.....', '.....yyyyyyyyyy.....', '.yyyyyyyyyyyyyyyyyy.', 'yyyyyyyyyyyyyyyyyyyy', 'yyyyyyqqqqqqqqyyyyyy', 'yyyyyqqqqqqqqqqyyyyy', 'yyyyqqwwwqqwwwqqyyyy', '.yyyqqwkkqqwkkqqyyy.', '.yyyqqwkkqqwkkqqyyy.', 'yyyyqqqqqqqqqqqqyyyy',
  'yyyyyqqqqqqqqmqyyyyy', 'yyyyyqqqmmmmmqqyyyyy', 'yyyyyyqqqqqqqqyyyyyy', '.yyyyyyyyyyyyyyyyyy.', '..YyyyyyyyyyyyyyyY..', '.....yyyyyyyyyy.....', '.....yyyyyyyyyy.....', '......YyyyyyyY......', 'd......dddddd......d', '.d....dd.dd.dd....d.', '..dddd...dd...dddd..',
  '.........dd.........', '........dddd........', '.......dd..dd.......', '.......d....d.......', '.......d....d.......', '.......d....d.......', '......rr....rr......', '.....rrrr..rrrr.....',
]
/** What floats off Tomy while you climb towards him. */
export const NOTE: Grid = ['..yy', '..y.', '..y.', 'yyy.', 'yyy.']
export const CREW: Record<FriendId, Grid> = {
  // White tee, the gold chain and the look of someone about to ask you for five euros.
  mike: friend({ h: 'd', x: 'w', X: 'W', t: 'K' }, HAIR.messy, [STUBBLE, 2, 13], [front(['...yssss', '...yy...', '....yyyy', '......yY']), 2, 16], [['yy', 'yw'], 17, 21]),
  // Beanie, thin moustache and ice-blue piping, with the tape measure round his neck.
  juanfran: friend({ h: 'K', x: 'T', X: 'K', t: 'T' }, front(['....BBBB', '..BBBBBB', '..BBBBBB', '..KKKKKK', '..KKKKKK']), [front(['.....ddd']), 2, 13], [['cc', 'cc', 'cc', 'cc', 'cc', 'cc', 'cc'], 9, 17], [front(['..yy....', '..y.....', '..yy....', '..y.....', '..yy....']), 3, 17]),
  // Long hair, headband with a flower, round glasses, tie-dye and all the time in the world.
  roncero: friend({ h: 'k', x: 'v', X: 'z', t: 'C' }, null, [front(['....KKKK', '..KKKKKK', '..KKKKKK', '..nynyny', '.KKKs...', '.KK.....', '.KK.....', '.KK.....', '.KK.....', '.KKK....', '.KKK....', '.KKK....', '.KKK....', '..KK....']), 2, 4], [['.vvv...vvv.', 'vcccvkvcccv', 'vcccv.vcccv', '.vvv...vvv.'], 5, 10], [front(['....kk.k', '....kkkk', '.....kkk']), 2, 14], [['.yyyyyy.', 'y.cccc.y', 'y.cvvc.y', 'yycvvcyy', '..cccc..'], 6, 18], [['.p.', 'pyp', '.p.'], 14, 5]),
  // Rainbow visor, RGB stripes and the camera that has been rolling for four hours.
  alpi: friend({ h: 'a', x: 'K', X: 'k', t: 'U' }, HAIR.messy, [STUBBLE, 2, 13], [['kkkkkkkkkkkkkk', 'krroyynnccCzzk', 'kwroyynnccCzzk', 'kkkkkkkkkkkkkk'], 3, 9], [front(['CCCCCC', 'nnnnnn', 'rrrrrr']), 4, 19], [['..KKK..', 'KKKKKKr', 'KbccbKK', 'KcwCcKK', 'KbccbKK', 'KKKKKKK'], 13, 20]),
  // Glasses, grey hoodie and the gauntlet he printed himself. Layer by layer.
  jokano: friend({ h: 'K', x: 'B', X: 'K', t: 'K' }, HAIR.messy, [STUBBLE, 2, 13], [['kkkkkkkkkkkkkk', '.kwwwwkkwwwwk.', '.kwkkwkkwkkwk.', '.kkkkk..kkkkk.'], 3, 9], [['.ooooo', 'oqqqqO', 'ooooOO', 'oqqqqO', 'ooooOO', 'oqoqoO', 'oqoqoO'], 0, 19]),
  taro: TARO,
  // The doorman: square beard, armband and a torch that is always on.
  mono: friend({ h: 'K', H: 'K', x: 'K', X: 'k', t: 'K' }, HAIR.fade, [BEARD, 2, 13], [['yyy', 'yyy'], 2, 18], [['w', 'w', 'w'], 18, 11], [['.yyy', 'KKK.', '.yyy'], 16, 21]),
  // THIS IS DANZ: bronze helmet, shades and the red cape.
  leon: friend({ h: 'Y', x: 's', X: 'S', t: 'a' }, front(['.......r', '......rr', '....YYYY', '..YYYyyy', '.YYYyyyy', '.YYYYYYY']), [front(['.YYkkkkk', '.YYkkWkk', '.YYSkkks', '.YY.....', '.YY.....']), 2, 9], [front(['rr......', 'rr......', 'rr......', 'rr......', 'rr......', 'rr......', 'rr......', '.r......', '.r......']), 1, 17], [front(['rrrrrrrr']), 2, 17], [front(['..aaaaaa', '..aaaaay']), 2, 22]),
  // The hitmaker: shades, gold headphones, gold jacket, a chain and the keytar. He knows.
  tomy: friend({ h: 'K', x: 'y', X: 'Y', t: 'K' }, HAIR.fringe, [front(['....yyyy', '..yy....', '.y......', 'yy......', 'yYy.....', 'yYy.....', 'yYy.....', 'yy......']), 2, 2], [['kkkkkkkkkkkkkk', '.kWwkkkkkWwkk.', '.kwkkk..kwkkk.', '..kkk....kkk..'], 3, 9], [front(['.....KKK', '......KK', '......KK', '......KK', '......KK', '......KK']), 2, 17], [['w......w', '.w....w.', '..w..w..', '...yy...', '...yy...'], 6, 16],
    [['................KKK.', '..............KKrKK.', '............KKcKK...', '.........KKKwwK.....', '......KKKwkwwK......', '...KKKwkwwkKK.......', '.KKwkwwkwKK.........', 'KppwwkwKK...........', 'KpnpwKK.............', 'KpppKK..............', '.KKK................'], 0, 17], [['ss', 'ss'], 14, 20], [['ss', 'ss'], 5, 24]),
  // Hard hat, hi-vis vest and a whisky, neat. He is in every level if you look.
  bau: friend({ h: 'K', x: 'l', X: 'n', t: 'T' }, front(['......yy', '...yyyYy', '..yyyyYy', '..yyyyYy', '.YYYYYYY']), [STUBBLE, 2, 13], [front(['...WW...', '...WW...', '...WWWWW', '...WWWWW']), 2, 18], [['W...W', 'WqqqW', 'WoowW', 'WOOOW', '.WWW.'], 15, 20]),
  // Long beard, white hoodie, a black coat over the shoulders and a drink: he is working.
  cosa: friend({ h: 'K', H: 'K', x: 'w', X: 'W', t: 'b' }, HAIR.short, [BEARD, 2, 13], [front(['.KKKKKKK', '..KKKKKK', '....KKKK', '.....KKK']), 2, 16], [front(['KKK.....', 'KKK.....', 'KKK.....', 'KKK.....', 'KKK.....', 'KKK.....', 'KKK.....', 'KK......', 'KK......']), 1, 17], [['y'], 3, 23], [['W...W', 'WrrrW', 'WrwrW', '.WWW.', '..W..', '.WWW.'], 15, 19]),
  yeppo: YEPPO,
}

/* ---------- The ones who throw: 38 × 50, feet on the last row ---------- */
const MUG: Grid = front(['....ssssss', '..ssssssss', '..ssssssss', '..ssssssss', '..sskkksss', '..ssswksss', '.Sssskksss', '.SsssssssS', '..ssssssSS', '..ssssmmmm', '..Ssssssss', '...Sssssss', '....SSSSSS'])
const YELL: Grid = front(['..sssmmmmm', '..sssmwwww', '..sssmpppp', '...ssmmmmm'])
/** Chicharro does not smile. Not even when he throws a record at you. */
const SERIOUS: Grid = front(['..ssssssSS', '..ssssssss', '..ssssmmmm', '..sssmsSss'])
const TOP: Grid = front(['.....xxxss', '..xxxxxxxs', '.xxxxxxxxx', '.xxxxxxxxx', '.xxxxxxxxX', '..xxxxxxxX', '..xxxxxxxX', '..xxxxxxxX', '..xxxxxxxX', '..XXXXXXXX', '..KKKKKKKy', '..tttttttt'])
const big = (inks: Inks, extra: Part[], prop: Grid, shout = YELL) => {
  const sleeve = (g: Grid) => ink(g, { o: 'x', O: 'X', w: 'x', q: 'x' }), legs = ink(BOOTS, { o: 't', O: 't' })
  const pose = (yell: boolean, bob: number, arms: Part[]): Grid => ink(stack(38, 50, [legs, 9, 42], [TOP, 9, 31 + bob], [MUG, 9, 19 + bob], ...(yell ? [[shout, 9, 27 + bob] as Part] : []), ...extra.map(([g, x, y]): Part => [g, x, y + bob]), ...arms), inks)
  const up = (dy: number): Part[] => [[sleeve(SLEEVE.high), 6, 25 - dy], [mirror(sleeve(SLEEVE.high)), 27, 25 - dy], [prop, 19 - (prop[0].length >> 1), 5 - dy]]
  const low = sleeve(SLEEVE.low), beat = sleeve(SLEEVE.beat)
  return { idle: [pose(false, 0, [[low, 6, 33], [mirror(low), 27, 33]]), pose(false, 1, [[beat, 5, 34], [mirror(beat), 27, 34]])], windup: [pose(true, 0, up(0)), pose(true, 0, up(1))], throw: [pose(true, 1, [[beat, 5, 34], [mirror(low), 27, 35]])] }
}
const DISC: Grid = ['.....KKKKK.....', '...KKBBBBBKK...', '..KBWWKKKKKBK..', '.KBWKKKKKKKKBK.', '.KWKKKKKKKKKBK.', 'KBKKKKvvvKKKKBK', 'KBKKKvvVvvKKKBK', 'KBKKKvVwVvKKKBK', 'KBKKKvvVvvKKKBK', 'KBKKKKvvvKKKKBK', '.KBKKKKKKKKKWK.', '.KBKKKKKKKKWBK.', '..KBKKKKKWWBK..', '...KKBBBBBKK...', '.....KKKKK.....']
const SACK: Grid = ['.....aaa.....', '....aEEEa....', '.....yyy.....', '...aEEEEEa...', '..aEEEEEEEa..', '.aEEEkkkEEEa.', '.aEEkkEEEEEa.', 'aEEkkkkkEEEEa', 'aEEEkkEEEEEEa', 'aEEkkkkEEEEEa', 'aEEEkkEEEEEEa', '.aEEEkkkEEEa.', '..aaaaaaaaa..']
export const CHICHARRO = big({ x: 'r', X: 'm', t: 'B', h: 'a' }, [[front(['.....hhhhh', '...hhhhhhh', '..hhhhhhhh', '..hhhhhhhh', '..hhhhssss', '..hh......']), 9, 16], [front(['......KKKK', '...KKK....', '..KK......', '..K.......', '.KK.......', '.K........', '.rK.......', 'rrK.......', 'rrK.......', '.rK.......']), 9, 15], [front(['....w.....', '...www..w.', '....w..www', '........w.', '....w.....', '...www..w.', '....w..www']), 9, 34]], DISC, SERIOUS)
export const MIKE = big({ x: 'w', X: 'W', t: 'K' }, [[['....d..dd...d..dd...', '...dddddddddddddd...', '..dddddddddddddddd..', '.dddddddddddddddddd.', '..dddddddddddddddd..', '..dddsddsssddsddsd..', '..dd............dd..'], 9, 15], [front(['..Sssss...', '..SSss....', '..SSSs....', '...SSSSSSS', '....SSSSSS']), 9, 27], [front(['....y.....', '.....yy...', '......yyy.', '........yy', '.........Y']), 9, 32]], SACK)
export const CRATE: Grid = ['.vKcKyKnKrK.', '.vKcKyKnKrK.', 'aaaaaaaaaaaa', 'aAAAAAAAAAAa', 'aaaaaaaaaaaa', 'aAAAwwwwAAAa', 'aAAAAAAAAAAa', 'aaaaaaaaaaaa']
export const BILLS: Grid = ['..nnnnnnnn..', '..nllwwlln..', '..NNNNNNNN..', '.nnnnnnnnn..', '.nllwwlllnn.', '.NNNNNNNNNN.', 'nnnnnnnnnnnn', 'nlllwwwwllln', 'NNNNNNNNNNNN']

/** What they roll at you, four quarter turns each. */
const spin = (g: Grid) => [g, turn(g), turn(turn(g)), turn(turn(turn(g)))]
export const RECORDS_ROLL = spin(['...rrrr...', '.rrKKKKrr.', '.rWWKKKKr.', 'rKWKooKKKr', 'rKKowwoKKr', 'rKKowwoKKr', 'rKKKooKWKr', '.rKKKKWWr.', '.rrKKKKrr.', '...rrrr...'])
export const COINS_ROLL = spin(['...yyyy...', '.yywwyyyY.', '.ywYYYYyY.', 'ywYkkkYYyY', 'ywYkYYYYyY', 'yyYkkkYYyY', 'yyYYYkYYyY', '.yYkkkYyY.', '.yyyyyyYY.', '...YYYY...'])
export const RAT: Grid[] = [
  ['...........p..p.', '..........pBBBp.', '...BBBBB..BBwkB.', '.BBBBBBBBBBBkkBp', '.BBBBBBBBBBBBBB.', 'pBBBKBBBBKBBBB..', 'p.BBBBBBBBBB....', '.p.pp....pp.....'],
  ['...........p..p.', '..........pBBBp.', '...BBBBB..BBwkB.', '.BBBBBBBBBBBkkBp', 'pBBBBBBBBBBBBBB.', 'pBBBKBBBBKBBBB..', '..BBBBBBBBBB....', '...pp....pp.....'].map((r, i) => i === 7 ? '....pp..pp......' : r),
]

/* ---------- The boss of the roof: a pigeon with somebody's keys ---------- */
const BIRD: Grid = ['...............bbbbbb.....', '..............bbbbbbbb....', '..............bbbwwbbbYY..', '..............bbbwrbbbYYYY', '..............bbbbbbbbb.Y.', '..............NnNnNnN.....', '.............nNnNnNnNn....', '............bbnNnNnNnb....', '...........bbbbbbbbbbb....', 'KK......bbbbbbbbbbbbbbb...', 'KKBBBBBBBBBBbbbbbbbbbbb...', '.KKBBBBBBBBBBBbbbbbbbbb...', '..KKBBKKBBBBBBbbbbbbbbb...', '....BBBBKKBBBBbbbbbbbb....', '......BBBBBBBbbbbbbbb.....', '........bbbbbbbbbbb.......', '...........p...p..........', '...........p...p..........', '..........ppp.ppp.........']
const WINGS: Grid = ['..KK......................', '..KBBK....................', '..KBBBBK..................', '...BBBBBBK................', '...KBBBBBBBb..............', '....KBBBBBBBb.............', '.....KKBBBBBbb............']
const KEYS: Grid = ['.yy.', 'y..y', 'y..y', '.yy.', '.Y..', '.Yy.', '.Y..', '.Yy.']
const bird = (up: boolean, dy: number): Grid => stack(30, 32, [BIRD, 0, 11 + dy], ...(up ? [[WINGS, 4, 6 + dy] as Part] : []), [KEYS, 23, 15 + dy])
export const PALOMA = { idle: [bird(false, 0), bird(false, 1)], windup: [bird(true, -2), bird(false, -1)], throw: [bird(true, 0)] }
const EGG: Grid = ['...ww...', '..wwww..', '.wwwwwW.', '.wwwwwW.', 'wwwwwwWW', 'wwwwwwWW', 'wwwwwWWW', '.wwwWWW.', '..WWWW..']
export const EGGS = spin(EGG)

/** Hoodies earned along the career: `need` is how many levels have to be finished. */
export const HOODIES: { id: string; name: string; /** Levels finished, or stars where it says so. */ need: number; stars?: true; map: Inks }[] = [
  { id: 'gris', name: 'LA DE SIEMPRE', need: 0, map: {} },
  { id: 'butano', name: 'BUTANO', need: 3, map: { g: 'o', G: 'O' } },
  { id: 'yeppo', name: 'YEPPO', need: 6, map: { g: 'y', G: 'Y' } },
  { id: 'pista', name: 'PISTA', need: 9, map: { g: 'v', G: 'V' } },
  { id: 'oro', name: 'LAS LLAVES', need: 12, map: { g: 'l', G: 'n', t: 'z', T: 'Z' } },
  { id: 'barrio', name: 'BARRIO', need: 18, stars: true, map: { g: 'c', G: 'C' } },
  { id: 'japon', name: 'JAPÓN', need: 27, stars: true, map: { g: 'w', G: 'W', t: 'r', T: 'm' } },
  { id: 'fiera', name: 'FIERA', need: 36, stars: true, map: { g: 'r', G: 'm', t: 'y', T: 'Y' } },
]
/** What this many finished levels and stars have earned. */
export const earned = (h: { need: number; stars?: true }, levels: number, stars: number) => h.need <= (h.stars ? stars : levels)
export const dress = (g: Grid, map: Inks) => ink(g, map)
