import * as THREE from 'three'
import { inPark, MAP, PARKS, ROADS, ROAD_HALF, WALK, type City } from './cities.ts'
import { seeded } from './engine.ts'

/** How far the asphalt sits below the pavement, in game units. */
export const KERB = 5
/** Height of the street under a point: the pavements slope down into the road over a few units. */
export function groundAt(x: number, y: number) {
  let far = 1e9
  for (const r of ROADS) far = Math.min(far, Math.abs(x - r), Math.abs(y - r))
  return x < 0 || y < 0 || x > MAP || y > MAP ? 0 : -KERB * Math.max(0, Math.min(1, (ROAD_HALF + 6 - far) / 12))
}

const TILES = ['adoquin', 'acera', 'asfalto', 'losa', 'ladrillo', 'cesped', 'albero'] as const
type Tile = typeof TILES[number]
/** Tint each paving is pulled towards, how much of its own contrast it keeps, and the size of one repeat. */
const LOOK: Record<'madrid' | 'pekin', Partial<Record<Tile, [string, number, number]>>> = {
  madrid: { adoquin: ['#cfb696', .36, 104], acera: ['#e4d3b8', .4, 104], asfalto: ['#5d5866', .5, 190], ladrillo: ['#c98a63', .5, 110], cesped: ['#6fae55', .55, 170], albero: ['#e8c78c', .5, 150] },
  pekin: { losa: ['#a39aa8', .42, 110], ladrillo: ['#b4604c', .4, 96], acera: ['#c3b6b4', .5, 120], asfalto: ['#4c495a', .5, 190], cesped: ['#5c9a5a', .55, 170], albero: ['#d9b98c', .5, 150] },
}
export type Ground = { group: THREE.Group; ready: Promise<void>; dispose: () => void }

/** The streets of a city as real geometry: raised blocks, sunk avenues with kerbs, parks and the central plaza. */
export function buildGround(city: City, anisotropy: number): Ground {
  const madrid = city.id === 'madrid', group = new THREE.Group(), trash: { dispose: () => void }[] = [], C = MAP / 2, OUT = 900
  const keep = <T extends { dispose: () => void }>(o: T) => { trash.push(o); return o }
  const maps = {} as Record<Tile, { material: THREE.MeshLambertMaterial; repeat: number }>
  const canvases = {} as Record<Tile, { c: HTMLCanvasElement; t: THREE.CanvasTexture }>
  for (const name of TILES) {
    const look = LOOK[city.id][name] ?? LOOK.madrid[name] ?? ['#999999', .5, 120] as const, c = document.createElement('canvas'); c.width = c.height = 256
    const g = c.getContext('2d')!; g.fillStyle = look[0]; g.fillRect(0, 0, 256, 256)
    const t = keep(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = anisotropy
    const material = keep(new THREE.MeshLambertMaterial({ map: t }))
    // Broad soft patches of sun and wear, so a big square never reads as one repeated tile.
    material.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vGround;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround = (modelMatrix * vec4(position, 1.)).xz;')
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vGround;
        float hash2(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
        float soft2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash2(i), hash2(i + vec2(1., 0.)), f.x), mix(hash2(i + vec2(0., 1.)), hash2(i + 1.), f.x), f.y); }`)
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= .84 + .3 * (soft2(vGround / 260.) * .65 + soft2(vGround / 70.) * .35);')
    }
    material.customProgramCacheKey = () => 'mm-ground'
    maps[name] = { material, repeat: look[2] }; canvases[name] = { c, t }
  }
  const plain = (color: string) => keep(new THREE.MeshLambertMaterial({ color })), paintMat = (color: string, opacity: number) => keep(new THREE.MeshLambertMaterial({ color, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }))
  /** A flat rectangle whose texture is laid out in world units, so neighbours always match. */
  const slab = (name: Tile | THREE.Material, x0: number, y0: number, x1: number, y1: number, h: number, order = 0) => {
    const g = keep(new THREE.PlaneGeometry(x1 - x0, y1 - y0).rotateX(-Math.PI / 2)); g.translate((x0 + x1) / 2, h, (y0 + y1) / 2)
    const tile = typeof name === 'string' ? maps[name] : null
    if (tile) world(g, tile.repeat)
    const o = new THREE.Mesh(g, tile ? tile.material : name as THREE.Material); o.receiveShadow = true; o.renderOrder = order; o.matrixAutoUpdate = false; group.add(o); return o
  }
  const world = (g: THREE.BufferGeometry, repeat: number) => { const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / repeat, -p.getZ(i) / repeat) }
  const box = keep(new THREE.BoxGeometry(1, 1, 1)), block = (m: THREE.Material, x: number, y: number, w: number, d: number, h: number, base = 0) => { const o = new THREE.Mesh(box, m); o.scale.set(w, h, d); o.position.set(x, base + h / 2, y); o.castShadow = h > 8; o.receiveShadow = true; o.updateMatrix(); o.matrixAutoUpdate = false; group.add(o) }

  const floor: Tile = madrid ? 'adoquin' : 'losa', walk: Tile = madrid ? 'acera' : 'ladrillo', H = ROAD_HALF, W = WALK, kerb = plain(madrid ? '#efe6d6' : '#cfc6c4')
  // Blocks between the avenues, each with its pavement border and a kerb of light stone.
  const cuts = [-OUT, ...ROADS.flatMap(r => [r - H, r + H]), MAP + OUT]
  for (let i = 0; i < 6; i += 2) for (let j = 0; j < 6; j += 2) {
    const x0 = cuts[i], x1 = cuts[i + 1], y0 = cuts[j], y1 = cuts[j + 1], l = i ? W : 0, r = i < 4 ? W : 0, t = j ? W : 0, b = j < 4 ? W : 0
    slab(floor, x0 + l, y0 + t, x1 - r, y1 - b, 0)
    if (l) slab(walk, x0, y0, x0 + W, y1, 0); if (r) slab(walk, x1 - W, y0, x1, y1, 0)
    if (t) slab(walk, x0 + l, y0, x1 - r, y0 + W, 0); if (b) slab(walk, x0 + l, y1 - W, x1 - r, y1, 0)
    if (l) block(kerb, x0 + 3, (y0 + y1) / 2, 6, y1 - y0, KERB + 1.2, -KERB); if (r) block(kerb, x1 - 3, (y0 + y1) / 2, 6, y1 - y0, KERB + 1.2, -KERB)
    if (t) block(kerb, (x0 + x1) / 2, y0 + 3, x1 - x0, 6, KERB + 1.2, -KERB); if (b) block(kerb, (x0 + x1) / 2, y1 - 3, x1 - x0, 6, KERB + 1.2, -KERB)
  }
  for (const r of ROADS) { slab('asfalto', -OUT, r - H, MAP + OUT, r + H, -KERB); let a = -OUT; for (const q of [...ROADS, MAP + OUT + H]) { slab('asfalto', r - H, a, r + H, q - H, -KERB); a = q + H } }
  // Road paint: one mesh for every dash and one for every zebra stripe.
  const paint = (material: THREE.Material, list: [number, number, number, number][]) => { const m = keep(new THREE.InstancedMesh(keep(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), material, list.length)), t = new THREE.Matrix4(); list.forEach(([x, y, w, d], i) => m.setMatrixAt(i, t.makeScale(w, 1, d).setPosition(x, -KERB + .3, y))); m.receiveShadow = true; m.frustumCulled = false; m.renderOrder = 1; group.add(m) }
  const dashes: [number, number, number, number][] = [], zebra: [number, number, number, number][] = [], far = (t: number, d: number) => ROADS.every(q => Math.abs(t - q) > d)
  for (const r of ROADS) for (let t = -OUT; t < MAP + OUT; t += 80) if (far(t + 20, H + W + 70)) dashes.push([t + 20, r, 40, 5], [r, t + 20, 5, 40])
  for (const a of ROADS) for (const b of ROADS) for (const s of [-1, 1]) for (let k = -H + 11; k < H - 6; k += 16) zebra.push([b + s * (H + W + 26), a + k, 44, 9], [a + k, b + s * (H + W + 26), 9, 44])
  paint(paintMat(madrid ? '#fbf4e4' : '#ffd86a', .9), dashes); paint(paintMat('#fbf6ea', .92), zebra)

  const label = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = keep(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = anisotropy; const go = () => { const g = c.getContext('2d')!; g.clearRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; draw(g); t.needsUpdate = true }; go(); void document.fonts?.load("40px 'MM Display'").then(go).catch(() => {}); return t }
  const decal = (map: THREE.Texture, x: number, y: number, w: number, d: number, h: number, turn = 0, opacity = 1) => { const o = new THREE.Mesh(keep(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2)), keep(new THREE.MeshLambertMaterial({ map, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }))); o.position.set(x, h, y); o.rotation.y = turn; o.renderOrder = 2; o.receiveShadow = true; group.add(o) }
  // Street names painted on the asphalt.
  ROADS.forEach((r, i) => { for (const [text, across] of [[city.streets.h[i], true], [city.streets.v[i], false]] as const) { const map = label(512, 64, g => { g.fillStyle = '#fff6e4'; g.font = "400 46px 'MM Display',Impact,sans-serif"; g.fillText(text, 256, 34, 500) }); for (let t = 300; t < MAP; t += 600) if (far(t, 220)) decal(map, across ? t : r - H / 2, across ? r + H / 2 : t, 240, 30, -KERB + .4, across ? 0 : Math.PI / 2, .6) } })

  // Parks: lawn, crossing sand paths with a round clearing, and a low hedge with gaps at the paths.
  const edges = [0, ...ROADS, MAP], pad = H + W, hedge = plain(madrid ? '#4c8a3e' : '#3f7a4a')
  const round = (tile: Tile, x: number, y: number, r: number, h: number, order: number) => { const g = keep(new THREE.CircleGeometry(r, 56).rotateX(-Math.PI / 2)); g.translate(x, h, y); world(g, maps[tile].repeat); const o = new THREE.Mesh(g, maps[tile].material); o.receiveShadow = true; o.renderOrder = order; group.add(o); return o }
  for (const [r, c] of PARKS[city.id]) {
    const x0 = edges[c] + (c ? pad : 0) + 14, x1 = edges[c + 1] - (c < 2 ? pad : 0) - 14, y0 = edges[r] + (r ? pad : 0) + 14, y1 = edges[r + 1] - (r < 2 ? pad : 0) - 14, mx = (x0 + x1) / 2, my = (y0 + y1) / 2
    slab('cesped', x0, y0, x1, y1, .4); slab('albero', mx - 36, y0 - 12, mx + 36, y1 + 12, .7); slab('albero', x0 - 12, my - 36, x1 + 12, my + 36, .8); round('albero', mx, my, 120, .9, 0)
    for (const y of [y0, y1]) for (const [a, b] of [[x0, mx - 46], [mx + 46, x1]]) block(hedge, (a + b) / 2, y, b - a, 14, 13)
    for (const x of [x0, x1]) for (const [a, b] of [[y0, my - 46], [my + 46, y1]]) block(hedge, x, (a + b) / 2, 14, b - a, 13)
  }

  // The central plaza, with a stone rim and its emblem.
  round(walk, C, C, 236, .5, 0)
  for (const [r, w, color] of [[236, 8, madrid ? '#efe6d6' : '#d23a2c'], [200, 3, madrid ? '#a97a55' : '#ffd23f'], [120, 3, madrid ? '#a97a55' : '#ffd23f']] as const) { const o = new THREE.Mesh(keep(new THREE.RingGeometry(r - w / 2, r + w / 2, 72).rotateX(-Math.PI / 2)), plain(color)); o.position.set(C, .9, C); o.receiveShadow = true; group.add(o) }
  decal(label(256, 256, g => {
    if (madrid) { g.fillStyle = '#f3e8d2'; g.beginPath(); g.roundRect(18, 70, 220, 116, 22); g.fill(); g.lineWidth = 8; g.strokeStyle = '#8a5a3a'; g.stroke(); g.fillStyle = '#5a3a28'; g.font = "400 70px 'MM Display',Impact,sans-serif"; g.fillText('KM 0', 128, 132) }
    else { g.fillStyle = '#d2392c'; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.fill(); g.lineWidth = 9; g.strokeStyle = '#ffd23f'; g.stroke(); g.fillStyle = '#ffd23f'; g.font = '900 130px sans-serif'; g.fillText('福', 128, 134) }
  }), C, C + 54, 92, 92, 1.2)

  // Small things on the floor: manholes, puddles, fallen leaves and paper lotus marks.
  const rnd = seeded(madrid ? 1983 : 2008), kinds: Record<string, [THREE.Texture, [number, number, number, number, number][]]> = {
    tapa: [label(128, 128, g => { g.fillStyle = '#4a4654'; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fill(); g.lineWidth = 7; g.strokeStyle = '#2d2a36'; g.stroke(); g.lineWidth = 6; for (let i = -36; i <= 36; i += 18) { g.beginPath(); g.moveTo(64 + i, 26); g.lineTo(64 + i, 102); g.stroke() } }), []],
    charco: [label(128, 128, g => { const s = g.createRadialGradient(52, 48, 6, 64, 64, 62); s.addColorStop(0, madrid ? '#fff2d8' : '#ffb49a'); s.addColorStop(.35, madrid ? '#9db4cf' : '#7a78b8'); s.addColorStop(1, madrid ? '#6f7f98' : '#4a4a80'); g.fillStyle = s; g.globalAlpha = .5; g.beginPath(); g.ellipse(58, 62, 50, 34, -.15, 0, 7); g.ellipse(88, 78, 32, 22, .3, 0, 7); g.ellipse(34, 80, 18, 12, 0, 0, 7); g.fill() }), []],
    hojas: [label(128, 128, g => { for (let i = 0; i < 9; i++) { g.save(); g.translate(20 + (i * 47) % 92, 18 + (i * 71) % 94); g.rotate(i * 1.3); g.fillStyle = ['#d98a2c', '#b8641f', '#e8b445'][i % 3]; g.beginPath(); g.ellipse(0, 0, 13, 6, 0, 0, 7); g.fill(); g.restore() } }), []],
  }
  for (let i = 0; i < 330; i++) {
    const x = 60 + rnd() * (MAP - 120), y = 60 + rnd() * (MAP - 120), k = rnd(), s = 26 + rnd() * 22, turn = rnd() * 6.28
    if (Math.hypot(x - C, y - C) < 270) continue
    const kind = inPark(city.id, x, y) ? 'hojas' : k < .28 ? 'charco' : k < .5 ? 'tapa' : 'hojas'; kinds[kind][1].push([x, y, s * (kind === 'charco' ? 1.7 : kind === 'tapa' ? .8 : 1.2), kind === 'tapa' ? 0 : turn, groundAt(x, y) + 1])
  }
  for (const [map, list] of Object.values(kinds)) {
    const m = keep(new THREE.InstancedMesh(keep(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), keep(new THREE.MeshLambertMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 })), Math.max(1, list.length))), t = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0)
    list.forEach(([x, y, s, a, h], i) => m.setMatrixAt(i, t.compose(new THREE.Vector3(x, h, y), q.setFromAxisAngle(up, a), new THREE.Vector3(s, 1, s)))); m.count = list.length; m.frustumCulled = false; m.receiveShadow = true; m.renderOrder = 2; group.add(m)
  }

  // The rendered paving arrives later and replaces the flat colours.
  const ready = new Promise<void>(done => {
    const img = new Image(); img.decoding = 'async'; img.onerror = () => done()
    img.onload = () => {
      const size = img.naturalHeight
      TILES.forEach((name, i) => {
        const { c, t } = canvases[name], g = c.getContext('2d', { willReadFrequently: true })!, [tint, contrast] = LOOK[city.id][name] ?? LOOK.madrid[name] ?? ['#999999', .5]
        g.drawImage(img, i * size, 0, size, size, 0, 0, 256, 256); const px = g.getImageData(0, 0, 256, 256), d = px.data, m = [0, 0, 0], n = d.length / 4, to = [1, 3, 5].map(k => parseInt(tint.slice(k, k + 2), 16))
        for (let k = 0; k < d.length; k += 4) for (let j = 0; j < 3; j++) m[j] += d[k + j] / n
        for (let k = 0; k < d.length; k += 4) for (let j = 0; j < 3; j++) d[k + j] = to[j] + (d[k + j] - m[j]) * contrast
        g.putImageData(px, 0, 0); t.needsUpdate = true
      }); done()
    }
    img.src = '/arcade/mike-money/ground-3d-v3.webp'
  })
  return { group, ready, dispose() { group.removeFromParent(); trash.forEach(o => o.dispose()) } }
}
