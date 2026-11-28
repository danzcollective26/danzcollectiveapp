import type { PersonArchetypeId, ProhibitionReason } from '../types.ts'

/** Nicknames shown at the door. Fictional, generic, never real people. */
export const NAMES: Record<PersonArchetypeId | 'menor' | 'expulsado', readonly string[]> = {
  normal: ['La del bolso de rafia', 'El de la camisa hawaiana', 'La de los tacones de alarma', 'El que baila en la cola', 'La que ya se sabe el set', 'El de la riñonera flúor', 'La de las uñas de neón', 'El del chándal de domingo', 'La que viene de una boda', 'El que saluda a todo el mundo', 'La del abanico', 'El de los calcetines con chanclas', 'La de las pestañas kilométricas', 'El que trae su propio tapón', 'La del moño imposible', 'El que viene del gym'],
  crew: ['La técnica de luces', 'El del cable al hombro', 'La de producción', 'El runner del backstage', 'La del merch', 'El de sonido', 'La fotógrafa de la casa', 'El de la cabina de al lado'],
  escondite: ['El de la chaqueta gorda', 'La del bolso XXL', 'El que se toca el bolsillo', 'La de la gabardina en agosto', 'El de la mochila sospechosa', 'La de los calcetines abultados', 'El de la riñonera llena'],
  vvip: ['La DJ invitada', 'El manager con gafas', 'La del abrigo de pelo', 'El que viene en limusina', 'La de la lista dorada', 'El socio del dueño'],
  influencer: ['El del palo selfie', 'La del ring light', 'El que hace directo', 'La de los 40K seguidores', 'El que graba hasta la cola'],
  hater: ['El crítico musical', 'La que dice que antes molaba más', 'El del «esto es comercial»', 'El de la reseña de una estrella', 'La que viene a opinar'],
  cameo: ['Cara conocida'],
  menor: ['El que jura que tiene 18', 'La del DNI de su prima', 'El del bigote pintado'],
  expulsado: ['El del bigote postizo', 'La de la peluca rara', 'El que «viene nuevo»'],
}

/** What the person says on arrival, by prohibition first and then by archetype. */
export const SAY_BY_REASON: Record<ProhibitionReason, readonly string[]> = {
  'sin-entrada': ['Voy con el de la lista, te lo juro por el drop.', 'Mi primo curra dentro, pregúntale.', 'La entrada la tiene mi amiga, que ya está dentro.', 'Pago luego, palabra.', '¿Hace falta entrada? Nadie me dijo nada.'],
  'botella-exterior': ['Es agua con vitamina. Lo juro con hielo.', 'Esto es medicina, ¿vale?', 'Solo es un refresco que traía del coche.', 'No es mío, me lo han dejado.'],
  'objeto-peligroso': ['Es para abrir botellas, tranquilo.', 'Eso es un llavero, ¿no ves?', 'Lo llevo siempre, es de la suerte.'],
  expulsado: ['Eso fue otra noche. Hoy vengo nuevo.', 'No me confundas, nunca he estado aquí.', 'Ese era mi hermano gemelo.'],
  'energia-negativa': ['Me han mirado mal en la cola y yo ya no puedo.', 'Hoy vengo a llorar en la pista, aviso.', 'Si me dices que no, monto un pollo.', 'Mi ex está dentro y vengo a hablar.'],
  'mal-rollo': ['Un plano y me voy. Bueno, tres.', 'Si no entro, lo cuento en stories.', 'Vengo a grabar un TikTok, no molesto.'],
  menor: ['Entro un momento, en serio.', 'Tengo dieciocho desde ayer.', 'Mi madre sabe que estoy aquí.'],
  hater: ['Solo vengo a ver si esto es tan flojo como dicen.', 'Seguro que ponen lo de siempre.', 'Esto antes era mejor, ¿eh?'],
}
export const SAY_BY_TYPE: Record<PersonArchetypeId, readonly string[]> = {
  normal: ['Vengo a bailar y a no dar guerra.', '¡Qué ganas de esta noche!', 'He venido solo por el DJ de las tres.', 'Llevo toda la semana esperando esto.', '¿Hoy pincha el de la flor?', 'Vengo con energía y sin dramas.'],
  crew: ['Soy crew. El sello está torcido, no falso.', 'Voy tarde al montaje, déjame pasar.', 'Traigo el cable que falta en cabina.', 'Me esperan en el backstage.'],
  escondite: ['Nada, nada, todo normal.', '¿Qué miras? Solo es mi chaqueta.', 'Vengo ligerito, de verdad.', 'Esto que abulta es mi móvil… grande.'],
  vvip: ['Me están esperando dentro. No hagas fila conmigo.', 'Estoy en la lista dorada, cariño.', 'El dueño sabe que vengo.', 'Hoy pincho yo, ¿no lo sabías?'],
  influencer: ['¡Hola, familia! Os enseño la puerta.', 'Un plano y me voy. Bueno, tres.', '¿Me sacas de perfil bueno?'],
  hater: ['A ver qué tal está esto…', 'Vengo con las expectativas bajas.'],
  cameo: ['Si suena raro, es que está bien.'],
}

/** The person's reply after your call. */
export const REPLY = {
  passGood: ['¡Gracias, jefe!', '¡Esa es la actitud!', '¡A darlo todo!', 'Te debo una.', '¡Nos vemos en la pista!'],
  outGood: ['Vale, vale, ya me voy…', 'Ni lo intento otra vez.', 'Me has pillado, lo reconozco.', 'Mañana vuelvo con otra excusa.'],
  passBad: ['Je, je… dentro.', 'Qué fácil ha sido.', 'Esto se va a poner divertido.'],
  outBad: ['¿Qué he hecho yo?', '¡Pero si venía bien!', 'Te vas a enterar en stories.', 'Pues me voy a otro after.'],
} as const

/** Why a call was wrong, in plain words, so the player learns the rules. */
export const WHY: Record<ProhibitionReason | 'clean', string> = {
  clean: 'Podía entrar: tenía entrada y no traía nada raro.',
  'sin-entrada': 'No tenía entrada válida.',
  'botella-exterior': 'Llevaba una botella de fuera.',
  'objeto-peligroso': 'Llevaba un objeto peligroso.',
  expulsado: 'Estaba vetado de otra noche.',
  'energia-negativa': 'Venía buscando drama.',
  'mal-rollo': 'Venía a grabar sin permiso.',
  menor: 'Era menor de edad.',
  hater: 'Era un hater: venía a reventar la noche.',
}

export function pick<T>(list: readonly T[], roll: number): T {
  return list[Math.floor(Math.abs(roll) * list.length) % list.length]
}
