import type Phaser from 'phaser'
import type { BossId } from './boss.ts'

/** Collecta 2.0 looks: who you play and the colour of your ring and discs. Local only.
 * Collecta 2.2: some looks open with campaign stars (`stars`); everything else stays free. */
export type CollectaSkin = 'security' | 'yeppo' | 'camarera' | 'dj' | 'tecnico' | 'rrpp' | 'limpieza' | 'promotor'
export type CollectaLook = { skins: [CollectaSkin, CollectaSkin]; colors: [number, number]; dance: [number, number]; /** Campaign boss in seat 2: a body of its own in 3D, the nearest staff member on the flat stage. */ boss?: BossId }
export type BodyId = CollectaSkin | `jefe-${BossId}`
const BOSS_LOOK: Record<BossId, { skin: CollectaSkin; color: number; dance: number }> = {
  paco: { skin: 'security', color: 0xff5a4a, dance: 3 }, carretillera: { skin: 'tecnico', color: 0xffb347, dance: 0 }, barman: { skin: 'camarera', color: 0x7fdc6a, dance: 1 },
  road: { skin: 'dj', color: 0xb98cff, dance: 2 }, promotor: { skin: 'promotor', color: 0xffd24a, dance: 4 },
}
export const lookWithBoss = (look: CollectaLook, boss?: BossId): CollectaLook => boss ? { skins: [look.skins[0], BOSS_LOOK[boss].skin], colors: [look.colors[0], BOSS_LOOK[boss].color], dance: [look.dance[0], BOSS_LOOK[boss].dance], boss } : look
/** Which 3D body sits in a seat. */
export const bodyOf = (look: CollectaLook, id: 0 | 1): BodyId => id === 1 && look.boss ? `jefe-${look.boss}` : look.skins[id]
export const SKINS: { id: CollectaSkin; name: string; note: string; stars?: number }[] = [
  { id: 'security', name: 'SEGURIDAD', note: 'El encargado del cierre. Chaleco y factura en mano.' },
  { id: 'yeppo', name: 'YEPPO', note: 'La flor de la bolsa, con su crew de siempre.' },
  { id: 'camarera', name: 'CAMARERA', note: 'Bandeja arriba y paso firme entre la gente.' },
  { id: 'dj', name: 'DJ RESIDENTE', note: 'Cascos puestos. No oye las quejas.' },
  { id: 'tecnico', name: 'TÉCNICO DE LUCES', note: 'Gorra, linterna y cinta americana.' },
  { id: 'rrpp', name: 'RELACIONES PÚBLICAS', note: 'Gafas de sol de noche y lista en mano.' },
  { id: 'limpieza', name: 'LIMPIEZA', note: 'La que cierra la pista. Chaleco amarillo y fregona.', stars: 15 },
  { id: 'promotor', name: 'EL PROMOTOR', note: 'El jefe final, ahora de tu lado. Traje dorado.', stars: 40 },
]
export const LOOK_COLORS: { value: number; name: string; stars?: number }[] = [
  { value: 0xdfff78, name: 'ÁCIDO' }, { value: 0xff9ec7, name: 'ROSA' }, { value: 0x6ff0ff, name: 'CIAN' },
  { value: 0xffb347, name: 'ÁMBAR' }, { value: 0xb98cff, name: 'VIOLETA' }, { value: 0xff5a4a, name: 'ALARMA' },
  { value: 0xe8edf2, name: 'PLATA', stars: 5 }, { value: 0xffd24a, name: 'ORO', stars: 25 },
]
export const DANCES: { id: number; name: string; stars?: number }[] = [{ id: 0, name: 'SALTITO' }, { id: 1, name: 'GIRO' }, { id: 2, name: 'BRAZOS ARRIBA' }, { id: 3, name: 'PALMAS', stars: 10 }, { id: 4, name: 'PASO LUNAR', stars: 30 }]
/** True when the player's campaign stars open this look (items without `stars` are always open). */
export const unlocked = (item: { stars?: number }, stars: number) => (item.stars ?? 0) <= stars
export const DEFAULT_LOOK: CollectaLook = { skins: ['security', 'yeppo'], colors: [0xdfff78, 0xff9ec7], dance: [0, 1] }
const LOOK_KEY = 'danz-collecta-look-v1'
export function parseLook(raw: string | null): CollectaLook {
  try {
    const data = JSON.parse(raw ?? 'null')
    const skin = (v: unknown, d: CollectaSkin) => SKINS.some(s => s.id === v) ? v as CollectaSkin : d
    const color = (v: unknown, d: number) => LOOK_COLORS.some(c => c.value === v) ? v as number : d
    const dance = (v: unknown, d: number) => DANCES.some(c => c.id === v) ? v as number : d
    return { skins: [skin(data?.skins?.[0], 'security'), skin(data?.skins?.[1], 'yeppo')], colors: [color(data?.colors?.[0], 0xdfff78), color(data?.colors?.[1], 0xff9ec7)], dance: [dance(data?.dance?.[0], 0), dance(data?.dance?.[1], 1)] }
  } catch { return DEFAULT_LOOK }
}
export function readLook(): CollectaLook { try { return parseLook(localStorage.getItem(LOOK_KEY)) } catch { return DEFAULT_LOOK } }
export function saveLook(look: CollectaLook) { try { localStorage.setItem(LOOK_KEY, JSON.stringify(look)) } catch { /* kept in memory */ } }
export const skinTexture = (skin: CollectaSkin, frame: number) => skin === 'security' || skin === 'yeppo' ? `club-${skin}-${frame}` : `crew-${skin}-${frame}`

function box(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill() }
function circle(c: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill() }

type Spec = { top: [string, string]; skin: [string, string]; hair: string; legs: string; badge: string }
const SPECS: Record<Exclude<CollectaSkin, 'security' | 'yeppo'>, Spec> = {
  camarera: { top: ['#f1ece0', '#b9b1a0'], skin: ['#f0c8a0', '#c58c66'], hair: '#5a2e1f', legs: '#1b1b22', badge: 'BARRA' },
  dj: { top: ['#3b2b55', '#1a1426'], skin: ['#b98262', '#7c4f37'], hair: '#141018', legs: '#202430', badge: 'DJ' },
  tecnico: { top: ['#2f3f36', '#18221d'], skin: ['#e0b48c', '#a97452'], hair: '#3a2b1e', legs: '#24302a', badge: 'LUCES' },
  rrpp: { top: ['#5a1f33', '#2a0e18'], skin: ['#e6bd96', '#b07d58'], hair: '#d8b25a', legs: '#151820', badge: 'LISTA' },
  limpieza: { top: ['#f2d33c', '#b8961c'], skin: ['#d9a77c', '#9c6a48'], hair: '#2b2b2b', legs: '#2b3440', badge: 'LIMPIEZA' },
  promotor: { top: ['#e8c25a', '#8a6a1e'], skin: ['#f0c8a0', '#c58c66'], hair: '#191919', legs: '#1a1a1a', badge: 'VIP' },
}

/** Original, procedural staff sprites in the same 96×112 frame as the club people. */
export function bakeCollectaCrew(scene: Phaser.Scene) {
  for (const [id, spec] of Object.entries(SPECS) as [keyof typeof SPECS, Spec][]) for (let frame = 0; frame < 2; frame++) {
    const key = `crew-${id}-${frame}`
    if (scene.textures.exists(key)) continue
    const texture = scene.textures.createCanvas(key, 96, 112)!, c = texture.getContext(), step = frame ? 3 : -3
    c.translate(48, 48)
    c.fillStyle = '#0007'; c.beginPath(); c.ellipse(0, 43, 25, 8, 0, 0, Math.PI * 2); c.fill()
    box(c, -14, 19, 12, 24 + step, 4, spec.legs); box(c, 3, 19, 12, 24 - step, 4, spec.legs)
    box(c, -17, 39 + step, 18, 8, 3, '#2a2a2e'); box(c, 3, 39 - step, 18, 8, 3, '#34343a')
    const cloth = c.createLinearGradient(-25, -7, 25, 30); cloth.addColorStop(0, spec.top[0]); cloth.addColorStop(1, spec.top[1])
    c.fillStyle = cloth; c.beginPath(); c.roundRect(-23, -6, 46, 36, 9); c.fill()
    box(c, -31, -3, 12, 29 + step, 5, spec.top[1]); box(c, 19, -3, 12, 29 - step, 5, spec.top[1])
    circle(c, -25, 25 + step, 6, spec.skin[0]); circle(c, 25, 25 - step, 6, spec.skin[0])
    box(c, -9, 6, 18, 7, 1, '#e9e4d4'); c.fillStyle = '#2b2b2b'; c.font = 'bold 4px Arial'; c.textAlign = 'center'; c.fillText(spec.badge, 0, 11)
    const face = c.createLinearGradient(-18, -35, 18, 5); face.addColorStop(0, spec.skin[0]); face.addColorStop(1, spec.skin[1])
    c.fillStyle = face; c.beginPath(); c.roundRect(-18, -33, 36, 42, 14); c.fill()
    circle(c, -8, -14, 2.2, '#1c1c22'); circle(c, 8, -14, 2.2, '#1c1c22')
    c.strokeStyle = spec.skin[1]; c.lineWidth = 2; c.beginPath(); c.moveTo(-5, -2); c.quadraticCurveTo(0, 2, 5, -2); c.stroke()
    if (id === 'camarera') {
      c.fillStyle = spec.hair; c.beginPath(); c.ellipse(0, -30, 20, 11, 0, Math.PI, Math.PI * 2); c.fill(); circle(c, 0, -42, 8, spec.hair)
      box(c, -23, 8, 46, 4, 1, '#1d1d1d')
      box(c, 18, -12, 26, 4, 2, '#c8ccd2'); box(c, 22, -24, 6, 12, 2, '#ffb347cc'); box(c, 31, -22, 6, 10, 2, '#a9e6ffcc')
    } else if (id === 'dj') {
      c.fillStyle = spec.hair; c.beginPath(); c.ellipse(0, -29, 19, 10, 0, Math.PI, Math.PI * 2); c.fill()
      c.strokeStyle = '#1a1a1f'; c.lineWidth = 5; c.beginPath(); c.arc(0, -16, 22, Math.PI * 1.08, Math.PI * 1.92); c.stroke()
      box(c, -25, -22, 9, 16, 4, '#262630'); box(c, 16, -22, 9, 16, 4, '#262630'); circle(c, -20, -14, 3, '#b98cff'); circle(c, 20, -14, 3, '#b98cff')
      box(c, -12, -20, 24, 5, 2, '#0b0b10')
    } else if (id === 'tecnico') {
      box(c, -20, -38, 40, 14, 6, '#2d4a3b'); box(c, -4, -30, 30, 6, 3, '#2d4a3b')
      box(c, -31, 22 + step, 16, 6, 3, '#d9d9d9'); c.fillStyle = '#fff6b0aa'; c.beginPath(); c.moveTo(-31, 25 + step); c.lineTo(-46, 16 + step); c.lineTo(-46, 34 + step); c.closePath(); c.fill()
      box(c, 6, 0, 12, 4, 1, '#c9c9c9')
    } else if (id === 'limpieza') {
      // Cap, reflective stripes and a mop.
      box(c, -19, -38, 38, 12, 6, '#2b3440'); box(c, 0, -30, 24, 5, 2, '#2b3440')
      box(c, -23, 14, 46, 4, 1, '#e8e8e8'); box(c, -23, 22, 46, 4, 1, '#e8e8e8')
      box(c, 29, -30, 4, 60 - step, 1, '#9a7b4f'); box(c, 22, 28 - step, 18, 8, 3, '#d9d9e0')
    } else if (id === 'promotor') {
      // Slick hair, gold suit, dark shades and a gold chain.
      c.fillStyle = spec.hair; c.beginPath(); c.ellipse(0, -30, 19, 9, 0, Math.PI, Math.PI * 2); c.fill()
      box(c, -16, -19, 32, 7, 3, '#0a0a0f')
      c.strokeStyle = '#fff2a8'; c.lineWidth = 2; c.beginPath(); c.arc(0, -4, 12, Math.PI * .15, Math.PI * .85); c.stroke()
      box(c, -4, -6, 8, 22, 1, '#1a1a1a')
    } else {
      c.fillStyle = spec.hair; c.beginPath(); c.ellipse(0, -29, 20, 12, 0, Math.PI, Math.PI * 2); c.fill(); box(c, -20, -32, 8, 22, 4, spec.hair); box(c, 12, -32, 8, 22, 4, spec.hair)
      box(c, -15, -19, 13, 7, 3, '#0a0a0f'); box(c, 2, -19, 13, 7, 3, '#0a0a0f'); box(c, -2, -17, 4, 2, 1, '#0a0a0f')
      box(c, 20, 11, 15, 22, 2, '#efe6cc'); c.fillStyle = '#7d7359'; c.fillRect(23, 16, 9, 1); c.fillRect(23, 20, 7, 1); c.fillRect(23, 24, 9, 1)
    }
    texture.refresh()
  }
}
