import { barrioName, inPark, MAP, PARKS, ROADS, ROAD_HALF, WALK, type Obstacle } from './cities.ts'
import { BURST_WARN, DROP_HOLD, orbiters, seeded, TAICHI_DASH, TAICHI_WARN, type Enemy, type Game, type GameEvent, type Shot } from './engine.ts'
import type { Stage3D } from './stage3d.ts'
import { PROPS, PROPS_PX_PER_UNIT, PROPS_URL } from './props3d.ts'
import { carXY, makeStreet, stepStreet, type Car, type Pigeon, type Street } from './street.ts'
import { bossesReady, bossSprite, castReady, castSprite, loadCast, reshirt, type BossSpriteName, type CastName } from './sprites3d.ts'
import { billSprite, coinSprite, groundTile, guardSprite, mikeSprite, printerSprite, waterSprite, WALK_FRAMES, withScale, zombiSprite, type Sprite } from './sprites.ts'

/**
 * MIKE&MONEY · Canvas 2D renderer, cartoon by night.
 * Characters are baked sprites (see sprites.ts); the city is lit by a half-resolution light map:
 * a night layer with holes cut out by street lights, Mike's glow and the money, plus additive glows.
 * Only what the camera sees is drawn and every effect list is capped, so it holds 60 fps on a mid phone.
 */
type Fx = { kind: 'text' | 'ring' | 'flash' | 'cash'; x: number; y: number; t: number; life: number; text?: string; color: string; r: number; big?: boolean; mike?: boolean; story?: boolean }
type Particle = { kind: 'smoke' | 'spark' | 'coin' | 'confetti' | 'bill'; x: number; y: number; vx: number; vy: number; t: number; life: number; size: number; color: string; rot: number; spin: number }
type Light = { x: number; y: number; r: number; color: string; glow: number }
type Decal = { x: number; y: number; kind: string; rot: number; s: number }

// Warm golden hour, not a dull night: a light violet veil keeps the lamps glowing without washing colours out.
const NIGHT = 'rgba(70,28,56,0)' // no flat veil: it greyed every colour (MM33)
const TAXI_COLORS = ['#f4f1ea', '#f4f1ea', '#3a7bd5', '#e8443a', '#ffd23f']
const PEKIN_COLORS = ['#e8443a', '#ffd23f', '#2fb37a', '#f4f1ea']
const PIGEON_TONES = ['#8b8f9c', '#a3a6b0', '#6e7280']
const SHIRTS = [0, 190, 12, 44, 345, 218] // MM35: no greens (money) and no purples (Mike)
const MAX_PARTICLES = 240, MAX_LIGHTS = 40
/** Type system (MM34): Lilita One for titles and numbers, Nunito ExtraBold for words; one ink colour for outlines. */
const INK = '#0b0910'
/** Ground foreshortening (MM42): the floor is seen by the same 3/4 camera as the Blender sprites, so it is squashed vertically. */
const FORE = 0.56
const DISPLAY = (px: number) => `400 ${px}px "MM Display", Impact, "Arial Black", sans-serif`
const BODY = (px: number) => `800 ${px}px "MM Body", system-ui, sans-serif`
const CONFETTI = ['#ffd23f', '#ff5fa2', '#6bd5ff', '#9be564', '#ffffff']

/**
 * With a `stage` (MM50) the world is drawn by the 3D diorama and this file only keeps the beats (shake, slow motion,
 * banners) and the texts on top. Without it, it is the whole 2D game: the ARCADE RETRO look and the fallback without WebGL.
 */
export function createRenderer(canvas: HTMLCanvasElement, reduced: boolean, onHonk?: () => void, stage?: Stage3D) {
  // Four stacked canvases so the browser compositor, not the main thread, blends the big full-screen layers:
  // floor (baked, moved with a CSS transform) · characters · night light map (half resolution) · speech and HUD effects.
  const layer = (z: number) => { const c = document.createElement('canvas'); c.setAttribute('aria-hidden', 'true'); c.style.cssText = `position:absolute;left:0;top:0;pointer-events:none;z-index:${z}`; return c }
  const groundCanvas = document.createElement('canvas'), lightCanvas = layer(2), bloomCanvas = layer(2), uiCanvas = layer(3)
  bloomCanvas.style.width = '100%'; bloomCanvas.style.height = '100%'; bloomCanvas.style.mixBlendMode = 'screen'
  lightCanvas.style.width = '100%'; lightCanvas.style.height = '100%'
  canvas.style.zIndex = '1'
  if (stage) canvas.after(uiCanvas); else canvas.after(lightCanvas, bloomCanvas, uiCanvas)
  const bx = bloomCanvas.getContext('2d')!
  const ui = uiCanvas.getContext('2d')!, main = stage ? ui : canvas.getContext('2d')!
  let ctx = main
  const lx = lightCanvas.getContext('2d')!, gx = groundCanvas.getContext('2d')!
  // The floor is only redrawn when the camera nears the edge of what is baked.
  let gx0 = 0, gy0 = 0, gw = 0, gh = 0, groundDirty = true
  const GROUND_PAD = 220
  const sectors = new Uint16Array(8)
  let skyKey = '', skyGrad: CanvasGradient | null = null
  let cssW = 1, cssH = 1, dpr = 1, zoom = 1, shake = 0, combo = 0, comboT = 0, comboPop = 0, g0x = 0, g0y = 0, lastDust = 0, street: Street | null = null
  let vignette: CanvasGradient | null = null, hurtGlow: CanvasGradient | null = null
  const fx: Fx[] = [], parts: Particle[] = [], lights: Light[] = []
  let barrioNow = '', barrioToast: { text: string; t: number } | null = null
  let banner: { text: string; t: number; kicker: string; color: string } | null = null, uiUsed = true
  // Zombis drawn last frame, so the ones that vanish can tumble away instead of popping out.
  type Seen = { b: { canvas: HTMLCanvasElement; ax: number; ay: number }; x: number; y: number }
  const alive = new Map<number, Seen>(), corpses: (Seen & { t: number; spin: number; dx: number })[] = []
  // Adaptive quality: if a phone cannot keep up, drop to 1× pixels and fewer effects, once.
  let lowQuality = false, sharp = true, frameEma = 1 / 60, lastNow = 0, sampled = 0 // sampled: seconds of play measured at this quality

  // Sprite caches.
  const face = new Image(); face.decoding = 'async'; if (!stage) face.src = '/arcade/tekno-ko/mesm-cara.webp'
  face.onload = () => { blits.clear() }
  // The 3D toon cast replaces the drawn figures as soon as its atlas arrives.
  if (!stage) loadCast(() => queueMicrotask(() => blits.clear()))
  /** Characters are drawn 20 % larger than their first size (owner's choice, MM30); collisions do not change. */
  const CHAR = 1.2
  const D3 = 0.9 // the 3D renders stand a little taller than the drawn sprites
  const zombis = new Map<string, Sprite>()
  const zombi = (kind: Enemy['kind'], variant: number, frame: number) => {
    const k = kind === 'boss' ? 'pesado' : kind, key = `${k}|${variant % 3}|${frame}`
    const key3 = castReady() ? `${key}|3` : key
    let s = zombis.get(key3); if (!s) { s = castSprite(k, frame, D3) ?? zombiSprite(k, variant % 3, frame); zombis.set(key3, s) }
    return s
  }
  // Characters are baked at the exact screen density with their shadow, then copied 1:1: the cheapest draw there is.
  type Blit = { canvas: HTMLCanvasElement; ax: number; ay: number }
  const blits = new Map<string, Blit>()
  let camX = 0, camY = 0, shX = 0, shY = 0, leadX = 0, leadY = 0, maxShot = 0, aimA = Math.PI / 2, aimAt = -1e9, mdir = 2, hurtAt = -1e9, hurtA = 0, winAt = -1e9
  const near: { x: number; y: number; color: string }[] = []
  function blitFor(key: string, k: number, flip: boolean, shadowR: number, build: () => Sprite): Blit {
    const full = `${key}|${flip ? 1 : 0}`
    let b = blits.get(full)
    if (b) return b
    const dz = dpr * zoom, px = dz * k, raw = withScale(px, build), s = raw.finished ? raw : premium(raw, Math.max(1.5, dz * 1.6), px)
    const rx = shadowR * dz * 1.15, ry = shadowR * dz * 0.5, pad = Math.ceil(Math.max(0, rx - s.canvas.width / 2) + 2)
    const canvas = document.createElement('canvas'); canvas.width = s.canvas.width + pad * 2; canvas.height = Math.ceil(Math.max(s.canvas.height, s.ay * px + ry) + 2)
    const c = canvas.getContext('2d')!, ax = pad + s.ax * px, ay = s.ay * px
    if (shadowR > 0) { c.globalAlpha = 0.5; c.drawImage(soft('#000000', 0.7), ax - rx, ay - ry, rx * 2, ry * 2); c.globalAlpha = 1 }
    c.save(); c.translate(ax, 0); if (flip) c.scale(-1, 1); c.drawImage(s.canvas, -s.ax * px, 0); c.restore()
    b = { canvas, ax, ay }; blits.set(full, b)
    return b
  }
  function worldTransform() { const k = dpr * zoom; ctx.setTransform(k, 0, 0, k, dpr * (-camX * zoom + shX), dpr * (-camY * zoom + shY)) }
  /**
   * Premium finish for a baked character: a thick dark sticker outline, a warm rim light on the top-left
   * edges and a cool shade on the bottom-right ones, so every figure reads as a lit, rounded toy.
   */
  function premium(src: Sprite, outline: number, px: number): Sprite {
    const o = Math.ceil(outline), w = src.canvas.width + o * 2, h = src.canvas.height + o * 2
    const tint = (color: string) => { const t = document.createElement('canvas'); t.width = w; t.height = h; const x = t.getContext('2d')!; x.drawImage(src.canvas, o, o); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, w, h); return t }
    const out = document.createElement('canvas'); out.width = w; out.height = h
    const c = out.getContext('2d')!
    // Outline: the silhouette stamped in a ring around the sprite.
    const ink = tint('#120c18')
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; c.drawImage(ink, Math.cos(a) * o, Math.sin(a) * o) }
    c.drawImage(src.canvas, o, o)
    // Edge bands: the sprite minus itself nudged, lit or shaded.
    const d = Math.max(1, Math.round(outline * 0.9))
    const band = (color: string, dx: number, dy: number, alpha: number, mode: GlobalCompositeOperation) => {
      const t = tint(color), x = t.getContext('2d')!
      x.globalCompositeOperation = 'destination-out'; x.drawImage(src.canvas, o + dx, o + dy)
      c.globalAlpha = alpha; c.globalCompositeOperation = mode; c.drawImage(t, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'
    }
    band('#fff1c8', d, d, 0.55, 'source-atop')
    band('#2a1a4a', -d, -d, 0.35, 'source-atop')
    return { canvas: out, w: w / px, h: h / px, ax: src.ax + o / px, ay: src.ay + o / px }
  }
  /** Nearby street light: an elongated shadow thrown away from it and a wash of its colour on the figure. */
  const tintCache = new WeakMap<HTMLCanvasElement, Map<string, HTMLCanvasElement>>()
  function lit(x: number, y: number, size: number) {
    if (lowQuality) return
    let best: { x: number; y: number; color: string } | null = null, bd = 210 * 210
    for (const l of near) { const d = (l.x - x) ** 2 + (l.y - y) ** 2; if (d < bd) { bd = d; best = l } }
    if (!best) return
    const k = 1 - Math.sqrt(bd) / 210, a = Math.atan2(y - best.y, x - best.x)
    ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.globalAlpha = 0.45 * k
    ctx.drawImage(soft('#000000', 0.6), -size * 0.3, -size * 0.32, size * (1.2 + k * 1.6), size * 0.64)
    ctx.restore()
    return { color: best.color, k }
  }
  function tinted(b: Blit, color: string) {
    let m = tintCache.get(b.canvas); if (!m) { m = new Map(); tintCache.set(b.canvas, m) }
    let t = m.get(color)
    if (!t) { t = document.createElement('canvas'); t.width = b.canvas.width; t.height = b.canvas.height; const x = t.getContext('2d')!; x.drawImage(b.canvas, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, t.width, t.height); m.set(color, t) }
    return t
  }
  function blitLit(b: Blit, x: number, y: number, size: number) {
    const l = lit(x, y, size)
    blit(b, x, y)
    if (l) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.32 * l.k; blit({ canvas: tinted(b, l.color), ax: b.ax, ay: b.ay }, x, y); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over' }
  }
  function flashBlit(b: Blit, x: number, y: number) {
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.55; blit({ canvas: tinted(b, '#ffffff'), ax: b.ax, ay: b.ay }, x, y); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'
  }
  // The dragon's head turns freely, so it is drawn through the world transform from a cached bake.
  const dragonCache = new Map<string, Sprite>()
  function dragonSprite(frame: number, k: number): Sprite | null {
    const dz = dpr * zoom, key = `${frame}|${k.toFixed(3)}|${dz.toFixed(3)}`
    let s = dragonCache.get(key)
    if (!s) {
      const baked = withScale(dz * k, () => bossSprite('dragon', frame, 1, { x: 94, y: 51 }))
      if (!baked) return null
      s = { ...baked, w: baked.w * k, h: baked.h * k, ax: baked.ax * k, ay: baked.ay * k }
      if (dragonCache.size > 24) dragonCache.clear()
      dragonCache.set(key, s)
    }
    return s
  }
  /** Draws a little vector picture once, at screen resolution, and reuses it until the zoom changes. */
  const bakedArt = new Map<string, Blit>()
  function baked(key: string, w: number, h: number, ax: number, ay: number, paint: () => void): Blit {
    const k = dpr * zoom, full = `${key}|${k.toFixed(3)}`
    let b = bakedArt.get(full)
    if (!b) {
      if (bakedArt.size > 400) bakedArt.clear()
      const c = document.createElement('canvas'); c.width = Math.ceil(w * k); c.height = Math.ceil(h * k)
      const saved = ctx; ctx = c.getContext('2d')!; ctx.setTransform(k, 0, 0, k, ax * k, ay * k); paint(); ctx = saved
      b = { canvas: c, ax: ax * k, ay: ay * k }; bakedArt.set(full, b)
    }
    return b
  }
  /** A blit squashed around its anchor (feet), for the hit pop. */
  function blitSquash(b: Blit, x: number, y: number, sx: number, sy: number) {
    ctx.setTransform(sx, 0, 0, sy, Math.round(((x - camX) * zoom + shX) * dpr), Math.round(((y - camY) * zoom + shY) * dpr))
    ctx.drawImage(b.canvas, -b.ax, -b.ay)
    worldTransform()
  }
  function blit(b: Blit, x: number, y: number) {
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.drawImage(b.canvas, Math.round(((x - camX) * zoom + shX) * dpr - b.ax), Math.round(((y - camY) * zoom + shY) * dpr - b.ay))
    worldTransform()
  }
  const bill = billSprite(), goldBill = billSprite(true), coin = coinSprite(), water = waterSprite(), printer = printerSprite()

  // Per-city ground pattern and decals, made once when the city changes.
  // Floor tiles rendered in Blender (scripts/mike-money-3d/build_ground.py): a strip of 320 px squares, 160 units each.
  const GROUND_TILES = ['adoquin', 'acera', 'asfalto', 'losa', 'ladrillo', 'cesped', 'albero'] as const
  type GroundTile = typeof GROUND_TILES[number]
  const groundImg = new Image(); groundImg.decoding = 'async'
  let tiles: Partial<Record<GroundTile, CanvasPattern>> = {}, tilesCity = ''
  // MM43 (expert phase 3): each city owns its open floor. Madrid is warm granite cobbles, Beijing cool grey hutong slab
  // (its red lacquer stays on the pavements and the plaza). Targets are the on-screen colours, so they are divided by
  // the plum multiply that ground() lays on top (0.62 + 0.38 x its colour).
  const FLOOR: Record<string, { tile: GroundTile; rgb: [number, number, number] }> = {
    madrid: { tile: 'adoquin', rgb: [0xb9, 0xa8, 0x8e] },
    pekin: { tile: 'losa', rgb: [0x6e, 0x6a, 0x70] },
  }
  function makeTiles(city = tilesCity) {
    tiles = {}; tilesCity = city
    const floor = FLOOR[city], plum = city === 'madrid' ? [120, 104, 140] : [110, 100, 130], a = city === 'madrid' ? 0.38 : 0.42
    if (!groundImg.complete || !groundImg.naturalWidth) return
    const size = groundImg.naturalHeight
    GROUND_TILES.forEach((name, i) => {
      const c = document.createElement('canvas'); c.width = c.height = size
      const tx = c.getContext('2d')!
      tx.drawImage(groundImg, i * size, 0, size, size, 0, 0, size, size)
      // Golden-hour sun on the paving: warm soft light, and the asphalt lifted out of pure black.
      tx.globalCompositeOperation = 'soft-light'; tx.fillStyle = 'rgba(255,170,96,0.55)'; tx.fillRect(0, 0, size, size)
      // Beijing paving leans warm red and gold instead of grey.
      if ((name === 'losa' && floor?.tile !== 'losa') || name === 'ladrillo') { tx.fillStyle = 'rgba(210,70,48,0.45)'; tx.fillRect(0, 0, size, size) }
      tx.globalCompositeOperation = 'screen'; tx.fillStyle = name === 'asfalto' ? 'rgba(52,42,46,1)' : 'rgba(40,26,20,1)'; tx.fillRect(0, 0, size, size)
      // Paving is a backdrop, not the star: halve its contrast towards its own mean and take some colour out.
      if (name !== 'asfalto' && name !== 'cesped') {
        const px = tx.getImageData(0, 0, size, size), d = px.data
        let r = 0, gg = 0, b = 0
        for (let k = 0; k < d.length; k += 4) { r += d[k]; gg += d[k + 1]; b += d[k + 2] }
        const n = d.length / 4; r /= n; gg /= n; b /= n
        // MM38: brick, slabs and cobbles (the big open floors) are calmer still; pavements keep a little more texture.
        const FC = name === 'ladrillo' || name === 'losa' || name === 'adoquin' ? 0.28 : 0.4
        for (let k = 0; k < d.length; k += 4) {
          let R = r + (d[k] - r) * FC, G = gg + (d[k + 1] - gg) * FC, B = b + (d[k + 2] - b) * FC
          const l = 0.3 * R + 0.59 * G + 0.11 * B
          const sat = name === 'losa' || name === 'ladrillo' ? 0.95 : 0.72
          d[k] = l + (R - l) * sat; d[k + 1] = l + (G - l) * sat; d[k + 2] = l + (B - l) * sat
        }
        if (floor?.tile === name) {
          // Move the tile's average onto the city's colour and keep its own texture around it.
          let mr = 0, mg = 0, mb = 0
          for (let k = 0; k < d.length; k += 4) { mr += d[k]; mg += d[k + 1]; mb += d[k + 2] }
          mr /= n; mg /= n; mb /= n
          const t = floor.rgb.map((v, i) => v / (1 - a + a * plum[i] / 255)), dr = t[0] - mr, dg = t[1] - mg, db = t[2] - mb
          for (let k = 0; k < d.length; k += 4) { d[k] += dr; d[k + 1] += dg; d[k + 2] += db }
        }
        tx.putImageData(px, 0, 0)
      }
      tx.globalCompositeOperation = 'source-over'
      const pat = ctx.createPattern(c, 'repeat'); { const k = (name === 'asfalto' ? 160 : name === 'acera' ? 120 : name === 'losa' ? 84 : name === 'cesped' ? 150 : name === 'albero' ? 130 : 104) / size; pat?.setTransform(new DOMMatrix().scaleSelf(k, k * FORE)) }; if (pat) tiles[name] = pat
    })
  }
  /** Big soft stains and sun patches, repeating every ~1400 units, so the paving never reads as one tile. */
  const macro = (() => {
    const S = 512, c = document.createElement('canvas'); c.width = c.height = S
    const x = c.getContext('2d')!, rnd = seeded(7)
    for (let i = 0; i < 22; i++) {
      const bx = rnd() * S, by = rnd() * S, r = 40 + rnd() * 110, dark = i % 3 !== 0
      for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
        const gr = x.createRadialGradient(bx + ox, by + oy, 0, bx + ox, by + oy, r)
        gr.addColorStop(0, dark ? 'rgba(40,22,30,0.22)' : 'rgba(255,236,200,0.12)'); gr.addColorStop(1, 'rgba(0,0,0,0)')
        x.fillStyle = gr; x.fillRect(bx + ox - r, by + oy - r, r * 2, r * 2)
      }
    }
    const pat = ctx.createPattern(c, 'repeat'); pat?.setTransform(new DOMMatrix().scaleSelf(2.7, 2.7 * FORE)); return pat
  })()
  // The display face is drawn into cached canvases too, so refresh them once it arrives.
  // Lilita One for titles and numbers, Nunito ExtraBold for everything else (MM34).
  // Registered here too, so the canvas has them even before the stylesheet asks for them.
  Promise.all([['MM Display', '/fonts/lilita-one-latin-400.woff2', '400'], ['MM Body', '/fonts/nunito-latin-800-normal.woff2', '800']].map(([family, url, weight]) => {
    if (typeof FontFace === 'undefined' || !document.fonts) return Promise.resolve()
    const face = new FontFace(family, `url(${url})`, { weight }); document.fonts.add(face); return face.load()
  })).then(() => { groundDirty = true; blits.clear() }).catch(() => {})
  groundImg.onload = () => { makeTiles(); groundDirty = true }
  if (!stage) groundImg.src = '/arcade/mike-money/ground-3d-v3.webp'
  let cityKey = '', groundPattern: CanvasPattern | null = null, decals: Decal[] = [], lamps: { x: number; y: number; color: string }[] = []
  function setupCity(g: Game) {
    cityKey = g.city.id; groundDirty = true; obstacleCache.clear(); barrioNow = ''; combo = 0; comboT = 0
    if (stage) return
    street = makeStreet(g.city.id, seeded(g.city.id === 'madrid' ? 77 : 88))
    const rnd = seeded(g.city.id === 'madrid' ? 1983 : 2008)
    groundPattern = ctx.createPattern(groundTile(g.city.id, rnd), 'repeat')
    groundPattern?.setTransform(new DOMMatrix().scaleSelf(0.62, 0.62 * FORE))
    if (!tiles.adoquin || tilesCity !== g.city.id) makeTiles(g.city.id)
    lamps = g.obstacles.filter(o => o.kind === 'circle' && (o.look === 'farola' || o.look === 'farolillo')).map(o => ({ x: o.x, y: o.y, color: o.look === 'farola' ? '#ffcf7a' : '#ff6a4a' }))
    const kinds = g.city.id === 'madrid' ? ['alcantarilla', 'charco', 'hojas', 'hojas', 'charco'] : ['charco', 'loto', 'hojas', 'charco', 'charco']
    decals = []
    for (let i = 0; i < Math.round(150 * (MAP / 2400) ** 2); i++) {
      const x = 60 + rnd() * (MAP - 120), y = 60 + rnd() * (MAP - 120)
      if (Math.hypot(x - MAP / 2, y - MAP / 2) < 250) continue
      if (inPark(g.city.id, x, y)) { if (rnd() < 0.5) decals.push({ x, y, kind: 'hojas', rot: rnd() * Math.PI, s: 0.8 + rnd() * 0.5 }); continue }
      const kind = kinds[Math.floor(rnd() * kinds.length)]; decals.push({ x, y, kind, rot: kind === 'paso' ? (rnd() < 0.5 ? 0 : Math.PI / 2) : rnd() * Math.PI, s: kind === 'paso' ? 1 : 0.7 + rnd() * 0.6 })
    }
  }

  function resize(w: number, h: number) {
    cssW = Math.max(1, w); cssH = Math.max(1, h); dpr = lowQuality ? 1 : Math.min(sharp ? 2 : 1.5, window.devicePixelRatio || 1)
    zoom = Math.sqrt((cssW * cssH) / 340000)
    if (stage) {
      uiCanvas.width = Math.round(cssW * dpr); uiCanvas.height = Math.round(cssH * dpr); uiCanvas.style.width = `${cssW}px`; uiCanvas.style.height = `${cssH}px`; uiUsed = true; setHurtGlow()
      return stage.resize(cssW, cssH, hudBottom(performance.now()))
    }
    canvas.width = Math.round(cssW * dpr); canvas.height = Math.round(cssH * dpr)
    canvas.style.width = `${cssW}px`; canvas.style.height = `${cssH}px`
    uiCanvas.width = canvas.width; uiCanvas.height = canvas.height; uiCanvas.style.width = `${cssW}px`; uiCanvas.style.height = `${cssH}px`
    lightCanvas.width = Math.max(1, Math.round(cssW / 3)); lightCanvas.height = Math.max(1, Math.round(cssH / 3))
    bloomCanvas.width = lightCanvas.width; bloomCanvas.height = lightCanvas.height
    groundDirty = true; blits.clear()
    const r = Math.hypot(cssW, cssH) / 2
    vignette = lx.createRadialGradient(cssW / 6, cssH / 6, r * 0.15, cssW / 6, cssH / 6, r / 3)
    vignette.addColorStop(0, 'rgba(5,3,12,0)'); vignette.addColorStop(1, 'rgba(30,8,24,0.38)')
    setHurtGlow()
    return { w: cssW / zoom, h: cssH / zoom }
  }
  function setHurtGlow() {
    const r = Math.hypot(cssW, cssH) / 2
    hurtGlow = ui.createRadialGradient(cssW / 2, cssH / 2, r * 0.5, cssW / 2, cssH / 2, r)
    hurtGlow.addColorStop(0, 'rgba(255,40,60,0)'); hurtGlow.addColorStop(1, 'rgba(255,40,60,0.55)')
  }

  /* ───── effects ───── */
  function particle(kind: Particle['kind'], x: number, y: number, speed: number, life: number, size: number, color: string, angle = Math.random() * Math.PI * 2) {
    if (stage || parts.length >= (lowQuality ? MAX_PARTICLES / 2 : MAX_PARTICLES)) return
    const v = speed * (0.5 + Math.random() * 0.7)
    parts.push({ kind, x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v, t: 0, life: life * (0.7 + Math.random() * 0.6), size, color, rot: Math.random() * 6, spin: (Math.random() - 0.5) * 12 })
  }

  /** A heavy blow stops the street for a blink, once every 0.4 s at most so a crowd never turns into stutter. */
  const weigh = (seconds: number) => { const t = performance.now(); if (reduced || t - weighedAt < 400) return; weighedAt = t; freeze = Math.max(freeze, seconds) }
  function consume(events: GameEvent[]) {
    stage?.consume(events)
    for (const e of events) {
      if (e.type === 'quip' || e.type === 'level' || e.type === 'win' || e.type === 'lose' || e.type === 'drop') {
        // Mike's own line hangs over his head, follows him and takes the place of small talk, never of a legend.
        if (e.type === 'quip' && e.mike) {
          if (fx.some(f => f.story)) continue
          for (const f of fx.filter(f => f.kind === 'text' && !f.big)) fx.splice(fx.indexOf(f), 1)
          fx.push({ kind: 'text', x: g0x, y: g0y, t: 0, life: 2, text: e.text, color: e.color ?? '#d9b8ff', r: 0, big: false, mike: true }); continue
        }
        // At most two speech bubbles at once, never stacked on top of each other (MM34).
        // MM41: one speech bubble at a time, never within about one Mike-height of him.
        if (e.type === 'quip' && (fx.some(f => f.kind === 'text' && !f.big) || Math.hypot(e.x - g0x, e.y - g0y) < 110)) continue
        if (e.type === 'drop') { for (const f of fx.filter(f => f.kind === 'text')) fx.splice(fx.indexOf(f), 1); fx.push({ kind: 'text', x: g0x, y: g0y - (cssH * 0.25) / zoom, t: 0, life: 1.3, text: e.text, color: '#ffd23f', r: 0, big: true, mike: true }) }
        else if (e.type === 'level') { fx.push({ kind: 'text', x: g0x, y: g0y - (cssH * 0.22) / zoom, t: 0, life: 0.9, text: e.text, color: '#ffd23f', r: 0, big: true }) }
        else fx.push({ kind: 'text', x: e.x, y: e.type === 'lose' || e.type === 'win' ? e.y - (cssH * 0.24) / zoom : e.y, t: 0, life: e.type === 'quip' ? 2.5 : 2.2, text: e.text, color: e.color ?? '#ffd23f', r: 0, big: e.type !== 'quip' })
      }
      if (e.type === 'kill') {
        const big = (e.r ?? 12) > 30
        if (e.kind === 'mochila') weigh(0.05)
        combo = comboT > 0 ? combo + 1 : 1; comboT = 2.5; comboPop = 0;
        for (let i = 0; i < (big ? 14 : 4); i++) particle('smoke', e.x, e.y, 40, 0.6, (e.r ?? 12) * 0.5, 'rgba(190,220,170,0.7)')
        // Poof: a quick white ring and a couple of bills jumping out.
        if (!reduced && fx.filter(f => f.kind === 'ring').length < 6) fx.push({ kind: 'ring', x: e.x, y: e.y, t: 0, life: 0.28, color: '#ffffff', r: (e.r ?? 12) * 1.8 })
        if (!reduced) for (let i = 0; i < 2; i++) particle('bill', e.x, e.y - 6, 160, 0.7, 5, '#5ef2a0', -Math.PI / 2 + (Math.random() - 0.5) * 1.8)
        if (!reduced) for (let i = 0; i < (big ? 30 : 7); i++) particle('confetti', e.x, e.y, big ? 260 : 150, 0.9, 3, CONFETTI[i % CONFETTI.length])
      }
      if (e.type === 'hit' && !reduced) for (let i = 0; i < 2; i++) particle('spark', e.x, e.y, 220, 0.22, 2, '#fff3b0')
      if (e.type === 'pickup') {
        particle('coin', e.x, e.y - 6, 30, 0.45, 5, '#ffd23f', -Math.PI / 2)
        // Bills picked up close together add up into one floating "+N" over Mike.
        const last = fx.find(f => f.kind === 'cash' && f.t < 0.35)
        if (last) { last.r += e.r ?? 1; last.t = 0; last.text = `+${last.r} €` }
        else if (fx.filter(f => f.kind === 'cash').length < 3) fx.push({ kind: 'cash', x: g0x, y: g0y - 52, t: 0, life: 0.9, text: `+${e.r ?? 1} €`, color: '#5ef2a0', r: e.r ?? 1 })
      }
      if (e.type === 'chest' && !reduced) {
        fx.push({ kind: 'ring', x: e.x, y: e.y, t: 0, life: 0.8, color: '#ffd23f', r: 160 })
        for (let i = 0; i < 30; i++) particle('coin', e.x, e.y - 10, 280, 0.9, 5, '#ffd23f', -Math.PI / 2 + (Math.random() - 0.5) * 2.6)
        for (let i = 0; i < 24; i++) particle('confetti', e.x, e.y - 10, 300, 1.1, 3.5, CONFETTI[i % CONFETTI.length], -Math.PI / 2 + (Math.random() - 0.5) * 2.4)
      }
      if (e.type === 'boom' && (e.r ?? 0) >= 60 && !reduced) {
        for (let i = 0; i < 8; i++) particle('coin', e.x, e.y, 260, 0.6, 5, '#ffd23f')
        for (let i = 0; i < 6; i++) particle('smoke', e.x, e.y, 120, 0.7, 14, 'rgba(255,230,170,0.6)')
      }
      if (e.type === 'boom') {
        if ((e.n ?? 0) >= 5) weigh(0.05)
        fx.push({ kind: 'ring', x: e.x, y: e.y, t: 0, life: 0.4, color: e.color ?? '#ffd23f', r: e.r ?? 60 })
        if (!reduced) for (let i = 0; i < 10; i++) particle('spark', e.x, e.y, 320, 0.3, 2.5, e.color ?? '#ffd23f')
      }
      if (e.type === 'hurt') { hurtAt = performance.now(); hurtA = Math.atan2(g0y - e.y, g0x - e.x); if (!reduced) { jolt(0.18, 9) } }
      if (e.type === 'win') winAt = performance.now()
      if (e.type === 'drop') {
        // A held breath while he gathers himself; the flash and the shake come when he opens up.
        fx.push({ kind: 'flash', x: 0, y: 0, t: reduced ? 0 : -DROP_HOLD, life: 0.25, color: 'rgba(255,210,63,.45)', r: 0 })
        if (!reduced) {
          freeze = DROP_HOLD; opens = DROP_HOLD
          if (!stage) fx.push({ kind: 'ring', x: e.x, y: e.y, t: 0, life: 0.45, color: '#ffd23f', r: 480 })
          for (let i = 0; i < 40; i++) particle('confetti', e.x, e.y, 420, 1.2, 3.5, CONFETTI[i % CONFETTI.length])
          // Money rain: bills tumble down across the whole screen.
          const vw = cssW / zoom, vh = cssH / zoom
          for (let i = 0; i < 46; i++) { const p0 = parts.length; particle('bill', e.x - vw / 2 + Math.random() * vw, e.y - vh / 2 - Math.random() * vh * 0.6, 0, 1.6, 1, '#5ef2a0'); const p = parts[p0]; if (p) { p.vx = (Math.random() - 0.5) * 60; p.vy = 380 + Math.random() * 260; p.life = 1.4 + Math.random() * 0.6 } }
        }
      }
      if (e.type === 'boss') {
        banner = { text: e.text ?? 'JEFE', t: 0, kicker: 'JEFE', color: '#E8413C' }
        // Entrance: for ~2 s the camera swings to the boss behind black bars while the game runs at a third of its speed.
        if (!reduced) { jolt(0.35, 9); cine = 2.2; slow = 1.6; slowK = 0.35 }
      }
      if (e.type === 'rage') {
        banner = { text: '¡SE HA CABREADO!', t: 0, kicker: 'FASE 2', color: '#E8413C' }
        fx.push({ kind: 'flash', x: 0, y: 0, t: 0, life: 0.18, color: 'rgba(232,65,60,.45)', r: 0 })
        if (!reduced) { jolt(0.3, 10); for (let i = 0; i < 16; i++) particle('spark', e.x, e.y, 300, 0.5, 3, '#ff6a4a') }
      }
      if (e.type === 'bossdown') {
        // The fall: 0.3x for 600 ms, an 8 px shake, a white pop and a fountain of 60 bills.
        fx.push({ kind: 'flash', x: 0, y: 0, t: 0, life: 0.15, color: 'rgba(255,240,200,.32)', r: 0 })
        if (!reduced) {
          weigh(0.12); slow = 0.6; slowK = 0.3; jolt(0.5, 16)
          for (let i = 0; i < 60; i++) { const p0 = parts.length; particle('bill', e.x, e.y - (e.r ?? 40) * 0.5, 0, 1.6, 1, '#5ef2a0'); const p = parts[p0]; if (p) { const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.6, v = 260 + Math.random() * 420; p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v; p.life = 1.2 + Math.random() * 0.8 } }
          for (let i = 0; i < 24; i++) particle('confetti', e.x, e.y, 420, 1.2, 3.5, CONFETTI[i % CONFETTI.length])
        }
      }
      if (e.type === 'situation' && !banner) banner = { text: e.text ?? '', t: 0, kicker: 'SITUACIÓN', color: e.color ?? '#ffd23f' }
      if (e.type === 'legend') {
        // A legend outranks small talk: it takes the place of the oldest bubble if two are up.
        for (const f of fx.filter(f => f.kind === 'text' && !f.big)) fx.splice(fx.indexOf(f), 1)
        fx.push({ kind: 'text', x: e.x, y: e.y, t: 0, life: 3, text: e.text ?? '', color: e.color ?? '#bfe6ff', r: 0, big: false, story: true })
        if (!reduced) for (let i = 0; i < 14; i++) particle('spark', e.x, e.y + 40, 120, 0.6, 2, '#bfe6ff')
      }
    }
  }

  /* ───── frame ───── */
  function draw(g: Game, dt: number, now: number) {
    if (cityKey !== g.city.id) setupCity(g)
    // A gap over 250 ms is a pause, a level-up card or a hidden tab, not a slow frame: it must not
    // push a fast phone into the low mode (MM36; before, every level-up could trip it).
    if (!stage && lastNow && dt > 0 && now - lastNow < 250) {
      // A ~50-frame average where one hitch (garbage collection, an image decode, a notification) counts as two
      // frames at most: a short burst no longer drops quality for the rest of the run, steady slowness still does.
      frameEma = frameEma * 0.98 + Math.min(0.034, (now - lastNow) / 1000) * 0.02; sampled += (now - lastNow) / 1000
      // Quality ladder (MM36): start sharp (up to 2x pixels); below ~52 fps drop to 1.5x, below 48 fps to the low mode.
      if (sampled > 3 && sharp && frameEma > 1 / 52) { sharp = false; sampled = 0; frameEma = 1 / 60; canvas.dataset.quality = 'mid'; resize(cssW, cssH) }
      else if (sampled > 3 && !sharp && !lowQuality && frameEma > 1 / 48) { lowQuality = true; canvas.dataset.quality = 'low'; bloomCanvas.style.display = 'none'; resize(cssW, cssH) }
    }
    lastNow = now
    const m = g.mike, anim = reduced ? 0 : now
    ctx = main
    shake = Math.max(0, shake - dt)
    // It starts hard and dies away.
    const amp = shake ? shakeAmp * 1.35 * (shake / shakeFor) ** 1.5 : 0, sx = (Math.random() - 0.5) * amp, sy = (Math.random() - 0.5) * amp
    if (stage) {
      if (cine > 0) cine = Math.max(0, cine - dt)
      g0x = m.x; g0y = m.y
      stage.draw(g, dt, now, { shakeX: sx, shakeY: sy, cine, top: hudBottom(now), flow: g.phase === 'playing' ? flow : 1 })
      overlay(g, dt, now, anim, 0, 0, 0, 0, stage.inView)
      return
    }
    // The camera leans a little towards where Mike walks.
    if (!reduced && g.phase === 'playing') { const kk = Math.min(1, dt * 2.5); leadX += (g.input.x * 42 - leadX) * kk; leadY += (g.input.y * 42 - leadY) * kk }
    const vw = cssW / zoom, vh = cssH / zoom
    let cx = m.x - vw / 2 + leadX, cy = m.y - vh / 2 + leadY - (hudBottom(now) * 0.45) / zoom
    if (cine > 0) {
      cine = Math.max(0, cine - dt)
      // Swing to the newest boss, hold, swing back: 0.5 s in, 1.1 s hold, 0.6 s out.
      const t = 2.2 - cine, w = t < 0.5 ? t / 0.5 : t < 1.6 ? 1 : Math.max(0, (2.2 - t) / 0.6), k = w * w * (3 - 2 * w) * 0.8
      let b: Enemy | undefined
      for (const e of g.enemies) if (e.kind === 'boss' && e.state !== 'segment' && e.hp > 0 && (!b || e.id > b.id)) b = e
      if (b) { cx += (b.x - (cx + vw / 2)) * k; cy += (b.y - (cy + vh / 2)) * k }
    }
    camX = cx; camY = cy; shX = sx; shY = sy
    ctx.setTransform(dpr * zoom, 0, 0, dpr * zoom, dpr * (-cx * zoom + sx), dpr * (-cy * zoom + sy))
    const inView = (x: number, y: number, r: number) => x + r > cx && x - r < cx + vw && y + r > cy && y - r < cy + vh
    lights.length = 0
    near.length = 0
    for (const l of lamps) if (inView(l.x, l.y, 240)) near.push(l)
    const light = (x: number, y: number, r: number, color: string, glow = 0.35) => { if (lights.length < MAX_LIGHTS && inView(x, y, r)) lights.push({ x, y, r, color, glow }) }
    for (const s of g.shots) if (s.id > maxShot) { maxShot = s.id; if (s.from === 'mike' && s.kind === 'billete') { aimA = Math.atan2(s.vy, s.vx); aimAt = now } if (s.from === 'mike' && !reduced && (s.kind === 'billete' || s.kind === 'moneda')) { particle('spark', s.x, s.y, 160, 0.16, 2, '#ffe27a', Math.atan2(s.vy, s.vx) + (Math.random() - 0.5)); light(s.x, s.y, 40, '#ffe27a', 0.3) } }

    if (groundDirty || cx < gx0 || cy < gy0 || cx + vw > gx0 + gw || cy + vh > gy0 + gh) bakeGround(g, cx, cy, vw, vh)
    {
      // Copy the visible part of the baked floor pixel for pixel.
      const ox = Math.round(((cx - gx0) * zoom - sx) * dpr), oy = Math.round(((cy - gy0) * zoom - sy) * dpr)
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(groundCanvas, ox, oy, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height); ctx.restore()
    }

    // Lit windows along the top edge spill light onto the street.
    if (cy < 120) for (let bxw = Math.floor(cx / 200) * 200; bxw < cx + vw; bxw += 200) if (bxw >= 0 && bxw < MAP) light(bxw + 100, -30, 170, '#ffcf7a', 0.22)
    // Danger zones on the floor.
    for (const w of g.warnings) if (inView(w.x, w.y, w.r)) {
      // MM43: one warning language for every boss attack: a #FF3B30 outline, filled at 35 % from the centre as it charges.
      const k = Math.min(1, w.t / w.total)
      ctx.fillStyle = 'rgba(255,59,48,.12)'; ellipse(w.x, w.y, w.r, w.r * FORE); ctx.fill()
      ctx.fillStyle = 'rgba(255,59,48,.35)'; ellipse(w.x, w.y, w.r * k, w.r * k * FORE); ctx.fill()
      ctx.strokeStyle = '#FF3B30'; ctx.lineWidth = 3; ellipse(w.x, w.y, w.r, w.r * FORE); ctx.stroke()
      light(w.x, w.y, w.r * 1.3, '#ff4a3d', 0.25)
    }

    for (const e of g.enemies) if (inView(e.x, e.y, 200)) {
      // Bursts and steps that are about to happen, in the same red.
      if (e.wind) {
        const k = 1 - e.wind / BURST_WARN, r = e.r + 14 + 70 * (1 - k)
        ctx.fillStyle = `rgba(255,59,48,${(0.1 + 0.2 * k).toFixed(2)})`; ellipse(e.x, e.y, e.r + 84, (e.r + 84) * FORE); ctx.fill()
        ctx.strokeStyle = '#FF3B30'; ctx.lineWidth = 3; ellipse(e.x, e.y, r, r * FORE); ctx.stroke()
        if (e.boss === 'banderin') { ctx.lineWidth = 7; ctx.globalAlpha = 0.6; for (let i = -2; i <= 2; i++) { const a = Math.atan2((e.aimY ?? 0) - e.y, (e.aimX ?? 0) - e.x) + i * 0.2, to = e.r + 60 + 170 * k; ctx.beginPath(); ctx.moveTo(e.x + Math.cos(a) * e.r, e.y + Math.sin(a) * e.r); ctx.lineTo(e.x + Math.cos(a) * to, e.y + Math.sin(a) * to); ctx.stroke() } ctx.globalAlpha = 1 }
      } else if (e.kind === 'taichi' && e.state === 'aim') {
        const a = Math.atan2((e.aimY ?? 0) - e.y, (e.aimX ?? 0) - e.x), k = clamp(1 - e.timer / TAICHI_WARN, 0, 1), run = e.speed * 7 * TAICHI_DASH + e.r
        ctx.strokeStyle = '#FF3B30'; ctx.lineWidth = (e.r + 4) * 2
        for (const [len, alpha] of [[run, 0.18], [run * k, 0.35]]) { ctx.globalAlpha = alpha; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + Math.cos(a) * len, e.y + Math.sin(a) * len); ctx.stroke() }
        ctx.globalAlpha = 1
      }
    }

    // Pickups bob and shine.
    for (const p of g.pickups) if (inView(p.x, p.y, 14)) {
      if (p.kind === 'caja') light(p.x, p.y - 10, 90, '#ffd23f', 0.5)
      const bob = Math.sin(anim / 220 + p.id) * 2.5
      ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(p.x, p.y + 6, 8, 3, 0, 0, Math.PI * 2); ctx.fill()
      if (p.kind === 'caja') { if (!item3d('caja', p.x, p.y + 8 + bob * 1.4, 34)) safeBox(p.x, p.y - 4 + bob * 1.4, anim); else glint(p.x + 10, p.y - 24 + bob * 1.4, anim / 700) }
      else if (p.kind === 'agua') { if (!item3d('agua', p.x, p.y + 4 + bob, 13)) sprite(water, p.x, p.y + 4 + bob, 1); light(p.x, p.y, 40, '#6bd5ff', 0.3) }
      else {
        // A mint ring that breathes: bright green means money and nothing else (MM34).
        const pulse = 0.5 + 0.5 * Math.sin(anim / 260 + p.id)
        ctx.strokeStyle = p.value > 3 ? 'rgba(255,226,120,.85)' : 'rgba(94,242,160,.9)'; ctx.lineWidth = 1.8
        ctx.globalAlpha = 0.35 + 0.45 * pulse; ctx.beginPath(); ctx.ellipse(p.x, p.y + 5, 10 + pulse * 3, 4 + pulse, 0, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1
        const tilt = Math.sin(anim / 400 + p.id) * 0.25
        if (!item3d(p.value > 3 ? 'billete_oro' : 'billete', p.x, p.y + 2 + bob, 30, tilt)) sprite(p.value > 3 ? goldBill : bill, p.x, p.y - 2 + bob, 1, false, tilt); glint(p.x + 7, p.y - 7 + bob, anim / 1000 + p.id * 0.37); if (p.value > 3 || p.id % 2 === 0) light(p.x, p.y, 36, p.value > 3 ? '#ffd23f' : '#5ef2a0', p.value > 3 ? 0.22 : 0.26) }
    }

    // Everything that stands up is drawn back to front.
    type D = { y: number; draw: () => void }
    const ds: D[] = []
    mikeHidden = false
    for (const o of g.obstacles) {
      const ox = o.kind === 'circle' ? o.x : o.x + o.w / 2, oy = o.kind === 'circle' ? o.y : o.y + o.h / 2, r = o.kind === 'circle' ? o.r + 90 : Math.max(o.w, o.h) + 60
      if (inView(ox, oy, r)) {
        obstacleLight(o, light)
        // X-ray (MM39): a tree, stall or building in front of Mike goes see-through, so he is never lost behind it.
        const tall = TALL[o.look] ?? 0, hides = o.kind === 'circle' ? Math.abs(m.x - o.x) < o.r + 18 && m.y < o.y && m.y > o.y - o.r - 130 - tall : m.x > o.x - 12 && m.x < o.x + o.w + 12 && m.y < o.y + 6 && m.y > o.y - 90 - tall
        if (hides) mikeHidden = true
        ds.push({ y: o.kind === 'circle' ? o.y : o.y + o.h, draw: hides ? () => { see = 0.45; bakedObstacle(o, g, anim); see = 1; ctx.globalAlpha = 1 } : () => bakedObstacle(o, g, anim) })
      }
    }
    // Street life: pigeons scatter, traffic brakes and honks at Mike.
    if (street) {
      const honks = stepStreet(street, g.phase === 'playing' || g.phase === 'levelup' ? dt : 0, m.x, m.y)
      if (honks.some(h => inView(h.x, h.y, 40))) onHonk?.()
      let shown = 0
      for (const c of street.cars) { const { x, y } = carXY(c); if (inView(x, y, 90) && (!lowQuality || shown++ < 5)) { ds.push({ y: y + 26, draw: () => car(c, g.city.id === 'madrid', anim) }); const hx = x + (c.axis === 'h' ? c.dir * 80 : 0), hy = y + (c.axis === 'v' ? c.dir * 80 : 0); if (!lowQuality) light(hx, hy, 110, '#fff1c0', 0.3) } }
      for (const p of street.pigeons) if (inView(p.x, p.y - p.z, 20)) ds.push({ y: p.fly ? p.y + 400 : p.y, draw: () => pigeon(p, anim) })
    }
    for (const t of g.turrets) if (inView(t.x, t.y, 30)) ds.push({ y: t.y, draw: () => { shadow(t.x, t.y + 4, 18); if (!item3d('impresora', t.x, t.y + 8, 42)) sprite(printer, t.x, t.y + 8, 1.1); light(t.x, t.y, 60, '#7ee08f', 0.25) } })
    {
      const ids = new Set(g.enemies.map(e => e.id))
      for (const [id, v] of alive) if (!ids.has(id) && corpses.length < 40 && !reduced) corpses.push({ ...v, t: 0, spin: v.x < g.mike.x ? -1 : 1, dx: (v.x < g.mike.x ? -1 : 1) * (50 + (id % 5) * 14) })
      alive.clear()
      const w0 = 1 / (dpr * zoom)
      for (let i = corpses.length - 1; i >= 0; i--) {
        const c = corpses[i]; c.t += dt
        // Knocked out cartoon-style: launched away from Mike in a spinning arc, with stars around the head.
        const k = c.t / 0.8
        if (k >= 1) { corpses.splice(i, 1); continue }
        const sc = w0 * (1 - k * 0.5), hop = Math.sin(k * Math.PI) * 46, x = c.x + c.dx * k, y = c.y - c.b.ay * w0 * 0.5 - hop
        shadow(x, c.y, 10 * (1 - k * 0.6))
        ctx.save(); ctx.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1; ctx.translate(x, y); ctx.rotate(c.spin * k * 6.3)
        ctx.drawImage(c.b.canvas, -c.b.ax * sc, -c.b.ay * sc * 0.5, c.b.canvas.width * sc, c.b.canvas.height * sc); ctx.restore()
        if (k < 0.75) {
          ctx.globalAlpha = 1 - k / 0.75; ctx.fillStyle = '#ffe27a'; ctx.strokeStyle = '#1a1220'; ctx.lineWidth = 1.5
          for (let j = 0; j < 3; j++) { const a = c.t * 11 + j * 2.09; star(x + Math.cos(a) * 13, y - 16 + Math.sin(a) * 4, 4.5) }
          ctx.globalAlpha = 1
        }
      }
    }
    for (const e of g.enemies) {
      if (!inView(e.x, e.y, e.r + 60)) continue
      // The dragon flies: its body and head are drawn over the rooftops, head last.
      ds.push({ y: e.boss === 'dragon' ? (e.state === 'segment' ? 1e9 - (e.segment ?? 0) : 2e9) : e.y, draw: () => enemy(e, g, anim, light) })
    }
    for (const o of orbiters(g)) {
      if (o.kind === 'guarda') ds.push({ y: o.y, draw: () => { const f = reduced ? 0 : Math.floor(now / 75) % WALK_FRAMES; blit(blitFor(`g|${f}|${castReady() ? 3 : 2}`, 0.6 * CHAR, o.x < m.x, 15, () => castSprite('guarda', f, D3) ?? guardSprite(f)), o.x, o.y + 14) } })
    }
    // Mike sorts a little lower than his feet (MM40), so the crowd pressing on him does not swallow him.
    ds.push({ y: m.y + 30, draw: () => mike(g, anim, now, light) })
    ds.sort((a, b) => a.y - b.y)
    for (const d of ds) d.draw()
    // X-ray (MM41): when something stands in front of Mike, his violet silhouette shows through it.
    if (mikeHidden && mikeBlit) { ctx.globalAlpha = 0.4; blit({ canvas: tinted(mikeBlit, '#b07cff'), ax: mikeBlit.ax, ay: mikeBlit.ay }, m.x, m.y + 14); ctx.globalAlpha = 1 }

    // The gold chain orbits over everything.
    for (const o of orbiters(g)) if (o.kind === 'cadena') {
      ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(anim / 120)
      ctx.strokeStyle = '#7a5a10'; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(0, 0, 10, 7, 0, 0, Math.PI * 2); ctx.stroke()
      ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3.5; ctx.stroke()
      ctx.strokeStyle = '#7a5a10'; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(9, 0, 6, 9, 0, 0, Math.PI * 2); ctx.stroke()
      ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 3; ctx.stroke()
      ctx.restore(); light(o.x, o.y, 46, '#ffd23f', 0.35)
    }

    for (const s of g.shots) if (inView(s.x, s.y, 30)) shot(s, anim, light)

    // Particles.
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.t += dt
      if (p.t >= p.life) { parts.splice(i, 1); continue }
      const drag = p.kind === 'smoke' ? 0.9 : p.kind === 'bill' ? 1 : 0.94
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= drag; p.vy *= drag; p.rot += p.spin * dt
      if (p.kind === 'coin') p.vy -= 60 * dt
      if (!inView(p.x, p.y, 20)) continue
      const k = p.t / p.life
      if (p.kind === 'smoke') { ctx.globalAlpha = 0.7 * (1 - k); ctx.fillStyle = p.color; circle(p.x, p.y - k * 14, p.size * (0.6 + k)); ctx.fill() }
      else if (p.kind === 'spark') { ctx.globalAlpha = 1 - k; ctx.strokeStyle = p.color; ctx.lineWidth = p.size; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035); ctx.stroke() }
      else if (p.kind === 'coin') { ctx.globalAlpha = 1 - k; sprite(coin, p.x, p.y, 0.8 + k * 0.4) }
      else if (p.kind === 'bill') { ctx.globalAlpha = Math.min(1, (1 - k) * 3); ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(Math.cos(p.rot * 1.7), 1); ctx.drawImage(bill.canvas, -12, -7, 24, 14); ctx.restore() }
      else { ctx.globalAlpha = Math.min(1, (1 - k) * 2); ctx.fillStyle = p.color; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillRect(-p.size, -p.size * 0.5, p.size * 2, p.size); ctx.restore() }
    }
    ctx.globalAlpha = 1

    for (const f of fx) if (f.kind === 'ring') {
      const k = f.t / f.life
      ctx.globalAlpha = 1 - k; ctx.strokeStyle = f.color; ctx.lineWidth = 6 * (1 - k) + 1; circle(f.x, f.y, f.r * (0.4 + k * 0.7)); ctx.stroke(); ctx.globalAlpha = 1
      light(f.x, f.y, f.r * 1.4, f.color, 0.4 * (1 - k))
    }

    lightMap(g, cx, cy, vw, vh, dt, anim)
    overlay(g, dt, now, anim, cx, cy, sx, sy, (x, y) => inView(x, y, 0))
  }

  /** Texts, arrows and banners, on their own layer above the world. In 3D the stage says where each point lands. */
  /** The same text, moved to where the 3D camera sees its place in the city. */
  function onStage(f: Fx): Fx { const p = stage!.project(f.x, f.kind === 'cash' ? f.y + 52 : f.big ? f.y : f.y + 34, f.kind === 'cash' ? 104 : f.big ? 0 : f.mike ? 116 : 98); return { ...f, x: p.x / zoom, y: p.y / zoom } }
  function overlay(g: Game, dt: number, now: number, anim: number, cx: number, cy: number, sx: number, sy: number, inView: (x: number, y: number) => boolean) {
    const m = g.mike
    // Speech bubbles and big text sit above the night so they always read.
    // The top layer is only touched when something is on it.
    { const b = barrioName(g.city, m.x, m.y); if (b !== barrioNow) { barrioToast = { text: b, t: 0 }; barrioNow = b } }
    const bossOff = g.enemies.some(b => b.kind === 'boss' && b.state !== 'segment' && !inView(b.x, b.y))
    // Packs of zombis just outside the screen: counted in 8 directions for a small edge arrow.
    sectors.fill(0)
    if (g.phase === 'playing') for (const e of g.enemies) {
      if (e.kind === 'boss' || inView(e.x, e.y)) continue
      const dx = e.x - m.x, dy = e.y - m.y
      if (dx * dx + dy * dy > 900 * 900) continue
      sectors[(Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8]++
    }
    const packOff = sectors.some(n => n >= 4)
    const needUi = packOff || Boolean(stage?.labels.length) || fx.some(f => f.kind !== 'ring') || (combo >= 5 && comboT > 0) || !!banner || !!barrioToast || bossOff || cine > 0 || (m.hp / m.maxHp < 0.3 && g.phase === 'playing')
    ctx = ui
    if (uiUsed || needUi) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, uiCanvas.width, uiCanvas.height) }
    uiUsed = needUi
    // Rings are drawn in the world pass; with nothing else on the top layer they just age here.
    if (!needUi) { for (let i = fx.length - 1; i >= 0; i--) { fx[i].t += dt; if (fx[i].t >= fx[i].life) fx.splice(i, 1) } ctx = main; return }
    ctx.setTransform(dpr * zoom, 0, 0, dpr * zoom, dpr * (-cx * zoom + sx), dpr * (-cy * zoom + sy))
    viewL = cx - sx / zoom; viewR = cx + (cssW - sx) / zoom; viewT = cy - sy / zoom + (hudBottom(now) + (banner || barrioToast ? 64 : 8)) / zoom
    for (const f of fx) { f.t += dt; if (f.mike) { f.x = m.x; f.y = f.big ? m.y - (cssH * 0.25) / zoom : stage ? m.y - 34 : m.y - 96 } const p = stage && (f.kind === 'text' || f.kind === 'cash') ? onStage(f) : f; if (f.kind === 'text') bubble(p, f.t / f.life); else if (f.kind === 'cash') cash(p, f.t / f.life) }
    if (stage) for (const l of stage.labels) { const p = stage.project(l.x, l.y, l.h); if (p.x > -30 && p.x < cssW + 30 && p.y > 0 && p.y < cssH) floatText(l.text, p.x / zoom, p.y / zoom, l.size, l.color) }

    // Screen space.
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    if (hurtGlow && m.hp / m.maxHp < 0.3 && g.phase === 'playing') { ctx.globalAlpha = reduced ? 0.6 : 0.45 + Math.sin(now / 180) * 0.35; ctx.fillStyle = hurtGlow; ctx.fillRect(0, 0, cssW, cssH); ctx.globalAlpha = 1 }
    for (const b of g.enemies) {
      if (b.kind !== 'boss' || b.state === 'segment' || inView(b.x, b.y)) continue
      const a = Math.atan2(b.y - m.y, b.x - m.x), ex = clamp(cssW / 2 + Math.cos(a) * cssW, 28, cssW - 28), ey = clamp(cssH / 2 + Math.sin(a) * cssH, hudBottom(now) + 20, cssH - 120)
      ctx.save(); ctx.translate(ex, ey); ctx.rotate(a); ctx.scale(1 + Math.sin(anim / 140) * 0.12, 1 + Math.sin(anim / 140) * 0.12)
      ctx.fillStyle = '#ff4a3d'; ctx.strokeStyle = '#0b0910'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-10, -13); ctx.lineTo(-4, 0); ctx.lineTo(-10, 13); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore()
    }
    if (packOff && !reduced) for (let i = 0; i < 8; i++) {
      const n = sectors[i]; if (n < 4) continue
      const a = i * Math.PI / 4, c = Math.cos(a), s2 = Math.sin(a)
      const t = Math.min(Math.abs(c) > 0.01 ? (cssW / 2 - 22) / Math.abs(c) : Infinity, Math.abs(s2) > 0.01 ? (cssH / 2 - 70) / Math.abs(s2) : Infinity)
      const ex = cssW / 2 + c * t, ey = clamp(cssH / 2 + s2 * t, hudBottom(now) + 24, cssH - 110), size = Math.min(1.5, 0.8 + n / 20)
      ctx.save(); ctx.translate(ex, ey); ctx.rotate(a); ctx.scale(size, size); ctx.globalAlpha = 0.55 + 0.25 * Math.sin(anim / 200 + i)
      ctx.fillStyle = '#a9c46c'; ctx.strokeStyle = '#0b0910'; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'
      ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-6, -9); ctx.lineTo(-2, 0); ctx.lineTo(-6, 9); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore()
    }
    if (cine > 0) cineBars()
    if (banner) bossBanner(dt)
    if (barrioToast && !banner) districtToast(dt)
    comboMeter(dt)
    for (const f of fx) if (f.kind === 'flash' && f.t >= 0) { ctx.globalAlpha = Math.max(0, 0.6 * (1 - f.t / f.life)); ctx.fillStyle = f.color; ctx.fillRect(0, 0, cssW, cssH); ctx.globalAlpha = 1 }
    for (let i = fx.length - 1; i >= 0; i--) if (fx[i].t >= fx[i].life) fx.splice(i, 1)
    ctx = main
  }

  function destroy() { lightCanvas.remove(); bloomCanvas.remove(); uiCanvas.remove(); stage?.dispose() }

  /** A star burst with a sound word, popping in with an overshoot and fading out. */


  /** The safe: steel box, gold trim and a dial, with a soft gold halo so it is spotted from afar. */
  function safeBox(x: number, y: number, anim: number) {
    blit(baked('safe', 60, 60, 30, 40, () => {
      ctx.globalAlpha = 0.35; ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(0, -10, 26, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1
      ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(0, 12, 16, 5, 0, 0, Math.PI * 2); ctx.fill()
      ctx.strokeStyle = '#1a1220'; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'
      ctx.fillStyle = '#5d6b7a'; ctx.beginPath(); ctx.roundRect(-15, -26, 30, 36, 5); ctx.fill(); ctx.stroke()
      ctx.fillStyle = '#7d8c9c'; ctx.fillRect(-12, -23, 24, 4)
      ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2; ctx.strokeRect(-11, -18, 22, 24)
      ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#1a1220'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, -6, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(4, -9); ctx.stroke()
      ctx.fillStyle = '#1a1220'; ctx.fillRect(9, -12, 3, 9)
    }), x, y)
    glint(x + 10, y - 24, anim / 700)
  }
  /** The one floating-text style: Lilita, ink outline at about a fifth of the size, centred. */
  function floatText(text: string, x: number, y: number, px: number, fill: string) {
    ctx.font = DISPLAY(px); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'
    ctx.lineWidth = Math.max(3, px * 0.22); ctx.strokeStyle = INK; ctx.strokeText(text, x, y); ctx.fillStyle = fill; ctx.fillText(text, x, y)
  }
  /** A brief four-point twinkle every couple of seconds, so money on the floor catches the eye. */
  function glint(x: number, y: number, t: number) {
    const k = (t % 2.2) / 0.35
    if (reduced || lowQuality || k > 1) return
    const r = Math.sin(k * Math.PI) * 6
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r * 0.22, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r * 0.22, y); ctx.closePath(); ctx.fill()
    ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x, y + r * 0.22); ctx.lineTo(x + r, y); ctx.lineTo(x, y - r * 0.22); ctx.closePath(); ctx.fill()
  }
  function cash(f: Fx, k: number) {
    const pop = reduced ? 1 : 1 + Math.max(0, 0.4 - f.t * 3)
    ctx.save(); ctx.globalAlpha = k > 0.6 ? (1 - k) / 0.4 : 1; ctx.translate(f.x, f.y - k * 26); ctx.scale(pop, pop)
    floatText(f.text!, 0, 0, 18, f.r >= 10 ? '#ffd23f' : f.color)
    ctx.restore()
  }
  /** Top-down cartoon car: body, windscreen, roof, headlights. Madrid's white taxis carry the red stripe. */
  function car(c: Car, madrid: boolean, anim: number) {
    const { x, y } = carXY(c), bounce = reduced || c.v < 5 ? 0 : Math.sin(anim / 60 + c.pos) * 0.6
    // 3D toon cars from the props atlas: side view (mirrored when driving left), front or back on the vertical avenues.
    const look = madrid ? `m${c.look < 2 ? 0 : c.look}` : `p${c.look}`, orient = c.axis === 'h' ? 'side' : c.dir > 0 ? 'front' : 'back'
    const p = PROPS[`car_${look}_${orient}`]
    if (p && propsImg.complete && propsImg.naturalWidth) {
      const k = 1 / PROPS_PX_PER_UNIT
      ctx.globalAlpha = 0.3; ctx.drawImage(soft('#000000', 0.7), x - (c.axis === 'h' ? 80 : 36), y - (c.axis === 'h' ? 14 : 70), c.axis === 'h' ? 160 : 72, c.axis === 'h' ? 48 : 150); ctx.globalAlpha = 1
      ctx.save(); ctx.translate(x, y + bounce); if (c.axis === 'h' && c.dir < 0) ctx.scale(-1, 1)
      ctx.drawImage(propsEnv, p.x, p.y, p.w, p.h, -p.ax * k, -p.ay * k, p.w * k, p.h * k); ctx.restore()
      return
    }
    blit(baked(`car|${madrid ? 1 : 0}|${c.look}|${c.axis}|${c.dir}`, 180, 180, 88, 88, () => { ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); if (c.axis === 'v') ctx.roundRect(-30 + 6, -76 + 8, 60, 152, 18); else ctx.roundRect(-76 + 6, -30 + 8, 152, 60, 18); ctx.fill(); carArt(madrid, c.look, c.axis, c.dir) }), x, y + bounce)
  }
  /** Top-down cartoon car: body, windscreen, roof, headlights. Madrid's white taxis carry the red stripe. */
  function carArt(madrid: boolean, look: number, axis: 'h' | 'v', dir: number) {
    const body = madrid ? TAXI_COLORS[look] : PEKIN_COLORS[look], taxi = look < 2
    if (axis === 'v') ctx.rotate(Math.PI / 2); if (dir < 0) ctx.scale(-1, 1); ctx.scale(3.1, 2.45)
    ctx.strokeStyle = '#1a1220'; ctx.lineWidth = 1.1; ctx.lineJoin = 'round'
    ctx.fillStyle = body; ctx.beginPath(); ctx.roundRect(-24, -12, 48, 24, 8); ctx.fill(); ctx.stroke()
    if (madrid && taxi) { ctx.fillStyle = '#d8312a'; ctx.beginPath(); ctx.moveTo(-6, -12); ctx.lineTo(2, -12); ctx.lineTo(-6, 12); ctx.lineTo(-14, 12); ctx.closePath(); ctx.fill() }
    if (!madrid && taxi) { ctx.fillStyle = '#ffd23f'; ctx.fillRect(-24, -2, 48, 4) }
    ctx.fillStyle = '#2b3550'; ctx.beginPath(); ctx.roundRect(4, -10, 9, 20, 3); ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(6, -8, 2, 7)
    ctx.fillStyle = shade(body); ctx.beginPath(); ctx.roundRect(-12, -9, 16, 18, 4); ctx.fill(); ctx.stroke()
    if (taxi) { ctx.fillStyle = madrid ? '#7ee08f' : '#ff5a3a'; ctx.beginPath(); ctx.roundRect(-7, -3, 6, 6, 2); ctx.fill() }
    ctx.fillStyle = '#fff1c0'; ctx.fillRect(21, -10, 3, 5); ctx.fillRect(21, 5, 3, 5)
    ctx.fillStyle = '#ff4a3d'; ctx.fillRect(-24, -10, 2, 5); ctx.fillRect(-24, 5, 2, 5)
  }
  function shade(hex: string) {
    const n = parseInt(hex.slice(1), 16), f = 0.82
    return `rgb(${Math.round((n >> 16) * f)},${Math.round(((n >> 8) & 255) * f)},${Math.round((n & 255) * f)})`
  }
  /** A plump pigeon: bobs and pecks on the ground, flaps away when scared. */
  function pigeon(p: Pigeon, anim: number) {
    if (p.z < 60) { ctx.globalAlpha = 0.35 * (1 - p.z / 60); ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(p.x, p.y + 2, 6, 2.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1 }
    const f = p.fly ? (reduced ? 2 : Math.floor((Math.sin(anim / 45 + p.ph) * 0.5 + 0.5) * 3.99)) : (reduced ? 0 : Math.round(Math.max(0, Math.sin(anim / 180 + p.ph * 3)) ** 6 * 2))
    blit(baked(`pg|${p.tone}|${p.fly ? 1 : 0}|${f}|${p.face}`, 34, 30, 17, 22, () => pigeonArt(p.tone, p.fly, f, p.face)), p.x, p.y - p.z)
  }
  function pigeonArt(toneIx: number, fly: boolean, f: number, face: number) {
    const tone = PIGEON_TONES[toneIx]
    ctx.scale(face, 1); ctx.strokeStyle = '#1a1220'; ctx.lineWidth = 1.5
    if (!fly) {
      const peck = f * 2
      ctx.fillStyle = tone; ctx.beginPath(); ctx.ellipse(0, -5, 7, 5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
      ctx.beginPath(); ctx.arc(6, -9 + peck, 3.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
      ctx.fillStyle = '#5fc08a'; ctx.fillRect(3, -7 + peck * 0.5, 3, 2)
      ctx.fillStyle = '#ffb04a'; ctx.beginPath(); ctx.moveTo(9, -9 + peck); ctx.lineTo(12, -8 + peck); ctx.lineTo(9, -7 + peck); ctx.fill()
      ctx.fillStyle = '#1a1220'; ctx.fillRect(6.5, -10.5 + peck, 1.4, 1.4)
    } else {
      const flap = f / 3
      ctx.fillStyle = tone; ctx.beginPath(); ctx.ellipse(0, -5, 7, 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(-2, -6); ctx.quadraticCurveTo(-4, -6 - 12 * flap, -12, -4 - 14 * flap); ctx.quadraticCurveTo(-4, -2, 2, -4); ctx.closePath(); ctx.fill(); ctx.stroke()
      ctx.beginPath(); ctx.arc(7, -7, 3.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    }
  }
  function star(x: number, y: number, r: number) {
    ctx.beginPath()
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i / 10) * Math.PI * 2, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) }
    ctx.closePath(); ctx.fill(); ctx.stroke()
  }
  /** Kill streak counter on the right: pops on every kill, cheers on milestones, fades when the streak breaks. */
  function comboMeter(dt: number) {
    comboT = Math.max(0, comboT - dt); comboPop += dt
    if (combo < 5 || comboT <= 0) return
    const pop = reduced ? 1 : 1 + Math.max(0, 0.35 - comboPop * 2.5), a = Math.min(1, comboT / 0.4)
    ctx.save(); ctx.globalAlpha = a; ctx.translate(cssW - 18, hudBottom(performance.now()) + 34); ctx.rotate(-0.08); ctx.scale(pop, pop)
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'
    ctx.font = DISPLAY(34); ctx.lineWidth = 7; ctx.strokeStyle = INK
    const hot = combo >= 25 ? '#ff5fa2' : combo >= 10 ? '#ffb04a' : '#ffd23f'
    ctx.strokeText(`x${combo}`, 0, 0); ctx.fillStyle = hot; ctx.fillText(`x${combo}`, 0, 0)
    ctx.font = DISPLAY(13); ctx.lineWidth = 3.5; ctx.strokeText('COMBO', 0, 24); ctx.fillStyle = '#ffffff'; ctx.fillText('COMBO', 0, 24)
    ctx.fillStyle = hot; ctx.fillRect(-60, 36, 60 * Math.min(1, comboT / 2.5), 4)
    ctx.restore()
  }

  /* ───── helpers ───── */
  function circle(x: number, y: number, r: number) { ctx.beginPath(); ctx.arc(x, y, Math.max(0.1, r), 0, Math.PI * 2) }
  function ellipse(x: number, y: number, rx: number, ry: number) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2) }
  /** A circle lying on the ground, as the 3/4 camera sees it: squashed by FORE. */
  function ell(x: number, y: number, r: number) { ctx.beginPath(); ctx.ellipse(x, y, r, r * FORE, 0, 0, Math.PI * 2) }
  function shadow(x: number, y: number, r: number) { ctx.globalAlpha = 0.5; ctx.drawImage(soft('#000000', 0.7), x - r * 1.15, y - r * 0.5, r * 2.3, r); ctx.globalAlpha = 1 }
  function clamp(v: number, lo: number, hi: number) { return Math.max(lo, Math.min(hi, v)) }
  function sprite(s: Sprite, x: number, y: number, scale: number, flip = false, rot = 0) {
    if (!flip && !rot) { ctx.drawImage(s.canvas, x - s.ax * scale, y - s.ay * scale, s.w * scale, s.h * scale); return }
    ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); if (flip) ctx.scale(-1, 1)
    ctx.drawImage(s.canvas, -s.ax * scale, -s.ay * scale, s.w * scale, s.h * scale); ctx.restore()
  }
  function rect(x: number, y: number, w: number, h: number, r: number, fill: string | CanvasGradient, line = 2) {
    ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fillStyle = fill; ctx.fill(); if (line) { ctx.strokeStyle = '#1a1220'; ctx.lineWidth = line; ctx.stroke() }
  }
  function vgrad(y0: number, y1: number, a: string, b: string) { const gr = ctx.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, a); gr.addColorStop(1, b); return gr }

  /* ───── the city ───── */
  function bakeGround(g: Game, cx: number, cy: number, vw: number, vh: number) {
    groundDirty = false
    gx0 = cx - GROUND_PAD; gy0 = cy - GROUND_PAD; gw = vw + GROUND_PAD * 2; gh = vh + GROUND_PAD * 2
    const px = dpr * zoom
    groundCanvas.width = Math.ceil(gw * px); groundCanvas.height = Math.ceil(gh * px)
    gx.setTransform(1, 0, 0, 1, 0, 0); gx.fillStyle = '#07050c'; gx.fillRect(0, 0, groundCanvas.width, groundCanvas.height)
    gx.setTransform(px, 0, 0, px, -gx0 * px, -gy0 * px)
    const prev = ctx; ctx = gx
    const inside = (x: number, y: number, r: number) => x + r > gx0 && x - r < gx0 + gw && y + r > gy0 && y - r < gy0 + gh
    try { ground(g, gx0, gy0, gw, gh, inside) } finally { ctx = prev }
  }

  function ground(g: Game, cx: number, cy: number, vw: number, vh: number, inView: (x: number, y: number, r: number) => boolean) {
    const x0 = Math.max(0, cx), y0 = Math.max(0, cy), x1 = Math.min(MAP, cx + vw), y1 = Math.min(MAP, cy + vh)
    const madrid0 = g.city.id === 'madrid', block = tiles[madrid0 ? 'adoquin' : 'losa']
    if (x1 > x0 && y1 > y0) {
      const fill = block ?? groundPattern
      if (fill) { ctx.fillStyle = fill; ctx.fillRect(x0, y0, x1 - x0, y1 - y0) }
      parks(g, x0, y0, x1, y1)
      if (block) { streets(g, x0, y0, x1, y1); streetNames(g, x0, y0, x1, y1) }
      if (macro) { ctx.fillStyle = macro; ctx.fillRect(x0, y0, x1 - x0, y1 - y0) }
      // Cool, quiet backdrop: a plum multiply pushes the paving back so characters carry the colour.
      ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = madrid0 ? 'rgba(120,104,140,0.38)' : 'rgba(110,100,130,0.42)'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0); ctx.globalCompositeOperation = 'source-over'
    }
    buildings(g, cx, cy, vw, vh)
    // Kerb around the map.
    ctx.strokeStyle = '#5a4e62'; ctx.lineWidth = 14; ctx.strokeRect(-7, -7, MAP + 14, MAP + 14)
    ctx.strokeStyle = '#2a2230'; ctx.lineWidth = 3; ctx.strokeRect(-14, -14, MAP + 28, MAP + 28)
    const c = MAP / 2, madrid = g.city.id === 'madrid'
    // Central plaza.
    if (inView(c, c, 260)) {
      const pg = ctx.createRadialGradient(c, c, 40, c, c, 240)
      // MM42: the plaza lies on the ground, so it is foreshortened like everything the 3/4 camera sees.
      pg.addColorStop(0, madrid ? '#7a6656' : '#5e4e5a'); pg.addColorStop(1, madrid ? '#54443a' : '#3e3442')
      const paving = tiles[madrid ? 'acera' : 'ladrillo']
      if (paving) {
        ctx.fillStyle = paving; ell(c, c, 236); ctx.fill()
        const sh = ctx.createRadialGradient(c, c, 60, c, c, 236); sh.addColorStop(0, 'rgba(255,230,190,.12)'); sh.addColorStop(1, 'rgba(20,10,30,.28)')
        ctx.fillStyle = sh; ell(c, c, 236); ctx.fill()
      } else { ctx.fillStyle = pg; ell(c, c, 236); ctx.fill() }
      ctx.strokeStyle = '#cfc8bb'; ctx.lineWidth = 6; ell(c, c, 238); ctx.stroke()
      ctx.strokeStyle = madrid ? '#7a6656' : '#8a3a30'; ctx.lineWidth = 8; ell(c, c, 232); ctx.stroke()
      ctx.lineWidth = 2; ell(c, c, 200); ctx.stroke()
      if (madrid) {
        // The KM 0 plaque sits just south of the spawn point, so Mike does not stand on its text (MM38).
        rect(c - 46, c + 30, 92, 40, 8, '#c8b8a0', 3)
        ctx.fillStyle = '#5a4a3e'; ctx.font = DISPLAY(26); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('KM 0', c, c + 51)
        for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; ctx.fillStyle = '#6e5c4e'; ell(c + Math.cos(a) * 218, c + Math.sin(a) * 218 * FORE, 5); ctx.fill() }
      } else {
        for (let r = 60; r < 200; r += 46) { ctx.strokeStyle = 'rgba(255,210,63,.25)'; ctx.lineWidth = 3; ell(c, c, r); ctx.stroke() }
        ctx.fillStyle = '#c8352b'; ell(c, c, 26); ctx.fill(); ctx.fillStyle = '#ffd23f'; ctx.font = '900 26px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('福', c, c + 1)
      }
    }
    for (const d of decals) if (inView(d.x, d.y, 60)) decal(d)
  }

  /** Avenues: pavement with a kerb, asphalt with lane markings, and zebra crossings at every junction. */
  function streets(g: Game, x0: number, y0: number, x1: number, y1: number) {
    const madrid = g.city.id === 'madrid', walk = tiles[madrid ? 'acera' : 'ladrillo']!, tar = tiles.asfalto!
    const H = ROAD_HALF, W = WALK, span = (r: number, h: number) => [r - h, r + h] as const
    const band = (r: number, h: number, style: CanvasPattern | string, vertical: boolean) => {
      const [a, b] = span(r, h); ctx.fillStyle = style
      if (vertical) { if (b > x0 && a < x1) ctx.fillRect(a, y0, b - a, y1 - y0) } else if (b > y0 && a < y1) ctx.fillRect(x0, a, x1 - x0, b - a)
    }
    for (const vertical of [false, true]) for (const r of ROADS) band(r, H + W, walk, vertical)
    for (const vertical of [false, true]) for (const r of ROADS) {
      band(r, H, tar, vertical)
      // Kerb: a light stone edge with a dark gutter on the road side.
    }
    // Kerbs: a light stone edge with a dark gutter on the road side, broken where another avenue crosses.
    const cuts = [0, ...ROADS.flatMap(q => [q - H, q + H]), MAP]
    for (const vertical of [false, true]) for (const r of ROADS) for (const side of [-1, 1]) for (let i = 0; i < cuts.length; i += 2) {
      const a = cuts[i], b = cuts[i + 1], e = r + side * H
      for (const [o, h, col] of [[e + side * 2.5, 2.5, '#cfc8bb'], [e - side * 2, 2, 'rgba(0,0,0,.45)']] as const) {
        ctx.fillStyle = col
        if (vertical) ctx.fillRect(o - h, a, h * 2, b - a); else ctx.fillRect(a, o - h, b - a, h * 2)
      }
    }
    // Lane markings and crossings are painted after every asphalt band so junctions stay clean.
    ctx.fillStyle = madrid ? 'rgba(240,236,226,.82)' : 'rgba(255,214,90,.8)'
    for (const r of ROADS) for (let t = Math.floor(Math.min(x0, y0) / 80) * 80; t < Math.max(x1, y1); t += 80) {
      if (ROADS.some(q => Math.abs(t + 20 - q) < H + W + 70)) continue
      if (t + 40 > x0 && t < x1 && r + 3 > y0 && r - 3 < y1) ctx.fillRect(t, r - 2.5, 40, 5)
      if (t + 40 > y0 && t < y1 && r + 3 > x0 && r - 3 < x1) ctx.fillRect(r - 2.5, t, 5, 40)
    }
    ctx.fillStyle = 'rgba(240,236,226,.88)'
    for (const a of ROADS) for (const b of ROADS) for (const side of [-1, 1]) {
      const d = b + side * (H + W + 26)
      for (let k = -H + 6; k < H - 6; k += 16) {
        if (d > x0 - 30 && d < x1 + 30 && a + k < y1 && a + k + 9 > y0) ctx.fillRect(d - 22, a + k, 44, 9)
        if (d > y0 - 30 && d < y1 + 30 && a + k < x1 && a + k + 9 > x0) ctx.fillRect(a + k, d - 22, 9, 44)
      }
    }
  }

  /** Street names painted on the asphalt, between junctions, like road markings. */
  function streetNames(g: Game, x0: number, y0: number, x1: number, y1: number) {
    ctx.save(); ctx.fillStyle = 'rgba(240,236,226,.42)'; ctx.font = DISPLAY(20); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ROADS.forEach((r, i) => {
      for (let t = 300; t < MAP; t += 600) {
        if (ROADS.some(q => Math.abs(t - q) < 200)) continue
        const yy = r + ROAD_HALF / 2
        if (t + 160 > x0 && t - 160 < x1 && yy + 20 > y0 && yy - 20 < y1) ctx.fillText(g.city.streets.h[i], t, yy)
        const xx = r - ROAD_HALF / 2
        if (t + 160 > y0 && t - 160 < y1 && xx + 20 > x0 && xx - 20 < x1) { ctx.save(); ctx.translate(xx, t); ctx.rotate(-Math.PI / 2); ctx.fillText(g.city.streets.v[i], 0, 0); ctx.restore() }
      }
    })
    ctx.restore()
  }

  /** City blocks beyond the streets: roofs, chimneys and, along the top edge, a facade with lit windows. */
  /** Park neighbourhoods (El Retiro, Debod, Houhai, Beihai) are lawn with sand paths instead of paving. */
  function parks(g: Game, x0: number, y0: number, x1: number, y1: number) {
    const grass = tiles.cesped, sand = tiles.albero
    if (!grass || !sand) return
    const edges = [0, ...ROADS, MAP], pad = ROAD_HALF + WALK
    for (const [r, c] of PARKS[g.city.id]) {
      const bx0 = edges[c] + (c ? pad : 0), bx1 = edges[c + 1] - (c < 2 ? pad : 0), by0 = edges[r] + (r ? pad : 0), by1 = edges[r + 1] - (r < 2 ? pad : 0)
      if (bx1 < x0 || bx0 > x1 || by1 < y0 || by0 > y1) continue
      ctx.fillStyle = grass; ctx.beginPath(); ctx.roundRect(bx0 + 14, by0 + 14, bx1 - bx0 - 28, by1 - by0 - 28, 40); ctx.fill()
      // Box hedge border and two crossing sand paths with a round meeting point.
      ctx.strokeStyle = '#2d5a26'; ctx.lineWidth = 12; ctx.stroke()
      ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.lineWidth = 3; ctx.stroke()
      const mx = (bx0 + bx1) / 2, my = (by0 + by1) / 2
      ctx.fillStyle = sand
      ctx.fillRect(mx - 34, by0 + 20, 68, by1 - by0 - 40); ctx.fillRect(bx0 + 20, my - 34, bx1 - bx0 - 40, 68)
      ctx.beginPath(); ctx.arc(mx, my, 110, 0, Math.PI * 2); ctx.fill()
      ctx.strokeStyle = 'rgba(90,60,30,.35)'; ctx.lineWidth = 3; ctx.stroke()
    }
  }

  function buildings(g: Game, cx: number, cy: number, vw: number, vh: number) {
    if (cx >= 0 && cy >= 0 && cx + vw <= MAP && cy + vh <= MAP) return
    const B = 200, madrid = g.city.id === 'madrid'
    const hash = (i: number, j: number) => { let h = (i * 374761393 + j * 668265263) ^ (madrid ? 0x5bd1e995 : 0x1b873593); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
    const i0 = Math.floor((cx - 20) / B), i1 = Math.floor((cx + vw + 20) / B), j0 = Math.floor((cy - 20) / B), j1 = Math.floor((cy + vh + 20) / B)
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const x = i * B, y = j * B
      if (x >= -B / 2 && x < MAP && y >= -B / 2 && y < MAP) continue
      const r = hash(i, j), roofs = madrid ? ['#5a2f2a', '#6b3a30', '#4a3a36'] : ['#2f4a3e', '#5a2a26', '#3a3446']
      const bx = x + 10, by = y + 10, bw = B - 20, bh = B - 20
      rect(bx, by, bw, bh, 6, roofs[Math.floor(r * roofs.length)], 2.5)
      ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(bx + 4, by + 4, bw - 8, 10)
      if (madrid) { ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 2; for (let k = by + 24; k < by + bh; k += 16) { ctx.beginPath(); ctx.moveTo(bx + 6, k); ctx.lineTo(bx + bw - 6, k); ctx.stroke() } }
      else { ctx.fillStyle = 'rgba(255,210,63,.18)'; ctx.fillRect(bx + bw / 2 - 4, by + 6, 8, bh - 12) }
      rect(bx + 20 + r * 60, by + 30 + r * 50, 26, 20, 3, '#8a8496', 1.5)
      rect(bx + bw - 50, by + bh - 50 - r * 40, 18, 18, 3, '#3a3540', 1.5)
      if (r > 0.6) { ctx.fillStyle = 'rgba(255,207,122,.5)'; ctx.fillRect(bx + bw / 2 - 12, by + bh / 2 - 8, 24, 16) }
      // Facade facing the street along the top edge, seen in 3/4.
      if (y + B <= 0 && y + B > -B - 1 && x > -B && x < MAP) {
        const fy = -10 - 70
        rect(x + 4, fy, B - 8, 70, 2, madrid ? '#c9a27a' : '#8c3a30', 2)
        for (let w = 0; w < 4; w++) for (let h = 0; h < 2; h++) {
          const lit = hash(i * 7 + w, h + 3) > 0.45
          ctx.fillStyle = lit ? '#ffcf7a' : '#2a2238'; ctx.fillRect(x + 22 + w * 44, fy + 10 + h * 30, 22, 20)
          ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(x + 22 + w * 44, fy + 28 + h * 30, 22, 3)
        }
      }
    }
  }

  function decal(d: Decal) {
    ctx.save(); ctx.translate(d.x, d.y); ctx.scale(d.s, d.s)
    if (d.kind === 'alcantarilla' || d.kind === 'loto') ctx.scale(1, FORE) // round things on the ground are foreshortened (MM42)
    if (d.kind === 'alcantarilla') { ctx.fillStyle = '#1d1a20'; circle(0, 0, 16); ctx.fill(); ctx.strokeStyle = '#4b4552'; ctx.lineWidth = 2; for (let i = -10; i <= 10; i += 5) { ctx.beginPath(); ctx.moveTo(i, -12); ctx.lineTo(i, 12); ctx.stroke() } }
    else if (d.kind === 'charco') {
      ctx.beginPath(); ctx.ellipse(0, 0, 34, 14, d.rot * 0.2, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(40,60,110,.22)'; ctx.fill()
      // Wet street: nearby lamps shine back from the puddle.
      ctx.save(); ctx.clip()
      for (const l of lamps) {
        const dx = (l.x - d.x) / d.s, dy = (l.y - d.y) / d.s
        if (dx * dx + dy * dy > 200 * 200) continue
        const rx = clamp(dx * 0.25, -24, 24)
        ctx.globalAlpha = 0.55; ctx.drawImage(soft(l.color, 0.3), rx - 7, -14, 14, 28)
        ctx.globalAlpha = 0.9; ctx.fillStyle = '#fff3d0'; ctx.fillRect(rx - 1, -6, 2, 12)
      }
      ctx.globalAlpha = 1; ctx.restore()
      ctx.strokeStyle = 'rgba(200,220,255,.25)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(-6, -3, 14, 3.5, 0, Math.PI, Math.PI * 1.8); ctx.stroke()
    }
    else if (d.kind === 'paso') { ctx.rotate(d.rot); ctx.fillStyle = 'rgba(235,230,220,.5)'; for (let i = 0; i < 5; i++) ctx.fillRect(-50 + i * 22, -26, 12, 52) }
    else if (d.kind === 'hojas') { ctx.rotate(d.rot); for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? '#8a5a24' : '#b8782a'; ctx.beginPath(); ctx.ellipse(i * 7 - 14, (i % 3) * 5 - 5, 5, 2.5, i, 0, Math.PI * 2); ctx.fill() } }
    else if (d.kind === 'loto') { ctx.strokeStyle = 'rgba(255,210,63,.32)'; ctx.lineWidth = 2.5; circle(0, 0, 16); ctx.stroke(); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + d.rot; ctx.beginPath(); ctx.ellipse(Math.cos(a) * 9, Math.sin(a) * 9, 6, 2.5, a, 0, Math.PI * 2); ctx.stroke() } }
    ctx.restore()
  }

  // Street furniture is drawn once into a sprite: drawing a picture is far cheaper than redrawing every path.
  const obstacleCache = new Map<string, { canvas: HTMLCanvasElement; ox: number; oy: number; w: number; h: number }>()
  const OB_SCALE = 1.5, noLight = () => {}
  // 3D toon street furniture (scripts/mike-money-3d/build_props.py). The props were modelled at these sizes;
  // any other size, the walls and anything missing keep the 2D drawing.
  const propsImg = new Image(); propsImg.decoding = 'async'; if (!stage) propsImg.src = PROPS_URL
  // Scenery budget: buildings, stalls and cars are drawn from a calmer copy (less saturation, a touch darker),
  // so full colour is kept for Mike, the zombis and the money. Built once when the atlas loads.
  let propsEnv: HTMLImageElement | HTMLCanvasElement = propsImg
  propsImg.addEventListener('load', () => {
    try {
      const c = document.createElement('canvas'); c.width = propsImg.naturalWidth; c.height = propsImg.naturalHeight
      const x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(propsImg, 0, 0)
      const px = x.getImageData(0, 0, c.width, c.height), d = px.data
      for (let i = 0; i < d.length; i += 4) {
        if (!d[i + 3]) continue
        const l = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]
        d[i] = (l + (d[i] - l) * 0.62) * 0.94; d[i + 1] = (l + (d[i + 1] - l) * 0.62) * 0.94; d[i + 2] = (l + (d[i + 2] - l) * 0.62) * 0.97
      }
      x.putImageData(px, 0, 0); propsEnv = c; groundDirty = true
    } catch { propsEnv = propsImg }
  })
  const PROP_SIZE: Record<string, string> = { farola: 'c12', farolillo: 'c12', arbol: 'c12', fuente: 'c70', estatua: 'c46', pagoda: 'c60', terraza: 'r90x60', kiosco: 'r90x60', metro: 'r160x70', puerta: 'r50x50', bicis: 'r100x36', alcala: 'r220x46', cibeles: 'c70', churreria: 'r90x60', ratonperez: 'r60x40', chimeneas: 'r140x56', cielo: 'c92', leon: 'c16', baozi: 'r90x60', dragones: 'r230x30', reloj: 'r216x44', estanque: 'c100', cristal: 'r130x76', debod: 'r150x44', felipe: 'c20', bocata: 'r90x60', rastro: 'r90x60', tiananmen: 'r216x44', tambor: 'r100x52', houhai: 'c90', siheyuan: 'r76x36', mahjong: 'c26', tanghulu: 'r52x28', rickshaw: 'r56x30', casa_m1: 'r170x50', casa_m2: 'r170x50', casa_m3: 'r170x50', casa_p1: 'r170x50', casa_p2: 'r170x50', casa_p3: 'r170x50' }
  const PROP_SHADOW: Record<string, number> = { farola: 12, farolillo: 10, arbol: 30, fuente: 76, estatua: 50, pagoda: 70, terraza: 52, kiosco: 52, metro: 86, puerta: 34, bicis: 52, alcala: 120, cibeles: 76, churreria: 52, ratonperez: 34, chimeneas: 80, cielo: 98, leon: 18, baozi: 52, dragones: 120, reloj: 118, estanque: 104, cristal: 74, debod: 80, felipe: 22, bocata: 52, rastro: 52, tiananmen: 118, tambor: 60, houhai: 94, siheyuan: 42, mahjong: 28, tanghulu: 30, rickshaw: 30, casa_m1: 100, casa_m2: 100, casa_m3: 100, casa_p1: 100, casa_p2: 100, casa_p3: 100 }
  function prop3d(o: Obstacle) {
    const p = PROPS[o.look]
    if (!p || !propsImg.complete || !propsImg.naturalWidth) return false
    // The model was rendered for its base footprint; a grown landmark is drawn bigger by the same factor.
    const base = PROP_SIZE[o.look]
    if (!base || (base[0] === 'c') !== (o.kind === 'circle')) return false
    const s = o.kind === 'circle' ? o.r / Number(base.slice(1)) : o.w / Number(base.slice(1).split('x')[0])
    if (!(s > 0.5 && s < 2.5)) return false
    const gx = o.kind === 'circle' ? o.x : o.x + o.w / 2, gy = o.kind === 'circle' ? o.y : o.y + o.h / 2, k = s / PROPS_PX_PER_UNIT
    shadow(gx + 4 * s, gy + 4 * s, (PROP_SHADOW[o.look] ?? 20) * s)
    ctx.globalAlpha = see; ctx.drawImage(propsEnv, p.x, p.y, p.w, p.h, gx - p.ax * k, gy - p.ay * k, p.w * k, p.h * k); ctx.globalAlpha = 1
    return true
  }
  /** A small 3D item from the props atlas, `w` game units wide, anchored at its base. False until the atlas loads. */
  function item3d(name: string, x: number, y: number, w: number, rot = 0) {
    const p = PROPS[name]
    if (!p || !propsImg.complete || !propsImg.naturalWidth) return false
    const k = w / p.w
    if (!rot) { ctx.drawImage(propsImg, p.x, p.y, p.w, p.h, x - p.ax * k, y - p.ay * k, p.w * k, p.h * k); return true }
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.drawImage(propsImg, p.x, p.y, p.w, p.h, -p.ax * k, -p.ay * k, p.w * k, p.h * k); ctx.restore(); return true
  }
  /** The lady in white of the Casa de las Siete Chimeneas drifts over the roof now and then. */
  function ghost(o: Extract<Obstacle, { kind: 'rect' }>, anim: number) {
    const t = (anim / 1000) % 14
    if (t > 7 && !reduced) return
    const k = reduced ? 0.5 : t / 7, alpha = reduced ? 0.6 : Math.sin(k * Math.PI) * 0.8
    const x = o.x + 14 + k * (o.w - 28), y = o.y - 118 + Math.sin(anim / 380) * 6
    ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y)
    ctx.fillStyle = '#f4f8ff'; ctx.strokeStyle = 'rgba(140,170,220,.9)'; ctx.lineWidth = 1.5
    ctx.beginPath(); ctx.arc(0, -10, 11, Math.PI, 0)
    for (let i = 0; i <= 4; i++) ctx.lineTo(11 - i * 5.5, 12 + (i % 2 ? -4 : 0) + Math.sin(anim / 160 + i) * 1.5)
    ctx.closePath(); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#2a2238'; ctx.beginPath(); ctx.ellipse(-4, -10, 2, 3, 0, 0, Math.PI * 2); ctx.ellipse(4, -10, 2, 3, 0, 0, Math.PI * 2); ctx.fill()
    ctx.beginPath(); ctx.ellipse(0, -3, 2.2, 2.8, 0, 0, Math.PI * 2); ctx.fill()
    ctx.restore()
  }

  let mikeHidden = false, mikeBlit: Blit | null = null, freeze = 0, weighedAt = -1e9, opens = 0
  // MM43 boss beats: slow motion (game time x slowK) and the entrance shot (camera on the boss, black bars).
  let flow = 1, slow = 0, slowK = 1, cine = 0, shakeAmp = 9, shakeFor = 1
  const jolt = (seconds: number, amp: number) => { shake = shakeFor = seconds; shakeAmp = amp }
  // MM47: the city blocks, trees and lamps were re-rendered taller, so they hide Mike from further away.
  const TALL: Record<string, number> = { casa_m1: 130, casa_m2: 130, casa_m3: 130, casa_p1: 60, casa_p2: 90, casa_p3: 90, arbol: 50, farola: 40, farolillo: 30 }
  let see = 1 // opacity of the obstacle being drawn: below 1 while it hides Mike (MM39)
  function bakedObstacle(o: Obstacle, g: Game, anim: number) {
    if (prop3d(o)) {
      if ((o.look === 'fuente' || o.look === 'cibeles') && o.kind === 'circle' && !reduced) for (let i = 0; i < 2; i++) {
        const k = ((anim / 1400 + i / 2) % 1), rr = 12 + k * (o.r - 24)
        ctx.strokeStyle = `rgba(214,241,255,${(0.6 * (1 - k)).toFixed(2)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(o.x, o.y + 4, rr, rr * 0.45, 0, 0, Math.PI * 2); ctx.stroke()
      }
      if (o.look === 'chimeneas' && o.kind === 'rect') ghost(o, anim)
      return
    }
    const key = o.kind === 'circle' ? `${g.city.id}|${o.look}|${o.r}` : `${g.city.id}|${o.look}|${o.w}|${o.h}`
    let b = obstacleCache.get(key)
    if (!b) {
      const left = o.kind === 'circle' ? o.r + 70 : 40, top = o.kind === 'circle' ? o.r + 170 : 90
      const w = o.kind === 'circle' ? (o.r + 70) * 2 : o.w + 80, h = o.kind === 'circle' ? top + o.r + 40 : o.h + 140
      const canvas = document.createElement('canvas'); canvas.width = Math.ceil(w * OB_SCALE); canvas.height = Math.ceil(h * OB_SCALE)
      const c = canvas.getContext('2d')!; c.scale(OB_SCALE, OB_SCALE); c.lineJoin = 'round'; c.lineCap = 'round'
      const local: Obstacle = o.kind === 'circle' ? { ...o, x: left, y: top } : { ...o, x: left, y: top }
      const prev = ctx; ctx = c
      try { obstacle(local, g, 0, noLight) } finally { ctx = prev }
      inkOutline(canvas, Math.round(1.3 * OB_SCALE))
      b = { canvas, ox: left, oy: top, w, h }; obstacleCache.set(key, b)
    }
    ctx.globalAlpha = see; ctx.drawImage(b.canvas, o.x - b.ox, o.y - b.oy, b.w, b.h); ctx.globalAlpha = 1
    if ((o.look === 'fuente' || o.look === 'cibeles') && o.kind === 'circle' && !reduced) for (let i = 0; i < 2; i++) {
      const k = ((anim / 1400 + i / 2) % 1), rr = 12 + k * (o.r - 24)
      ctx.strokeStyle = `rgba(214,241,255,${(0.6 * (1 - k)).toFixed(2)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(o.x, o.y, rr, rr * 0.7, 0, 0, Math.PI * 2); ctx.stroke()
    }
  }
  /**
   * The cast's ink line around a drawn (non-3D) obstacle, so trees, kiosks and stalls share one outline with the
   * Blender sprites (MM37). Solid pixels are grown by `px` and the ring is painted ink; soft shadows stay soft.
   * Runs once per obstacle type, when it is cached.
   */
  function inkOutline(canvas: HTMLCanvasElement, px: number) {
    const c = canvas.getContext('2d', { willReadFrequently: true }), W = canvas.width, H = canvas.height
    if (!c || px < 1 || W * H > 1_200_000) return
    const img = c.getImageData(0, 0, W, H), d = img.data
    let mask = new Uint8Array(W * H)
    for (let i = 0; i < W * H; i++) mask[i] = d[i * 4 + 3] > 170 ? 1 : 0
    const solid = mask.slice()
    for (let step = 0; step < px; step++) {
      const next = mask.slice()
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
        const i = y * W + x
        if (!mask[i] && (mask[i - 1] || mask[i + 1] || mask[i - W] || mask[i + W] || (step % 2 === 1 && (mask[i - W - 1] || mask[i - W + 1] || mask[i + W - 1] || mask[i + W + 1])))) next[i] = 1
      }
      mask = next
    }
    for (let i = 0; i < W * H; i++) if (mask[i] && !solid[i]) { const o = i * 4; d[o] = 11; d[o + 1] = 9; d[o + 2] = 16; d[o + 3] = 255 }
    c.putImageData(img, 0, 0)
  }
  function obstacleLight(o: Obstacle, light: (x: number, y: number, r: number, color: string, glow?: number) => void) {
    if (o.kind === 'circle') {
      const { x, y, r } = o
      if (o.look === 'farola') light(x, y - 54, 150, '#ffcf7a', 0.32)
      else if (o.look === 'farolillo') light(x, y - 54, 120, '#ff5a3a', 0.4)
      else if (o.look === 'fuente') light(x, y - 10, r * 1.8, '#6bd5ff', 0.25)
      else if (o.look === 'estatua') light(x, y - 30, 120, '#ffe7a8', 0.2)
      else if (o.look === 'pagoda') light(x, y - 60, 200, '#ffb04a', 0.3)
      else if (o.look === 'cibeles') light(x, y - 30, 170, '#bfe6ff', 0.3)
      else if (o.look === 'cielo') light(x, y - 60, 220, '#ffd23f', 0.32)
      else if (o.look === 'estanque' || o.look === 'houhai') light(x, y, r * 1.2, '#6bd5ff', 0.18)
      else if (o.look === 'mahjong') light(x, y, 60, '#ffe7a8', 0.3)
      return
    }
    const { x, y, w, h } = o
    if (o.look === 'terraza') light(x + w / 2, y + h / 2, 90, '#ffcf7a', 0.2)
    else if (o.look === 'kiosco') light(x + w / 2, y + 20, 110, '#ffe7a8', 0.3)
    else if (o.look === 'alcala') light(x + w / 2, y - 40, 240, '#ffe2a0', 0.3)
    else if (o.look === 'churreria') light(x + w / 2, y + h / 2, 110, '#ffcf7a', 0.3)
    else if (o.look === 'ratonperez') light(x + w / 2, y + h / 2, 80, '#ffcf7a', 0.35)
    else if (o.look === 'chimeneas') light(x + w / 2, y + h / 2, 130, '#ffcf7a', 0.2)
    else if (o.look === 'baozi') light(x + w / 2, y + h / 2, 110, '#ff6a4a', 0.35)
    else if (o.look === 'reloj') light(x + w / 2, y - 60, 200, '#ffe2a0', 0.35)
    else if (o.look === 'cristal') light(x + w / 2, y, 150, '#d6f1ff', 0.35)
    else if (o.look === 'debod') light(x + w / 2, y, 150, '#ffb04a', 0.3)
    else if (o.look === 'bocata' || o.look === 'rastro') light(x + w / 2, y + h / 2, 100, '#ffcf7a', 0.25)
    else if (o.look === 'tiananmen') light(x + w / 2, y - 40, 240, '#ff8a4a', 0.32)
    else if (o.look === 'tambor') light(x + w / 2, y - 40, 150, '#ff8a4a', 0.28)
    else if (o.look === 'siheyuan') light(x + w / 2, y + h / 2, 90, '#ff5a3a', 0.35)
    else if (o.look === 'tanghulu') light(x + w / 2, y + h / 2, 70, '#ff5a3a', 0.3)
    else if (o.look === 'metro') light(x + w / 2, y, 110, '#ff6a5a', 0.3)
    else if (o.look === 'puerta') light(x + w / 2, y - 20, 120, '#ff6a3a', 0.3)
  }

  function obstacle(o: Obstacle, g: Game, anim: number, light: (x: number, y: number, r: number, color: string, glow?: number) => void) {
    const accent = g.city.palette.accent
    if (o.kind === 'circle') {
      const { x, y, r } = o
      if (o.look === 'farola') {
        shadow(x, y + 2, 14)
        rect(x - 3, y - 74, 6, 76, 2, '#2b2733', 1.5); rect(x - 8, y - 6, 16, 8, 3, '#2b2733', 1.5)
        rect(x - 10, y - 92, 20, 20, 5, '#1d1a22', 2); ctx.fillStyle = '#ffe7a8'; ctx.fillRect(x - 6, y - 88, 12, 12)
        light(x, y - 54, 150, '#ffcf7a', 0.32)
      } else if (o.look === 'farolillo') {
        const sway = Math.sin(anim / 600 + x) * 0.12
        shadow(x, y + 2, 12)
        rect(x - 2, y - 64, 4, 66, 2, '#4a2a20', 1.5)
        ctx.save(); ctx.translate(x, y - 64); ctx.rotate(sway)
        ctx.strokeStyle = '#1a1220'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 6); ctx.stroke()
        ctx.fillStyle = vgrad(6, 32, '#ff6a4a', '#b81f17'); ctx.beginPath(); ctx.ellipse(0, 19, 13, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
        ctx.fillStyle = '#ffd23f'; ctx.fillRect(-7, 5, 14, 3); ctx.fillRect(-7, 31, 14, 3); ctx.fillRect(-1, 34, 2, 8)
        ctx.restore()
        light(x, y - 40, 120, '#ff5a3a', 0.4)
      } else if (o.look === 'arbol') {
        const sway = Math.sin(anim / 900 + y) * 2
        shadow(x + 6, y + 4, 34)
        rect(x - 5, y - 30, 10, 34, 3, '#5a3a22', 1.5)
        for (const [dx, dy, rr, col] of [[-14, -40, 22, '#2a5a32'], [14, -42, 22, '#2a5a32'], [0, -58, 26, '#3a7444'], [-6, -50, 16, '#4f9055']] as const) { ctx.fillStyle = col; ctx.strokeStyle = '#1a1220'; ctx.lineWidth = 2; circle(x + dx + sway, y + dy, rr); ctx.fill() }
        ctx.strokeStyle = '#1a1220'; ctx.lineWidth = 2; circle(x + sway, y - 58, 26); ctx.stroke()
      } else if (o.look === 'fuente') {
        shadow(x, y + 10, r + 6)
        ctx.fillStyle = vgrad(y - r, y + r, '#a8acb6', '#6d717a'); ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.72, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#1a1220'; ctx.lineWidth = 3; ctx.stroke()
        ctx.fillStyle = '#2f7fb8'; ctx.beginPath(); ctx.ellipse(x, y, r - 10, r * 0.72 - 9, 0, 0, Math.PI * 2); ctx.fill()
        rect(x - 7, y - 40, 14, 40, 4, '#8a8f99', 2)
        ctx.fillStyle = '#d6f1ff'; for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.ellipse(x + i * 10, y - 44 + Math.abs(i) * 8, 5, 9, i * 0.5, 0, Math.PI * 2); ctx.fill() }
        light(x, y - 10, r * 1.8, '#6bd5ff', 0.25)
      } else if (o.look === 'estatua') {
        shadow(x, y + 8, r + 8)
        rect(x - r, y - 26, r * 2, 34, 6, vgrad(y - 26, y + 8, '#a49c8c', '#6d6758'), 3)
        ctx.fillStyle = '#3c6a52'; ctx.strokeStyle = '#1a1220'; ctx.lineWidth = 2.5
        ctx.beginPath(); ctx.ellipse(x, y - 52, 30, 16, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
        for (const lx2 of [-20, -8, 10, 22]) { ctx.fillRect(lx2 + x - 3, y - 44, 6, 18); ctx.strokeRect(lx2 + x - 3, y - 44, 6, 18) }
        ctx.beginPath(); ctx.ellipse(x + 30, y - 70, 9, 16, 0.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
        circle(x - 2, y - 80, 9); ctx.fill(); ctx.stroke(); ctx.fillRect(x - 6, y - 72, 10, 16)
        light(x, y - 30, 120, '#ffe7a8', 0.2)
      } else if (o.look === 'pagoda') {
        shadow(x, y + 10, r + 10)
        for (let i = 0; i < 4; i++) {
          const w = r * (1.05 - i * 0.2), ty = y - 18 - i * 30
          rect(x - w * 0.7, ty - 4, w * 1.4, 26, 3, i % 2 ? '#c8352b' : '#a82a22', 2)
          ctx.fillStyle = '#2f6b4f'; ctx.strokeStyle = '#1a1220'; ctx.lineWidth = 2
          ctx.beginPath(); ctx.moveTo(x - w - 8, ty + 2); ctx.quadraticCurveTo(x, ty - 22, x + w + 8, ty + 2); ctx.lineTo(x + w * 0.7, ty - 6); ctx.lineTo(x - w * 0.7, ty - 6); ctx.closePath(); ctx.fill(); ctx.stroke()
          ctx.fillStyle = '#ffe7a8'; ctx.fillRect(x - 4, ty + 6, 8, 10)
        }
        ctx.fillStyle = '#ffd23f'; circle(x, y - 140, 6); ctx.fill()
        light(x, y - 60, 200, '#ffb04a', 0.3)
      } else { shadow(x, y, r); ctx.fillStyle = '#55505d'; circle(x, y, r); ctx.fill() }
      return
    }
    const { x, y, w, h } = o
    if (o.look !== 'puerta' && o.look !== 'bicis') { ctx.fillStyle = 'rgba(0,0,0,.32)'; ctx.fillRect(x + 8, y + 10, w, h) }
    else { ctx.globalAlpha = 0.5; ctx.drawImage(soft('#000000', 0.7), x - 10, y + h * 0.2, w + 20, h * 0.9); ctx.globalAlpha = 1 }
    if (o.look === 'terraza') {
      for (let i = 0; i < 3; i++) { const tx = x + 16 + i * 29, ty = y + h - 14; shadow(tx, ty + 6, 12); rect(tx - 10, ty - 8, 20, 10, 4, '#f3efe4', 1.5); rect(tx - 2, ty, 4, 8, 1, '#2b2733', 1) }
      ctx.fillStyle = '#1a1220'; ctx.fillRect(x + w / 2 - 2, y - 30, 4, h + 10)
      const stripes = 6
      for (let i = 0; i < stripes; i++) { ctx.fillStyle = i % 2 ? '#f3efe4' : '#a8303f'; ctx.beginPath(); ctx.moveTo(x + w / 2, y - 40); ctx.lineTo(x - 6 + (w + 12) * i / stripes, y + 6); ctx.lineTo(x - 6 + (w + 12) * (i + 1) / stripes, y + 6); ctx.closePath(); ctx.fill() }
      ctx.strokeStyle = '#1a1220'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + w / 2, y - 40); ctx.lineTo(x - 6, y + 6); ctx.lineTo(x + w + 6, y + 6); ctx.closePath(); ctx.stroke()
      light(x + w / 2, y + h / 2, 90, '#ffcf7a', 0.2)
    } else if (o.look === 'kiosco') {
      rect(x, y + 4, w, h - 4, 6, vgrad(y, y + h, '#3f8a64', '#245a40'), 2.5)
      rect(x - 6, y - 14, w + 12, 20, 6, '#2f6b4f', 2.5)
      ctx.fillStyle = '#ffe7a8'; ctx.fillRect(x + 8, y + 12, w - 16, 18)
      for (let i = 0; i < 4; i++) { ctx.fillStyle = CONFETTI[i]; ctx.fillRect(x + 12 + i * 18, y + 15, 12, 12) }
      ctx.fillStyle = '#ffd23f'; ctx.font = BODY(11); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('PRENSA', x + w / 2, y - 4)
      light(x + w / 2, y + 20, 110, '#ffe7a8', 0.3)
    } else if (o.look === 'metro') {
      rect(x, y + 10, w, h - 10, 4, '#3a3540', 2.5)
      ctx.fillStyle = '#16131a'; ctx.fillRect(x + 12, y + 18, w - 24, h - 26)
      for (let i = 0; i < 5; i++) { ctx.fillStyle = `rgba(200,190,170,${0.5 - i * 0.08})`; ctx.fillRect(x + 14, y + 22 + i * 8, w - 28, 4) }
      rect(x + w / 2 - 44, y - 22, 88, 30, 6, '#c8352b', 2.5)
      rect(x + w / 2 - 36, y - 17, 72, 20, 4, '#1b2a6b', 1.5)
      ctx.fillStyle = '#fff'; ctx.font = DISPLAY(15); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('METRO', x + w / 2, y - 6)
      light(x + w / 2, y, 110, '#ff6a5a', 0.3)
    } else if (o.look === 'muralla') {
      rect(x, y - 16, w, h + 16, 2, vgrad(y - 16, y + h, '#a28f74', '#6e5f4b'), 2.5)
      ctx.fillStyle = '#7d6c56'; for (let i = 8; i < w - 8; i += 28) ctx.fillRect(x + i, y - 30, 16, 16)
      ctx.strokeStyle = 'rgba(40,30,20,.35)'; ctx.lineWidth = 1.5
      for (let row = 0; row < 3; row++) for (let i = (row % 2) * 20; i < w; i += 40) ctx.strokeRect(x + i, y - 14 + row * 18, 40, 18)
    } else if (o.look === 'puerta') {
      rect(x + 6, y - 50, 10, h + 50, 2, '#c8352b', 2); rect(x + w - 16, y - 50, 10, h + 50, 2, '#c8352b', 2)
      ctx.fillStyle = '#2f6b4f'; ctx.strokeStyle = '#1a1220'; ctx.lineWidth = 2.5
      ctx.beginPath(); ctx.moveTo(x - 16, y - 46); ctx.quadraticCurveTo(x + w / 2, y - 72, x + w + 16, y - 46); ctx.lineTo(x + w + 4, y - 36); ctx.lineTo(x - 4, y - 36); ctx.closePath(); ctx.fill(); ctx.stroke()
      rect(x + 2, y - 36, w - 4, 10, 2, '#ffd23f', 1.5)
      light(x + w / 2, y - 20, 120, '#ff6a3a', 0.3)
    } else if (o.look === 'bicis') {
      rect(x, y + h / 2 + 4, w, 5, 2, '#55505d', 1.5)
      const cols = [accent, '#ffd23f', '#6bd5ff', '#ff5fa2']
      for (let i = 0; i < 4; i++) {
        const bx = x + 14 + i * 24, by = y + h / 2
        ctx.strokeStyle = '#1a1220'; ctx.lineWidth = 2.5; circle(bx - 7, by + 4, 7); ctx.stroke(); circle(bx + 7, by + 4, 7); ctx.stroke()
        ctx.strokeStyle = cols[i]; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(bx - 7, by + 4); ctx.lineTo(bx, by - 6); ctx.lineTo(bx + 7, by + 4); ctx.moveTo(bx, by - 6); ctx.lineTo(bx + 5, by - 10); ctx.stroke()
      }
    } else rect(x, y, w, h, 4, '#55505d')
  }

  /* ───── characters ───── */
  function enemy(e: Enemy, g: Game, anim: number, light: (x: number, y: number, r: number, color: string, glow?: number) => void) {
    if (e.kind === 'boss') { boss(e, g, anim, light); return }
    const vehicle = e.kind === 'patinete' || e.kind === 'timbre'
    const flip = vehicle ? e.vx < 0 : e.x > g.mike.x
    const frame = reduced ? 0 : Math.floor(anim / 70 + e.id) % WALK_FRAMES
    const kind = e.kind, variant = e.id % 3, scale = (e.r / 14) * 0.72 * CHAR
    // Common zombis wear one of four shirts so a crowd reads as people, not clones.
    const d3 = castReady(), shirt = d3 && kind === 'pesado' ? e.id % SHIRTS.length : 0
    const b = blitFor(`z0|${kind}|${d3 ? shirt : variant}|${frame}|${e.r}|${d3 ? 3 : 2}`, scale, flip, 0, () => (shirt ? reshirt(castSprite(kind, frame, D3), SHIRTS[shirt]) : castSprite(kind, frame, D3)) ?? zombiSprite(kind, variant, frame))
    // A goofy little hop on every step so the crowd bounces instead of sliding.
    const hop = reduced || vehicle ? 0 : Math.abs(Math.sin(anim / 130 + e.id * 1.7)) * e.r * 0.22, fy = e.y + e.r * 0.7 - hop
    shadow(e.x, e.y + e.r * 0.7, e.r * 0.95 * (1 - hop / (e.r * 1.2)))
    alive.set(e.id, { b, x: e.x, y: fy })
    if (e.flash > 0 && !reduced) {
      // Hit pop: squash wide and short, a white burst on top and a 6-unit kick away from Mike (MM41, drawn only).
      const d = Math.hypot(e.x - g.mike.x, e.y - g.mike.y) || 1, kick = 6 * Math.min(1, e.flash / 0.08), kx = e.x + ((e.x - g.mike.x) / d) * kick, ky = fy + ((e.y - g.mike.y) / d) * kick
      blitSquash(b, kx, ky, 1.15, 0.86)
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.85; blitSquash(b, kx, ky, 1.15, 0.86); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1
    } else {
      if (lowQuality) blit(b, e.x, fy); else blitLit(b, e.x, fy, e.r * 2.2) // low mode skips the coloured lamp tint on the crowd
      if (e.flash > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.85; blit(b, e.x, fy); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1 }
    }
    const top = fy - b.ay / (dpr * zoom)
    if (e.kind === 'selfi' && e.state === 'aim') { ctx.fillStyle = '#ffffff'; circle(e.x + (flip ? -1 : 1) * e.r * 1.3, top + 4, 6 + Math.sin(anim / 50) * 2); ctx.fill(); light(e.x, top, 50, '#ffffff', 0.5) }
    if (e.kind === 'prestame') { ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#1a1220'; ctx.lineWidth = 3; ctx.font = DISPLAY(17); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const t = e.state === 'flee' ? '€' : '?'; ctx.strokeText(t, e.x, top - 8); ctx.fillText(t, e.x, top - 8) }
    if (e.kind === 'timbre' || e.kind === 'patinete') light(e.x + Math.sign(e.vx || 1) * e.r, e.y, 70, '#fff3b0', 0.2)
    if (e.maxHp > 40 && e.hp < e.maxHp) hpBar(e.x, top - 6, 34, e.hp / e.maxHp, '#ff5fa2')
  }

  function hpBar(x: number, y: number, w: number, k: number, color: string) {
    rect(x - w / 2 - 1, y - 1, w + 2, 7, 3, '#0b0910', 0)
    ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x - w / 2, y, w * Math.max(0, k), 5, 2.5); ctx.fill()
  }

  function boss(e: Enemy, g: Game, anim: number, light: (x: number, y: number, r: number, color: string, glow?: number) => void) {
    const hit = e.flash > 0
    if (e.state === 'segment' && bossesReady()) {
      const odd = (e.segment ?? 0) % 2, frame = reduced ? 0 : Math.floor(anim / 110 + (e.segment ?? 0)) % 4, k = e.r / 22 * 1.6
      const b = blitFor(`bs|${odd}|${frame}|${e.r}`, k, false, e.r * 0.9, () => bossSprite(odd ? 'seg-b' : 'seg-a', frame, 1)!)
      ctx.globalAlpha = 0.35; ctx.drawImage(soft('#000000', 0.7), e.x - e.r * 1.2, e.y + e.r * 1.6, e.r * 2.4, e.r * 0.9); ctx.globalAlpha = 1
      blitLit(b, e.x, e.y + e.r * 0.55, e.r)
      if (hit) flashBlit(b, e.x, e.y + e.r * 0.55)
      return
    }
    if (e.state === 'segment') {
      const step = reduced ? 0 : Math.sin(anim / 90 + (e.segment ?? 0)) * 4
      shadow(e.x, e.y + e.r * 0.7, e.r)
      ctx.strokeStyle = '#1a1220'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(e.x - 6, e.y + e.r * 0.4); ctx.lineTo(e.x - 6 + step, e.y + e.r * 0.9); ctx.moveTo(e.x + 6, e.y + e.r * 0.4); ctx.lineTo(e.x + 6 - step, e.y + e.r * 0.9); ctx.stroke()
      ctx.strokeStyle = '#86c06c'; ctx.lineWidth = 3; ctx.stroke()
      const odd = (e.segment ?? 0) % 2
      ctx.fillStyle = hit ? '#fff' : vgrad(e.y - e.r, e.y + e.r, odd ? '#ff6a4a' : '#ffe27a', odd ? '#b81f17' : '#d9a521')
      ctx.beginPath(); ctx.ellipse(e.x, e.y - 4, e.r, e.r * 0.85, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#1a1220'; ctx.lineWidth = 2.5; ctx.stroke()
      ctx.strokeStyle = odd ? '#ffd23f' : '#c8352b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(e.x, e.y - 4, e.r * 0.6, e.r * 0.5, 0, 0, Math.PI * 2); ctx.stroke()
      return
    }
    // Every boss stands on a pulsing red ring, so it reads as the threat at a glance.
    { const p = reduced ? 0.5 : 0.5 + 0.5 * Math.sin(anim / 220), rr = e.r * (1.5 + p * 0.15)
      ctx.strokeStyle = `rgba(255,74,61,${(0.45 + p * 0.35).toFixed(2)})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(e.x, e.y + e.r * 0.7, rr, rr * 0.45, 0, 0, Math.PI * 2); ctx.stroke()
      ctx.fillStyle = 'rgba(255,74,61,0.12)'; ctx.fill() }
    if (e.boss === 'dragon' && bossesReady()) {
      // The 3D head faces screen-right; mirror it when heading left so the light stays on top.
      const a = Math.atan2(e.vy, e.vx), r = e.r, left = Math.cos(a) < 0, frame = reduced ? 1 : Math.floor(anim / 120) % 4
      const s = dragonSprite(frame, r / 34 * 1.8)
      ctx.globalAlpha = 0.4; ctx.drawImage(soft('#000000', 0.7), e.x - r * 1.5, e.y + r * 1.5, r * 3, r * 1.1); ctx.globalAlpha = 1
      if (s) {
        ctx.save(); ctx.translate(e.x, e.y - 6); ctx.rotate(left ? a - Math.PI : a); if (left) ctx.scale(-1, 1)
        ctx.drawImage(s.canvas, -s.ax, -s.ay, s.w, s.h)
        if (hit) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.6; ctx.drawImage(s.canvas, -s.ax, -s.ay, s.w, s.h); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1 }
        ctx.restore()
      }
      light(e.x, e.y, 220, '#ff6a3a', 0.28)
    } else if (e.boss === 'dragon') {
      const a = Math.atan2(e.vy, e.vx), r = e.r
      shadow(e.x, e.y + r * 0.6, r * 1.3)
      ctx.save(); ctx.translate(e.x, e.y - 6); ctx.rotate(a); if (Math.cos(a) < 0) ctx.scale(1, -1)
      const jaw = reduced ? 0.2 : 0.2 + Math.abs(Math.sin(anim / 160)) * 0.25
      // Horns and whiskers behind.
      ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-r * 0.3, -r * 0.6); ctx.quadraticCurveTo(-r * 0.9, -r * 1.4, -r * 1.3, -r * 1.2); ctx.moveTo(-r * 0.1, -r * 0.7); ctx.quadraticCurveTo(-r * 0.4, -r * 1.5, -r * 0.8, -r * 1.6); ctx.stroke()
      ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(r * 1.1, r * 0.1); ctx.quadraticCurveTo(r * 1.8 + Math.sin(anim / 200) * 6, r * 0.6, r * 1.4, r * 1.1); ctx.moveTo(r * 1.1, -r * 0.1); ctx.quadraticCurveTo(r * 1.8 + Math.cos(anim / 200) * 6, -r * 0.6, r * 1.4, -r * 1.1); ctx.stroke()
      // Lower jaw.
      ctx.save(); ctx.rotate(jaw)
      ctx.fillStyle = hit ? '#fff' : '#b81f17'; ctx.beginPath(); ctx.ellipse(r * 0.6, r * 0.25, r * 0.8, r * 0.35, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#1a1220'; ctx.lineWidth = 3; ctx.stroke()
      ctx.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(r * (0.2 + i * 0.28), r * 0.05); ctx.lineTo(r * (0.32 + i * 0.28), r * 0.05); ctx.lineTo(r * (0.26 + i * 0.28), -r * 0.12); ctx.fill() }
      ctx.restore()
      // Head.
      const hg = ctx.createRadialGradient(-r * 0.2, -r * 0.4, 4, 0, 0, r * 1.4); hg.addColorStop(0, hit ? '#fff' : '#ff6a4a'); hg.addColorStop(1, hit ? '#fff' : '#a81f17')
      ctx.fillStyle = hg; ctx.beginPath(); ctx.ellipse(0, -r * 0.1, r * 1.15, r * 0.85, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#1a1220'; ctx.lineWidth = 3.5; ctx.stroke()
      ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.ellipse(r * 0.75, -r * 0.05, r * 0.5, r * 0.4, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
      ctx.fillStyle = '#1a1220'; circle(r * 1.05, -r * 0.2, 3); ctx.fill(); circle(r * 1.05, r * 0.1, 3); ctx.fill()
      ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.moveTo(-r * 1.1, -r * 0.3); for (let i = 0; i < 5; i++) ctx.lineTo(-r * 1.1 + i * r * 0.35, -r * (i % 2 ? 0.95 : 0.75)); ctx.lineTo(r * 0.3, -r * 0.6); ctx.closePath(); ctx.fill(); ctx.stroke()
      // Eye: big, droopy and a bit silly.
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(r * 0.25, -r * 0.45, r * 0.3, r * 0.26, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
      ctx.fillStyle = '#1a1220'; circle(r * 0.32, -r * 0.4, r * 0.12); ctx.fill()
      ctx.fillStyle = '#a81f17'; ctx.fillRect(r * 0.0, -r * 0.72, r * 0.55, r * 0.14)
      ctx.restore()
      light(e.x, e.y, 220, '#ff6a3a', 0.28)
    } else if (e.boss === 'tapon') {
      const r = e.r, charging = e.state === 'charge', aiming = e.state === 'aim'
      if (aiming && e.aimX !== undefined && e.aimY !== undefined) {
        const a = Math.atan2(e.aimY - e.y, e.aimX - e.x)
        ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(a)
        const k = Math.max(0, Math.min(1, 1 - e.timer / (e.raged ? 0.6 : 0.85)))
        ctx.fillStyle = 'rgba(255,59,48,.12)'; ctx.fillRect(0, -r * 0.8, 560, r * 1.6)
        ctx.fillStyle = 'rgba(255,59,48,.35)'; ctx.fillRect(0, -r * 0.8, 560 * k, r * 1.6)
        ctx.strokeStyle = '#FF3B30'; ctx.lineWidth = 3; ctx.strokeRect(0, -r * 0.8, 560, r * 1.6)
        ctx.restore()
      }
      const face = e.vx < 0 || (aiming && (e.aimX ?? 0) < e.x)
      if (bossesReady()) {
        const name: BossSpriteName = charging ? 'tapon-rojo' : 'tapon', frame = reduced ? 0 : Math.floor(anim / (charging ? 45 : 130)) % 4
        // MM43: about three Mike-heights long (was 1.6), from a 3.2 px-per-unit render so it stays sharp.
        const b = blitFor(`bt|${name}|${frame}|${r}`, (r / 44) * 1.95, face, r * 1.5, () => bossSprite(name, frame, 1)!)
        blitLit(b, e.x, e.y + r * 0.75, r * 2.6)
        if (hit) flashBlit(b, e.x, e.y + r * 0.75)
      } else {
      shadow(e.x, e.y + r * 0.7, r * 1.4)
      ctx.save(); ctx.translate(e.x, e.y); if (face) ctx.scale(-1, 1)
      const bounce = charging && !reduced ? Math.sin(anim / 40) * 2 : 0
      ctx.translate(0, bounce)
      // Body, roof, windows.
      rect(-r * 1.35, -r * 0.35, r * 2.7, r * 0.95, 12, hit ? '#fff' : vgrad(-r * 0.4, r * 0.6, charging ? '#ff7a5a' : '#f2c230', charging ? '#c03a20' : '#b8860b'), 3)
      rect(-r * 0.75, -r * 0.95, r * 1.45, r * 0.7, 14, hit ? '#fff' : charging ? '#e0553a' : '#e0b030', 3)
      ctx.fillStyle = '#9fd6ff'; ctx.beginPath(); ctx.roundRect(-r * 0.62, -r * 0.85, r * 0.55, r * 0.5, 6); ctx.roundRect(r * 0.02, -r * 0.85, r * 0.55, r * 0.5, 6); ctx.fill()
      ctx.fillStyle = '#86c06c'; circle(-r * 0.32, -r * 0.6, r * 0.2); ctx.fill()
      ctx.fillStyle = '#fff'; circle(-r * 0.27, -r * 0.65, 4); ctx.fill(); ctx.fillStyle = '#1a1220'; circle(-r * 0.25, -r * 0.64, 2); ctx.fill()
      // Wheels, plate, headlight.
      for (const wx of [-r * 0.85, r * 0.85]) { ctx.fillStyle = '#1a1220'; circle(wx, r * 0.6, r * 0.28); ctx.fill(); ctx.fillStyle = '#8a8496'; circle(wx, r * 0.6, r * 0.12); ctx.fill() }
      rect(-r * 0.3, r * 0.15, r * 0.6, r * 0.25, 2, '#f3efe4', 1.5)
      ctx.fillStyle = '#1b2a6b'; ctx.font = DISPLAY(Math.round(r * 0.2)); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('M-30', 0, r * 0.28)
      ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.ellipse(r * 1.28, -r * 0.08, 6, 9, 0, 0, Math.PI * 2); ctx.fill()
      ctx.restore()
      }
      light(e.x + (face ? -1 : 1) * r * 1.6, e.y, 160, '#fff3b0', 0.4)
      if (!reduced && Math.sin(anim / 90) > 0.5) { floatText('¡PIIII!', e.x, e.y - r * 1.2, 20, '#ffd23f') }
    } else {
      // Mid bosses: a giant zombi with a prop.
      const s = zombi(e.boss === 'banderin' ? 'guia' : 'foto', e.id, reduced ? 0 : Math.floor(anim / 85) % WALK_FRAMES), scale = (e.r / 14) * 1.0 * CHAR, flip = e.x > g.mike.x
      shadow(e.x, e.y + e.r * 0.6, e.r * 1.1)
      sprite(s, e.x, e.y + e.r * 0.7, scale, flip)
      if (hit) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5; sprite(s, e.x, e.y + e.r * 0.7, scale, flip); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1 }
      if (e.boss === 'turista') {
        const mx = e.x + (flip ? -1 : 1) * e.r * 0.2, my = e.y - e.r * 0.2
        rect(mx - 22, my - 14, 44, 30, 3, '#efe6cf', 2); ctx.strokeStyle = '#ff5fa2'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(mx - 16, my - 6); ctx.quadraticCurveTo(mx, my + 10, mx + 16, my - 2); ctx.stroke()
        ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(mx - 7, my - 14); ctx.lineTo(mx - 7, my + 16); ctx.moveTo(mx + 7, my - 14); ctx.lineTo(mx + 7, my + 16); ctx.stroke()
      }
      light(e.x, e.y, 150, e.boss === 'banderin' ? '#ff4a3d' : '#ffd23f', 0.3)
    }
  }

  // Sector 0 is screen-right, counting clockwise (screen y points down): E, SE, S, SW, W, NW, N, NE.
  const MIKE_DIRS: [CastName, CastName, boolean][] = [['mike', 'mikeidlee', false], ['mikese', 'mikeidlese', false], ['mikes', 'mikeidle', false], ['mikese', 'mikeidlese', true], ['mike', 'mikeidlee', true], ['mikene', 'mikeidlene', true], ['miken', 'mikeidlen', false], ['mikene', 'mikeidlene', false]]
  const dir8 = (a: number) => ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8
  function mike(g: Game, anim: number, now: number, light: (x: number, y: number, r: number, color: string, glow?: number) => void) {
    const m = g.mike, moving = Math.hypot(g.input.x, g.input.y) > 0.1 && g.phase === 'playing' && m.rooted <= 0
    const frame = moving && !reduced ? Math.floor(now / 62) % WALK_FRAMES : 0
    g0x = m.x; g0y = m.y
    // In trouble: sweat drops fly off his head.
    if (!reduced && m.hp / m.maxHp < 0.3 && g.phase === 'playing' && Math.random() < 0.06) particle('spark', m.x + (Math.random() - 0.5) * 14, m.y - 40, 70, 0.4, 2.5, '#8fd8ff', -Math.PI / 2 + (Math.random() - 0.5) * 1.6)
    // Little dust puffs at his heels while he runs.
    if (moving && !reduced && now - lastDust > 150) { lastDust = now; particle('smoke', m.x - m.face * 6, m.y + 13, 22, 0.45, 3.5, 'rgba(236,210,170,0.6)', m.face > 0 ? Math.PI : 0) }
    // Money aura on the floor.
    const pulse = reduced ? 1 : 1 + Math.sin(anim / 300) * 0.08
    // Hero halo (MM41): a warm yellow pool on the floor, about 1.3 x 0.45 of his height, so the eye finds him first.
    ctx.globalAlpha = 0.5; ctx.drawImage(soft('#ffd23f', 0.3), m.x - 58 * pulse, m.y + 12 - 20 * pulse, 116 * pulse, 40 * pulse); ctx.globalAlpha = 1
    ctx.fillStyle = 'rgba(10,6,16,.45)'; ctx.beginPath(); ctx.ellipse(m.x, m.y + 12, 15, 5.5, 0, 0, Math.PI * 2); ctx.fill()
    ctx.strokeStyle = 'rgba(255,210,63,.55)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(m.x, m.y + 12, 34 * pulse, 12 * pulse, 0, 0, Math.PI * 2); ctx.stroke()
    const blink = m.invuln > 0 && !g.wave && !reduced && Math.floor(now / 70) % 2 === 0
    if (blink) ctx.globalAlpha = 0.45
    const ready = face.complete && face.naturalWidth > 0
    // Standing still: the 3D Mike breathes and faces the camera instead of freezing mid-stride.
    const idle = !moving && castReady(), idleFrame = reduced ? 0 : Math.floor(now / 190) % WALK_FRAMES
    // MM48: Mike faces one of 8 directions: where he walks, or, standing still, where he last threw a bill.
    if (moving) mdir = dir8(Math.atan2(g.input.y, g.input.x))
    else if (now - aimAt < 1200) mdir = dir8(aimA)
    if (now - winAt < 4000) mdir = 2 // victory: he turns to the camera
    const [walkRow, idleRow, flip] = MIKE_DIRS[mdir]
    // MM48 body language, drawn only: a 120 ms lean into every bill he throws, a 250 ms knock back
    // with a red flash when hit, and a little hop of joy after a win.
    let ox = 0, oy = 0
    if (!reduced) {
      const kt = (now - aimAt) / 120; if (kt < 1) { ox += Math.cos(aimA) * 3 * (1 - kt); oy += Math.sin(aimA) * 3 * (1 - kt) }
      const ht = (now - hurtAt) / 250; if (ht < 1) { ox += Math.cos(hurtA) * 5 * (1 - ht); oy += Math.sin(hurtA) * 5 * (1 - ht) }
      const wt = (now - winAt) / 1000; if (wt < 3) oy -= Math.abs(Math.sin(wt * Math.PI * 2)) * 10
    }
    const mb = !castReady() ? blitFor(`m|${frame}|${ready ? 1 : 0}|2`, 0.8 * CHAR, m.face < 0, 18, () => mikeSprite(frame, ready ? face : null))
      : idle ? blitFor(`mi|${idleRow}|${idleFrame}`, 0.8 * CHAR, flip, 18, () => castSprite(idleRow, idleFrame, 1.18)!)
      : blitFor(`m|${walkRow}|${frame}`, 0.8 * CHAR, flip, 18, () => castSprite(walkRow, frame, 1.18)!)
    blitLit(mb, m.x + ox, m.y + 14 + oy, 40); mikeBlit = mb
    if (now - hurtAt < 160) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5; blit({ canvas: tinted(mb, '#ff4d5e'), ax: mb.ax, ay: mb.ay }, m.x + ox, m.y + 14 + oy); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over' }
    ctx.globalAlpha = 1
    light(m.x, m.y, 330, '#ffe7a8', 0.18)
    if (m.rooted > 0) { floatText('POSANDO', m.x, m.y - 56, 16, '#ffffff') }
  }

  function shot(s: Shot, anim: number, light: (x: number, y: number, r: number, color: string, glow?: number) => void) {
    const { kind, x, y, vx, vy } = s
    if (kind === 'billete') {
      const sp = Math.hypot(vx, vy) || 1, ux = vx / sp, uy = vy / sp
      for (let i = 3; i >= 1; i--) { ctx.globalAlpha = 0.16 * (4 - i); sprite(bill, x - ux * i * 12, y - uy * i * 12, 1.1, false, Math.atan2(vy, vx)) }
      ctx.globalAlpha = 1; sprite(bill, x, y, 1.35, false, Math.atan2(vy, vx) + Math.sin(anim / 60 + s.id) * 0.3)
      return
    }
    if (kind === 'moneda') { ctx.save(); ctx.translate(x, y); ctx.scale(Math.abs(Math.cos(anim / 70 + s.id)) * 0.8 + 0.2, 1); ctx.drawImage(coin.canvas, -9, -9, 18, 18); ctx.restore(); light(x, y, 30, '#ffd23f', 0.3); return }
    if (kind === 'maletin') {
      const arc = s.t && s.total ? s.t / s.total : 0, h = Math.sin(arc * Math.PI) * 60
      shadow(x, y + 4, 10 * (1 - h / 120))
      ctx.save(); ctx.translate(x, y - h); ctx.rotate(reduced ? 0 : arc * 6)
      rect(-13, -9, 26, 18, 3, vgrad(-9, 9, '#8a5a2a', '#5a3515'), 2); rect(-5, -13, 10, 5, 2, '#ffd23f', 1.5); ctx.fillStyle = '#ffd23f'; ctx.fillRect(-2, -2, 4, 4)
      ctx.restore(); return
    }
    if (s.from !== 'zombi') return
    if (kind === 'flash') { ctx.fillStyle = '#ffffff'; circle(x, y, 8); ctx.fill(); ctx.fillStyle = '#6bd5ff'; circle(x, y, 4); ctx.fill(); light(x, y, 50, '#ffffff', 0.5) }
    else if (kind === 'mapa') { ctx.save(); ctx.translate(x, y); ctx.rotate(anim / 150); rect(-8, -7, 16, 14, 2, '#efe6cf', 1.5); ctx.fillStyle = '#ff5fa2'; ctx.fillRect(-1, -7, 2, 14); ctx.restore() }
    else if (kind === 'claxon') { ctx.lineWidth = 3; ctx.strokeStyle = '#ff3b30'; for (let i = 0; i < 3; i++) { ctx.globalAlpha = 1 - i * 0.3; ctx.beginPath(); ctx.arc(x, y, 5 + i * 5, -0.8, 0.8); ctx.stroke() } ctx.globalAlpha = 1; light(x, y, 40, '#ff3b30', 0.3) }
    else if (kind === 'banderin') { ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(vy, vx)); ctx.fillStyle = '#ff4a3d'; ctx.strokeStyle = '#1a1220'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-8, -8); ctx.lineTo(10, 0); ctx.lineTo(-8, 8); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); light(x, y, 36, '#ff4a3d', 0.35) }
    else { const fl = reduced ? 1 : 1 + Math.sin(anim / 40 + s.id) * 0.2; ctx.fillStyle = '#ff8a1f'; circle(x, y, 8 * fl); ctx.fill(); ctx.fillStyle = '#ffe27a'; circle(x, y, 4 * fl); ctx.fill(); light(x, y, 60, '#ff8a1f', 0.5) }
  }

  /* ───── light ───── */
  // Ambient motes: dust in Madrid, a light snowfall in Beijing.
  const motes = Array.from({ length: 26 }, (_, i) => ({ x: Math.random() * 600, y: Math.random() * 900, vx: (Math.random() - 0.5) * 14, vy: -4 - Math.random() * 10, ph: i * 1.7, init: false }))
  function lightMap(g: Game, cx: number, cy: number, vw: number, vh: number, dt: number, anim: number) {
    // Low-resolution layers: the night (with light holes, drifting fog and vignette) darkens the scene;
    // the bloom layer is blended with "screen", so lamps, money and sparks really glow.
    const lw = lightCanvas.width, lh = lightCanvas.height, k = (zoom * lw) / cssW
    lx.setTransform(1, 0, 0, 1, 0, 0); lx.globalCompositeOperation = 'source-over'
    lx.clearRect(0, 0, lw, lh); lx.fillStyle = NIGHT; lx.fillRect(0, 0, lw, lh)
    if (!lowQuality) for (let i = 0; i < 3; i++) {
      const fx0 = ((i * 977 - cx * 0.6 + anim * 0.004 * (i + 1)) % (lw * 2) + lw * 2) % (lw * 2) - lw * 0.5, fy0 = lh * (0.2 + i * 0.3) + Math.sin(anim / 4000 + i) * 20
      lx.globalAlpha = 0.16; lx.drawImage(soft('#6a3050', 0.4), fx0 - lw * 0.6, fy0 - lh * 0.18, lw * 1.2, lh * 0.36)
    }
    lx.globalAlpha = 1
    lx.globalCompositeOperation = 'destination-out'
    for (const l of lights) {
      const x = (l.x - cx) * k, y = (l.y - cy) * k, r = l.r * k
      lx.drawImage(soft('#000000'), x - r, y - r, r * 2, r * 2)
    }
    lx.globalCompositeOperation = 'source-over'
    if (vignette) { lx.fillStyle = vignette; lx.fillRect(0, 0, lw, lh) }
    if (lowQuality) {
      for (const l of lights) if (l.glow > 0.19) { const x = (l.x - cx) * k, y = (l.y - cy) * k, r = l.r * k * 0.6; lx.globalAlpha = Math.min(1, l.glow * 0.75); lx.drawImage(soft(l.color, 0.35), x - r, y - r, r * 2, r * 2) }
      lx.globalAlpha = 1
      return
    }
    bx.setTransform(1, 0, 0, 1, 0, 0); bx.clearRect(0, 0, lw, lh)
    for (const l of lights) {
      if (l.glow <= 0.19) continue
      const x = (l.x - cx) * k, y = (l.y - cy) * k, r = l.r * k * 0.55
      bx.globalAlpha = Math.min(1, l.glow * 1.3); bx.drawImage(soft(l.color, 0.25), x - r, y - r, r * 2, r * 2)
    }
    // Sky: golden-hour sun from the top left in Madrid, a cold blue winter dusk in Beijing.
    { const pek = g.city.id === 'pekin', key = `${lw}x${lh}${pek}`
      if (skyKey !== key) { skyKey = key; skyGrad = bx.createLinearGradient(0, 0, lw * 0.7, lh); skyGrad.addColorStop(0, pek ? 'rgba(255,96,64,0.22)' : 'rgba(255,150,60,0.30)'); skyGrad.addColorStop(0.55, 'rgba(0,0,0,0)') }
      bx.globalAlpha = 1; bx.fillStyle = skyGrad!; bx.fillRect(0, 0, lw, lh) }
    if (!reduced) {
      const pekin = g.city.id === 'pekin'
      for (const p of motes) {
        if (!p.init) { p.x = cx + Math.random() * vw; p.y = cy + Math.random() * vh; p.init = true }
        if (pekin) { p.x += (p.vx * 0.6 + Math.sin(anim / 900 + p.ph) * 14) * dt; p.y += (34 + (p.ph % 3) * 10) * dt } else { p.x += p.vx * dt; p.y += p.vy * dt }
        if (p.x < cx - 40) p.x += vw + 80; else if (p.x > cx + vw + 40) p.x -= vw + 80
        if (p.y < cy - 40) p.y += vh + 80; else if (p.y > cy + vh + 40) p.y -= vh + 80
        const tw = 0.5 + 0.5 * Math.sin(anim / 500 + p.ph), size = (pekin ? 2.6 + (p.ph % 3) : 4) * k * 3
        bx.globalAlpha = pekin ? 0.35 + tw * 0.2 : 0.12 + tw * 0.25
        bx.drawImage(soft(pekin ? '#f4f8ff' : '#ffe7a8', pekin ? 0.55 : 0.2), (p.x - cx) * k - size / 2, (p.y - cy) * k - size / 2, size, size)
      }
    }
    bx.globalAlpha = 1
  }
  // Soft round gradients are baked once and stretched, instead of building gradients every frame.
  const softCache = new Map<string, HTMLCanvasElement>()
  function soft(color: string, mid = 0.5) {
    const key = `${color}|${mid}`
    let c = softCache.get(key)
    if (!c) {
      c = document.createElement('canvas'); c.width = c.height = 64
      const x = c.getContext('2d')!, gr = x.createRadialGradient(32, 32, 0, 32, 32, 32)
      gr.addColorStop(0, hexA(color, 1)); gr.addColorStop(mid, hexA(color, 0.6)); gr.addColorStop(1, hexA(color, 0))
      x.fillStyle = gr; x.fillRect(0, 0, 64, 64); softCache.set(key, c)
    }
    return c
  }
  function hexA(hex: string, a: number) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a.toFixed(3)})` }

  /* ───── text ───── */
  let viewL = -Infinity, viewR = Infinity, viewT = -Infinity // viewT: highest point a bubble may reach (below the HUD and any sign)
  /** Splits a line in two at the space nearest the middle when it is wider than max. */
  function wrap(text: string, max: number) {
    if (ctx.measureText(text).width <= max) return [text]
    const mid = text.length / 2; let best = -1
    for (let i = 0; i < text.length; i++) if (text[i] === ' ' && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i
    return best < 0 ? [text] : [text.slice(0, best), text.slice(best + 1)]
  }
  function bubble(f: Fx, k: number) {
    const pop = reduced ? 1 : Math.min(1, f.t / 0.12) * (k < 0.1 ? 1.1 : 1)
    let y = f.y - (reduced ? 0 : k * 16)
    ctx.globalAlpha = k > 0.78 ? (1 - k) * 4.5 : 1
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    if (f.big) {
      ctx.save(); ctx.translate(f.x, y); ctx.scale(pop, pop)
      floatText(f.text ?? '', 0, 0, 30, f.color); ctx.restore()
    } else {
      // Long lines (legends) wrap onto two rows and the bubble stays inside the screen.
      ctx.font = BODY(13)
      const lines = wrap(f.text ?? '', 180), w = Math.max(...lines.map(l => ctx.measureText(l).width)) + 20, h = 12 + lines.length * 15
      y = Math.max(y, viewT + h - 13)
      const half = w / 2 * pop, x = Math.min(Math.max(f.x, viewL + half + 6), viewR - half - 6), tail = Math.max(-w / 2 + 14, Math.min(w / 2 - 14, f.x - x))
      ctx.save(); ctx.translate(x, y); ctx.scale(pop, pop)
      ctx.fillStyle = '#fff8ec'; ctx.strokeStyle = INK; ctx.lineWidth = 2
      ctx.beginPath(); ctx.roundRect(-w / 2, 13 - h, w, h, 12); ctx.moveTo(tail - 6, 12); ctx.lineTo(tail - 2, 22); ctx.lineTo(tail + 6, 12); ctx.fill(); ctx.stroke()
      ctx.fillStyle = '#fff8ec'; ctx.fillRect(tail - 5, 10, 10, 4)
      ctx.fillStyle = INK; lines.forEach((l, i) => ctx.fillText(l, 0, 1 - (lines.length - 1 - i) * 15))
      ctx.restore()
    }
    ctx.globalAlpha = 1
  }

  /** A small sign at the top when Mike walks into another neighbourhood. */
  function districtToast(dt: number) {
    if (!barrioToast) return
    barrioToast.t += dt
    const T = 2.4, t = barrioToast.t
    if (t > T) { barrioToast = null; return }
    const a = Math.min(1, t / 0.25, (T - t) / 0.4), y = hudBottom(performance.now()) + 30 + (reduced ? 0 : (1 - Math.min(1, t / 0.25)) * -20)
    ctx.save(); ctx.globalAlpha = Math.max(0, a); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.font = DISPLAY(22)
    const w = Math.max(150, ctx.measureText(barrioToast.text).width + 40)
    ctx.fillStyle = 'rgba(11,9,16,.78)'; ctx.beginPath(); ctx.roundRect(cssW / 2 - w / 2, y - 24, w, 50, 12); ctx.fill()
    ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 1.5; ctx.stroke()
    ctx.font = BODY(10); ctx.letterSpacing = '2px'; ctx.fillStyle = '#a69fb3'; ctx.fillText('BARRIO', cssW / 2, y - 11); ctx.letterSpacing = '0px'
    ctx.font = DISPLAY(22); ctx.fillStyle = '#ffffff'; ctx.fillText(barrioToast.text, cssW / 2, y + 9)
    ctx.restore()
  }

  /** How far down the floating HUD reaches over the canvas (MM35), so banners and toasts sit just below it. */
  let hudInset = 12, hudInsetAt = -1
  function hudBottom(now: number) {
    if (now - hudInsetAt < 500) return hudInset
    hudInsetAt = now
    const hud = canvas.closest('.mike-game')?.querySelector('.mike-hud'), top = canvas.getBoundingClientRect().top
    hudInset = hud ? Math.max(12, hud.getBoundingClientRect().bottom - top + 10) : 12
    return hudInset
  }
  function cineBars() {
    const t = 2.2 - cine, w = t < 0.3 ? t / 0.3 : cine < 0.4 ? cine / 0.4 : 1, h = 40 * w
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, cssW, h); ctx.fillRect(0, cssH - h, cssW, h)
  }
  function bossBanner(dt: number) {
    if (!banner) return
    banner.t += dt
    const T = 2.6, t = banner.t
    if (t > T) { banner = null; return }
    // A pill that drops in at the top of the play area and leaves the centre free.
    const inK = Math.min(1, t / 0.25), outK = t > T - 0.3 ? (T - t) / 0.3 : 1
    const ease = 1 - Math.pow(1 - inK, 3), w = Math.min(cssW - 24, 360), h = 50, x = (cssW - w) / 2
    const top = hudBottom(performance.now()), y = reduced ? top : -h + ease * (h + top)
    ctx.globalAlpha = outK
    ctx.fillStyle = 'rgba(14,10,20,.92)'; ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill()
    ctx.strokeStyle = banner.color; ctx.lineWidth = 2.5; ctx.stroke()
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.font = BODY(10); ctx.letterSpacing = '2px'; ctx.fillStyle = banner.color; ctx.fillText(banner.kicker, cssW / 2, y + 14); ctx.letterSpacing = '0px'
    const size = Math.min(22, (w - 30) / Math.max(8, banner.text.length) * 1.8)
    ctx.font = DISPLAY(Math.round(size)); ctx.lineWidth = 4; ctx.strokeStyle = '#0b0910'; ctx.strokeText(banner.text, cssW / 2, y + 33)
    ctx.fillStyle = '#ffd23f'; ctx.fillText(banner.text, cssW / 2, y + 33)
    ctx.globalAlpha = 1
  }

  /** Game time to advance this frame: zero while a hit-stop is running (reduced motion: never). */
  /** Real seconds in, seconds of game out. Whatever is drawn moves at that same pace. */
  function hitStop(dt: number) {
    if (opens > 0 && (opens -= dt) <= 0) { jolt(0.4, 10) }
    if (freeze > 0) { freeze -= dt; return flow = 0 }
    if (slow > 0) { slow -= dt; flow = slowK; return dt * slowK }
    flow = 1; return dt
  }
  return { resize, consume, draw, destroy, hitStop }
}
