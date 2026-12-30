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
/** minor: a street stall repeated around the map; these share one gap so they don't chatter. */
export type Legend = { look: string; radius: number; cooldown: number; lines: string[]; gift?: 'coin' | 'heal'; minor?: boolean }

export type City = {
  id: CityId; number: number; name: string; country: string; tagline: string
  /** Seconds until the final boss arrives. */
  duration: number
  /** Health, speed and hit multipliers for every zombie: later cities are harder. */
  hp: number; speed: number; dmg: number
  /** Base spawns per second and extra spawns per second gained every minute. */
  spawnBase: number; spawnRamp: number; cap: number
  waves: Wave[]; patterns: Pattern[]
  miniboss: { at: number; id: BossId }
  boss: BossId
  palette: { ground: string; groundAlt: string; line: string; accent: string; sky: string }
  legends: Legend[]
  /** Neighbourhood names on the 3 x 3 grid the avenues cut the map into, row by row from the top. */
  barrios: [string, string, string][]
  /** Street names painted on the avenues: the two horizontal ones (top, bottom), then the two vertical ones (left, right). */
  streets: { h: [string, string]; v: [string, string] }
}

export const CITIES: City[] = [
  {
    id: 'madrid', number: 1, name: 'MADRID', country: 'España', tagline: 'Plazas, terrazas y un atasco que no se mueve.',
    duration: 300, hp: 1.2, speed: 1, dmg: 0.65, spawnBase: 1.5, spawnRamp: 0.7, cap: 200,
    waves: [
      { at: 0, kind: 'pesado', weight: 10 }, { at: 35, kind: 'prestame', weight: 4 }, { at: 75, kind: 'selfi', weight: 3 },
      { at: 105, kind: 'foto', weight: 3 }, { at: 170, kind: 'patinete', weight: 3 }, { at: 200, kind: 'mochila', weight: 2 },
    ],
    patterns: [
      { at: 30, type: 'ring', kind: 'prestame', count: 10, label: 'TERRACEO: ¿ME INVITAS A UNA CAÑA?' },
      { at: 60, type: 'ring', kind: 'pesado', count: 22, label: 'REBAJAS EN PRECIADOS' },
      { at: 110, type: 'ring', kind: 'selfi', count: 12, label: 'SELFIS EN LA PLAZA MAYOR' },
      { at: 140, type: 'excursion', kind: 'excursion', count: 7, label: 'EXCURSIÓN AL PRADO' },
      { at: 185, type: 'stampede', kind: 'patinete', count: 9, label: 'PATINETES POR LA GRAN VÍA' },
      { at: 210, type: 'excursion', kind: 'excursion', count: 8, label: 'SAN ISIDRO: ¡TODOS DE CHULAPOS!' },
      { at: 230, type: 'ring', kind: 'pesado', count: 30, label: 'COLA DE CHURROS EN SAN GINÉS' },
      { at: 260, type: 'excursion', kind: 'excursion', count: 9, label: 'RUTA DE LEYENDAS DE MADRID' },
      { at: 280, type: 'stampede', kind: 'patinete', count: 12, label: 'ATASCO EN LA CASTELLANA' },
    ],
    miniboss: { at: 150, id: 'turista' }, boss: 'tapon',
    palette: { ground: '#4a3b33', groundAlt: '#54443a', line: '#6b574a', accent: '#ff5fa2', sky: '#1a1220' },
    barrios: [['MALASAÑA', 'GRAN VÍA', 'SALAMANCA'], ['PALACIO Y DEBOD', 'PUERTA DEL SOL', 'EL RETIRO'], ['LAVAPIÉS', 'LA LATINA · EL RASTRO', 'ATOCHA']],
    streets: { h: ['GRAN VÍA', 'CALLE DE TOLEDO'], v: ['CALLE DE BAILÉN', 'PASEO DEL PRADO'] },
    legends: [
      { look: 'reloj', radius: 160, cooldown: 50, lines: ['Aquí se toman las uvas en Nochevieja', 'Din, don… ¡las campanadas!'] },
      { look: 'estanque', radius: 160, cooldown: 50, gift: 'heal', lines: ['Un paseo en barca por el Retiro', 'Dicen que en el estanque vive un caimán…'] },
      { look: 'cristal', radius: 150, cooldown: 50, lines: ['El Palacio de Cristal: un invernadero para presumir'] },
      { look: 'debod', radius: 160, cooldown: 50, lines: ['Un templo egipcio en Madrid: regalo de Egipto', 'El mejor atardecer de Madrid'] },
      { look: 'felipe', radius: 110, cooldown: 50, lines: ['Dentro del caballo de Felipe III aparecieron mil huesos de pajarillos', 'Plaza Mayor: el caballo tenía la boca abierta… por algo'] },
      { look: 'bocata', radius: 110, cooldown: 35, gift: 'heal', lines: ['¡Un bocata de calamares, por favor!', 'Bocadillo de calamares: el desayuno de campeones'] },
      { look: 'rastro', radius: 110, cooldown: 40, gift: 'coin', lines: ['¡En el Rastro hay de todo!', 'Regateo del bueno: ¡te llevas billetes!'] },
      { look: 'ratonperez', radius: 120, cooldown: 45, gift: 'coin', lines: ['¡El Ratoncito Pérez te ha dejado algo!', 'Un diente por un billete, trato hecho', 'Calle del Arenal, 8: aquí vive el ratón'] },
      { look: 'chimeneas', radius: 170, cooldown: 30, lines: ['¿Has visto a la dama del tejado?', 'Siete chimeneas… y un fantasma', '¡Uuuh! La dama de blanco ronda la casa'] },
      { look: 'estatua', radius: 130, cooldown: 40, lines: ['El oso no se come el madroño, tranqui', 'Tócale la pata al oso: da suerte'] },
      { look: 'alcala', radius: 200, cooldown: 40, lines: ['Ahí está, ahí está… la Puerta de Alcalá', 'Mírala, mírala: sigue en pie'] },
      { look: 'cibeles', radius: 170, cooldown: 50, gift: 'heal', lines: ['Cibeles te refresca', 'Aquí se celebran los títulos… y tú, la vida'] },
      { look: 'churreria', radius: 80, cooldown: 60, gift: 'heal', minor: true, lines: ['Chocolate con churros: medicina madrileña', '¿Churros o porras? Las dos, que invita Mike', 'San Ginés abre hasta que cierran los zombis'] },
      { look: 'terraza', radius: 80, cooldown: 60, minor: true, lines: ['Una caña y su tapa, que aquí es gratis', '¿Mesa para uno? Mike siempre pide para todos', 'Terraceo en diciembre: con estufa y bufanda'] },
      { look: 'kiosco', radius: 80, cooldown: 60, minor: true, lines: ['¿Has visto el periódico? Sales tú', 'Cromos, pipas y un mapa de Madrid'] },
    ],
  },
  {
    id: 'pekin', number: 2, name: 'PEKÍN', country: 'China', tagline: 'La muralla, las bicis y un dragón de papel con muy malas pulgas.',
    duration: 360, hp: 1.25, speed: 1.04, dmg: 0.76, spawnBase: 1.55, spawnRamp: 0.72, cap: 240,
    waves: [
      { at: 0, kind: 'pesado', weight: 10 }, { at: 20, kind: 'timbre', weight: 4 }, { at: 50, kind: 'selfi', weight: 3 },
      { at: 80, kind: 'prestame', weight: 3 }, { at: 120, kind: 'taichi', weight: 4 }, { at: 160, kind: 'mochila', weight: 2 },
      { at: 220, kind: 'patinete', weight: 2 },
    ],
    patterns: [
      { at: 45, type: 'ring', kind: 'pesado', count: 26, label: 'HORA PUNTA EN EL METRO' },
      { at: 70, type: 'ring', kind: 'selfi', count: 14, label: 'INFLUENCERS EN WANGFUJING' },
      { at: 100, type: 'excursion', kind: 'excursion', count: 9, label: 'EXCURSIÓN A LA CIUDAD PROHIBIDA' },
      { at: 150, type: 'ring', kind: 'taichi', count: 18, label: 'TAI CHI AL AMANECER' },
      { at: 205, type: 'stampede', kind: 'timbre', count: 12, label: 'HORA PUNTA EN BICI' },
      { at: 228, type: 'ring', kind: 'prestame', count: 14, label: 'MERCADO NOCTURNO: ¡REGATEA!' },
      { at: 250, type: 'excursion', kind: 'excursion', count: 12, label: 'SUBIDA A LA GRAN MURALLA' },
      { at: 290, type: 'ring', kind: 'pesado', count: 36, label: 'AÑO NUEVO CHINO: ¡TODOS A LA CALLE!' },
      { at: 330, type: 'stampede', kind: 'patinete', count: 14, label: 'REPARTIDORES A TODA PRISA' },
    ],
    miniboss: { at: 180, id: 'banderin' }, boss: 'dragon',
    palette: { ground: '#3d3a40', groundAlt: '#45414a', line: '#5d5660', accent: '#ff4a3d', sky: '#140f14' },
    barrios: [['TORRE DEL TAMBOR', 'TIANANMÉN', 'SANLITUN'], ['HOUHAI', 'QIANMEN', 'WANGFUJING'], ['HUTONGS', 'TEMPLO DEL CIELO', 'PARQUE BEIHAI']],
    streets: { h: ["CHANG'AN JIE", 'QIANMEN DAJIE'], v: ['GULOU DAJIE', 'WANGFUJING DAJIE'] },
    legends: [
      { look: 'tiananmen', radius: 200, cooldown: 50, lines: ['La Puerta de la Paz Celestial', 'Cinco arcos y un tejado dorado'] },
      { look: 'tambor', radius: 150, cooldown: 45, lines: ['¡BOM! El tambor marcaba la hora de la ciudad', 'La Torre del Tambor despertaba a Pekín'] },
      { look: 'houhai', radius: 170, cooldown: 50, gift: 'heal', lines: ['Houhai: barquitas a pedales y sauces', 'En invierno, aquí se patina sobre el lago'] },
      { look: 'mahjong', radius: 70, cooldown: 40, gift: 'coin', lines: ['¡Mahjong! El abuelo te deja la partida', '¡Pung! Has ganado la mano'] },
      { look: 'tanghulu', radius: 80, cooldown: 35, gift: 'heal', lines: ['¡Tanghulu! Fruta con caramelo crujiente'] },
      { look: 'siheyuan', radius: 90, cooldown: 60, lines: ['Un patio de hutong: cuatro casas y un árbol', 'Llama con la aldaba de bronce'] },
      { look: 'leon', radius: 90, cooldown: 60, gift: 'heal', lines: ['Los leones guardianes te protegen', 'Frótale la bola al león: buena suerte'] },
      { look: 'dragones', radius: 190, cooldown: 40, lines: ['Uno de los nueve dragones es de madera… ¿cuál?', 'Nueve dragones y ni uno te ayuda'] },
      { look: 'cielo', radius: 190, cooldown: 45, gift: 'coin', lines: ['Muro del Eco: susurra y te oirán al otro lado', 'El Templo del Cielo trae buena cosecha… de billetes'] },
      { look: 'baozi', radius: 100, cooldown: 35, gift: 'heal', lines: ['¡Baozi calentito!', 'Un bollo al vapor y a seguir'] },
      { look: 'pagoda', radius: 150, cooldown: 50, lines: ['Dicen que la pagoda vigila el barrio'] },
      { look: 'rickshaw', radius: 70, cooldown: 60, minor: true, lines: ['¡Rickshaw! Paseo por los hutongs… previo pago', 'El conductor cobra en billetes de Mike'] },
      { look: 'bicis', radius: 80, cooldown: 60, minor: true, lines: ['Nueve millones de bicis en Pekín… y ni una libre', 'Bici compartida: escanea y pedalea'] },
    ],
  },
]

export const cityById = (id: CityId) => CITIES.find(c => c.id === id)!

/** Short, silly lines. Zombies here annoy, they never scare. */
export const QUIPS: Record<EnemyKind | BossId, string[]> = {
  pesado: ['Oye, una cosa…', '¿Tú no eras…?', 'Te cuento mi vida', 'Escúchame un segundo'],
  prestame: ['¿Me prestas 5 €?', 'Te lo devuelvo el lunes', 'Invítame, anda', 'Hazme un ingreso y olvidamos'],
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

/** City flavour for the zombies' lines, mixed with QUIPS. */
export const CITY_QUIPS: Record<CityId, string[]> = {
  madrid: ['¿Me pones una caña?', 'En mis tiempos esto era campo', '¡Que me deje el Bonometro!', '¿Vas al Bernabéu o al Metropolitano?', '¡Agua, agua fresquita!', 'Esto a las tres de la mañana se pone bueno', '¿El último del metro? ¡Yo!', 'Chulapo de toda la vida', 'Un bocata y me voy, de verdad'],
  pekin: ['¡Ni hao!', '¿Pagas con el móvil?', '¡Pato laqueado para todos!', '¿Dónde está la muralla?', 'Escanea el QR, anda', '¡Feliz año del zombi!', 'Un té y te dejo en paz', '¡Gan bei! ¡Salud!'],
}

/** Mike's own lines: he pays for everything and keeps the swagger. */
export const MIKE_LINES = {
  level: ['Esto lo pago yo', 'Ponme otra, que invito', 'Mike no se cansa, se recarga', 'Gafas puestas, problema resuelto', 'Más nivel que un rascacielos', 'Subidón'],
  money: ['¡Ronda para todos!', 'Con esto pago la cena', 'Billetes calentitos', 'Hoy cobro yo', 'La cartera ya no cierra'],
  hurt: ['Esto me sale caro', '¡Que alguien me pida un taxi!', 'Ay, mi sudadera nueva', 'Sin prisa, sin prisa…'],
}

export const BOSS_INFO: Record<BossId, { name: string; title: string; hp: number; r: number }> = {
  turista: { name: 'EL TURISTA PERDIDO', title: 'Jefe intermedio', hp: 650, r: 30 },
  tapon: { name: 'EL TAPÓN DE LA M-30', title: 'Jefe de Madrid', hp: 1500, r: 62 },
  banderin: { name: 'LA GUÍA DEL BANDERÍN', title: 'Jefe intermedio', hp: 1500, r: 28 },
  dragon: { name: 'EL DRAGÓN DE PAPEL', title: 'Jefe de Pekín', hp: 5200, r: 44 },
}

export type Obstacle = { kind: 'rect'; x: number; y: number; w: number; h: number; look: string } | { kind: 'circle'; x: number; y: number; r: number; look: string }

/** Map side. The hand-placed landmarks are written for a 2400 map and spread out by MAP / 2400. */
export const MAP = 3600
const SPREAD = MAP / 2400

/** Streets: two avenues each way, with asphalt (ROAD_HALF either side of the line) and pavements beyond it. */
export const ROADS = [900, 2700]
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
      if (out.every(o => o.kind === 'circle' ? Math.hypot(o.x - x, o.y - y) > o.r + 40 : x < o.x - 30 || x > o.x + o.w + 30 || y < o.y - 30 || y > o.y + o.h + 30)) out.push({ kind: 'circle', x, y, r: Math.round(12 * (GROW[look] ?? 1)), look })
    }
  }
}

type Filler = { look: string; w?: number; h?: number; r?: number }
const RECT = (look: string, w: number, h: number): Filler => ({ look, w, h })
const ROUND = (look: string, r: number): Filler => ({ look, r })
/** What each neighbourhood puts on its streets, row by row as in City.barrios. */
const FILLERS: Record<CityId, Filler[][][]> = {
  madrid: [
    [[RECT('terraza', 90, 60), RECT('kiosco', 90, 60), RECT('churreria', 90, 60), RECT('rastro', 90, 60)], [RECT('kiosco', 90, 60), RECT('bocata', 90, 60), RECT('terraza', 90, 60)], [RECT('terraza', 90, 60), RECT('kiosco', 90, 60)]],
    [[RECT('terraza', 90, 60), ROUND('arbol', 12)], [RECT('churreria', 90, 60), RECT('bocata', 90, 60), RECT('kiosco', 90, 60)], [RECT('kiosco', 90, 60), RECT('churreria', 90, 60)]],
    [[RECT('bocata', 90, 60), RECT('terraza', 90, 60), RECT('rastro', 90, 60)], [RECT('rastro', 90, 60), RECT('rastro', 90, 60), RECT('churreria', 90, 60)], [RECT('kiosco', 90, 60), RECT('terraza', 90, 60)]],
  ],
  pekin: [
    [[RECT('siheyuan', 76, 36), ROUND('mahjong', 26), RECT('bicis', 100, 36)], [RECT('bicis', 100, 36), RECT('rickshaw', 56, 30)], [RECT('bicis', 100, 36), RECT('baozi', 90, 60), RECT('rickshaw', 56, 30)]],
    [[ROUND('mahjong', 26), RECT('siheyuan', 76, 36), RECT('tanghulu', 52, 28)], [RECT('baozi', 90, 60), RECT('bicis', 100, 36), RECT('rickshaw', 56, 30)], [RECT('baozi', 90, 60), RECT('tanghulu', 52, 28), RECT('rickshaw', 56, 30)]],
    [[RECT('siheyuan', 76, 36), ROUND('mahjong', 26), RECT('bicis', 100, 36)], [RECT('tanghulu', 52, 28), RECT('bicis', 100, 36)], [RECT('baozi', 90, 60), ROUND('mahjong', 26), RECT('bicis', 100, 36)]],
  ],
}

/** Park neighbourhoods [row, column]: lawn and sand paths instead of paving, and more trees. */
export const PARKS: Record<CityId, [number, number][]> = { madrid: [[1, 2], [1, 0]], pekin: [[1, 0], [2, 2]] }
export const inPark = (id: CityId, x: number, y: number) => { const [r, c] = barrioIndex(x, y); return PARKS[id].some(p => p[0] === r && p[1] === c) }

/** Which of the 3 x 3 neighbourhoods a point is in: [row, column]. */
export const barrioIndex = (x: number, y: number): [number, number] => [y < ROADS[0] ? 0 : y < ROADS[1] ? 1 : 2, x < ROADS[0] ? 0 : x < ROADS[1] ? 1 : 2]
export const barrioName = (city: City, x: number, y: number) => { const [r, c] = barrioIndex(x, y); return city.barrios[r][c] }

/** Seeded layout per city: a clear plaza in the middle, landmarks and street furniture around it. */
/** How much bigger each landmark is drawn and collides than its base model, so buildings dwarf Mike. */
export const GROW: Record<string, number> = { reloj: 1.5, chimeneas: 1.5, metro: 1.4, cristal: 1.5, alcala: 1.5, debod: 1.5, cibeles: 1.45, estanque: 1.35, estatua: 1.4, felipe: 1.5, ratonperez: 1.4, bocata: 1.3, rastro: 1.3, churreria: 1.3, muralla: 1.1, puerta: 1.5, pagoda: 1.5, tiananmen: 1.5, leon: 1.5, tambor: 1.55, houhai: 1.3, cielo: 1.4, dragones: 1.35, siheyuan: 1.5, mahjong: 1.3, tanghulu: 1.35, baozi: 1.3, terraza: 1.25, kiosco: 1.25, bicis: 1.2, rickshaw: 1.2, fuente: 1.35, farola: 1.35, farolillo: 1.35, arbol: 1.45 }

/** Scales the fixed landmarks around their centre, then nudges any that now touch an avenue or the map edge back into their block. */
function grow(list: Obstacle[]) {
  const edge = 20, lo = (r: number) => r - ROAD_HALF - 8, hi = (r: number) => r + ROAD_HALF + 8
  for (const o of list) {
    const k = GROW[o.look] ?? 1
    if (o.kind === 'circle') {
      o.r = Math.round(o.r * k)
      for (const r of ROADS) {
        if (Math.abs(o.x - r) < o.r + ROAD_HALF + 8) o.x = o.x < r ? lo(r) - o.r : hi(r) + o.r
        if (Math.abs(o.y - r) < o.r + ROAD_HALF + 8) o.y = o.y < r ? lo(r) - o.r : hi(r) + o.r
      }
      o.x = Math.min(MAP - edge - o.r, Math.max(edge + o.r, o.x)); o.y = Math.min(MAP - edge - o.r, Math.max(edge + o.r, o.y))
    } else if (o.kind === 'rect') {
      const cx = o.x + o.w / 2, cy = o.y + o.h / 2
      o.w = Math.round(o.w * k); o.h = Math.round(o.h * k); o.x = cx - o.w / 2; o.y = cy - o.h / 2
      for (const r of ROADS) {
        if (o.x < hi(r) && o.x + o.w > lo(r)) o.x = cx < r ? lo(r) - o.w : hi(r)
        if (o.y < hi(r) && o.y + o.h > lo(r)) o.y = cy < r ? lo(r) - o.h : hi(r)
      }
      o.x = Math.min(MAP - edge - o.w, Math.max(edge, o.x)); o.y = Math.min(MAP - edge - o.h, Math.max(edge, o.y))
    }
  }
}

/** Moves each hand-placed landmark (written for a 2400 map) to the same spot on the bigger map, keeping its size. */
function spread(list: Obstacle[]) {
  for (const o of list) {
    if (o.kind === 'circle') { o.x *= SPREAD; o.y *= SPREAD }
    else { const cx = o.x + o.w / 2, cy = o.y + o.h / 2; o.x = cx * SPREAD - o.w / 2; o.y = cy * SPREAD - o.h / 2 }
  }
}

/** Rows of houses on the north side of each east-west avenue and along the top edge, facades to the street. */
const HOUSES: Record<CityId, string[]> = { madrid: ['casa_m1', 'casa_m2', 'casa_m3'], pekin: ['casa_p1', 'casa_p2', 'casa_p3'] }
function houseRows(id: CityId, out: Obstacle[], rnd: () => number) {
  const W = 170, Hh = 50, gap = 120, kerb = ROAD_HALF + WALK + 14
  const free = (x: number, y: number) => !ROADS.some(r => x < r + kerb + 10 && x + W > r - kerb - 10) && Math.hypot(x + W / 2 - MAP / 2, y + Hh / 2 - MAP / 2) > 320
    && out.every(o => o.kind === 'circle' ? (o.x + o.r + 30 < x || o.x - o.r - 30 > x + W || o.y + o.r + 30 < y || o.y - o.r - 30 > y + Hh) : (o.x + o.w + 30 < x || o.x - 30 > x + W || o.y + o.h + 30 < y || o.y - 30 > y + Hh))
  for (const y of [30, ...ROADS.map(r => r - kerb - Hh)]) {
    for (let x = 40 + rnd() * 60; x + W < MAP - 30; x += W + gap * (0.7 + rnd() * 0.6)) {
      if (free(x, y)) out.push({ kind: 'rect', x, y, w: W, h: Hh, look: HOUSES[id][Math.floor(rnd() * 3)] })
    }
  }
}

export function buildMap(id: CityId, rnd: () => number): Obstacle[] {
  const c = 1200, out: Obstacle[] = []  // landmarks below are placed on the 2400 layout, then spread()
  const clear = (x: number, y: number, pad: number) => !onRoad(x, y, pad + 6) && Math.hypot(x - MAP / 2, y - MAP / 2) > 260 + pad && out.every(o => o.kind === 'circle' ? Math.hypot(o.x - x, o.y - y) > o.r + pad + 40 : x < o.x - pad - 40 || x > o.x + o.w + pad + 40 || y < o.y - pad - 40 || y > o.y + o.h + pad + 40)
  const fill = (count: number) => {
    for (let i = 0; i < count; i++) {
      const x = 120 + rnd() * (MAP - 240), y = 120 + rnd() * (MAP - 240), [br, bc] = barrioIndex(x, y), list = FILLERS[id][br][bc], f = list[Math.floor(rnd() * list.length)]
      if (!clear(x, y, f.r ? 10 : 50)) continue
      const k = GROW[f.look] ?? 1, w = Math.round((f.w ?? 0) * k), h = Math.round((f.h ?? 0) * k)
      out.push(f.r ? { kind: 'circle', x, y, r: Math.round(f.r * k), look: f.look } : { kind: 'rect', x: x - w / 2, y: y - h / 2, w, h, look: f.look })
    }
  }
  if (id === 'madrid') {
    // Puerta del Sol and around: the clock, Plaza Mayor, the Ratoncito Pérez, Cibeles, the bear.
    out.push({ kind: 'rect', x: c - 108, y: c - 330, w: 216, h: 44, look: 'reloj' })
    out.push({ kind: 'rect', x: c - 450, y: c - 330, w: 60, h: 40, look: 'ratonperez' })
    out.push({ kind: 'circle', x: c - 380, y: c + 150, r: 20, look: 'felipe' })
    out.push({ kind: 'rect', x: c - 330, y: c + 330, w: 90, h: 60, look: 'bocata' })
    out.push({ kind: 'circle', x: c + 330, y: c - 130, r: 70, look: 'cibeles' })
    out.push({ kind: 'rect', x: c + 380, y: c - 420, w: 140, h: 56, look: 'chimeneas' })
    out.push({ kind: 'circle', x: c + 460, y: c + 260, r: 46, look: 'estatua' })
    // Gran Vía, El Retiro and Debod.
    out.push({ kind: 'rect', x: 1100, y: 300, w: 160, h: 70, look: 'metro' })
    out.push({ kind: 'circle', x: 2110, y: 1150, r: 100, look: 'estanque' })
    out.push({ kind: 'rect', x: 1950, y: 820, w: 130, h: 76, look: 'cristal' })
    out.push({ kind: 'rect', x: 1920, y: 1560, w: 220, h: 46, look: 'alcala' })
    out.push({ kind: 'rect', x: 180, y: 1150, w: 150, h: 44, look: 'debod' })
    out.push({ kind: 'rect', x: 1060, y: 2000, w: 90, h: 60, look: 'rastro' }, { kind: 'rect', x: 1250, y: 2000, w: 90, h: 60, look: 'rastro' }, { kind: 'rect', x: 1155, y: 2160, w: 90, h: 60, look: 'churreria' })
    spread(out); grow(out); houseRows(id, out, rnd)
    fill(90)
    streetLamps(out, 'farola')
    for (let i = 0; i < 90; i++) { const x = 80 + rnd() * (MAP - 160), y = 80 + rnd() * (MAP - 160); if (clear(x, y, 24)) { const look = rnd() < 0.35 ? 'farola' : 'arbol'; out.push({ kind: 'circle', x, y, r: Math.round(12 * GROW[look]), look }) } }
  } else {
    // Stretches of the old wall on the edges of town, the red gates of Qianmen and the pagoda.
    out.push({ kind: 'rect', x: 80, y: 2180, w: 420, h: 46, look: 'muralla' }, { kind: 'rect', x: 1900, y: 180, w: 420, h: 46, look: 'muralla' }, { kind: 'rect', x: 80, y: 520 - 46 - 20, w: 300, h: 46, look: 'muralla' })
    out.push({ kind: 'rect', x: c - 150, y: c - 470, w: 50, h: 50, look: 'puerta' }, { kind: 'rect', x: c + 100, y: c - 470, w: 50, h: 50, look: 'puerta' })
    out.push({ kind: 'circle', x: c + 440, y: c + 330, r: 60, look: 'pagoda' })
    // Tiananmen with its guardian lions, the Drum Tower, Houhai, the Temple of Heaven and the Nine-Dragon Wall.
    out.push({ kind: 'rect', x: 1092, y: 300, w: 216, h: 44, look: 'tiananmen' })
    out.push({ kind: 'circle', x: 1050, y: 390, r: 16, look: 'leon' }, { kind: 'circle', x: 1350, y: 390, r: 16, look: 'leon' })
    out.push({ kind: 'rect', x: 230, y: 260, w: 100, h: 52, look: 'tambor' })
    out.push({ kind: 'circle', x: 300, y: 1150, r: 90, look: 'houhai' })
    out.push({ kind: 'circle', x: 1200, y: 2120, r: 92, look: 'cielo' })
    out.push({ kind: 'rect', x: 1950, y: 2050, w: 230, h: 30, look: 'dragones' })
    out.push({ kind: 'rect', x: 120, y: 1900, w: 76, h: 36, look: 'siheyuan' }, { kind: 'rect', x: 330, y: 1900, w: 76, h: 36, look: 'siheyuan' }, { kind: 'circle', x: 270, y: 2040, r: 26, look: 'mahjong' })
    out.push({ kind: 'rect', x: 1980, y: 1250, w: 52, h: 28, look: 'tanghulu' }, { kind: 'rect', x: 2150, y: 1250, w: 90, h: 60, look: 'baozi' })
    spread(out); grow(out); houseRows(id, out, rnd)
    fill(95)
    streetLamps(out, 'farolillo')
    for (let i = 0; i < 95; i++) { const x = 80 + rnd() * (MAP - 160), y = 80 + rnd() * (MAP - 160); if (clear(x, y, 24)) { const look = rnd() < 0.35 ? 'farolillo' : 'arbol'; out.push({ kind: 'circle', x, y, r: Math.round(12 * GROW[look]), look }) } }
  }
  // Parks get a proper grove.
  for (let i = 0, n = 0; i < 400 && n < 40; i++) { const x = 80 + rnd() * (MAP - 160), y = 80 + rnd() * (MAP - 160); if (inPark(id, x, y) && clear(x, y, 24)) { out.push({ kind: 'circle', x, y, r: Math.round(12 * GROW.arbol), look: 'arbol' }); n++ } }
  return out
}
