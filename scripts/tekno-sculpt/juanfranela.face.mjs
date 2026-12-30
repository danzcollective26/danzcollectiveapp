import { bristle, chin, facesOf, jawline, moustache } from './facekit.mjs'
/** Tired dark eyes, thin moustache and barely a shadow of beard. */
export const cells = facesOf({ iris: '#3d4660', rim: '#1d2133', brow: { thick: 0.95 }, lids: 0.15, grow: bristle(moustache, { count: 230, long: 1.2, wide: 0.42, color: '#2a1c1a', opacity: 0.95 }) + bristle(jawline, { count: 90, opacity: 0.5 }) + bristle(chin, { count: 26, long: 0.7, color: '#2a1c1a' }), calm: 'stern', win: 'smirk' })
