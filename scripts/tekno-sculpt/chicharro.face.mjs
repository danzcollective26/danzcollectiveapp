/** Faces of CHICHA-BASS: hard blue eyes, low brows, a day of beard. He does not smile, not even when he wins. */
import { blot, bristle, facesOf, jawline } from './facekit.mjs'
const shadow = blot('M-18.5 24 Q-16 10 -7 5.4 Q0 3 7 5.4 Q16 10 18.5 24 Q14 15.5 7.5 13 Q4 19.6 0 18.8 Q-4 19.6 -7.5 13 Q-14 15.5 -18.5 24Z', '#6d5146', 'opacity=".15"')
export const cells = facesOf({ iris: '#3b9be6', rim: '#17548f', grow: shadow + bristle(jawline), calm: 'stern', win: 'level' })
