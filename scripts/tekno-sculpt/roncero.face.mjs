import { blot, bristle, chin, facesOf, moustache, both, path } from './facekit.mjs'
/** One brow always raised, moustache joined to the goatee. */
const ring = both(() => blot('M6.6 18.4 Q8.6 14 6.6 8.6 L5 8 Q6.6 13 5.4 17.4Z', '#1c1720'))
export const cells = facesOf({ iris: '#4a4a55', rim: '#1f1f28', brow: { thick: 1.35, up: 0.2, tilt: 0.4 }, lids: 0.1, grow: blot('M-7.4 17.2 Q-4 20.6 0 19 Q4 20.6 7.4 17.2 Q4 17.4 0 17.4 Q-4 17.4 -7.4 17.2Z', '#1c1720') + ring + bristle(moustache, { count: 90, long: 1.1, color: '#1c1720', opacity: 1 }) + bristle(chin, { count: 80, long: 1.2, color: '#1c1720', opacity: 1 }), calm: 'level', win: 'smirk' })
