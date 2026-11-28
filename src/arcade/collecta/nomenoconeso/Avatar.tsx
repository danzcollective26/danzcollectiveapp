import { memo } from 'react'
import type { Person } from './types.ts'
import { hashDraw } from './logic/people.ts'

/**
 * Paper-doll character generator: face, skin, hair, brows, eyes, mouth (mood),
 * facial hair, glasses, headwear, earrings and outfit, plus props from the
 * person's archetype, traits and hidden item. Deterministic from the person
 * id, so the same seed card yields many different-looking people.
 */
const SKIN = ['#f6d7bf', '#eac09a', '#d39a6f', '#a96c45', '#7b4a2e', '#5a3420']
const HAIR = ['#1b1410', '#3d2416', '#6b4423', '#c9a15a', '#e9dcc4', '#a8323e', '#6a4bd1', '#2f7d6d', '#ff789f']
const OUTFIT = ['#ff789f', '#8dd8c8', '#ba9efa', '#d9ff6b', '#f3f0e8', '#ff9f43', '#5ec8ff', '#2b2b33', '#efc267', '#c0392b']
type Mood = 'smile' | 'grin' | 'smirk' | 'nervous' | 'sad' | 'cool' | 'angry'

export type Look = {
  skin: string; hair: string; hairStyle: number; face: number; outfit: string; outfitStyle: number
  beard: number; glasses: number; hat: number; earrings: boolean; mood: Mood; blush: boolean; acc: number; stripes: boolean
}

function moodFor(person: Person): Mood {
  if (person.archetypeId === 'hater') return 'smirk'
  if (person.prohibition === 'energia-negativa') return 'sad'
  if (person.archetypeId === 'vvip') return 'cool'
  if (person.hiddenItemId && person.hiddenItemId !== 'purpurina') return 'nervous'
  if (person.prohibition === 'expulsado') return 'grin'
  if (person.archetypeId === 'influencer') return 'grin'
  return 'smile'
}

export function lookFor(person: Person): Look {
  const n = (salt: number, mod: number) => hashDraw(person.roll * 1e9 | 0, person.id.length + salt, salt * 7 + 3) % mod
  const disguise = person.prohibition === 'expulsado'
  return {
    skin: SKIN[n(1, SKIN.length)], hair: HAIR[n(2, HAIR.length)], hairStyle: n(3, 10), face: n(4, 3),
    outfit: OUTFIT[n(5, OUTFIT.length)], outfitStyle: person.archetypeId === 'crew' ? 0 : person.archetypeId === 'vvip' ? 3 : n(6, 5),
    beard: disguise ? 3 : n(7, 7) === 0 ? n(8, 2) + 1 : 0,
    glasses: disguise || person.archetypeId === 'vvip' ? 2 : n(9, 6) === 0 ? 1 : n(9, 6) === 1 ? 2 : 0,
    hat: person.archetypeId === 'crew' ? 0 : n(10, 7) === 0 ? 1 : n(10, 7) === 1 ? 2 : 0,
    earrings: n(11, 3) === 0, mood: moodFor(person), blush: n(12, 4) === 0,
    acc: person.archetypeId === 'crew' && n(13, 2) === 0 ? 1 : n(13, 8) < 4 ? n(13, 8) : 0, stripes: n(14, 4) === 0,
  }
}

function Mouth({ mood }: { mood: Mood }) {
  switch (mood) {
    case 'grin': return <path d="M42 66q8 9 16 0z" fill="#3a1d1d" stroke="#3a1d1d" strokeWidth="1.5" strokeLinejoin="round" />
    case 'smirk': return <path d="M43 67q6 1 14-4" fill="none" stroke="#3a1d1d" strokeWidth="2.4" strokeLinecap="round" />
    case 'nervous': return <path d="M42 67q2-2 4 0t4 0 4 0 4 0" fill="none" stroke="#3a1d1d" strokeWidth="2" strokeLinecap="round" />
    case 'sad': return <path d="M43 69q7-6 14 0" fill="none" stroke="#3a1d1d" strokeWidth="2.4" strokeLinecap="round" />
    case 'cool': return <path d="M44 67h12" stroke="#3a1d1d" strokeWidth="2.4" strokeLinecap="round" />
    case 'angry': return <path d="M43 69q7-4 14 0" fill="none" stroke="#3a1d1d" strokeWidth="2.6" strokeLinecap="round" />
    default: return <path d="M42 65q8 7 16 0" fill="none" stroke="#3a1d1d" strokeWidth="2.4" strokeLinecap="round" />
  }
}

function Hair({ style, color, behind }: { style: number; color: string; behind: boolean }) {
  if (behind) {
    if (style === 2) return <path d="M24 42q-2 34 8 44h36q10-10 8-44z" fill={color} />
    if (style === 5) return <circle cx="50" cy="20" r="9" fill={color} />
    if (style === 7) return <circle cx="50" cy="40" r="30" fill={color} />
    if (style === 8) return <g fill={color}><path d="M28 40q-4 30 2 46h8q-4-20 0-44z" /><path d="M72 40q4 30-2 46h-8q4-20 0-44z" /></g>
    return null
  }
  switch (style) {
    case 0: return <path d="M27 40q2-20 23-21 21 1 23 21-8-9-23-9t-23 9z" fill={color} />
    case 1: return <path d="M28 38q4-18 22-18t22 18q-4-4-10-5l-4 6-4-7-6 7-4-7-6 6q-6 0-10 0z" fill={color} />
    case 2: return <path d="M26 44q0-25 24-25t24 25q-10-12-24-12t-24 12z" fill={color} />
    case 3: return <g fill={color}>{[0, 1, 2, 3, 4, 5, 6].map(i => <circle key={i} cx={30 + i * 6.6} cy={26 - Math.sin(i / 6 * Math.PI) * 6} r="7" />)}</g>
    case 4: return <path d="M46 10h8v24h-8z" fill={color} />
    case 5: return <path d="M27 40q2-20 23-21 21 1 23 21-8-9-23-9t-23 9z" fill={color} />
    case 6: return <path d="M27 36q6-16 23-16t23 16" fill="none" stroke={color} strokeWidth="5" />
    case 7: return <path d="M28 38q2-22 22-22t22 22q-8-8-22-8t-22 8z" fill={color} />
    case 8: return <path d="M28 40q2-20 22-21 20 1 22 21-6-8-22-8t-22 8z" fill={color} />
    default: return null
  }
}

function Outfit({ style, color, crewBadge, stripes, clip }: { style: number; color: string; crewBadge: boolean; stripes?: boolean; clip: string }) {
  const dark = '#00000033'
  return <g>
    <path d="M14 100q2-22 22-26h28q20 4 22 26z" fill={style === 0 ? '#16171b' : color} />
    <clipPath id={clip}><path d="M14 100q2-22 22-26h28q20 4 22 26z" /></clipPath>
    {stripes && style !== 0 && <g stroke="#ffffff40" strokeWidth="3" clipPath={`url(#${clip})`}>{[80, 87, 94].map(y => <path key={y} d={`M16 ${y}h68`} />)}</g>}
    {style === 1 && <path d="M36 74q14 14 28 0l2 26H34z" fill={dark} />}
    {style === 2 && <><path d="M36 74 50 100 64 74" fill="#f3f0e8" /><path d="M36 74 44 100M64 74 56 100" stroke={dark} strokeWidth="3" /></>}
    {style === 3 && <><path d="M30 76q20 10 40 0l4 6q-24 12-48 0z" fill="#e9dcc4" opacity=".85" /><path d="M46 80h8v20h-8z" fill="#111" opacity=".6" /></>}
    {style === 4 && <path d="M38 74q12 6 24 0v-4q-12 6-24 0z" fill={dark} />}
    {crewBadge && <><path d="M40 74 46 92M60 74 54 92" stroke="#efc267" strokeWidth="1.5" /><rect x="44" y="88" width="12" height="9" rx="1.5" fill="#efc267" /><text x="50" y="95" fontSize="5" textAnchor="middle" fontWeight="900" fill="#16171b">CREW</text></>}
  </g>
}

/** Big door portrait or small queue chip of a generated person. */
export default memo(function Avatar({ person, size = 96, accent, className }: { person: Person; size?: number; accent?: string; className?: string }) {
  const look = lookFor(person)
  const props = new Set<string>()
  if (person.archetypeId === 'influencer' || person.traitIds.includes('grabando')) props.add('phone')
  if (person.hiddenItemId === 'botella') props.add('bottle')
  if (person.hiddenItemId === 'purpurina' || person.displayName.includes('purpurina')) props.add('glitter')
  if (person.archetypeId === 'vvip') props.add('vip')
  if (person.prohibition === 'energia-negativa') props.add('tear')
  const faceRx = [17, 19, 16][look.face], faceRy = [20, 19, 22][look.face]
  return <svg className={className} width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
    <defs><clipPath id={`clip-${person.id}`}><circle cx="50" cy="50" r="50" /></clipPath></defs>
    <g clipPath={`url(#clip-${person.id})`}>
      <rect width="100" height="100" fill={accent ?? '#2a221a'} opacity=".35" />
      <Hair style={look.hairStyle} color={look.hair} behind />
      <Outfit style={look.outfitStyle} color={look.outfit} crewBadge={person.archetypeId === 'crew'} stripes={look.stripes} clip={`torso-${person.id}`} />
      <rect x="44" y="62" width="12" height="14" fill={look.skin} />
      <ellipse cx="50" cy="48" rx={faceRx} ry={faceRy} fill={look.skin} />
      <ellipse cx={50 - faceRx} cy="50" rx="3" ry="4.5" fill={look.skin} /><ellipse cx={50 + faceRx} cy="50" rx="3" ry="4.5" fill={look.skin} />
      {look.earrings && <><circle cx={50 - faceRx} cy="56" r="1.8" fill="#efc267" /><circle cx={50 + faceRx} cy="56" r="1.8" fill="#efc267" /></>}
      <Hair style={look.hairStyle} color={look.hair} behind={false} />
      {look.hat === 1 && <path d="M30 34q0-16 20-16t20 16zM50 34h26q0 4-6 4H50z" fill="#16171b" />}
      {look.hat === 2 && <path d="M32 30q18-14 36 0l-2 6H34z" fill={look.outfit} stroke="#00000044" />}
      {look.hat === 0 && look.acc === 0 && look.hairStyle === 9 && <path d="M29 36q21-12 42 0l-1 5q-20-9-40 0z" fill="#c0392b" />}
      <path d={look.mood === 'angry' ? 'M38 41l8 3M62 41l-8 3' : 'M38 41q4-2 8 0M54 41q4-2 8 0'} stroke={look.hair === '#e9dcc4' ? '#8a7a5a' : '#2a1a10'} strokeWidth="2.2" strokeLinecap="round" fill="none" />
      {look.glasses === 2 ? <path d="M36 46h12v6q-6 4-12 0zM52 46h12v6q-6 4-12 0zM48 48h4" fill="#111" stroke="#111" strokeWidth="1.4" />
        : <><circle cx="43" cy="49" r="2.6" fill="#1b1410" /><circle cx="57" cy="49" r="2.6" fill="#1b1410" /><circle cx="43.8" cy="48.2" r=".8" fill="#fff" /><circle cx="57.8" cy="48.2" r=".8" fill="#fff" /></>}
      {look.glasses === 1 && <path d="M37 45h11v8H37zM52 45h11v8H52zM48 48h4" fill="none" stroke="#2b2b33" strokeWidth="1.6" />}
      {look.blush && <><ellipse cx="38" cy="58" rx="3.5" ry="2" fill="#ff789f" opacity=".35" /><ellipse cx="62" cy="58" rx="3.5" ry="2" fill="#ff789f" opacity=".35" /></>}
      <path d="M50 52q-2 5 0 6" stroke="#00000033" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      {look.beard === 1 && <path d="M36 58q14 18 28 0v4q-14 16-28 0z" fill={look.hair} />}
      {look.beard === 2 && <path d="M40 61q10 6 20 0" stroke={look.hair} strokeWidth="3" fill="none" />}
      {look.beard === 3 && <path d="M40 61q5-4 10 0 5-4 10 0q-5 3-10 1-5 2-10-1z" fill="#1b1410" />}
      <Mouth mood={look.mood} />
      {look.acc === 1 && <g><path d="M30 46q0-26 20-26t20 26" fill="none" stroke="#16171b" strokeWidth="4" /><rect x="26" y="42" width="8" height="13" rx="3" fill="#16171b" /><rect x="66" y="42" width="8" height="13" rx="3" fill="#16171b" /><rect x="27.5" y="45" width="5" height="7" rx="2" fill="#d9ff6b" /></g>}
      {look.acc === 2 && <g fill="#9b5a3a" opacity=".55">{[[39, 55], [42, 57], [58, 55], [61, 57], [45, 54], [55, 54]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r=".9" />)}</g>}
      {look.acc === 3 && <circle cx="52.5" cy="58" r="1.6" fill="none" stroke="#efc267" strokeWidth="1" />}
      {look.acc === 1 || look.hat ? null : look.acc === 0 ? null : null}
      {props.has('tear') && <path d="M58 54q2 4 0 6-2-2 0-6z" fill="#8dd8ff" />}
      {props.has('glitter') && <g fill="#ffe36b">{[[24, 30], [74, 26], [30, 80], [70, 84], [80, 60]].map(([x, y], i) => <path key={i} d={`M${x} ${y - 3}l1 2 2 1-2 1-1 2-1-2-2-1 2-1z`} />)}</g>}
      {props.has('phone') && <g transform="translate(70 62) rotate(-12)"><rect width="13" height="22" rx="2.5" fill="#111" /><rect x="1.5" y="2" width="10" height="16" rx="1" fill="#5ec8ff" /><circle cx="6.5" cy="5" r="1.5" fill="#ff3b5c" /></g>}
      {props.has('bottle') && <g transform="translate(18 72) rotate(15)"><rect width="7" height="20" rx="2" fill="#2f7d6d" /><rect x="2" y="-6" width="3" height="7" fill="#2f7d6d" /><rect x="1" y="6" width="5" height="6" fill="#efc267" /></g>}
      {props.has('vip') && <path d="M38 22l4 6 8-8 8 8 4-6-2 10H40z" fill="#efc267" stroke="#8a6a20" strokeWidth=".8" />}
    </g>
  </svg>
})
