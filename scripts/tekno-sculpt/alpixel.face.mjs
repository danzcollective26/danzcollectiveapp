import { bristle, facesOf, jawline } from './facekit.mjs'
/** The visor hides what he is after. */
export const cells = facesOf({ eyes: false, brow: { thick: 0.85, color: '#4c2c1a', up: 3.2 }, grow: bristle(jawline, { count: 190, long: 0.05, opacity: 0.6, color: '#8a5a42' }), calm: 'level', win: 'smirk' })
