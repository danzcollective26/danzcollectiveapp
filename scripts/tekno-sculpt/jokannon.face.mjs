import { bristle, chin, facesOf, jawline, moustache } from './facekit.mjs'
/** Clear grey eyes behind the glasses, thick brows and a beard of several days. */
export const cells = facesOf({ iris: '#8a9bb0', rim: '#46556b', brow: { thick: 1.1, up: 2.2 }, grow: bristle(jawline, { count: 210, long: 0.5, opacity: 0.8 }) + bristle(moustache, { count: 110, long: 0.8, opacity: 0.85 }) + bristle(chin, { count: 50, long: 0.9, color: '#3a2620', opacity: 0.9 }), calm: 'stern', win: 'smirk' })
