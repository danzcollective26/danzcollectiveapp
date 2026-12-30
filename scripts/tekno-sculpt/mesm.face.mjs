import { bristle, facesOf, jawline, moustache } from './facekit.mjs'
/** Friendly brown eyes and a crooked smile that he only loses when he is hit. */
export const cells = facesOf({ iris: '#5d4334', rim: '#2b1a14', brow: { thick: 0.9, color: '#2a1913', up: 0.9, tilt: 0.1 }, frown: false, grow: bristle(jawline, { count: 250, long: 0.45, opacity: 0.75, color: '#6a4432' }) + bristle(moustache, { count: 60, long: 0.4, opacity: 0.6, color: '#6a4432' }), calm: 'smirk', win: 'grin' })
