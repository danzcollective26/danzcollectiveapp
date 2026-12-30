/** Avatares de píxel propios del estudio. Vista 3/4 delante y detrás, espejadas. */
import { CUTS, HAIRS, SKINS, type DollLook } from "../doll-look.ts"
import { hashString, makeCanvas, scale2x, shade, type Ctx } from "./pixel.ts"

export type Dir = "se" | "sw" | "ne" | "nw"
export type Pose = "stand" | "walk" | "sit" | "work" | "up"
export type Accessory = "cap" | "glasses" | "headphones" | "vest" | "beanie" | "apron" | "beard"

export type AvatarSpec = {
  skin: string
  hair: string
  cut: number
  gender: number
  shirt: string
  mark: string[]
  pants: string
  shoes: string
  acc?: Accessory[]
  /** Perros del colectivo: se dibujan en vez de una persona. */
  dog?: DogId
  /** Persona bajita: el cuerpo se dibuja unos píxeles más corto. */
  small?: boolean
}

export type DogId = "taro"

export const AVATAR_W = 22
export const AVATAR_H = 42
/** Punto de los pies dentro del lienzo del avatar. */
export const FOOT_X = 11
export const FOOT_Y = 40

const OUTLINE = "#1b1522"
let BLINK = false

/** Camisetas reales de la tienda: color de la prenda y tono de su estampado. */
export const TEE_COLORS: Array<{ shirt: string; mark: string[] }> = [
  { shirt: "#efe8d8", mark: ["#e2574c", "#3b8fd1", "#f2b533"] }, // Tracks & Cocktails
  { shirt: "#1f1f22", mark: ["#f0c435", "#f0c435", "#f6e9b8"] }, // Club House
  { shirt: "#f3eee2", mark: ["#7b4bc4", "#e94f9b", "#36b37e"] }, // Disco Culture
]

export function specFromLook(look: DollLook): AvatarSpec {
  const tee = TEE_COLORS[look.tee] ?? TEE_COLORS[0]!
  return {
    skin: SKINS[look.skin] ?? SKINS[1]!,
    hair: HAIRS[look.hair] ?? HAIRS[0]!,
    cut: Math.max(0, Math.min(CUTS.length - 1, look.cut)),
    gender: look.gender === 1 ? 1 : 0,
    shirt: tee.shirt,
    mark: tee.mark,
    pants: "#26324f",
    shoes: "#f4f4f0",
  }
}

const NPC_SHIRTS = ["#d9ff6b", "#e94f6b", "#3a6ea5", "#f2b533", "#7b4bc4", "#36b37e", "#ef7d3c", "#2a2a2e", "#f3eee2"]
const NPC_PANTS = ["#26324f", "#3a3a40", "#5a4632", "#1f2a24", "#6b6f7a"]

/** Aspecto fijo de cada persona del colectivo a partir de su nombre. */
/** Nombres que son perros (Taro, American Bully). */
export const DOG_NAMES: Record<string, DogId> = { Taro: "taro" }

/** Aspecto fijado a mano (provisional hasta tener descripción). */
const NAMED_LOOKS: Record<string, Partial<AvatarSpec>> = {
  Amanda: { gender: 1, cut: 1, acc: [], shirt: "#e94f6b", small: true },
}

export function specForName(name: string, extra: Partial<AvatarSpec> = {}): AvatarSpec {
  const h = hashString(name)
  const dog = DOG_NAMES[name]
  const named = NAMED_LOOKS[name] ?? {}
  const accs: Accessory[][] = [[], ["cap"], ["glasses"], ["headphones"], ["beanie"], [], ["beard"], ["glasses", "beard"]]
  return {
    skin: SKINS[h % SKINS.length]!,
    // el equipo sale de los 5 primeros tonos: así no cambia su aspecto si se añaden colores
    hair: HAIRS[(h >>> 3) % 5]!,
    cut: (h >>> 6) % 3,
    gender: (h >>> 9) % 2,
    shirt: NPC_SHIRTS[(h >>> 11) % NPC_SHIRTS.length]!,
    mark: ["#101011", "#f3eee2"],
    pants: NPC_PANTS[(h >>> 15) % NPC_PANTS.length]!,
    shoes: (h >>> 18) % 2 ? "#f4f4f0" : "#26262b",
    acc: accs[(h >>> 20) % accs.length],
    ...(dog ? { dog } : {}),
    ...named,
    ...extra,
  }
}

function r(ctx: Ctx, x: number, y: number, w: number, h: number, c: string) {
  ctx.fillStyle = c
  ctx.fillRect(x, y, w, h)
}

/** Dibuja la vista "delante" (mirando abajo a la derecha). */
function drawFront(ctx: Ctx, s: AvatarSpec, pose: Pose, frame: number) {
  const skinL = shade(s.skin, 0.12)
  const skinD = shade(s.skin, -0.18)
  const shirtL = shade(s.shirt, 0.1)
  const shirtD = shade(s.shirt, -0.22)
  const pantsD = shade(s.pants, -0.25)
  const hairL = shade(s.hair, 0.22)
  const sit = pose === "sit"
  const dy = sit ? 6 : 0
  const step = pose === "walk" ? (frame % 4 === 1 ? 1 : frame % 4 === 3 ? -1 : 0) : 0
  const bob = pose === "walk" && frame % 2 === 1 ? -1 : 0
  const top = 2 + dy + bob
  const female = s.gender === 1

  // pelo largo por detrás
  if (s.cut === 1) {
    r(ctx, 6, top + 4, 10, 12, s.hair)
    r(ctx, 6, top + 4, 2, 12, hairL)
  }
  // piernas
  if (sit) {
    r(ctx, 7, 27, 9, 5, s.pants)
    r(ctx, 7, 27, 9, 1, shade(s.pants, 0.12))
    r(ctx, 9, 32, 3, 4, s.pants)
    r(ctx, 13, 32, 3, 4, pantsD)
    r(ctx, 9, 36, 4, 2, s.shoes)
    r(ctx, 13, 36, 4, 2, shade(s.shoes, -0.15))
  } else {
    const hip = female ? 0 : 0
    r(ctx, 7 - hip, 24 + bob, 8 + hip * 2, 3, s.pants)
    r(ctx, 7, 24 + bob, 8, 1, shade(s.pants, -0.35))
    r(ctx, 9, 24 + bob, 1, 1, "#c9a227")
    // pierna izquierda (de la imagen) y derecha
    r(ctx, 7, 27 + bob, 3, 9 - Math.max(0, step), s.pants)
    r(ctx, 12, 27 + bob, 3, 9 - Math.max(0, -step), pantsD)
    r(ctx, 10, 26 + bob, 2, 3, pantsD)
    const ly = 36 + bob - Math.max(0, step)
    const ry = 36 + bob - Math.max(0, -step)
    r(ctx, 6 + (step > 0 ? -1 : 0), ly, 5, 2, s.shoes)
    r(ctx, 6 + (step > 0 ? -1 : 0), ly + 2, 5, 1, "#9a9a9a")
    r(ctx, 8 + (step > 0 ? -1 : 0), ly, 1, 1, shade(s.shoes, -0.35))
    r(ctx, 12 + (step < 0 ? 1 : 0), ry, 5, 2, shade(s.shoes, -0.12))
    r(ctx, 12 + (step < 0 ? 1 : 0), ry + 2, 5, 1, "#8a8a8a")
  }
  // torso
  const tY = top + 11
  r(ctx, 6, tY, 10, 11, s.shirt)
  r(ctx, 6, tY, 3, 11, shirtL)
  r(ctx, 14, tY, 2, 11, shirtD)
  if (female) {
    r(ctx, 6, tY + 7, 1, 4, "transparent")
    ctx.clearRect(6, tY + 7, 1, 3)
    ctx.clearRect(15, tY + 7, 1, 3)
  }
  // cuello de la camiseta y bajos
  r(ctx, 9, tY, 4, 1, shirtD)
  r(ctx, 10, tY + 1, 2, 1, shade(s.shirt, -0.12))
  r(ctx, 6, tY + 10, 10, 1, shirtD)
  // estampado
  const m = s.mark
  r(ctx, 11, tY + 3, 2, 1, m[0] ?? "#000")
  r(ctx, 11, tY + 4, 1, 1, m[1] ?? "#000")
  r(ctx, 12, tY + 4, 1, 1, m[2] ?? "#000")
  if (s.acc?.includes("vest")) {
    r(ctx, 6, tY + 1, 10, 9, "#2d2f33")
    r(ctx, 6, tY + 4, 10, 1, "#d9ff6b")
    r(ctx, 9, tY + 1, 4, 3, "#1c1d20")
  }
  if (s.acc?.includes("apron")) {
    r(ctx, 8, tY + 3, 7, 9, "#f2f0ea")
    r(ctx, 8, tY + 3, 7, 1, "#d8d4c8")
  }
  // brazos
  const work = pose === "work"
  const swing = pose === "walk" ? step : 0
  if (work) {
    r(ctx, 4, tY + 1, 2, 5, shirtL)
    r(ctx, 16, tY + 1, 2, 5, shirtD)
    r(ctx, 5, tY + 6, 5, 2, s.skin)
    r(ctx, 13, tY + 6, 5, 2, skinD)
  } else if (pose === "up") {
    // brazos en alto, uno más que otro
    const a = frame % 2 ? 2 : 0
    r(ctx, 3, tY - 5 - a, 2, 8 + a, shirtL)
    r(ctx, 3, tY - 9 - a, 2, 4, s.skin)
    r(ctx, 17, tY - 7 + a, 2, 10 - a, shirtD)
    r(ctx, 17, tY - 11 + a, 2, 4, skinD)
  } else {
    r(ctx, 4, tY + 1 + swing, 2, 5, shirtL)
    r(ctx, 4, tY + 6 + swing, 2, 4, s.skin)
    r(ctx, 16, tY + 1 - swing, 2, 5, shirtD)
    r(ctx, 16, tY + 6 - swing, 2, 4, skinD)
  }
  // cuello y cabeza
  r(ctx, 9, top + 9, 4, 2, skinD)
  r(ctx, 6, top + 1, 10, 9, s.skin)
  r(ctx, 6, top + 1, 2, 9, skinL)
  r(ctx, 15, top + 1, 1, 9, skinD)
  ctx.clearRect(6, top + 1, 1, 1)
  ctx.clearRect(15, top + 9, 1, 1)
  ctx.clearRect(6, top + 9, 1, 1)
  // cara mirando a la derecha
  if (BLINK) {
    r(ctx, 9, top + 6, 2, 1, shade(s.skin, -0.45))
    r(ctx, 12, top + 6, 2, 1, shade(s.skin, -0.45))
  } else {
    r(ctx, 10, top + 5, 1, 2, "#1b1522")
    r(ctx, 13, top + 5, 1, 2, "#1b1522")
    r(ctx, 10, top + 5, 1, 1, "#ffffff")
    r(ctx, 13, top + 5, 1, 1, "#ffffff")
  }
  // mejillas y cejas
  r(ctx, 9, top + 7, 1, 1, shade(s.skin, female ? -0.12 : -0.06))
  if (female) r(ctx, 14, top + 7, 1, 1, "#e98a9a")
  r(ctx, 10, top + 4, 1, 1, shade(s.hair, -0.1))
  r(ctx, 13, top + 4, 1, 1, shade(s.hair, -0.1))
  if (female) {
    r(ctx, 9, top + 4, 1, 1, "#1b1522")
    r(ctx, 14, top + 4, 1, 1, "#1b1522")
  }
  r(ctx, 11, top + 8, 2, 1, shade(s.skin, -0.35))
  r(ctx, 15, top + 6, 1, 1, shade(s.skin, -0.3))
  // pelo
  r(ctx, 6, top, 10, 3, s.hair)
  r(ctx, 5, top + 1, 2, 5, s.hair)
  r(ctx, 7, top, 5, 1, hairL)
  r(ctx, 8, top + 1, 2, 1, hairL)
  r(ctx, 12, top + 2, 1, 1, shade(s.hair, -0.2))
  if (s.cut === 0) {
    r(ctx, 13, top + 3, 3, 1, s.hair)
  } else if (s.cut === 1) {
    r(ctx, 5, top + 1, 2, 12, s.hair)
    r(ctx, 15, top + 2, 2, 5, s.hair)
  } else {
    r(ctx, 8, top - 3, 5, 3, s.hair)
    r(ctx, 9, top - 3, 2, 1, hairL)
  }
  // accesorios
  const acc = s.acc ?? []
  if (acc.includes("cap")) {
    r(ctx, 5, top - 1, 11, 3, "#e94f6b")
    r(ctx, 13, top + 2, 5, 1, "#b8344f")
  }
  if (acc.includes("beanie")) {
    r(ctx, 5, top - 2, 11, 4, "#d9ff6b")
    r(ctx, 5, top + 1, 11, 1, "#a9c94a")
  }
  if (acc.includes("glasses")) {
    r(ctx, 9, top + 5, 3, 2, "#1b1522")
    r(ctx, 12, top + 5, 3, 2, "#1b1522")
    r(ctx, 10, top + 5, 1, 1, "#6ad7ff")
    r(ctx, 13, top + 5, 1, 1, "#6ad7ff")
  }
  if (acc.includes("beard")) {
    r(ctx, 9, top + 7, 7, 3, s.hair)
    r(ctx, 11, top + 8, 2, 1, shade(s.skin, -0.35))
  }
  if (acc.includes("headphones")) {
    r(ctx, 6, top - 1, 10, 1, "#2a2a2e")
    r(ctx, 5, top + 3, 2, 4, "#e94f6b")
    r(ctx, 15, top + 3, 2, 4, "#b8344f")
  }
}

/** Vista "detrás" (mirando arriba a la izquierda). */
function drawBack(ctx: Ctx, s: AvatarSpec, pose: Pose, frame: number) {
  const shirtL = shade(s.shirt, 0.1)
  const shirtD = shade(s.shirt, -0.22)
  const pantsD = shade(s.pants, -0.25)
  const hairL = shade(s.hair, 0.22)
  const skinD = shade(s.skin, -0.18)
  const step = pose === "walk" ? (frame % 4 === 1 ? 1 : frame % 4 === 3 ? -1 : 0) : 0
  const bob = pose === "walk" && frame % 2 === 1 ? -1 : 0
  const sit = pose === "sit"
  const top = 2 + (sit ? 6 : 0) + bob
  if (sit) {
    // de espaldas, los pies quedan delante: no se ven
    r(ctx, 7, 27, 9, 7, s.pants)
    r(ctx, 8, 34, 7, 1, pantsD)
  } else {
    r(ctx, 7, 24 + bob, 8, 3, s.pants)
    r(ctx, 7, 27 + bob, 3, 9 - Math.max(0, step), pantsD)
    r(ctx, 12, 27 + bob, 3, 9 - Math.max(0, -step), s.pants)
    r(ctx, 6, 36 + bob - Math.max(0, step), 5, 2, shade(s.shoes, -0.12))
    r(ctx, 12, 36 + bob - Math.max(0, -step), 5, 2, s.shoes)
  }
  const tY = top + 11
  r(ctx, 6, tY, 10, 11, s.shirt)
  r(ctx, 6, tY, 2, 11, shirtD)
  r(ctx, 13, tY, 3, 11, shirtL)
  if (s.acc?.includes("vest")) {
    r(ctx, 6, tY + 1, 10, 9, "#2d2f33")
    r(ctx, 7, tY + 3, 8, 2, "#d9ff6b")
  }
  const swing = pose === "walk" ? step : 0
  const work = pose === "work"
  const up = pose === "up", a = frame % 2 ? 2 : 0
  if (up) {
    r(ctx, 3, tY - 5 - a, 2, 8 + a, shirtD)
    r(ctx, 3, tY - 9 - a, 2, 4, skinD)
    r(ctx, 17, tY - 7 + a, 2, 10 - a, shirtL)
    r(ctx, 17, tY - 11 + a, 2, 4, s.skin)
  } else {
    r(ctx, 4, tY + 1 - swing, 2, work ? 4 : 5, shirtD)
    r(ctx, 16, tY + 1 + swing, 2, work ? 4 : 5, shirtL)
  }
  if (!work && !up) {
    r(ctx, 4, tY + 6 - swing, 2, 4, skinD)
    r(ctx, 16, tY + 6 + swing, 2, 4, s.skin)
  }
  r(ctx, 9, top + 9, 4, 2, skinD)
  r(ctx, 6, top + 1, 10, 9, s.skin)
  r(ctx, 6, top, 10, 8, s.hair)
  r(ctx, 12, top, 3, 1, hairL)
  ctx.clearRect(6, top + 1, 1, 1)
  r(ctx, 5, top + 4, 1, 2, skinD)
  if (s.cut === 1) r(ctx, 6, top + 4, 10, 12, s.hair)
  if (s.cut === 2) {
    r(ctx, 8, top - 3, 5, 3, s.hair)
    r(ctx, 11, top - 3, 2, 1, hairL)
  }
  const acc = s.acc ?? []
  if (acc.includes("cap")) r(ctx, 5, top - 1, 11, 4, "#e94f6b")
  if (acc.includes("beanie")) r(ctx, 5, top - 2, 11, 5, "#d9ff6b")
  if (acc.includes("headphones")) {
    r(ctx, 6, top - 1, 10, 1, "#2a2a2e")
    r(ctx, 5, top + 3, 2, 4, "#b8344f")
  }
}

type DogLook = {
  body: string
  dark: string
  light: string
  white: string
  muzzle: string
  nose: string
  eye: string
  ear: string
  /** Orejas cortadas y en punta (si no, dobladas). */
  pointy: boolean
  blaze: boolean
}

const DOG_LOOKS: Record<DogId, DogLook> = {
  // Taro: American Bully color crema, mancha blanca en la cara, pecho y patas blancos, nariz rosa
  taro: { body: "#d4a062", dark: "#a8763f", light: "#e8c187", white: "#f4eee2", muzzle: "#f4eee2", nose: "#d98a86", eye: "#9fae6e", ear: "#e3a89c", pointy: true, blaze: true },
}

/** Perro sentado (o de pie) mirando delante; mismo lienzo y pies que una persona. */
function drawDog(ctx: Ctx, id: DogId, pose: Pose, frame: number) {
  const d = DOG_LOOKS[id]
  const stand = pose === "stand" || pose === "walk"
  const bob = pose === "walk" && frame % 2 === 1 ? -1 : 0
  const hy = (stand ? 18 : 20) + bob
  if (stand) {
    // lomo y patas de atrás, más lejos (arriba a la izquierda)
    r(ctx, 3, hy + 9, 9, 6, d.body)
    r(ctx, 3, hy + 9, 9, 1, d.light)
    r(ctx, 3, hy + 15, 2, 6, d.dark)
    r(ctx, 8, hy + 15, 2, 5, d.dark)
    r(ctx, 1, hy + 7, 2, 1, d.body) // cola
    r(ctx, 2, hy + 8, 2, 2, d.body)
  } else {
    // ancas a los lados
    r(ctx, 4, 32, 4, 7, d.body)
    r(ctx, 4, 32, 2, 7, d.dark)
    r(ctx, 15, 32, 4, 7, d.body)
    r(ctx, 17, 32, 2, 7, d.dark)
    r(ctx, 3, 38, 5, 2, d.blaze ? d.white : d.dark)
    r(ctx, 15, 38, 5, 2, d.blaze ? d.white : d.dark)
  }
  // pecho ancho y patas delanteras
  const cy = hy + 10
  r(ctx, 7, cy, 9, 7, d.body)
  r(ctx, 7, cy, 1, 7, d.dark)
  r(ctx, 15, cy, 1, 7, d.dark)
  r(ctx, 9, cy + 1, 5, d.blaze ? 6 : 3, d.white)
  const ly = cy + 7
  r(ctx, 8, ly, 3, 40 - ly, d.body)
  r(ctx, 12, ly, 3, 40 - ly, d.body)
  r(ctx, 8, ly, 1, 40 - ly, d.dark)
  r(ctx, 14, ly, 1, 40 - ly, d.dark)
  const paw = d.blaze ? d.white : d.light
  r(ctx, 7, 39, 4, 1, paw)
  r(ctx, 12, 39, 4, 1, paw)
  // orejas
  if (d.pointy) {
    r(ctx, 6, hy - 3, 1, 3, d.body)
    r(ctx, 7, hy - 2, 1, 2, d.body)
    r(ctx, 15, hy - 3, 1, 3, d.body)
    r(ctx, 14, hy - 2, 1, 2, d.body)
    r(ctx, 7, hy - 1, 1, 1, d.ear)
    r(ctx, 14, hy - 1, 1, 1, d.ear)
  } else {
    r(ctx, 4, hy + 1, 3, 2, d.ear)
    r(ctx, 5, hy + 3, 1, 1, d.ear)
    r(ctx, 16, hy + 1, 3, 2, d.ear)
    r(ctx, 17, hy + 3, 1, 1, d.ear)
  }
  // cabeza ancha de bully
  r(ctx, 6, hy, 11, 7, d.body)
  r(ctx, 7, hy - 1, 9, 1, d.body)
  r(ctx, 7, hy - 1, 9, 1, d.light)
  r(ctx, 6, hy, 1, 7, d.dark)
  r(ctx, 16, hy, 1, 7, d.dark)
  // mejillas y hocico
  r(ctx, 8, hy + 5, 7, 4, d.muzzle)
  r(ctx, 8, hy + 8, 7, 1, shade(d.muzzle, -0.15))
  if (d.blaze) r(ctx, 11, hy - 1, 1, 6, d.white)
  else r(ctx, 9, hy + 4, 5, 1, shade(d.muzzle, -0.1))
  // nariz
  r(ctx, 10, hy + 5, 3, 2, d.nose)
  r(ctx, 10, hy + 5, 1, 1, shade(d.nose, 0.25))
  // boca
  r(ctx, 11, hy + 7, 1, 1, shade(d.muzzle, -0.35))
  // ojos
  if (BLINK) {
    r(ctx, 8, hy + 3, 2, 1, d.dark)
    r(ctx, 13, hy + 3, 2, 1, d.dark)
  } else {
    r(ctx, 8, hy + 2, 2, 2, d.eye)
    r(ctx, 13, hy + 2, 2, 2, d.eye)
    r(ctx, 9, hy + 3, 1, 1, "#17131c")
    r(ctx, 14, hy + 3, 1, 1, "#17131c")
    r(ctx, 8, hy + 2, 1, 1, "#ffffff")
    r(ctx, 13, hy + 2, 1, 1, "#ffffff")
  }
  // collar del colectivo
  r(ctx, 7, cy - 1, 9, 1, "#e94f6b")
}

/** Quita filas del tronco y las piernas para que el personaje sea más bajito (pies en su sitio). */
function shorten(ctx: Ctx) {
  const top = ctx.getImageData(0, 0, AVATAR_W, 18)
  const mid = ctx.getImageData(0, 20, AVATAR_W, 10)
  const low = ctx.getImageData(0, 32, AVATAR_W, AVATAR_H - 32)
  ctx.clearRect(0, 0, AVATAR_W, AVATAR_H)
  ctx.putImageData(top, 0, 4)
  ctx.putImageData(mid, 0, 22)
  ctx.putImageData(low, 0, 32)
}

function outline(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!
  const { width: w, height: h } = canvas
  const img = ctx.getImageData(0, 0, w, h)
  const src = new Uint8ClampedArray(img.data)
  const a = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : src[(y * w + x) * 4 + 3]!)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (a(x, y) > 0) continue
      const n = [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].find(([nx, ny]) => a(nx!, ny!) > 0)
      if (n) {
        const j = (n[1]! * w + n[0]!) * 4
        const i = (y * w + x) * 4
        // contorno del color del borde, muy oscuro: más suave que el negro puro
        img.data[i] = Math.round(src[j]! * 0.28 + 8)
        img.data[i + 1] = Math.round(src[j + 1]! * 0.24 + 6)
        img.data[i + 2] = Math.round(src[j + 2]! * 0.3 + 14)
        img.data[i + 3] = 245
      }
    }
  }
  ctx.putImageData(img, 0, 0)
}

const cache = new Map<string, HTMLCanvasElement>()

export function specKey(s: AvatarSpec) {
  return [s.skin, s.hair, s.cut, s.gender, s.shirt, s.mark.join(","), s.pants, s.shoes, (s.acc ?? []).join(","), s.dog ?? "", s.small ? 1 : 0].join("|")
}

/** Lienzo del avatar al doble (HD). Se dibuja a AVATAR_W x AVATAR_H; los pies quedan en (FOOT_X, FOOT_Y). */
export function avatarSprite(s: AvatarSpec, dir: Dir, pose: Pose, frame: number, blink = false): HTMLCanvasElement {
  const f = pose === "walk" ? frame % 4 : pose === "work" || pose === "up" ? frame % 2 : 0
  const key = `${specKey(s)}#${dir}#${pose}#${f}#${blink ? 1 : 0}`
  const hit = cache.get(key)
  if (hit) return hit
  const base = makeCanvas(AVATAR_W, AVATAR_H)
  const ctx = base.getContext("2d")!
  const back = dir === "ne" || dir === "nw"
  const mirror = dir === "sw" || dir === "ne"
  const layer = makeCanvas(AVATAR_W, AVATAR_H)
  const lctx = layer.getContext("2d")!
  const workPose: Pose = pose === "work" && f === 1 ? "work" : pose === "work" ? "stand" : pose
  BLINK = blink
  if (s.dog) drawDog(lctx, s.dog, pose, f)
  else if (back) drawBack(lctx, s, workPose === "work" ? "work" : pose === "work" ? "work" : workPose, f)
  else drawFront(lctx, s, pose === "work" ? (f === 1 ? "work" : "work") : pose, f)
  if (!s.dog && pose === "work" && f === 1) {
    // pequeño golpe de tecla: las manos bajan un píxel
    const img = lctx.getImageData(0, 0, AVATAR_W, AVATAR_H)
    lctx.clearRect(0, 0, AVATAR_W, AVATAR_H)
    lctx.putImageData(img, 0, 1)
  }
  BLINK = false
  if (s.small && !s.dog && pose !== "sit") shorten(lctx)
  outline(layer)
  if (mirror) {
    ctx.translate(AVATAR_W, 0)
    ctx.scale(-1, 1)
  }
  ctx.drawImage(layer, 0, 0)
  const hd = scale2x(base)
  light(hd)
  if (cache.size > 600) cache.clear()
  cache.set(key, hd)
  return hd
}

/** Luz suave encima del personaje: más claro arriba a la izquierda, sombra abajo. */
function light(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")
  if (!ctx) return
  ctx.globalCompositeOperation = "source-atop"
  const g = ctx.createLinearGradient(0, 0, canvas.width * 0.6, canvas.height)
  g.addColorStop(0, "rgba(255,248,235,0.14)")
  g.addColorStop(0.5, "rgba(255,255,255,0)")
  g.addColorStop(1, "rgba(10,6,20,0.18)")
  ctx.fillStyle = g
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.globalCompositeOperation = "source-over"
}

export const AVATAR_OUTLINE = OUTLINE

/** Rata de la puerta. 2 fotogramas. */
export function ratSprite(frame: number, flip: boolean): HTMLCanvasElement {
  const key = `rat#${frame % 2}#${flip}`
  const hit = cache.get(key)
  if (hit) return hit
  const c = makeCanvas(18, 10)
  const ctx = c.getContext("2d")!
  const layer = makeCanvas(18, 10)
  const l = layer.getContext("2d")!
  const body = "#8d8a93"
  r(l, 4, 3, 9, 5, body)
  r(l, 4, 3, 9, 1, "#aaa6b0")
  r(l, 12, 4, 4, 3, body)
  r(l, 15, 5, 1, 1, "#e98a9a")
  r(l, 13, 4, 1, 1, "#1b1522")
  r(l, 11, 2, 2, 2, "#c9a0aa")
  r(l, 0, 6 + (frame % 2), 4, 1, "#e98a9a")
  r(l, 5, 8, 2, 1, "#6d6a73")
  r(l, 10, 8, 2, 1, "#6d6a73")
  if (frame % 2) {
    r(l, 6, 8, 2, 1, "#6d6a73")
    r(l, 11, 8, 1, 1, "#6d6a73")
  }
  outline(layer)
  if (flip) {
    ctx.translate(18, 0)
    ctx.scale(-1, 1)
  }
  ctx.drawImage(layer, 0, 0)
  const hd = scale2x(c)
  cache.set(key, hd)
  return hd
}
