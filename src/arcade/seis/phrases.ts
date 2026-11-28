export const YEPPO_LINES = {
  open: [
    'Seis de la mañana y ya estáis con las cartas. Qué jaleo.',
    'Barajo yo, que si no os liáis.',
    'Siete cartas. Que no se note el tembleque.',
    'Hoy se gana con estilo o se roba con dignidad.',
    'Mesa nueva, excusas nuevas. Venga.',
    'El último en tirar recoge los vasos.',
    'Cartas boca abajo y caras de póker. Ya.',
    'Yo solo comento. Las culpas, vuestras.',
  ],
  seis: [
    '¡SEIS! Dilo alto, que la cabina está sorda.',
    'Una carta. Ahora no me falles el grito.',
    'Te queda una. Esto es un SEIS o es un disgusto.',
    'Última carta. Que se entere hasta el guardarropa.',
    'Una sola. Grita antes de que te pillen.',
    'Te tiemblan los pétalos de verte así de cerca.',
  ],
  mock: [
    'Se te ha olvidado el SEIS. Dos cartas de propina.',
    'Eso no se grita, se sufre. Roba dos.',
    'Te he visto. Sin SEIS no hay milagro.',
    'Silencio sospechoso. Dos cartas por callar.',
    'Ni un SEIS bajito. Toma, para tu colección.',
    'La flor lo ha visto todo. Roba.',
  ],
  perfect: [
    'Lo has dicho y lo has clavado. No te emociones.',
    'SEIS y victoria. Hoy te dejo fardar un poquito.',
    'Grito a tiempo y mano vacía. Así se cierra.',
    'Perfecto. Hasta el de seguridad ha aplaudido.',
    'Ni una pega. Me fastidia, pero bien.',
  ],
  win: [
    'Mano vacía. Los demás que recojan la pista.',
    'Has ganado. Ahora invita, que es de ley.',
    'Te has quedado sin cartas. No lo vendas como suerte.',
    'Mano limpia. Las luces son para ti.',
    'Ganas tú. Que alguien apunte la hora.',
    'Fin de partida. Te has ganado el último tema.',
  ],
  lose: [
    'Te han cerrado la pista. Otra, y con más cara.',
    'Hoy se lleva la mesa otra persona.',
    'Has perdido. El mazo no es tu colega.',
    'Te han barrido. Pide revancha con la cabeza alta.',
    'Derrota digna. Bueno, digna a medias.',
    'Hoy no. Mañana con más ojeras y más suerte.',
  ],
  strong: [
    'Esa carta hace ruido. Aparta el vaso.',
    'Uy, eso duele más que el último tema.',
    'Carta fuerte. Que nadie parpadee.',
    'Eso ha sonado a bajo en la tripa.',
    'Toma especial. Alguien va a llorar en el ropero.',
    'Movimiento de cabina. Respeto.',
  ],
  miss: [
    'Dos turnos mirando. ¿Juegas o posas?',
    'Llevas un rato sin encajar ni una.',
    'Si no puedes, al menos no finjas.',
    'Roba sin vergüenza, que todos hemos estado ahí.',
    'Tu mano y el color no se hablan.',
    'Paciencia. La carta buena llega tarde, como siempre.',
  ],
  shield: [
    'Te cubro el siguiente marrón. Uno solo.',
    'Escudo puesto. No te acostumbres.',
    'Protegido. El próximo golpe rebota.',
    'Llevas escudo. Camina con chulería.',
  ],
} as const

export function yeppoLine(bucket: readonly string[], step: number, seat: number) {
  return bucket[(step + seat) % bucket.length]
}
