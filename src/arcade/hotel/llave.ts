/**
 * La llave de la 207: un paseo por el hotel siguiendo notas. Cada una está en un objeto que solo hay en una sala
 * y dice, sin nombrarlo, dónde está la siguiente.
 */
import type { RoomId } from "./salas.ts"

export const NOTAS_207: Array<{ kind: string; room: RoomId; dice: string }> = [
  { kind: "llavero", room: "vestibulo", dice: "En el hueco de la 207 hay una nota: «La llave se fue a ver las estrellas desde el tejado»." },
  { kind: "telescopio", room: "azotea", dice: "Una nota pegada al tubo: «Aquí hace frío. Pregunta al que vive en el agua, donde se compran los sofás»." },
  { kind: "pecera", room: "tienda", dice: "El pez guarda una nota: «La cambié por la hora exacta. Coge el metro y busca muchos relojes»." },
  { kind: "relojes", room: "mercadillo", dice: "Detrás del cuco: «Tarde. Se fue a la hora del café, y sonaba bien»." },
  { kind: "piano", room: "cafeteria", dice: "Había una tecla que no bajaba. ¡Es la llave de la 207!" },
]
/** La última nota encontrada, para volver a leerla. */
export const ultimaNota = (n: number): string | null => NOTAS_207[Math.min(n, NOTAS_207.length) - 1]?.dice ?? null
/** Objetos del hotel que saben algo de Luismi. */
export const RASTROS = ["telefono", "telescopio", "globo", "direcciones", "maletas", "barca", "parabolica", "perchero"]
