import { blot, bristle, facesOf, moustache, path } from './facekit.mjs'
/** Heavy brows, lines on the forehead and a moustache that runs into the beard. */
export const cells = facesOf({ iris: '#55606e', rim: '#23272f', brow: { thick: 1.3, up: -0.1, tilt: 0.2 }, lids: 0.35, grow: blot('M-9.6 13.4 Q-7.4 21.4 0 19.6 Q7.4 21.4 9.6 13.4 Q6 17.4 0 17.2 Q-6 17.4 -9.6 13.4Z', '#1c1920') + bristle(moustache, { count: 80, long: 1.2, color: '#1c1920', opacity: 1 }) + path('M-8 43.4 Q0 42 8 43.4 M-6 45.6 Q0 44.6 6 45.6', '#8a5138', 0.45, 'opacity=".8"'), calm: 'level', win: 'smirk' })
