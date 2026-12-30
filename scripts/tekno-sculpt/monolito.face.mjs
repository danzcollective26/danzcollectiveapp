import { blot, bristle, facesOf, moustache } from './facekit.mjs'
/** Low, thick brows. He does not bark: he bites. */
export const cells = facesOf({ iris: '#2e2320', rim: '#120d0d', line: '#8a4c2c', lip: '#9c5a40', brow: { thick: 1.55, tilt: 0.4, up: -0.2 }, lids: 0.15, grow: blot('M-9.4 12.6 Q-7.6 21 0 19.6 Q7.6 21 9.4 12.6 Q6.4 17.2 0 17.2 Q-6.4 17.2 -9.4 12.6Z', '#1c181d') + bristle(moustache, { count: 70, long: 1, color: '#1c181d', opacity: 1 }), calm: 'stern', win: 'level' })
