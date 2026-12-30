import { bristle, facesOf, jawline } from './facekit.mjs'
/** Hidden behind the visor, and always laughing: it is the impossible that he likes. */
export const cells = facesOf({ eyes: false, line: '#96502e', lip: '#a85f44', brow: { thick: 0.01, up: 6 }, frown: false, grow: bristle(jawline, { count: 210, long: 0.35, opacity: 0.6, color: '#7a4a2e' }), calm: 'grin', win: 'beam' })
