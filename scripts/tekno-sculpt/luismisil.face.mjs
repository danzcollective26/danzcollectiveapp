import { bristle, chin, facesOf, moustache } from './facekit.mjs'
/** Always behind the aviators: the brows and the mouth do the talking. */
export const cells = facesOf({ eyes: false, line: '#8a4a2a', lip: '#a35a3e', brow: { thick: 1, up: 4.4 }, grow: bristle(moustache, { count: 170, long: 0.9, color: '#231614', opacity: 0.95 }) + bristle((x, y) => chin(x, y) && Math.abs(x) < 2.6 && y > 6, { count: 60, long: 1, color: '#231614', opacity: 0.95 }), calm: 'level', win: 'grin' })
