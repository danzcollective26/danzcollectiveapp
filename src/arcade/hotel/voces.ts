/** Un murmullo para cada cual: sílabas inventadas con su propio tono. No son voces grabadas ni imitan a nadie. */
export type Silaba = { hz: number; formante: number; len: number; cuando: number; tipo: OscillatorType }
type Voz = { hz: number; /** Sílabas por segundo. */ prisa: number; tipo?: OscillatorType; /** Cuánto canta al hablar, en semitonos. */ canta: number }
const VOCES: Record<string, Voz> = {
  Mono: { hz: 105, prisa: 4.5, canta: 2 }, Bau: { hz: 210, prisa: 11, canta: 6 }, Alpi: { hz: 165, prisa: 9, canta: 5 }, Juanfran: { hz: 150, prisa: 6, canta: 3 },
  Luitzmi: { hz: 140, prisa: 6.5, canta: 3 }, Roncero: { hz: 118, prisa: 5.5, canta: 2 }, Cosa: { hz: 112, prisa: 5, canta: 2 }, Chicharro: { hz: 130, prisa: 5, canta: 1 },
  León: { hz: 175, prisa: 7.5, canta: 7 }, Tomy: { hz: 160, prisa: 7, canta: 8 }, Jokano: { hz: 185, prisa: 8.5, canta: 5 }, Amanda: { hz: 215, prisa: 7, canta: 4 },
}
const FORMANTES = [820, 1500, 2100, 620, 950]
const huella = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0 }

/** `id` lleva delante de quién es: «casa:Mono», «bot:Paco» o el de una persona. La misma frase suena siempre igual. */
export function silabas(id: string, texto: string): Silaba[] {
  const nombre = id.split(":")[1] ?? "", bot = id.startsWith("bot:"), h = huella(id)
  const v: Voz = bot ? { hz: 160 + (h % 4) * 30, prisa: 8, tipo: "square", canta: 0 } : VOCES[nombre] ?? { hz: 120 + (h % 13) * 9, prisa: 6 + (h % 5), canta: 3 + (h % 4) }
  const n = Math.max(2, Math.min(5, Math.round(texto.length / 9))), t = huella(texto), paso = 1 / v.prisa, sube = texto.includes("?")
  return Array.from({ length: n }, (_, i) => {
    const r = (t >>> (i * 5)) & 31, semis = bot ? [0, 5, 0, 7, 0][i]! : (r / 31 - 0.5) * v.canta + (i === n - 1 ? (sube ? 4 : -2) : 0)
    return { hz: v.hz * 2 ** (semis / 12), formante: FORMANTES[r % 5]!, len: paso * 0.85, cuando: i * paso, tipo: v.tipo ?? "sawtooth" }
  })
}
