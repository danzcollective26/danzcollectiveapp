import { bristle, chin, facesOf, moustache } from './facekit.mjs'
/** A grin under a thin moustache, and a grey soul patch. */
export const cells = facesOf({ iris: '#3b2d29', rim: '#1a1212', line: '#97553a', brow: { thick: 0.95, up: 0.7, tilt: 0.3 }, frown: true, grow: bristle(moustache, { count: 190, long: 0.9, color: '#3d3536', opacity: 0.95 }) + bristle((x, y) => chin(x, y) && Math.abs(x) < 3.2, { count: 90, long: 1.1, color: '#4d474a', opacity: 0.95 }), calm: 'grin', win: 'beam' })
