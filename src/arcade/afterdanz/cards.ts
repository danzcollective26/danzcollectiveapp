// AFTERDANZ — cartas del prototipo: Los Graves contra La Flor.
// Las cartas son datos: el motor solo entiende las palabras clave y efectos de abajo.

export type Faction = 'graves' | 'flor'
export type Rarity = 'comun' | 'infrecuente' | 'rara' | 'epica' | 'legendaria'
export type Keyword = 'guardia' | 'prisa' | 'regenera' | 'arrollar'

export type Effect =
  | { kind: 'damage'; target: 'enemyUnit' | 'allEnemyUnits' | 'enemyRefuge'; amount: number }
  | { kind: 'healRefuge'; amount: number }
  | { kind: 'healAllies' }
  | { kind: 'buffAll'; attack: number; health: number; permanent: boolean }
  | { kind: 'buffAlly'; attack: number; health: number }
  | { kind: 'draw'; amount: number }
  | { kind: 'eco'; amount: number }
  | { kind: 'summon'; card: string; count: number }
  | { kind: 'freeze' }

export type CardDef = {
  id: string
  name: string
  faction: Faction
  type: 'superviviente' | 'tactica'
  cost: number
  attack?: number
  health?: number
  keywords?: Keyword[]
  /** Florecer: se juega encima de este superviviente y lo sustituye. */
  from?: string
  hero?: boolean
  onPlay?: Effect[]
  rarity: Rarity
  text: string
  flavor?: string
  /** Solo aparece por efectos (no entra en mazos). */
  token?: boolean
}

export type LeaderDef = {
  id: string
  name: string
  title: string
  faction: Faction
  art: string
  passive: string
  dropName: string
  dropText: string
  quote: string
}

export const FACTIONS: Record<Faction, { name: string; color: string; dark: string; clan: string; home: string }> = {
  graves: { name: 'Los Graves', color: '#ff4a3d', dark: '#5c120d', clan: 'Subgraves', home: 'El Foso' },
  flor: { name: 'La Flor', color: '#3ddc84', dark: '#0f4a2c', clan: 'Jardineros del Bajo', home: 'El Invernadero' },
}

export const LEADERS: Record<Faction, LeaderDef> = {
  graves: {
    id: 'mamut', name: 'Mamut', title: 'El Altavoz Viviente', faction: 'graves', art: '/arcade/afterdanz/mamut.webp',
    passive: 'Retumbe: cuando uno de tus supervivientes ataca, los demás ganan +1 de Fuerza este turno.',
    dropName: 'TERREMOTO', dropText: '3 de daño a todo lo que hay en la pista rival.',
    quote: 'Si no lo sientes en el pecho, no es música.',
  },
  flor: {
    id: 'madre-raiz', name: 'Madre Raíz', title: 'La flor más antigua', faction: 'flor', art: '/arcade/afterdanz/madre-raiz.webp',
    passive: 'Florecer te cuesta 1 de Eco menos.',
    dropName: 'PRIMAVERA', dropText: 'Tus supervivientes que pueden florecer, florecen gratis. Los demás ganan +2/+2.',
    quote: 'Lo que el Silencio entierra, yo lo hago brotar.',
  },
}

const C = (card: CardDef) => card

export const CARDS: Record<string, CardDef> = Object.fromEntries([
  // ── LOS GRAVES ────────────────────────────────────────────────
  C({ id: 'chaval-pogo', name: 'Chaval del Pogo', faction: 'graves', type: 'superviviente', cost: 1, attack: 2, health: 1, keywords: ['prisa'], rarity: 'comun', text: 'Prisa.', flavor: 'Entra empujando.' }),
  C({ id: 'pinchadiscos-foso', name: 'Pinchadiscos del Foso', faction: 'graves', type: 'superviviente', cost: 1, attack: 1, health: 2, onPlay: [{ kind: 'eco', amount: 1 }], rarity: 'comun', text: 'Al entrar: +1 de Eco este turno.' }),
  C({ id: 'perforadora', name: 'Perforadora del Foso', faction: 'graves', type: 'superviviente', cost: 2, attack: 3, health: 2, onPlay: [{ kind: 'damage', target: 'enemyUnit', amount: 1 }], rarity: 'comun', text: 'Al entrar: 1 de daño a un superviviente rival.' }),
  C({ id: 'tamborilera', name: 'Tamborilera', faction: 'graves', type: 'superviviente', cost: 2, attack: 2, health: 3, rarity: 'comun', text: '', flavor: 'Marca el paso de toda la tribu.' }),
  C({ id: 'bajista-errante', name: 'Bajista Errante', faction: 'graves', type: 'superviviente', cost: 3, attack: 3, health: 3, keywords: ['arrollar'], rarity: 'comun', text: 'Arrollar: el daño que sobra al matar pasa al refugio.' }),
  C({ id: 'martilladora', name: 'Martilladora', faction: 'graves', type: 'superviviente', cost: 3, attack: 4, health: 2, onPlay: [{ kind: 'damage', target: 'enemyUnit', amount: 2 }], rarity: 'infrecuente', text: 'Al entrar: 2 de daño a un superviviente rival.' }),
  C({ id: 'muro-altavoces', name: 'Muro de Altavoces', faction: 'graves', type: 'superviviente', cost: 4, attack: 2, health: 6, keywords: ['guardia'], rarity: 'infrecuente', text: 'Guardia.' }),
  C({ id: 'kikazo', name: 'Kikazo, el del Pogo', faction: 'graves', type: 'superviviente', cost: 4, attack: 4, health: 3, keywords: ['prisa', 'arrollar'], hero: true, rarity: 'rara', text: 'Prisa. Arrollar.', flavor: '«¡Abrid el círculo!»' }),
  C({ id: 'subgrave-gigante', name: 'Subgrave Gigante', faction: 'graves', type: 'superviviente', cost: 5, attack: 5, health: 5, keywords: ['arrollar'], rarity: 'infrecuente', text: 'Arrollar.' }),
  C({ id: 'tamborra', name: 'Tamborra la Rompepistas', faction: 'graves', type: 'superviviente', cost: 6, attack: 6, health: 5, hero: true, onPlay: [{ kind: 'damage', target: 'allEnemyUnits', amount: 2 }], rarity: 'epica', text: 'Al entrar: 2 de daño a todos los supervivientes rivales.', flavor: 'Donde ella pisa, no queda pista.' }),
  C({ id: 'feedback', name: 'Feedback', faction: 'graves', type: 'tactica', cost: 1, onPlay: [{ kind: 'damage', target: 'enemyRefuge', amount: 2 }], rarity: 'comun', text: '2 de daño al refugio rival.' }),
  C({ id: 'tambor-guerra', name: 'Tambor de Guerra', faction: 'graves', type: 'tactica', cost: 2, onPlay: [{ kind: 'buffAlly', attack: 2, health: 1 }], rarity: 'comun', text: 'Un superviviente tuyo gana +2/+1.' }),
  C({ id: 'mosh-pit', name: 'Mosh Pit', faction: 'graves', type: 'tactica', cost: 2, onPlay: [{ kind: 'buffAll', attack: 2, health: 0, permanent: false }], rarity: 'infrecuente', text: 'Tus supervivientes ganan +2 de Fuerza este turno.' }),
  C({ id: 'ola-expansiva', name: 'Ola Expansiva', faction: 'graves', type: 'tactica', cost: 3, onPlay: [{ kind: 'damage', target: 'enemyUnit', amount: 4 }], rarity: 'comun', text: '4 de daño a un superviviente rival.' }),
  C({ id: 'pared-graves', name: 'Pared de Graves', faction: 'graves', type: 'tactica', cost: 4, onPlay: [{ kind: 'damage', target: 'allEnemyUnits', amount: 1 }, { kind: 'draw', amount: 1 }], rarity: 'rara', text: '1 de daño a todos los supervivientes rivales. Robas 1.' }),

  // ── LA FLOR ───────────────────────────────────────────────────
  C({ id: 'semilla-bajo', name: 'Semilla de Bajo', faction: 'flor', type: 'superviviente', cost: 1, attack: 1, health: 2, rarity: 'comun', text: 'Puede florecer en Brote Rítmico.' }),
  C({ id: 'brote-ritmico', name: 'Brote Rítmico', faction: 'flor', type: 'superviviente', cost: 3, attack: 3, health: 4, from: 'semilla-bajo', rarity: 'infrecuente', text: 'Florece desde Semilla de Bajo. Puede florecer en Flor del Drop.' }),
  C({ id: 'flor-drop', name: 'Flor del Drop', faction: 'flor', type: 'superviviente', cost: 5, attack: 6, health: 6, from: 'brote-ritmico', onPlay: [{ kind: 'healRefuge', amount: 3 }], rarity: 'rara', text: 'Florece desde Brote Rítmico. Al entrar: cura 3 a tu refugio.' }),
  C({ id: 'jardinera', name: 'Jardinera del Bajo', faction: 'flor', type: 'superviviente', cost: 2, attack: 1, health: 3, onPlay: [{ kind: 'healRefuge', amount: 2 }], rarity: 'comun', text: 'Al entrar: cura 2 a tu refugio.' }),
  C({ id: 'espora-errante', name: 'Espora Errante', faction: 'flor', type: 'superviviente', cost: 2, attack: 2, health: 2, onPlay: [{ kind: 'damage', target: 'enemyUnit', amount: 1 }], rarity: 'comun', text: 'Al entrar: 1 de daño a un superviviente rival.' }),
  C({ id: 'polinizador', name: 'Polinizador', faction: 'flor', type: 'superviviente', cost: 2, attack: 2, health: 1, onPlay: [{ kind: 'draw', amount: 1 }], rarity: 'comun', text: 'Al entrar: robas 1.' }),
  C({ id: 'petalo', name: 'Pétalo', faction: 'flor', type: 'superviviente', cost: 2, attack: 2, health: 2, keywords: ['regenera'], hero: true, onPlay: [{ kind: 'summon', card: 'semilla-bajo', count: 1 }], rarity: 'rara', text: 'Regenera. Al entrar: crea una Semilla de Bajo.', flavor: 'La más joven del Invernadero.' }),
  C({ id: 'enredadera', name: 'Enredadera', faction: 'flor', type: 'superviviente', cost: 3, attack: 1, health: 5, keywords: ['guardia', 'regenera'], rarity: 'infrecuente', text: 'Guardia. Regenera.' }),
  C({ id: 'yedra-disco', name: 'Yedra Disco', faction: 'flor', type: 'superviviente', cost: 4, attack: 3, health: 5, hero: true, onPlay: [{ kind: 'buffAll', attack: 1, health: 1, permanent: true }], rarity: 'epica', text: 'Al entrar: tus supervivientes ganan +1/+1.', flavor: 'Su bola de espejos lleva veinte años cubierta de hiedra.' }),
  C({ id: 'guardian-invernadero', name: 'Guardián del Invernadero', faction: 'flor', type: 'superviviente', cost: 5, attack: 4, health: 7, keywords: ['guardia', 'regenera'], rarity: 'infrecuente', text: 'Guardia. Regenera.' }),
  C({ id: 'fotosintesis', name: 'Fotosíntesis', faction: 'flor', type: 'tactica', cost: 2, onPlay: [{ kind: 'draw', amount: 2 }], rarity: 'comun', text: 'Robas 2.' }),
  C({ id: 'lluvia-polen', name: 'Lluvia de Polen', faction: 'flor', type: 'tactica', cost: 2, onPlay: [{ kind: 'healAllies' }, { kind: 'healRefuge', amount: 2 }], rarity: 'comun', text: 'Curas del todo a tus supervivientes y 2 a tu refugio.' }),
  C({ id: 'raices', name: 'Raíces', faction: 'flor', type: 'tactica', cost: 2, onPlay: [{ kind: 'freeze' }], rarity: 'infrecuente', text: 'Un superviviente rival no puede atacar en su próximo turno.' }),
  C({ id: 'semillero', name: 'Semillero', faction: 'flor', type: 'tactica', cost: 3, onPlay: [{ kind: 'summon', card: 'semilla-bajo', count: 2 }], rarity: 'comun', text: 'Crea dos Semillas de Bajo.' }),
  C({ id: 'esporas-venenosas', name: 'Esporas Venenosas', faction: 'flor', type: 'tactica', cost: 4, onPlay: [{ kind: 'damage', target: 'allEnemyUnits', amount: 2 }], rarity: 'rara', text: '2 de daño a todos los supervivientes rivales.' }),
].map(card => [card.id, card]))

/** Copias de cada carta en el mazo de Batalla (40). */
const BATTLE_COPIES: Record<Faction, Record<string, number>> = {
  graves: { 'chaval-pogo': 3, 'pinchadiscos-foso': 3, perforadora: 3, tamborilera: 3, 'bajista-errante': 3, martilladora: 3, 'muro-altavoces': 3, kikazo: 2, 'subgrave-gigante': 3, tamborra: 1, feedback: 3, 'tambor-guerra': 3, 'mosh-pit': 2, 'ola-expansiva': 3, 'pared-graves': 2 },
  flor: { 'semilla-bajo': 3, 'brote-ritmico': 3, 'flor-drop': 2, jardinera: 3, 'espora-errante': 3, polinizador: 3, petalo: 2, enredadera: 3, 'yedra-disco': 1, 'guardian-invernadero': 3, fotosintesis: 3, 'lluvia-polen': 3, raices: 3, semillero: 2, 'esporas-venenosas': 3 },
}
/** Mazo de Escaramuza (25). */
const SKIRMISH_COPIES: Record<Faction, Record<string, number>> = {
  graves: { 'chaval-pogo': 2, 'pinchadiscos-foso': 2, perforadora: 2, tamborilera: 2, 'bajista-errante': 2, martilladora: 2, 'muro-altavoces': 2, kikazo: 1, 'subgrave-gigante': 2, tamborra: 1, feedback: 2, 'tambor-guerra': 1, 'mosh-pit': 1, 'ola-expansiva': 2, 'pared-graves': 1 },
  flor: { 'semilla-bajo': 3, 'brote-ritmico': 2, 'flor-drop': 1, jardinera: 2, 'espora-errante': 2, polinizador: 2, petalo: 1, enredadera: 2, 'yedra-disco': 1, 'guardian-invernadero': 2, fotosintesis: 1, 'lluvia-polen': 1, raices: 2, semillero: 1, 'esporas-venenosas': 2 },
}

export function deckList(faction: Faction, mode: 'escaramuza' | 'batalla'): string[] {
  const copies = (mode === 'batalla' ? BATTLE_COPIES : SKIRMISH_COPIES)[faction]
  return Object.entries(copies).flatMap(([id, n]) => Array.from({ length: n }, () => id))
}

export const RARITY_NAME: Record<Rarity, string> = { comun: 'Común', infrecuente: 'Poco común', rara: 'Rara', epica: 'Épica', legendaria: 'Legendaria' }
