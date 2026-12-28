/**
 * The prizes of the three big gigs of LA GIRA: new cases to play with. They only change how the case looks, never the
 * rules, so LA MALETA DE HOY stays the same for everybody. A prize is open when its gig has stars; nothing else is saved.
 */
export type SkinId = 'serie' | 'acida' | 'after' | 'oro'
export type Skin = { id: SkinId; name: string; /** Index of the gig that gives it. */ gig?: number; body: string; metal: string; foam: string; pad: string; /** Inside of the lid and its grooves. */ lid: readonly [string, string] }
export const SKINS: readonly Skin[] = [
  { id: 'serie', name: 'LA DE SIEMPRE', body: '#1d1823', metal: '#ffffff', foam: '#6632b3', pad: '#2a1450', lid: ['#4a2391', '#3f1c80'] },
  { id: 'acida', name: 'LA ÁCIDA', gig: 4, body: '#b9e000', metal: '#d8ff1f', foam: '#17605c', pad: '#0b3230', lid: ['#124b48', '#0e3f3c'] },
  { id: 'after', name: 'LA DEL AFTER', gig: 9, body: '#ff3e9e', metal: '#ff6db6', foam: '#26378f', pad: '#121b4a', lid: ['#1f2d76', '#1a2664'] },
  { id: 'oro', name: 'LA DE ORO', gig: 14, body: '#3b0d1e', metal: '#ffd257', foam: '#7d1734', pad: '#3b0a19', lid: ['#66122a', '#570f24'] },
]
export const isOpen = (skin: Skin, stars: readonly number[]) => skin.gig === undefined || (stars[skin.gig] ?? 0) > 0
export const prizeOf = (gig: number) => SKINS.find(skin => skin.gig === gig)
/** The saved case, or the usual one when it is unknown or not won. */
export const parseSkin = (raw: string | null, stars: readonly number[]): Skin => SKINS.find(skin => skin.id === raw && isOpen(skin, stars)) ?? SKINS[0]
