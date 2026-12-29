import { bristle, facesOf, jawline } from './facekit.mjs'
/** One brow up and half a smile: he has just finished a track. */
export const cells = facesOf({ iris: '#33302f', rim: '#171416', brow: { thick: 1.05, tilt: 0.5 }, grow: bristle(jawline, { count: 200, long: 0.05, opacity: 0.55, color: '#7a5545' }), calm: 'smirk', win: 'grin' })
