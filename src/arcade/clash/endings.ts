/** TEKNO K.O. — what happens to each fighter after clearing the door. Fiction, one per character. */
import type { FighterDef } from './fighters.ts'
import type { ClashStageName } from './scenery.ts'

export interface Ending { title: string; lines: [string, string, string]; place: ClashStageName }
export const ENDINGS: Record<FighterDef['id'], Ending> = {
  juanfranela: { title: 'ALTA COSTURA', place: 'estudio', lines: ['Con la puerta abierta, JUANFRANELA mide el club de pared a pared.', 'A la mañana siguiente cada altavoz lleva funda a medida.', 'El perro se queda con el ovillo. Era el trato.'] },
  chicharro: { title: 'LA ÚLTIMA, DE VERDAD', place: 'pista', lines: ['CHICHA-BASS sube a la cabina y promete que solo queda una.', 'Son las once de la mañana y el bajo sigue temblando.', 'Nadie se ha movido. Pide otra.'] },
  jokannon: { title: 'CAPA A CAPA', place: 'estudio', lines: ['JOKANNON imprime una puerta nueva para el club. Más grande.', 'La impresión tarda 214 horas y él no pestañea.', 'Sale a la primera. Sin soportes.'] },
  luismisil: { title: 'EN ÓRBITA', place: 'pista', lines: ['LUISMÍSIL celebra el título con un despegue.', 'El techo del club ahora es una claraboya.', 'Desde arriba pide que suban el volumen. Se le oye.'] },
  mesm: { title: 'CON FACTURA', place: 'pista', lines: ['M$M compra la pista, la barra y la cola de fuera.', 'Lo paga todo en billetes recién impresos, con su cara.', 'El banco los rechaza. El público los colecciona.'] },
  roncero: { title: 'MISIÓN ARCHIVADA', place: 'puerta', lines: ['RON007 sale por donde entró: sin que nadie lo vea.', 'En la mesa queda un dossier, una cerilla y la cuenta pagada.', 'Dentro del dossier hay una sola palabra: «Bailad».'] },
  cosanostra: { title: 'CORTE DEL DIRECTOR', place: 'pista', lines: ['COSA NOSTRA tenía una cámara en cada golpe.', 'El aftermovie dura cuatro horas y no sobra un plano.', 'Los once rivales piden salir también en la segunda parte.'] },
  leonidas: { title: 'CENA EN LA PISTA', place: 'pista', lines: ['LEÓNIDAS planta la capa en mitad de la pista y grita.', 'Trescientos contestan. Alguien trae pizza.', 'Esta noche, como prometió, se cena aquí.'] },
  bauldozer: { title: 'DESMONTADO', place: 'estudio', lines: ['BAULDOZER mira el escenario y saca la llave del doce.', 'En veinte minutos todo el club cabe en su maleta.', 'Mañana lo monta otra vez. Medio metro a la izquierda.'] },
  tomyhawk: { title: 'EDICIÓN LIMITADA', place: 'estudio', lines: ['TOMYHAWK graba el combate final y lo saca en vinilo.', 'Cara A, los golpes. Cara B, el hacha volviendo.', 'Se agota antes de que aterrice.'] },
  alpixel: { title: 'FINAL_BUENO_V7', place: 'estudio', lines: ['ALPIXEL congela la victoria y se pone a retocarla.', 'Exporta al 99 %. Se queda ahí.', 'Al amanecer llega al cien y todo el club se ve más nítido.'] },
  monolito: { title: 'NOCHE LIBRE', place: 'puerta', lines: ['Por una vez, MONOLITO deja la puerta y entra.', 'Se pone el último en la cola del guardarropa, como todos.', 'Nadie se atreve a pedirle la entrada.'] },
}
