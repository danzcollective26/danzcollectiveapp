/**
 * The prizes of the three big gigs of LA GIRA and of the stars of LA BOLA: new cases to play with. They only change how the case looks, never the
 * rules, so LA MALETA DE HOY stays the same for everybody. A prize is open when its gig has stars; nothing else is saved.
 */
export type SkinId = 'serie' | 'acida' | 'after' | 'oro' | 'neon' | 'alba'
export type Skin = { id: SkinId; name: string; /** Index of the gig that gives it. */ gig?: number; /** Or the stars of LA BOLA that open it. */ stars?: number; body: string; metal: string; foam: string; pad: string; /** Inside of the lid and its grooves. */ lid: readonly [string, string] }
export const SKINS: readonly Skin[] = [
  { id: 'serie', name: 'LA DE SIEMPRE', body: '#1d1823', metal: '#ffffff', foam: '#6632b3', pad: '#2a1450', lid: ['#4a2391', '#3f1c80'] },
  { id: 'acida', name: 'LA ÁCIDA', gig: 4, body: '#b9e000', metal: '#d8ff1f', foam: '#17605c', pad: '#0b3230', lid: ['#124b48', '#0e3f3c'] },
  { id: 'after', name: 'LA DEL AFTER', gig: 9, body: '#ff3e9e', metal: '#ff6db6', foam: '#26378f', pad: '#121b4a', lid: ['#1f2d76', '#1a2664'] },
  { id: 'oro', name: 'LA DE ORO', gig: 14, body: '#3b0d1e', metal: '#ffd257', foam: '#7d1734', pad: '#3b0a19', lid: ['#66122a', '#570f24'] },
  { id: 'neon', name: 'LA DEL NEÓN', stars: 60, body: '#12103a', metal: '#7dfcff', foam: '#0f5f8f', pad: '#08263f', lid: ['#0c4a70', '#0a3f60'] },
  { id: 'alba', name: 'LA DEL ALBA', stars: 120, body: '#ff7a2f', metal: '#ffd9a0', foam: '#8a2a5c', pad: '#3d1029', lid: ['#6d2049', '#5e1a3e'] },
]
/** `ball`: all the stars of LA BOLA together. */
export const isOpen = (skin: Skin, stars: readonly number[], ball = 0) => skin.gig !== undefined ? (stars[skin.gig] ?? 0) > 0 : ball >= (skin.stars ?? 0)
/** The case won by going from `before` to `after` stars in LA BOLA. */
export const caseFor = (before: number, after: number) => SKINS.find(skin => skin.stars !== undefined && before < skin.stars && after >= skin.stars)
export const prizeOf = (gig: number) => SKINS.find(skin => skin.gig === gig)
/** The saved case, or the usual one when it is unknown or not won. */
export const parseSkin = (raw: string | null, stars: readonly number[], ball = 0): Skin => SKINS.find(skin => skin.id === raw && isOpen(skin, stars, ball)) ?? SKINS[0]
