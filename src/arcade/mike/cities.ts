/**
 * MIKE&MONEY · the cities. Every run is one famous city taken over by annoying (never scary) zombies.
 * Prototype: Madrid, then Beijing. Landmarks are drawn our own way, with no logos or brands.
 */
export type CityId = 'madrid' | 'pekin'
export type EnemyKind = 'pesado' | 'prestame' | 'selfi' | 'patinete' | 'guia' | 'excursion' | 'mochila' | 'foto' | 'timbre' | 'taichi'
export type BossId = 'turista' | 'tapon' | 'banderin' | 'dragon'

/** One step of a city's schedule: from `at` seconds a kind joins the mix with a spawn weight. */
export type Wave = { at: number; kind: EnemyKind; weight: number }
/** A one-off pattern at a given second: a closing ring, a stampede or a school trip. */
export type Pattern = { at: number; type: 'ring' | 'stampede' | 'excursion'; kind: EnemyKind; count: number; label?: string }

/**
 * A city legend tied to a landmark: walking close triggers a line and, sometimes, a small gift.
 * coin drops gold bills, heal gives back a little health. Each legend rests `cooldown` seconds.
 */
export type Legend = { look: string; radius: number; cooldown: number; lines: string[]; gift?: 'coin' | 'heal' }

export type City = {
  id: CityId; number: number; name: string; country: string; tagline: string
  /** Seconds until the final boss arrives. */
  duration: number
  /** Health and speed multipliers for every zombie: later cities are harder. */
  hp: number; speed: number
  /** Base spawns per second and extra spawns per second gained every minute. */
  spawnBase: number; spawnRamp: number; cap: number
  waves: Wave[]; patterns: Pattern[]
  miniboss: { at: number; id: BossId }
  boss: BossId
  palette: { ground: string; groundAlt: string; line: string; accent: string; sky: string }
  legends: Legend[]
}

export const CITIES: City[] = [
  {
    id: 'madrid', number: 1, name: 'MADRID', country: 'España', tagline: 'Plazas, terrazas y un atasco que no se mueve.',
    duration: 300, hp: 1, speed: 1, spawnBase: 0.8, spawnRamp: 0.42, cap: 200,
    waves: [
      { at: 0, kind: 'pesado', weight: 10 }, { at: 35, kind: 'prestame', weight: 4 }, { at: 75, kind: 'selfi', weight: 3 },
      { at: 105, kind: 'foto', weight: 3 }, { at: 170, kind: 'patinete', weight: 3 }, { at: 200, kind: 'mochila', weight: 2 },
    ],
    patterns: [
      { at: 60, type: 'ring', kind: 'pesado', count: 22, label: 'REBAJAS EN PRECIADOS' },
      { at: 110, type: 'ring', kind: 'selfi', count: 12, label: 'SELFIS EN LA PLAZA MAYOR' },
      { at: 140, type: 'excursion', kind: 'excursion', count: 7, label: 'EXCURSIÓN AL PRADO' },
      { at: 185, type: 'stampede', kind: 'patinete', count: 9, label: 'PATINETES POR LA GRAN VÍA' },
      { at: 230, type: 'ring', kind: 'pesado', count: 30, label: 'COLA DE CHURROS EN SAN GINÉS' },
      { at: 260, type: 'excursion', kind: 'excursion', count: 9, label: 'RUTA DE LEYENDAS DE MADRID' },
      { at: 280, type: 'stampede', kind: 'patinete', count: 12, label: 'ATASCO EN LA CASTELLANA' },
    ],
    miniboss: { at: 150, id: 'turista' }, boss: 'tapon',
    palette: { ground: '#4a3b33', groundAlt: '#54443a', line: '#6b574a', accent: '#ff5fa2', sky: '#1a1220' },
    legends: [
      { look: 'ratonperez', radius: 120, cooldown: 45, gift: 'coin', lines: ['¡El Ratoncito Pérez te ha dejado algo!', 'Un diente por un billete, trato hecho', 'Calle del Arenal, 8: aquí vive el ratón'] },
      { look: 'chimeneas', radius: 170, cooldown: 30, lines: ['¿Has visto a la dama del tejado?', 'Siete chimeneas… y un fantasma', '¡Uuuh! La dama de blanco ronda la casa'] },
      { look: 'estatua', radius: 130, cooldown: 40, lines: ['El oso no se come el madroño, tranqui', 'Tócale la pata al oso: da suerte'] },
      { look: 'alcala', radius: 200, cooldown: 40, lines: ['Ahí está, ahí está… la Puerta de Alcalá', 'Mírala, mírala: sigue en pie'] },
      { look: 'cibeles', radius: 170, cooldown: 50, gift: 'heal', lines: ['Cibeles te refresca', 'Aquí se celebran los títulos… y tú, la vida'] },
    ],
  },
  {
    id: 'pekin', number: 2, name: 'PEKÍN', country: 'China', tagline: 'La muralla, las bicis y un dragón de papel con muy malas pulgas.',
    duration: 360, hp: 1.45, speed: 1.1, spawnBase: 1.1, spawnRamp: 0.65, cap: 240,
    waves: [
      { at: 0, kind: 'pesado', weight: 10 }, { at: 20, kind: 'timbre', weight: 4 }, { at: 50, kind: 'selfi', weight: 3 },
      { at: 80, kind: 'prestame', weight: 3 }, { at: 120, kind: 'taichi', weight: 4 }, { at: 160, kind: 'mochila', weight: 2 },
      { at: 220, kind: 'patinete', weight: 2 },
    ],
    patterns: [
      { at: 45, type: 'ring', kind: 'pesado', count: 26, label: 'HORA PUNTA EN EL METRO' },
      { at: 100, type: 'excursion', kind: 'excursion', count: 9, label: 'EXCURSIÓN A LA CIUDAD PROHIBIDA' },
      { at: 150, type: 'ring', kind: 'taichi', count: 18, label: 'TAI CHI AL AMANECER' },
      { at: 205, type: 'stampede', kind: 'timbre', count: 12, label: 'HORA PUNTA EN BICI' },
      { at: 250, type: 'excursion', kind: 'excursion', count: 12, label: 'SUBIDA A LA GRAN MURALLA' },
      { at: 290, type: 'ring', kind: 'pesado', count: 36, label: 'AÑO NUEVO CHINO: ¡TODOS A LA CALLE!' },
      { at: 330, type: 'stampede', kind: 'patinete', count: 14, label: 'REPARTIDORES A TODA PRISA' },
    ],
    miniboss: { at: 180, id: 'banderin' }, boss: 'dragon',
    palette: { ground: '#3d3a40', groundAlt: '#45414a', line: '#5d5660', accent: '#ff4a3d', sky: '#140f14' },
    legends: [
      { look: 'leon', radius: 90, cooldown: 60, gift: 'heal', lines: ['Los leones guardianes te protegen', 'Frótale la bola al león: buena suerte'] },
      { look: 'dragones', radius: 190, cooldown: 40, lines: ['Uno de los nueve dragones es de madera… ¿cuál?', 'Nueve dragones y ni uno te ayuda'] },
      { look: 'cielo', radius: 190, cooldown: 45, gift: 'coin', lines: ['Muro del Eco: susurra y te oirán al otro lado', 'El Templo del Cielo trae buena cosecha… de billetes'] },
      { look: 'baozi', radius: 100, cooldown: 35, gift: 'heal', lines: ['¡Baozi calentito!', 'Un bollo al vapor y a seguir'] },
      { look: 'pagoda', radius: 150, cooldown: 50, lines: ['Dicen que la pagoda vigila el barrio'] },
    ],
  },
]

export const cityById = (id: CityId) => CITIES.find(c => c.id === id)!

/** Short, silly lines. Zombies here annoy, they never scare. */
export const QUIPS: Record<EnemyKind | BossId, string[]> = {
  pesado: ['Oye, una cosa…', '¿Tú no eras…?', 'Te cuento mi vida', 'Escúchame un segundo'],
  prestame: ['¿Me prestas 5 €?', 'Te lo devuelvo el lunes', 'Invítame, anda', 'Bizum y olvidamos'],
  selfi: ['¡Sonríe!', '¡Dale like!', 'Uno más, que salí mal', '¡Directo!'],
  patinete: ['¡Paso, paso!', '¡Sin frenos!', '¡Por la acera!'],
  guia: ['¡Seguidme!', '¡Por aquí, grupo!'],
  excursion: ['¿Falta mucho?', '¡Fotooo!', '¡Espera al grupo!'],
  mochila: ['Perdón, perdón', '¿Te he dado?', 'Llevo de todo'],
  foto: ['¿Me haces una foto?', 'Otra, con flash', 'Que salga la plaza'],
  timbre: ['¡Ring ring!', '¡Ding ding!', '¡Carril bici!'],
  taichi: ['Respira…', 'Fluye…', 'Y… ¡paso!'],
  turista: ['¡Me he perdido!', '¿Dónde está la plaza?', '¡Este mapa está al revés!'],
  tapon: ['¡PIIIII!', '¡Que no avanza!', '¡Muévete, hombre!'],
  banderin: ['¡Grupo, a por él!', '¡Seguid el banderín!'],
  dragon: ['¡GRRR… de papel!', '¡Petardos!', '¡Año nuevo, rival nuevo!'],
}

export const BOSS_INFO: Record<BossId, { name: string; title: string; hp: number; r: number }> = {
  turista: { name: 'EL TURISTA PERDIDO', title: 'Jefe intermedio', hp: 650, r: 30 },
  tapon: { name: 'EL TAPÓN DE LA M-30', title: 'Jefe de Madrid', hp: 2600, r: 44 },
  banderin: { name: 'LA GUÍA DEL BANDERÍN', title: 'Jefe intermedio', hp: 1500, r: 28 },
  dragon: { name: 'EL DRAGÓN DE PAPEL', title: 'Jefe de Pekín', hp: 5200, r: 34 },
}

export type Obstacle = { kind: 'rect'; x: number; y: number; w: number; h: number; look: string } | { kind: 'circle'; x: number; y: number; r: number; look: string }

export const MAP = 2400

/** Streets: two avenues each way, with asphalt (ROAD_HALF either side of the line) and pavements beyond it. */
export const ROADS = [600, 1800]
export const ROAD_HALF = 64
export const WALK = 38
/** True when a point (grown by pad) touches the asphalt of any avenue. */
export const onRoad = (x: number, y: number, pad = 0) => ROADS.some(r => Math.abs(x - r) < ROAD_HALF + pad || Math.abs(y - r) < ROAD_HALF + pad)

/** Lamps every 240 units along the outer edge of each pavement, skipping crossings and the plaza. */
function streetLamps(out: Obstacle[], look: string) {
  const off = ROAD_HALF + WALK - 10
  for (const r of ROADS) for (let t = 120; t < MAP; t += 240) for (const side of [-1, 1]) {
    for (const [x, y] of [[t, r + side * off], [r + side * off, t]]) {
      if (ROADS.some(q => Math.abs(t - q) < ROAD_HALF + WALK + 30)) continue
      if (Math.hypot(x - MAP / 2, y - MAP / 2) < 300) continue
      if (out.every(o => o.kind === 'circle' ? Math.hypot(o.x - x, o.y - y) > o.r + 40 : x < o.x - 30 || x > o.x + o.w + 30 || y < o.y - 30 || y > o.y + o.h + 30)) out.push({ kind: 'circle', x, y, r: 12, look })
    }
  }
}

/** Seeded layout per city: a clear plaza in the middle, landmarks and street furniture around it. */
export function buildMap(id: CityId, rnd: () => number): Obstacle[] {
  const c = MAP / 2, out: Obstacle[] = []
  const clear = (x: number, y: number, pad: number) => !onRoad(x, y, pad) && Math.hypot(x - c, y - c) > 260 + pad && out.every(o => o.kind === 'circle' ? Math.hypot(o.x - x, o.y - y) > o.r + pad + 40 : x < o.x - pad - 40 || x > o.x + o.w + pad + 40 || y < o.y - pad - 40 || y > o.y + o.h + pad + 40)
  if (id === 'madrid') {
    out.push({ kind: 'circle', x: c, y: c - 420, r: 70, look: 'cibeles' })
    out.push({ kind: 'rect', x: c - 110, y: c + 430, w: 220, h: 46, look: 'alcala' })
    out.push({ kind: 'rect', x: c + 380, y: c - 420, w: 140, h: 56, look: 'chimeneas' })
    out.push({ kind: 'rect', x: c - 450, y: c - 330, w: 60, h: 40, look: 'ratonperez' })
    out.push({ kind: 'circle', x: c + 460, y: c + 260, r: 46, look: 'estatua' })
    out.push({ kind: 'rect', x: c - 500, y: c + 300, w: 160, h: 70, look: 'metro' })
    for (let i = 0; i < 26; i++) { const x = 120 + rnd() * (MAP - 240), y = 120 + rnd() * (MAP - 240); if (clear(x, y, 50)) { const k = rnd(); out.push({ kind: 'rect', x: x - 45, y: y - 30, w: 90, h: 60, look: k < 0.25 ? 'churreria' : k < 0.62 ? 'terraza' : 'kiosco' }) } }
    streetLamps(out, 'farola')
    for (let i = 0; i < 40; i++) { const x = 80 + rnd() * (MAP - 160), y = 80 + rnd() * (MAP - 160); if (clear(x, y, 10)) out.push({ kind: 'circle', x, y, r: 12, look: rnd() < 0.35 ? 'farola' : 'arbol' }) }
  } else {
    // Wall segments with gaps, a red gate and lanterns.
    for (let i = 0; i < 6; i++) { const y = 200 + i * 400 + (rnd() - 0.5) * 80, x = 700 + rnd() * 300; if (Math.abs(y - c) > 300 && !onRoad(-999, y, 30) && !onRoad(-999, y + 46, 30)) out.push({ kind: 'rect', x, y, w: Math.min(380 + rnd() * 380, 1700 - x), h: 46, look: 'muralla' }) }
    out.push({ kind: 'rect', x: c - 150, y: c - 470, w: 50, h: 50, look: 'puerta' }, { kind: 'rect', x: c + 100, y: c - 470, w: 50, h: 50, look: 'puerta' })
    out.push({ kind: 'circle', x: c + 440, y: c + 330, r: 60, look: 'pagoda' })
    out.push({ kind: 'circle', x: c - 440, y: c - 380, r: 92, look: 'cielo' })
    out.push({ kind: 'rect', x: c - 115, y: c + 420, w: 230, h: 30, look: 'dragones' })
    out.push({ kind: 'circle', x: c - 190, y: c - 430, r: 16, look: 'leon' }, { kind: 'circle', x: c + 190, y: c - 430, r: 16, look: 'leon' })
    for (let i = 0; i < 22; i++) { const x = 120 + rnd() * (MAP - 240), y = 120 + rnd() * (MAP - 240); if (clear(x, y, 50)) out.push(rnd() < 0.35 ? { kind: 'rect', x: x - 45, y: y - 30, w: 90, h: 60, look: 'baozi' } : { kind: 'rect', x: x - 50, y: y - 18, w: 100, h: 36, look: 'bicis' }) }
    streetLamps(out, 'farolillo')
    for (let i = 0; i < 42; i++) { const x = 80 + rnd() * (MAP - 160), y = 80 + rnd() * (MAP - 160); if (clear(x, y, 10)) out.push({ kind: 'circle', x, y, r: 12, look: rnd() < 0.35 ? 'farolillo' : 'arbol' }) }
  }
  return out
}
