/* Datos de interfaz sin JSX: iconos pixel, números cortos y avisos. */

export const PAL: Record<string, string> = {
  k: "#101011",
  y: "#f2c230",
  g: "#d9ff6b",
  G: "#9cbd2c",
  b: "#c79a5b",
  B: "#f3f0e8",
  w: "#e9e4d8",
  s: "#cfd3da",
  c: "#6ad7ff",
  r: "#ff6b9a",
  o: "#ff8a6b",
  p: "#f29bb3",
  m: "#8b8794",
  e: "#101011",
}

/* Rejillas de 9×9: cada letra es un color de PAL, «.» es transparente. */
export const ICONS = {
  coin: [
    "..kkkkk..",
    ".kgggggk.",
    "kggBgggGk",
    "kgBggggGk",
    "kggggggGk",
    "kgggggGGk",
    "kggggGGGk",
    ".kGGGGGk.",
    "..kkkkk..",
  ],
  box: [
    ".........",
    ".kkkkkkk.",
    ".kbbBbbk.",
    ".kbbBbbk.",
    ".kkkkkkk.",
    ".kbbBbbk.",
    ".kbbBbbk.",
    ".kbbbbbk.",
    ".kkkkkkk.",
  ],
  lock: [
    "...kkk...",
    "..k...k..",
    "..k...k..",
    ".kkkkkkk.",
    ".kyyyyyk.",
    ".kyykyyk.",
    ".kyykyyk.",
    ".kyyyyyk.",
    ".kkkkkkk.",
  ],
  up: [
    "....k....",
    "...kgk...",
    "..kgggk..",
    ".kgggggk.",
    "kkkgggkkk",
    "..kgggk..",
    "..kgggk..",
    "..kgggk..",
    "..kkkkk..",
  ],
  rat: [
    ".........",
    "..kk.....",
    ".kpmkkk..",
    "kmemmmmk.",
    "kmmmmmmmk",
    ".kkkkkkk.",
    "..k...k.k",
    "........k",
    ".......k.",
  ],
  wrench: [
    "......kk.",
    ".....ksk.",
    "......ksk",
    ".....kssk",
    "....kskk.",
    "...ksk...",
    "..ksk....",
    ".ksk.....",
    ".kk......",
  ],
  clock: [
    "..kkkkk..",
    ".kwwwwwk.",
    "kwwwkwwwk",
    "kwwwkwwwk",
    "kwwwkkkwk",
    "kwwwwwwwk",
    "kwwwwwwwk",
    ".kwwwwwk.",
    "..kkkkk..",
  ],
  star: [
    "....k....",
    "...kyk...",
    "kkkyyykkk",
    "kyyyyyyyk",
    ".kyyyyyk.",
    "..kyyyk..",
    ".kyykyyk.",
    ".kyk.kyk.",
    ".kk...kk.",
  ],
  check: [
    ".........",
    ".......kk",
    "......kgk",
    ".kk..kgk.",
    "kgk.kgk..",
    ".kgkgk...",
    "..kgk....",
    "...k.....",
    ".........",
  ],
  gift: [
    "..k...k..",
    ".kyk.kyk.",
    "..kykyk..",
    "kkkkkkkkk",
    "krrryrrrk",
    "kkkkkkkkk",
    ".krryrrk.",
    ".krryrrk.",
    ".kkkkkkk.",
  ],
  bolt: [
    ".....kkk.",
    "....kyyk.",
    "...kyyk..",
    "..kyyyykk",
    ".kkkkyyk.",
    "....kyk..",
    "...kyk...",
    "..kyk....",
    "..kk.....",
  ],
  person: [
    "...kkk...",
    "..kpppk..",
    "..kpppk..",
    "...kkk...",
    "..kccck..",
    ".kccccck.",
    ".kccccck.",
    "..kc.ck..",
    "..kk.kk..",
  ],
  shield: [
    ".kkkkkkk.",
    "kccccccck",
    "kcccwccck",
    "kccwwwcck",
    "kcccwccck",
    ".kccccck.",
    ".kccccck.",
    "..kccck..",
    "...kkk...",
  ],
  moon: [
    "..kkkk...",
    ".kyyyk...",
    "kyyyk....",
    "kyyk.....",
    "kyyk.....",
    "kyyyk...k",
    ".kyyykkkk",
    "..kyyyyk.",
    "...kkkk..",
  ],
  alert: [
    "....k....",
    "...kok...",
    "...kok...",
    "..kokok..",
    "..kokok..",
    ".kookook.",
    ".kooooook",
    "koookoook",
    "kkkkkkkkk",
  ],
  hand: [
    "....kk.....",
    "...kwwk....",
    "...kwwk....",
    "...kwwkkk..",
    "...kwwkwwkk",
    ".kkkwwwwwwk",
    "kwwkwwwwwwk",
    "kwwwwwwwwwk",
    ".kwwwwwwwwk",
    "..kwwwwwwk.",
    "...kkkkkk..",
  ],
  disc: ["..kkkkk..", ".kmmmmmk.", "kmmwmmmmk", "kmmkkkmmk", "kmmkykmmk", "kmmkkkmmk", "kmmmmmmmk", ".kmmmmmk.", "..kkkkk.."],
  tee: [".kk...kk.", "krrkkkrrk", "krrrrrrrk", ".kkrrrrkk", "..krrrrk.", "..krrrrk.", "..krrrrk.", "..krrrrk.", "..kkkkkk."],
  clap: ["kkkkkkkkk", "kwkwkwkwk", "kkkkkkkkk", "kmmmmmmmk", "kmmmmmmmk", "kmmmmmmmk", "kmmmmmmmk", "kmmmmmmmk", "kkkkkkkkk"],
  trophy: ["kkkkkkkkk", "kyyyyyyyk", ".kyyyyyk.", ".kyyyyyk.", "..kyyyk..", "...kyk...", "...kyk...", "..kyyyk..", ".kkkkkkk."],
  stamp: ["...kkk...", "...kok...", "...kok...", "..kkkkk..", ".koooook.", "kkkkkkkkk", "kwwwwwwwk", "kkkkkkkkk", "........."],
  sofa: [
    ".........",
    ".kkkkkkk.",
    ".krrrrrk.",
    "kkrrrrrkk",
    "krkkkkkrk",
    "krrrrrrrk",
    "kkkkkkkkk",
    ".k.....k.",
    ".........",
  ],
} as const satisfies Record<string, readonly string[]>

export type IconName = keyof typeof ICONS

/** 3.712 · 12,4K · 1,2M: números que se leen de un vistazo. */
export function fmt(n: number): string {
  const v = Math.max(0, Math.floor(n))
  const short = (x: number, unit: string) => {
    const s = x >= 100 ? Math.floor(x).toString() : (Math.floor(x * 10) / 10).toString()
    return `${s.replace(".", ",")}${unit}`
  }
  if (v >= 1e12) return short(v / 1e12, "B")
  if (v >= 1e9) return short(v / 1e9, "MM")
  if (v >= 1e6) return short(v / 1e6, "M")
  if (v >= 1e4) return short(v / 1e3, "K")
  return v.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")
}

/** Segundos con una cifra: «4,2 s». */
export function secs(ms: number): string {
  const s = Math.round(ms / 100) / 10
  return `${s.toString().replace(".", ",")} s`
}

export type NoteKind = "bad" | "good" | "info" | "rat"
export type Note = { kind: NoteKind; icon: IconName; title: string; sub?: string }

/** Convierte los textos del motor en avisos cortos con icono. */
export function noteFrom(text: string): Note {
  const t = text.trim()
  if (t.startsWith("No hay producto")) return { kind: "bad", icon: "box", title: "Estante vacío", sub: "Fabrica algo y vuelve aquí" }
  if (t.startsWith("El estante está lleno")) return { kind: "bad", icon: "box", title: "Estante lleno", sub: "Cóbralo en Envíos" }
  if (t.startsWith("Está roto")) return { kind: "bad", icon: "wrench", title: "Está roto", sub: "Arréglalo por 20" }
  if (t.startsWith("Esa mesa no está abierta")) return { kind: "info", icon: "lock", title: "Aún cerrado" }
  if (t.startsWith("Termina el trabajo")) return { kind: "info", icon: "clock", title: "Ya estás trabajando", sub: "Termina esta toma primero" }
  if (t.startsWith("Sales de la sala")) return { kind: "info", icon: "clock", title: "La mesa se para", sub: "Vuelve para seguir" }
  if (t.startsWith("La caja termina sola")) return { kind: "info", icon: "box", title: "La caja termina sola" }
  if (t.startsWith("Amanda termina")) return { kind: "info", icon: "person", title: "Amanda termina la toma" }
  const sigue = /^(.+?) sigue grabando/.exec(t)
  if (sigue) return { kind: "info", icon: "person", title: `${sigue[1]} sigue grabando` }
  const mandos = /^(.+?) se queda a los mandos/.exec(t)
  if (mandos) return { kind: "info", icon: "person", title: `${mandos[1]} sigue`, sub: "La mesa no para" }
  const abre = /^Se abre cuando (.+?) llegue al nivel (\d+)/.exec(t)
  if (abre) return { kind: "info", icon: "lock", title: "Cerrado", sub: `Se abre con ${abre[1]} Nv ${abre[2]}` }
  if (/guardar|guardado/i.test(t)) return { kind: "bad", icon: "alert", title: "No se puede guardar", sub: t }
  return { kind: "info", icon: "star", title: t.replace(/\.$/, "") }
}
