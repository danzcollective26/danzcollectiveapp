import { flat, type Bouncer, type Floor, type FriendId, type Level, type Mover, type MoverKind } from './levels.ts'

/**
 * BUTANO · career. Somebody in the crew has the keys, and everybody swears it is somebody else: twelve
 * levels in four places, each one faster than the last and built out of
 * whoever is waiting at the top: Juanfran's trousers, Alpi's reels, Taro's tongue. The jokes are the ones
 * the collective already tells in its other games.
 */
export type CareerLevel = Level & { line: string; /** What they say when you do not make it. */ lose: string; friend: { id: FriendId; side: -1 | 1 } }
export const FRIENDS: Record<FriendId, string> = { mike: 'Mike', juanfran: 'Juanfran', roncero: 'Roncero', alpi: 'Alpi', jokano: 'Jokano', taro: 'Taro', mono: 'Mono', leon: 'León', tomy: 'Tomy', bau: 'Bau', cosa: 'Cosa', yeppo: 'Yeppo' }
const roll = (f: Floor, dir: -1 | 1, more: Partial<Floor> = {}): Floor => ({ ...f, roll: dir, ...more })
const rest = { bouncers: [], movers: [], pots: [], walkers: [] }

const chute = (id: number, x0: number, x1: number, y0: number, y1: number): Floor => ({ id, x0, x1, y0, y1, roll: y1 > y0 ? 1 : -1, chute: true })
/** `n` platforms on a turning reel. */
const reel = (from: number, x: number, y: number, r: number, n: number, period: number): Mover[] => Array.from({ length: n }, (_, i) => ({ id: from + i, kind: 'bobina', x, y, w: 46, ax: r, ay: r, period, phase: i * Math.PI * 2 / n }))
const at = (id: number, kind: MoverKind, x: number, y: number, w: number, more: Partial<Mover> = {}): Mover => ({ id, kind, x, y, w, ax: 0, ay: 0, period: 4, phase: 0, ...more })
/** Juanfran's trousers, hung out to dry: they never tear, there is far too much volume in there. */
const trousers = (id: number, x: number, floor: number, lift: number): Bouncer => ({ id, x, w: 72, floor, lift, uses: 999 })

/** Level 9 runs at 124.8 beats a minute: each bar takes eight beats and peaks one after the one before. */
const onBeat = (i: number) => ({ period: 8 * 60 / 124.8, phase: -1.626 - i * Math.PI / 4 })

export const CAREER: CareerLevel[] = [
  /* ---------- EL BARRIO ---------- */
  { // Mike: the slide in the park. Up the wrong way, like when you were seven.
    ...rest, id: 'c1', look: 'fachada', number: 1, name: 'CINCO EUROS', brief: 'SUBE POR DONDE SE BAJA', heat: 0, bau: { x: 230, floor: 0 },
    floors: [roll(flat(0, 0, 360, 540), 1), chute(1, 110, 290, 456, 540), roll(flat(2, 0, 110, 456), 1), roll(flat(3, 26, 130, 372), -1), chute(4, 130, 290, 372, 288), roll(flat(5, 290, 360, 288), -1), roll(flat(6, 40, 330, 204), 1), roll(flat(7, 0, 306, 120), 1)],
    ladders: [{ id: 0, x: 60, lower: 2, upper: 3 }, { id: 1, x: 312, lower: 5, upper: 6 }, { id: 2, x: 74, lower: 6, upper: 7 }],
    items: [{ id: 0, kind: 'pasaporte', x: 12, floor: 2, lift: 16 }, { id: 1, kind: 'mechero', x: 210, floor: 4, lift: 40 }, { id: 2, kind: 'factura', x: 52, floor: 6, lift: 16 }],
    fountain: { x: 346, floor: 5 }, start: { x: 334, floor: 0 },
    boss: { kind: 'butanero', x: 30, floor: 7, spots: [30], throws: 'rueda', every: 6 },
    goal: { x: 214, floor: 7, needsKeys: false }, friend: { id: 'mike', side: -1 },
    signs: [{ x: 118, y: 206, text: 'MIKE DEBE 5' }, { x: 78, y: 112, text: 'SOLO BAJADA' }],
    lose: 'Mike dice que el golpe son 5.',
    line: 'Anda, si estás en Madrid. ¿Las llaves? Te las vendo, con factura. ¿No? Las tiene Juanfran.',
  },
  { // Juanfran: it is not a crease, it is volume. Enough volume to bounce you a floor up.
    ...rest, id: 'c2', look: 'patio', number: 2, name: 'NO ES UNA ARRUGA', brief: 'REBOTA EN LOS PANTALONES DE JUANFRAN', heat: 0.5, calm: 9, bau: { x: 320, floor: 2 },
    floors: [flat(0, 0, 360, 540), flat(1, 0, 118, 456), flat(2, 242, 360, 456), flat(3, 120, 240, 372), flat(4, 0, 118, 288), flat(5, 242, 360, 288), flat(6, 112, 248, 204), flat(7, 0, 360, 120)],
    ladders: [], bouncers: [trousers(0, 180, 0, 30), trousers(1, 180, 0, 114), trousers(2, 60, 1, 114), trousers(3, 180, 3, 114), trousers(4, 300, 5, 114)],
    walkers: [{ kind: 'gato', floor: 5, x0: 262, x1: 336 }],
    items: [{ id: 0, kind: 'gafas', x: 14, floor: 1, lift: 16 }, { id: 1, kind: 'cartera', x: 346, floor: 2, lift: 16 }, { id: 2, kind: 'movil', x: 346, floor: 5, lift: 16 }],
    fountain: { x: 12, floor: 4 }, start: { x: 60, floor: 0 },
    boss: { kind: 'vecina', x: 180, floor: 7, spots: [96, 180, 264], throws: 'zapatilla', every: 6 },
    goal: { x: 46, floor: 7, needsKeys: false }, friend: { id: 'juanfran', side: 1 },
    signs: [{ x: 58, y: 197, text: 'ES VOLUMEN' }, { x: 132, y: 251, text: 'TALLA XXXL' }],
    lose: 'Juanfran no lo llama caída. Lo llama volumen.',
    line: '¿Ese tintineo? Volumen, que también suena. Pregúntale a Roncero.',
  },
  { // Roncero: nothing weighs anything where he lives.
    ...rest, id: 'c3', look: 'nube', number: 3, name: 'LICENCIA PARA FLUIR', brief: 'CASI NO PESAS: SALTA DE NUBE EN NUBE', heat: 0.9, bau: { x: 246, floor: 2 }, float: 0.4,
    floors: [flat(0, 0, 360, 540), flat(1, 36, 126, 456), flat(2, 204, 294, 384), flat(3, 56, 146, 306), flat(4, 80, 170, 176), roll(flat(5, 186, 360, 110), -1)],
    ladders: [], movers: [at(0, 'nube', 200, 236, 56, { ax: 60, period: 9 }), at(1, 'nube', 40, 224, 52, { ay: 44, period: 7 })],
    walkers: [{ kind: 'paloma', floor: 3, x0: 76, x1: 126 }],
    items: [{ id: 0, kind: 'mechero', x: 330, floor: 0, lift: 120 }, { id: 1, kind: 'cartera', x: 12, floor: 0, lift: 330 }, { id: 2, kind: 'gafas', x: 316, floor: 0, lift: 330 }],
    fountain: { x: 72, floor: 3 }, start: { x: 180, floor: 0 },
    boss: { kind: 'butanero', x: 330, floor: 5, spots: [330], throws: 'rueda', every: 6 },
    goal: { x: 256, floor: 5, needsKeys: false }, friend: { id: 'roncero', side: -1 },
    signs: [{ x: 122, y: 251, text: 'PAZ Y AMOR' }, { x: 8, y: 251, text: 'SIN PRISA' }],
    lose: 'Roncero dice que no has caído: has fluido hacia abajo.',
    line: 'Paz, hermano. Las llaves son un concepto, las puertas también. Fluye hasta el estudio.',
  },
  /* ---------- EL ESTUDIO ---------- */
  { // Alpi: two film reels that never stop turning, and a camera that charges.
    ...rest, id: 'c4', look: 'estudio', number: 4, name: 'FINAL-FINAL-3', brief: 'MONTA EN LAS BOBINAS. SI TE GRABAN, PAGAS', heat: 1.2, bau: { x: 230, floor: 0 },
    floors: [roll(flat(0, 0, 360, 540), -1), roll(flat(1, 206, 360, 372), -1), roll(flat(2, 0, 156, 204), -1), roll(flat(3, 0, 300, 120), 1)],
    ladders: [{ id: 0, x: 36, lower: 2, upper: 3 }],
    movers: [...reel(0, 110, 434, 70, 4, 10), ...reel(4, 236, 268, 62, 4, 9)],
    beams: [{ id: 0, kind: 'camara', floor: 1, x: 296, period: 3.4, phase: 0 }, { id: 1, kind: 'camara', floor: 2, x: 92, period: 3, phase: 0.4 }],
    walkers: [{ kind: 'gato', floor: 1, x0: 226, x1: 276 }],
    items: [{ id: 0, kind: 'casete', x: 12, floor: 0, lift: 16 }, { id: 1, kind: 'vinilo', x: 346, floor: 1, lift: 16 }, { id: 2, kind: 'cafe', x: 12, floor: 2, lift: 16 }],
    fountain: { x: 326, floor: 1 }, start: { x: 330, floor: 0 },
    boss: { kind: 'tecnico', x: 28, floor: 3, spots: [28], throws: 'rueda', every: 5 },
    goal: { x: 130, floor: 3, needsKeys: false }, friend: { id: 'alpi', side: 1 },
    signs: [{ x: 134, y: 74, text: 'NO TOCAR' }, { x: 134, y: 84, text: 'EL ROJO', ink: 'r' }, { x: 118, y: 206, text: 'FINAL-FINAL-3' }],
    lose: 'Alpi lo ha grabado. Ya te dirá cuánto.',
    line: 'Este vídeo cuesta 100. Por ser tú, 500. ¿Las llaves? Eso ya con Jokano.',
  },
  { // Jokano: the stairs are being printed. Layer by layer. And then they melt.
    ...rest, id: 'c5', look: 'estudio', number: 5, name: 'CAPA A CAPA', brief: 'LOS ESCALONES SE IMPRIMEN Y SE DERRITEN', heat: 1.6, bau: { x: 180, floor: 0 },
    floors: [roll({ ...flat(0, 0, 360, 540), belt: 30 }, 1), roll(flat(1, 256, 360, 396), -1), roll(flat(2, 0, 96, 288), 1), roll(flat(3, 272, 360, 204), -1), roll(flat(4, 0, 344, 120), 1)],
    ladders: [{ id: 0, x: 322, lower: 3, upper: 4 }],
    movers: [at(0, 'impresa', 66, 504, 50, { period: 5, phase: 0 }), at(1, 'impresa', 136, 468, 50, { period: 5, phase: -0.12 }), at(2, 'impresa', 212, 432, 50, { period: 5, phase: -0.24 }), at(3, 'impresa', 212, 360, 50, { period: 4.6, phase: 0 }), at(4, 'impresa', 136, 324, 50, { period: 4.6, phase: -0.14 }), at(5, 'impresa', 142, 260, 50, { period: 4.4, phase: 0 }), at(6, 'impresa', 218, 232, 50, { period: 4.4, phase: -0.14 })],
    items: [{ id: 0, kind: 'factura', x: 346, floor: 1, lift: 16 }, { id: 1, kind: 'mechero', x: 14, floor: 2, lift: 16 }, { id: 2, kind: 'casete', x: 346, floor: 3, lift: 16 }],
    fountain: { x: 40, floor: 2 }, start: { x: 20, floor: 0 },
    boss: { kind: 'tecnico', x: 28, floor: 4, spots: [28], throws: 'rueda', every: 6 },
    goal: { x: 160, floor: 4, needsKeys: false }, friend: { id: 'jokano', side: 1 },
    signs: [{ x: 6, y: 156, text: 'FALTAN 14 H' }, { x: 6, y: 112, text: 'CAPA 7 DE 900' }, { x: 134, y: 246, text: 'SE COBRA' }],
    lose: 'Jokano te imprime otro. Catorce horas.',
    line: 'Te las imprimo: catorce horas. ¿Eso que suena eres tú? Será la impresora. Pregunta a Taro.',
  },
  { // Taro: three licks, all of them uphill.
    ...rest, id: 'c6', look: 'estudio', number: 6, name: 'ESE SITIO ES DE TARO', brief: 'SUBE POR LAS LENGUAS. RESBALAN', heat: 2, bau: { x: 180, floor: 0 },
    floors: [roll({ ...flat(0, 0, 360, 540), wet: true }, -1), chute(1, 70, 290, 540, 456), roll(flat(2, 290, 360, 456), -1), chute(3, 110, 326, 372, 456), { ...flat(4, 0, 110, 372), wet: true }, chute(5, 34, 250, 372, 288), roll(flat(6, 250, 360, 288), -1), roll({ ...flat(7, 60, 360, 204), wet: true }, -1), roll(flat(8, 0, 262, 120), 1)],
    ladders: [{ id: 0, x: 326, lower: 6, upper: 7 }, { id: 1, x: 230, lower: 7, upper: 8 }],
    walkers: [{ kind: 'paloma', floor: 7, x0: 180, x1: 236 }],
    items: [{ id: 0, kind: 'pizza', x: 348, floor: 2, lift: 16 }, { id: 1, kind: 'pizza', x: 12, floor: 4, lift: 16 }, { id: 2, kind: 'pizza', x: 348, floor: 7, lift: 16 }],
    fountain: { x: 346, floor: 6 }, start: { x: 24, floor: 0 },
    boss: { kind: 'tecnico', x: 28, floor: 8, spots: [28], throws: 'rueda', every: 7 },
    goal: { x: 206, floor: 8, needsKeys: false }, friend: { id: 'taro', side: 1 },
    signs: [{ x: 128, y: 251, text: 'NO ES TUYO' }, { x: 130, y: 76, text: 'FREGANDO' }],
    lose: 'Taro ya está en tu sitio. Bueno, en el suyo.',
    line: '¡Guau! (Traducción: algo tintinea y no es mi collar. Pregunta en el club. Y el sofá es mío.)',
  },
  /* ---------- EL CLUB ---------- */
  { // Mono: he does not bark. The doors do the biting.
    ...rest, id: 'c7', look: 'club', number: 7, name: 'HOY NO HAY LISTA', brief: 'SUBE LA COLA. LAS BOCAS MUERDEN', heat: 2.2, bau: { x: 220, floor: 0 },
    floors: [
      roll(flat(0, 0, 360, 540), -1), roll(flat(1, 104, 162, 512), -1), roll(flat(2, 178, 244, 484), -1), roll(flat(3, 260, 360, 456), -1),
      roll(flat(4, 236, 344, 372), 1), roll(flat(5, 156, 220, 344), 1), roll(flat(6, 82, 140, 316), 1), roll(flat(7, 0, 66, 288), 1),
      roll(flat(8, 0, 96, 204), 1), roll(flat(9, 112, 168, 176), -1), roll(flat(10, 184, 232, 148), -1), roll(flat(11, 248, 360, 120), -1),
    ],
    ladders: [{ id: 0, x: 334, lower: 3, upper: 4 }, { id: 1, x: 18, lower: 7, upper: 8 }],
    items: [{ id: 0, kind: 'pase', x: 346, floor: 3, lift: 40 }, { id: 1, kind: 'pase', x: 12, floor: 7, lift: 40 }, { id: 2, kind: 'pase', x: 208, floor: 10, lift: 40 }],
    fountain: { x: 14, floor: 8 }, start: { x: 30, floor: 0 },
    boss: { kind: 'mike', x: 334, floor: 11, spots: [334], throws: 'rueda', every: 6 },
    goal: { x: 272, floor: 11, needsKeys: false }, friend: { id: 'mono', side: -1 },
    beams: [{ id: 0, kind: 'boca', floor: 3, x: 296, period: 3.2, phase: 0 }, { id: 1, kind: 'boca', floor: 4, x: 282, period: 3, phase: 0.5 }, { id: 2, kind: 'boca', floor: 5, x: 188, period: 3, phase: 0.2 }, { id: 3, kind: 'boca', floor: 8, x: 60, period: 2.8, phase: 0.2 }],
    signs: [{ x: 27, y: 234, text: 'COLA' }, { x: 27, y: 244, text: 'LA QUE HAY' }, { x: 56, y: 196, text: 'AFORO: 6' }, { x: 60, y: 118, text: 'NO LADRA: MUERDE' }],
    lose: 'Mono no te ha echado. Te ha señalado la calle.',
    line: 'Bonito reloj. Adelante, pasa, pasa...',
  },
  { // León: he likes them impossible. No stairs, seven pairs of doors and somebody has blown the fuse.
    ...rest, id: 'c8', look: 'club', number: 8, name: 'LA QUE HAS LIAO', brief: 'ENTRA EN LAS PUERTAS CON ARRIBA. BUSCA 4 CABLES', heat: 2.4, bau: { x: 180, floor: 0 }, dark: true,
    floors: [flat(0, 0, 360, 540), flat(1, 0, 150, 456), flat(2, 210, 360, 456), flat(3, 0, 150, 348), flat(4, 210, 360, 348), flat(5, 0, 150, 240), flat(6, 210, 360, 240), flat(7, 60, 300, 120)],
    ladders: [],
    doors: [
      { id: 0, x: 60, floor: 0, to: 1, ink: 'r' }, { id: 1, x: 236, floor: 4, to: 0, ink: 'r' }, { id: 2, x: 300, floor: 0, to: 3, ink: 'c' }, { id: 3, x: 124, floor: 3, to: 2, ink: 'c' },
      { id: 4, x: 296, floor: 4, to: 5, ink: 'y' }, { id: 5, x: 60, floor: 1, to: 4, ink: 'y' }, { id: 6, x: 30, floor: 3, to: 7, ink: 'n' }, { id: 7, x: 330, floor: 6, to: 6, ink: 'n' },
      { id: 8, x: 120, floor: 1, to: 9, ink: 'v' }, { id: 9, x: 30, floor: 5, to: 8, ink: 'v' }, { id: 10, x: 236, floor: 6, to: 11, ink: 'o' }, { id: 11, x: 296, floor: 2, to: 10, ink: 'o' },
      { id: 12, x: 120, floor: 5, to: 13, ink: 'w' }, { id: 13, x: 180, floor: 7, to: 12, ink: 'w' },
    ],
    walkers: [{ kind: 'paloma', floor: 5, x0: 62, x1: 96 }, { kind: 'paloma', floor: 2, x0: 230, x1: 270 }],
    items: [{ id: 0, kind: 'cable', x: 12, floor: 1, lift: 16 }, { id: 1, kind: 'cable', x: 346, floor: 2, lift: 16 }, { id: 2, kind: 'cable', x: 78, floor: 3, lift: 16 }, { id: 3, kind: 'cable', x: 284, floor: 6, lift: 16 }, { id: 4, kind: 'gafas', x: 288, floor: 7, lift: 16 }],
    beams: [{ id: 0, floor: 4, x: 266, period: 3.4, phase: 0 }],
    fountain: { x: 346, floor: 4 }, start: { x: 180, floor: 0 },
    boss: { kind: 'mike', x: 264, floor: 7, spots: [264], throws: 'loca', every: 4 },
    goal: { x: 116, floor: 7, needsKeys: true }, friend: { id: 'leon', side: -1 },
    signs: [{ x: 32, y: 70, text: 'HA SIDO MIKE' }, { x: 96, y: 70, text: 'IMPOSIBLE: SÍ' }],
    lose: 'Imposible, dice León. Y aplaude.',
    line: '¿A oscuras, con láseres y sonando a cascabel? Imposible. Me encanta. Las llaves, Tomy.',
  },
  { // Tomy: you climb the equaliser, on the beat.
    ...rest, id: 'c9', look: 'club', number: 9, name: 'SEIS IN THE MORNING', brief: 'SUBE POR EL ECUALIZADOR DE TOMY', heat: 2.8, bau: { x: 310, floor: 0 },
    floors: [roll(flat(0, 0, 360, 540), -1), roll(flat(1, 244, 360, 372), -1), roll(flat(2, 0, 80, 204), 1), roll(flat(3, 0, 310, 120), 1)],
    ladders: [{ id: 0, x: 30, lower: 2, upper: 3 }],
    movers: [...[68, 114, 160, 206].map((x, i) => at(i, 'barra', x, 452, 40, { ay: 50, ...onBeat(i) })), ...[232, 186, 140, 100].map((x, i) => at(4 + i, 'barra', x, 284, i === 3 ? 34 : 40, { ay: 50, ...onBeat(i) }))],
    walkers: [{ kind: 'gato', floor: 1, x0: 262, x1: 346 }, { kind: 'paloma', floor: 3, x0: 110, x1: 180 }], beams: [{ id: 0, floor: 0, x: 110, period: 3, phase: 0 }],
    items: [{ id: 0, kind: 'vinilo', x: 14, floor: 0, lift: 16 }, { id: 1, kind: 'pase', x: 346, floor: 1, lift: 16 }, { id: 2, kind: 'cafe', x: 66, floor: 2, lift: 16 }],
    fountain: { x: 326, floor: 1 }, start: { x: 24, floor: 0 },
    boss: { kind: 'mike', x: 76, floor: 3, spots: [76], throws: 'rueda', every: 5 },
    goal: { x: 246, floor: 3, needsKeys: false }, friend: { id: 'tomy', side: -1 },
    signs: [{ x: 76, y: 78, text: 'SEIS IN THE MORNING' }, { x: 116, y: 206, text: 'N. 1 EN JAPÓN' }],
    lose: 'Tomy pide otra toma. La caída iba a compás.',
    line: 'He sampleado ese clin, clin que haces al saltar. Número uno en Japón. Las llaves, Bau.',
  },
  /* ---------- LA AZOTEA ---------- */
  { // Bau: he built it by eye, with a whisky in the other hand. Do not stand still.
    ...rest, id: 'c10', look: 'azotea', number: 10, name: 'ESTO LO MONTO YO', brief: 'LAS TABLAS SE CAEN: NO TE PARES', heat: 3, crowd: [{ x: 60, floor: 0 }, { x: 330, floor: 2 }, { x: 330, floor: 0 }, { x: 60, floor: 3 }, { x: 148, floor: 0 }, { x: 244, floor: 5 }],
    floors: [roll(flat(0, 0, 360, 540), -1), roll(flat(1, 0, 90, 456), 1), roll(flat(2, 262, 360, 400), -1), roll(flat(3, 24, 152, 270), 1), roll(flat(4, 296, 360, 204), -1), roll(flat(5, 40, 344, 120), 1)],
    ladders: [{ id: 0, x: 36, lower: 0, upper: 1 }, { id: 1, x: 306, lower: 4, upper: 5 }],
    movers: [at(0, 'tabla', 136, 440, 48), at(1, 'tabla', 208, 420, 48), at(2, 'gancho', 214, 330, 58, { ay: 58, period: 5.6 }), at(3, 'tabla', 196, 250, 46), at(4, 'tabla', 260, 228, 46)],
    items: [{ id: 0, kind: 'cafe', x: 12, floor: 1, lift: 16 }, { id: 1, kind: 'cable', x: 346, floor: 2, lift: 16 }, { id: 2, kind: 'copa', x: 36, floor: 3, lift: 16 }],
    fountain: { x: 346, floor: 4 }, start: { x: 300, floor: 0 },
    boss: { kind: 'butanero', x: 76, floor: 5, spots: [76], throws: 'rueda', every: 5 },
    goal: { x: 190, floor: 5, needsKeys: false }, friend: { id: 'bau', side: -1 },
    signs: [{ x: 96, y: 240, text: 'EN OBRAS' }, { x: 126, y: 170, text: 'A OJO' }],
    lose: 'Bau te ha visto caer. Desde seis sitios.',
    line: 'Te oigo llegar desde todas partes, y eso que estoy en todas. Whisky a palo seco. Las llaves, Cosa.',
  },
  { // Cosa: one more and we go. The roof will not stay still.
    ...rest, id: 'c11', look: 'azotea', number: 11, name: 'OTRA Y NOS VAMOS', brief: 'EL SUELO SE MUEVE. ESO DICES', heat: 3.2, bau: { x: 160, floor: 2 }, sway: { push: 46, period: 5.6 },
    floors: [
      flat(0, 0, 360, 540), roll(flat(1, 0, 94, 456), 1), roll(flat(2, 130, 322, 456), 1), roll(flat(3, 38, 190, 372), -1), roll(flat(4, 226, 360, 372), -1),
      roll(flat(5, 0, 94, 288), 1), roll(flat(6, 130, 322, 288), 1), roll(flat(7, 38, 190, 204), -1), roll(flat(8, 226, 360, 204), -1), roll(flat(9, 0, 306, 120), 1),
    ],
    ladders: [{ id: 0, x: 292, lower: 0, upper: 2 }, { id: 1, x: 60, lower: 1, upper: 3 }, { id: 2, x: 292, lower: 4, upper: 6 }, { id: 3, x: 60, lower: 5, upper: 7 }, { id: 4, x: 272, lower: 8, upper: 9 }],
    walkers: [{ kind: 'paloma', floor: 3, x0: 96, x1: 140 }],
    items: [{ id: 0, kind: 'copa', x: 12, floor: 1, lift: 16 }, { id: 1, kind: 'pasaporte', x: 12, floor: 5, lift: 16 }, { id: 2, kind: 'vinilo', x: 346, floor: 8, lift: 16 }],
    fountain: { x: 346, floor: 4 }, start: { x: 52, floor: 0 },
    boss: { kind: 'butanero', x: 30, floor: 9, spots: [30], throws: 'rueda', every: 8 },
    goal: { x: 146, floor: 9, needsKeys: false }, friend: { id: 'cosa', side: 1 },
    signs: [{ x: 96, y: 212, text: 'LA ÚLTIMA' }, { x: 42, y: 170, text: 'LA PENÚLTIMA' }, { x: 118, y: 128, text: 'LA DE ANTES' }],
    lose: 'Cosa brinda por ti. Está trabajando.',
    line: 'Estoy trabajando, ¿no ves la copa? Y deja de tintinear. Las tiene la paloma. ¡Corten!',
  },
  { // The pigeon: everybody lends you their trick, one key each.
    ...rest, id: 'c12', look: 'azotea', number: 12, name: 'LA PALOMA', brief: 'COGE LAS 4 LLAVES Y PISA A LA PALOMA 3 VECES', heat: 3.8, duel: true, bau: { x: 250, floor: 0 },
    floors: [flat(0, 0, 360, 540), roll(flat(1, 0, 84, 456), -1), chute(2, 84, 270, 456, 372), roll(flat(3, 270, 360, 372), -1), roll(flat(4, 0, 92, 288), 1), roll(flat(5, 280, 360, 204), -1), flat(6, 60, 344, 120)],
    ladders: [{ id: 0, x: 322, lower: 5, upper: 6 }], bouncers: [trousers(0, 116, 0, 30)],
    movers: reel(0, 186, 240, 58, 4, 9),
    doors: [{ id: 0, x: 312, floor: 3, to: 1, ink: 'c' }, { id: 1, x: 40, floor: 4, to: 0, ink: 'c' }],
    walkers: [{ kind: 'paloma', floor: 0, x0: 200, x1: 300 }, { kind: 'paloma', floor: 3, x0: 284, x1: 340 }, { kind: 'gato', floor: 6, x0: 80, x1: 126 }],
    beams: [{ id: 0, kind: 'boca', floor: 6, x: 284, period: 3, phase: 0.6 }],
    items: [{ id: 0, kind: 'llave', x: 12, floor: 1, lift: 16 }, { id: 1, kind: 'llave', x: 348, floor: 3, lift: 16 }, { id: 2, kind: 'llave', x: 12, floor: 4, lift: 16 }, { id: 3, kind: 'llave', x: 350, floor: 5, lift: 16 }, { id: 4, kind: 'pasaporte', x: 72, floor: 6, lift: 16 }],
    fountain: { x: 72, floor: 4 }, start: { x: 180, floor: 0 },
    boss: { kind: 'paloma', x: 180, floor: 6, spots: [70, 180, 290, 180], throws: 'zapatilla', every: 4 }, helper: { x: 156, floor: 6 },
    goal: { x: 250, floor: 6, needsKeys: true }, friend: { id: 'yeppo', side: -1 },
    signs: [{ x: 104, y: 230, text: 'PALOMA: GRATIS' }],
    lose: 'La paloma dice currucú. Es un insulto.',
    line: '¿Esas? Son del trastero. Las tuyas las llevas en el bolsillo desde el nivel uno.',
  },
]
export const PLACES = [{ name: 'EL BARRIO', from: 0 }, { name: 'EL ESTUDIO', from: 3 }, { name: 'EL CLUB', from: 6 }, { name: 'LA AZOTEA', from: 9 }]
