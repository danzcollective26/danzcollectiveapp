import * as THREE from 'three'
import { ARENA_COLS, ARENA_ROWS, BLAST_MS, CLOSING_TIMES, CURSE_NAMES, FUSE_MS, LIGHT_WARN, PICKUP_NAMES, REMOTE_MS, beltDirection, cellAt, doorClosed, hash, layoutOf, lightWarnings, onRing, type Arena, type Direction, type LayoutId, type PickupKind } from '../arena/engine'
import { BOSSES, TRICK_COLORS, TRICK_SHOUT, TRICK_WARN, type TrickKind } from '../arena/boss'
import { bodyOf, DEFAULT_LOOK, type BodyId, type CollectaLook, type CollectaSkin } from '../arena/crew'
import { createTape, type Replay } from '../arena/replay'
import { EVENT_TEXT, PICKUP_COLORS, STAGE_PALETTES } from '../arena/looks'
import { canvasTexture, css, disposeTree, matrixAt, model, Sculpt, Stamp, type Model } from './kit'
import { burstTexture, Decals, ringTexture, tileTexture } from './decals'
import { Actor, bakeBody } from './people'
import { barrierModel, crateModels, discModel, doorModel, forkliftModel, glassModel, pieceModels, ropeModel, wallModel } from './pieces'
import { shouldTurn } from './framing'
import { createStage, Tag, type Shot } from './stage'
import { arenaGround, buildVenue, MOODS, type Venue } from './venue'

const VEC: Record<Direction, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }
const px = (x: number) => x - 5, pz = (y: number) => y - 4
const cellX = (cell: number) => px(cell % ARENA_COLS), cellZ = (cell: number) => pz(Math.floor(cell / ARENA_COLS))
const heading = (d: Direction) => Math.atan2(VEC[d][0], VEC[d][1])
const SEAT_COLORS = [0x6ff0ff, 0xffb347], SEAT_SKINS: CollectaSkin[] = ['camarera', 'dj'], SEAT_DANCES = [2, 0]

const chevronTexture = () => { const t = canvasTexture(96, 96, c => { c.fillStyle = 'rgba(20,16,30,.86)'; c.fillRect(6, 0, 84, 96); c.fillStyle = '#fff'; c.fillRect(6, 0, 5, 96); c.fillRect(85, 0, 5, 96); c.strokeStyle = '#fff'; c.lineWidth = 11; c.lineJoin = 'round'; for (const y of [30, 78]) { c.beginPath(); c.moveTo(24, y + 14); c.lineTo(48, y - 10); c.lineTo(72, y + 14); c.stroke() } }); t.wrapT = THREE.RepeatWrapping; return t }
const iceTexture = () => canvasTexture(96, 96, c => { c.fillStyle = 'rgba(190,236,255,.4)'; c.fillRect(0, 0, 96, 96); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineCap = 'round'; c.lineWidth = 6; for (const [x, y, l] of [[16, 60, 34], [32, 66, 20], [58, 34, 22]]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + l, y - l); c.stroke() } })
function pickupIcon(kind: PickupKind) {
  return canvasTexture(128, 128, c => {
    c.fillStyle = css(PICKUP_COLORS[kind]); c.beginPath(); c.arc(64, 64, 62, 0, 7); c.fill(); c.strokeStyle = '#0b0812'; c.lineWidth = 9; c.beginPath(); c.arc(64, 64, 58, 0, 7); c.stroke()
    c.fillStyle = '#17121f'; c.strokeStyle = '#17121f'; c.lineWidth = 13; c.lineCap = c.lineJoin = 'round'
    const line = (...p: number[]) => { c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke() }
    if (kind === 'range') { line(30, 64, 98, 64); line(64, 30, 64, 98); for (const [x, y] of [[26, 64], [102, 64], [64, 26], [64, 102]]) { c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill() } }
    else if (kind === 'stock') { c.beginPath(); c.arc(64, 64, 34, 0, 7); c.fill(); c.fillStyle = css(PICKUP_COLORS[kind]); c.fillRect(44, 58, 40, 12); c.fillRect(58, 44, 12, 40) }
    else if (kind === 'speed') { c.beginPath(); for (const [x, y] of [[72, 22], [36, 70], [60, 70], [54, 106], [92, 56], [68, 56]]) c.lineTo(x, y); c.fill() }
    else if (kind === 'kick') { c.beginPath(); c.roundRect(42, 28, 24, 50, 8); c.fill(); c.beginPath(); c.roundRect(42, 68, 52, 24, 10); c.fill() }
    else if (kind === 'glove') { c.beginPath(); c.roundRect(40, 56, 44, 42, 14); c.fill(); for (const x of [40, 55, 70]) { c.beginPath(); c.roundRect(x, 30, 12, 40, 6); c.fill() } line(90, 76, 94, 58) }
    else if (kind === 'remote') { c.beginPath(); c.roundRect(44, 48, 40, 54, 9); c.fill(); line(72, 48, 84, 24); c.fillStyle = '#ff4a3a'; c.beginPath(); c.arc(64, 70, 11, 0, 7); c.fill() }
    else { c.beginPath(); c.roundRect(46, 50, 36, 54, 10); c.fill(); c.fillRect(56, 24, 16, 30); c.strokeStyle = css(PICKUP_COLORS.curse); c.lineWidth = 7; line(56, 68, 72, 86); line(72, 68, 56, 86) }
  })
}
const tokenModel = (color: number): Model => model(new Sculpt().tube(color, .33, .1, 0, 0, 0, 0, 0, 24), .03)
const lampModel = (): Model => model(new Sculpt().tube('#2a2636', .2, .44, 0, .3, 0, 0, 0, 16, .15).tube('#ff9fce', .19, .05, 0, .06).box('#c9d1dc', .5, .06, .06, 0, .56, 0, .02), .025)

/** Arena in 3D. Reads the same engine state as the 2D stage: no rule lives here. */
export function createArenaStage(parent: HTMLElement, read: () => Arena, advance: (delta: number) => void, ready: () => void, solo = false, look: CollectaLook = DEFAULT_LOOK, onTurn: (turned: boolean) => void = () => {}, lost: () => void = () => {}, /** Menu preview: the whole floor from a slowly swaying camera. */ preview = false) {
  const COLORS: number[] = [...look.colors, ...SEAT_COLORS], SKINS: BodyId[] = [bodyOf(look, 0), bodyOf(look, 1), ...SEAT_SKINS], DANCE = [...look.dance, ...SEAT_DANCES]
  const seats = read().players.length
  const tape = createTape()
  let replay: (Replay & { born: number; told: boolean }) | null = null, open: { tiles: Arena['tiles'] | null; hx: number; hz: number } = { tiles: null, hx: 4.75, hz: 3.75 }
  let turned = false, yaw = 0, booted = false, finaleUntil = 0, lastEvent = 0, setKey = '', previous: Arena | null = null, tiles: Arena['tiles'] | null = null
  const stage = createStage(parent, MOODS[layoutOf(read().stage)], { w: ARENA_COLS, d: ARENA_ROWS }, {
    frame, lost, idle: () => booted && !replay && read().phase !== 'playing' && performance.now() >= finaleUntil,
    resized() {
      // The view only turns between plays, so a control never changes meaning under a thumb.
      if (read().phase === 'playing' && booted) return
      const next = shouldTurn(parent.clientWidth, parent.clientHeight, 9.9, 7.9)
      if (next !== turned || !booted) { turned = next; yaw = turned ? -Math.PI / 2 : 0; stage.setYaw(yaw); setKey = ''; onTurn(turned) }
    },
  })
  const { scene, materials, reduced } = stage
  let set = new THREE.Group(), venue: Venue | null = null, crates: Stamp[] = [], barriers: Stamp | null = null, doors: { leaf: [THREE.Object3D, THREE.Object3D]; cell: number; open: number }[] = [], ice: number[] = [], pads: { cell: number; color: number }[] = []

  const chevrons = chevronTexture()
  const belts = new Decals(scene, chevrons, 40, .012, 1), wet = new Decals(scene, iceTexture(), 60, .01, 1), rings = new Decals(scene, ringTexture(), 40, .03, 4), marks = new Decals(scene, tileTexture(), 140, .024, 3)
  const bursts = new Decals(scene, burstTexture(), 90, .5, 12)
  const glowPads = new Decals(scene, stage.dot, 60, .02, 2, true)
  const lamps = new Stamp(scene, lampModel(), materials, 24)
  // Props of a boss' tricks; nothing is built in a normal match.
  const props = look.boss ? { ropes: new Stamp(scene, ropeModel(), materials, 4), lift: new Stamp(scene, forkliftModel(), materials, 1), glasses: new Stamp(scene, glassModel(), materials, 5) } : null
  let presentUntil = 0

  // Players
  const people = Array.from({ length: seats }, (_, id) => {
    const p = read().players[id], tag = new Tag(stage, COLORS[id])
    return { actor: new Actor(scene, bakeBody(SKINS[id]), materials), tag, x: p.x, y: p.y, turn: heading(p.facing ?? 'down'), walk: 0, drop: 0, gone: 0 }
  })
  // Discs: a small pool, one look per owner.
  const discLooks = COLORS.slice(0, seats).map(discModel), arc = new THREE.RingGeometry(.44, .54, 40, 1, Math.PI / 2, Math.PI * 2)
  const discs = Array.from({ length: 12 }, () => {
    const root = new THREE.Group(), body = new THREE.Mesh(discLooks[0].geometry, materials.toon), line = new THREE.Mesh(discLooks[0].hull, materials.ink)
    const ring = new THREE.Mesh(arc.clone(), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, depthWrite: false, transparent: true, toneMapped: false })), spark = new THREE.Sprite(new THREE.SpriteMaterial({ map: stage.dot, color: 0xffd36a, blending: THREE.AdditiveBlending, depthWrite: false }))
    body.castShadow = true; ring.rotation.x = -Math.PI / 2; ring.renderOrder = 5; spark.position.set(0, .22, -.54)
    const spin = new THREE.Group(); spin.add(body, line, spark); root.add(spin); root.visible = false; scene.add(root, ring); ring.visible = false
    return { root, spin, body, line, ring, spark }
  })
  const tokens = new Map<PickupKind, { body: Model; icon: THREE.Texture }>()
  const pickups = new Map<number, { root: THREE.Group; kind: PickupKind; born: number }>()
  const token = (kind: PickupKind) => { let t = tokens.get(kind); if (!t) { t = { body: tokenModel(PICKUP_COLORS[kind]), icon: pickupIcon(kind) }; tokens.set(kind, t) } return t }

  /** Everything that only changes with the venue: ground, walls, fixed pieces, crowd and lights. */
  function dress(state: Arena) {
    const style: LayoutId = layoutOf(state.stage), key = `${state.seed}:${state.round}:${state.stage?.id}:${style}:${turned}`
    if (key === setKey) return
    setKey = key; tiles = null; stage.sweep(); stage.setMood(MOODS[style])
    if (venue) { scene.remove(venue.root); disposeTree(venue.root) }
    scene.remove(set); disposeTree(set)
    set = new THREE.Group(); scene.add(set); doors = []; ice = []; pads = []
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(ARENA_COLS, ARENA_ROWS), new THREE.MeshLambertMaterial({ map: arenaGround(style) }))
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; set.add(ground)
    const walls: THREE.Matrix4[] = [], pieces = pieceModels(style), spots: THREE.Matrix4[][] = pieces.map(() => [])
    state.tiles.forEach((tile, cell) => {
      const x = cell % ARENA_COLS, y = Math.floor(cell / ARENA_COLS), at = matrixAt(px(x), 0, pz(y), yaw), solid = (dx: number) => !onRing(x + dx, y) && state.tiles[cellAt(x + dx, y)] === 1
      if (onRing(x, y)) walls.push(matrixAt(px(x), 0, pz(y), yaw, 1, .7))
      else if (tile === 1) {
        const joined = solid(-1) || solid(1)
        spots[style === 'cabina' ? (y === 4 && x >= 4 && x <= 6 ? 1 : 0) : style === 'barra' ? (joined ? 1 : 0) : hash(9, cell) % pieces.length].push(at)
      }
      const f = state.features?.[cell]
      if (f?.kind === 'ice') ice.push(cell)
      else if (f?.kind === 'tele') pads.push({ cell, color: Math.min(cell, f.to) % 2 ? 0x9be36b : 0xffd166 })
      else if (f?.kind === 'door') {
        const m = doorModel(f.group ? 0x6fd3ff : 0xff7a4a)
        const leaf = [-1, 1].map(() => { const g = new THREE.Group(), body = new THREE.Mesh(m.geometry, materials.toon); body.castShadow = true; g.add(body, new THREE.Mesh(m.hull, materials.ink)); set.add(g); return g }) as unknown as [THREE.Object3D, THREE.Object3D]
        doors.push({ leaf, cell, open: doorClosed(state, cell) ? 0 : 1 })
      }
    })
    new Stamp(set, wallModel(style), materials, walls.length).shade(.42).place(walls)
    pieces.forEach((m, i) => { if (spots[i].length) new Stamp(set, m, materials, spots[i].length).place(spots[i]) })
    crates = crateModels(style).map(m => new Stamp(set, m, materials, 70)); barriers = new Stamp(set, barrierModel(), materials, 70)
    venue = buildVenue(scene, materials, MOODS[style], turned ? ARENA_ROWS : ARENA_COLS, turned ? ARENA_COLS : ARENA_ROWS, yaw, state.stage?.name ?? STAGE_PALETTES.club.label, reduced)
    wet.begin(); for (const cell of ice) wet.put(cellX(cell), cellZ(cell), 0xffffff); wet.end()
    people.forEach((p, id) => { const at = state.players[id]; p.x = at.x; p.y = at.y; p.gone = 0; p.turn = heading(at.facing ?? 'down') })
  }
  function placeTiles(state: Arena) {
    if (tiles === state.tiles) return
    const old = tiles; tiles = state.tiles
    const spots: THREE.Matrix4[][] = crates.map(() => []), closed: THREE.Matrix4[] = []
    const colors = layoutOf(state.stage) === 'almacen' ? [0xd9a05c, 0xf6dfae, 0xc98a48] : [0x3a3548, 0xc9d1dc, 0x8a3f2a, 0x24536b]
    state.tiles.forEach((tile, cell) => {
      const at = matrixAt(cellX(cell), 0, cellZ(cell), yaw + (tile === 2 ? (hash(31, cell) % 100 / 100 - .5) * .16 : 0))
      if (tile === 2) spots[hash(13, cell) % crates.length].push(at)
      else if (tile === 3) { closed.push(at); if (old && old[cell] !== 3) stage.puff(cellX(cell), .4, cellZ(cell), 0xffcf1f, 1.4) }
      if (old && old[cell] === 2 && tile === 0) { stage.shards.burst(cellX(cell), .35, cellZ(cell), 9, 2.7, .2, colors); stage.papers.burst(cellX(cell), .5, cellZ(cell), 3, 1.7, .22, [0xffffff]) }
    })
    crates.forEach((s, i) => s.place(spots[i])); barriers?.place(closed)
  }
  /** Words stay inside the frame even when something happens in a corner. */
  const say = (text: string, color: number, x: number, z: number, big = false) => stage.shout(text, color, turned ? x : THREE.MathUtils.clamp(x, -3.2, 3.2), turned ? THREE.MathUtils.clamp(z, -2, 2) : z, big)
  function events(state: Arena) {
    if ((state.nextEvent ?? 1) <= lastEvent) lastEvent = 0
    for (const e of state.events ?? []) {
      if (e.id <= lastEvent) continue
      lastEvent = e.id
      const x = cellX(e.cell), z = cellZ(e.cell), who = e.player === undefined ? 0xfff1c4 : COLORS[e.player], curse = e.detail && e.detail in CURSE_NAMES ? CURSE_NAMES[e.detail as keyof typeof CURSE_NAMES] : ''
      if (e.kind === 'pickup') { say(curse || PICKUP_NAMES[(e.detail ?? 'range') as PickupKind], curse ? 0x7fdc6a : who, x, z); stage.puff(x, .5, z, curse ? 0x7fdc6a : who, 1.6) }
      else if (e.kind === 'trick') say(TRICK_SHOUT[e.detail as TrickKind], COLORS[1], 0, 0, true)
      else if (e.kind === 'strike') { if (e.detail === 'carga') { stage.shake(1); stage.flash(0, z, 0xffb01f, 50) } else if (e.detail === 'copas') for (const c of state.boss?.trick?.cells ?? []) stage.puff(cellX(c), .2, cellZ(c), TRICK_COLORS.copas, 1.4) }
      else if (e.kind === 'curse') say('¡TOMA RESACA!', 0x7fdc6a, x, z)
      else if (e.kind === 'closing') say('¡LIMPIEZA!', 0xffd166, 0, 0, true)
      else if (e.kind === 'death') { stage.shake(1.5); say('¡COBRADO!', who, x, z); stage.papers.burst(x, .7, z, 16, 2.6, .27, [0xffffff]); stage.puff(x, .6, z, who, 2.6, 600) }
      else if (e.kind === 'light') { stage.shake(.7); stage.flash(x, z, 0xff5fa8, 40) }
      else if (e.kind !== 'ghost' && EVENT_TEXT[e.kind]) say(EVENT_TEXT[e.kind]!, who, x, z)
    }
  }
  function frame(now: number, dt: number) {
    advance(dt)
    const live = read()
    if (live.phase === 'playing') { tape.record(live); replay = null }
    if (replay && now - replay.born >= replay.ms) replay = null
    const state = replay ? tape.at(replay, now - replay.born) : live, t = state.elapsed, playing = state.phase === 'playing'
    if (previous?.phase === 'playing' && (state.phase === 'round-over' || state.phase === 'match-over') && !reduced) finaleUntil = now + 1100
    if (playing && previous?.phase !== 'playing') finaleUntil = 0
    if (preview && !reduced && !stage.software) stage.setYaw(yaw + Math.sin(now / 2400) * .16)
    dress(state); placeTiles(state)
    if (!replay) events(state)
    else if (!replay.told && t >= replay.fall) { replay.told = true; lastEvent = (live.nextEvent ?? 1) - 1; stage.shake(1.5); say('¡COBRADO!', 0xfff1c4, cellX(replay.cell), cellZ(replay.cell), true); stage.papers.burst(cellX(replay.cell), .7, cellZ(replay.cell), 16, 2.6, .27, [0xffffff]) }
    const over = state.phase === 'round-over' || state.phase === 'match-over', win = over && typeof state.winner === 'number' ? state.winner : -1
    const wave = reduced ? .5 : .5 + .5 * Math.sin(now / 90)

    belts.begin(); marks.begin(); rings.begin(); bursts.begin(); glowPads.begin()
    if (!reduced) chevrons.offset.y = -(t / 1000 % 1)
    state.features?.forEach((f, cell) => { if (f?.kind === 'belt' && state.tiles[cell] !== 3) belts.put(cellX(cell), cellZ(cell), f.ring ? 0xc9a2ff : 0xffb347, 1, 1, { up: 0, left: Math.PI / 2, down: Math.PI, right: -Math.PI / 2 }[beltDirection(state, cell) ?? f.dir]) })
    for (const { cell, color } of pads) { const x = cellX(cell), z = cellZ(cell); rings.put(x, z, color, .92); glowPads.put(x, z, color, 1.5 + wave * .2, .9); rings.put(x, z, 0xffffff, .3 + (reduced ? .2 : (now / 900 % 1) * .6), .9) }
    for (const d of doors) {
      const goal = doorClosed(state, d.cell) ? 0 : 1; d.open += (goal - d.open) * (reduced ? 1 : Math.min(1, dt / 70))
      const x = cellX(d.cell), z = cellZ(d.cell), gone = state.tiles[d.cell] === 3
      d.leaf.forEach((g, i) => { const side = i ? 1 : -1; g.visible = !gone; g.position.set(x + side * (.24 + d.open * .22), 0, z + d.open * .18); g.rotation.y = side * d.open * 1.45 })
    }
    // Falling stage lights: a shrinking ring, and the lamp itself in the last moments.
    const falling: THREE.Matrix4[] = []
    for (const w of lightWarnings(state)) { const left = Math.max(0, w.strikeAt - t); for (const cell of w.cells) { const x = cellX(cell), z = cellZ(cell); marks.put(x, z, 0xff4f9c, .98, .7 + wave * .3); rings.put(x, z, 0xffffff, .3 + .65 * left / LIGHT_WARN) } const c = w.cells[0]; if (c !== undefined && !reduced && left < 420) falling.push(matrixAt(cellX(c), left / 420 * 7, cellZ(c), yaw)) }
    lamps.place(falling)
    // A boss' trick: marked floor while it is announced, then the thing itself.
    const trick = state.boss?.trick
    if (props) {
      const ropes: THREE.Matrix4[] = [], lift: THREE.Matrix4[] = [], glasses: THREE.Matrix4[] = []
      if (trick) {
        const color = TRICK_COLORS[trick.kind], left = trick.strikeAt - t, active = left <= 0
        if (!active) for (const c of trick.cells) { marks.put(cellX(c), cellZ(c), color, .98, .5 + wave * .45); rings.put(cellX(c), cellZ(c), 0xffffff, .3 + .65 * left / TRICK_WARN) }
        if (trick.kind === 'cuerda' && active) for (const c of trick.cells) if (doorClosed(state, c)) { const p = state.players[0]; ropes.push(matrixAt(cellX(c), 0, cellZ(c), c % ARENA_COLS === p.x || Math.abs(c % ARENA_COLS - p.x) < Math.abs(Math.floor(c / ARENA_COLS) - p.y) ? 0 : Math.PI / 2)) }
        // It leaves the wall before the strike, so the engine is already heard inside the warning.
        if (trick.kind === 'carga' && left < 260) { const k = (260 - left) / 760; if (k < 1 && !reduced) lift.push(matrixAt(-6 + k * 12, 0, cellZ(trick.cells[0]))) }
        if (trick.kind === 'copas') for (const [i, c] of trick.cells.entries()) {
          if (active) { glowPads.put(cellX(c), cellZ(c), color, 1.5, .9); rings.put(cellX(c), cellZ(c), color, .8 + (reduced ? 0 : Math.sin(now / 300 + i) * .06)); glasses.push(matrixAt(cellX(c), .1, cellZ(c), i).multiply(new THREE.Matrix4().makeRotationZ(1.45))) }
          else if (left < 380 && !reduced) glasses.push(matrixAt(cellX(c), left / 380 * 5, cellZ(c), now / 90))
        }
      }
      props.ropes.place(ropes); props.lift.place(lift); props.glasses.place(glasses)
    }
    for (const { cells, at } of CLOSING_TIMES(state)) if (at > t && at - t <= 1200) for (const cell of cells) if (state.tiles[cell] === 0 || state.tiles[cell] === 2) marks.put(cellX(cell), cellZ(cell), 0xffcf1f, .98, .55 + wave * .45)

    // Discs, their fuse and the cells they will reach.
    discs.forEach((d, i) => {
      const b = state.bombs[i]; d.root.visible = d.ring.visible = Boolean(b); if (!b) return
      let x = b.x, y = b.y, lift = 0
      if (b.flight && t - b.flight.at < 320 && !reduced) { const k = (t - b.flight.at) / 320; x = b.flight.fromX + (b.x - b.flight.fromX) * k; y = b.flight.fromY + (b.y - b.flight.fromY) * k; lift = Math.sin(k * Math.PI) * 1.3 }
      const fuse = Math.max(0, Math.min(1, (b.due - t) / (b.remote ? REMOTE_MS : FUSE_MS))), m = discLooks[b.owner]
      if (d.body.geometry !== m.geometry) { d.body.geometry = m.geometry; d.line.geometry = m.hull }
      const beat = reduced ? 1 : 1 + Math.abs(Math.sin(now / (70 + fuse * 150))) * (.05 + (1 - fuse) * .13)
      d.root.position.set(px(x), .14 + lift, pz(y)); d.root.scale.setScalar(beat); d.spin.rotation.y = reduced ? 0 : now / 260 + b.id
      d.spark.scale.setScalar(reduced ? .5 : .42 + Math.random() * .3); d.spark.material.color.set(b.remote ? 0xb98cff : 0xffc53a)
      d.ring.position.set(px(x), .034, pz(y)); d.ring.rotation.z = yaw; d.ring.geometry.setDrawRange(0, Math.ceil(40 * fuse) * 6); d.ring.material.color.set(fuse < .3 ? 0xff5a2f : COLORS[b.owner])
      if (b.remote || b.slide || b.due - t > 700) return
      const heat = reduced ? .8 : .45 + .55 * (1 - (b.due - t) / 700); marks.put(px(b.x), pz(b.y), COLORS[b.owner], .94, heat)
      for (const [dx, dy] of Object.values(VEC)) for (let n = 1; n <= b.range; n++) {
        const cx = b.x + dx * n, cy = b.y + dy * n, cell = cellAt(cx, cy), tile = state.tiles[cell]
        if (cx < 0 || cy < 0 || cx >= ARENA_COLS || cy >= ARENA_ROWS || tile === 1 || tile === 3 || doorClosed(state, cell)) break
        marks.put(px(cx), pz(cy), COLORS[b.owner], .94, heat); if (tile === 2) break
      }
    })
    const fresh = state.blasts.filter(b => !previous?.blasts.some(o => o.cell === b.cell && o.until === b.until))
    if (fresh.length) { const c = fresh[0].cell; stage.shake(.45 + fresh.length * .03); stage.flash(cellX(c), cellZ(c), 0xff9a3a, 60); for (const b of fresh) { stage.puff(cellX(b.cell), .5, cellZ(b.cell), 0xff7a2a, 2, 460); if (!stage.software || b === fresh[0]) stage.shards.burst(cellX(b.cell), .4, cellZ(b.cell), 2, 2.4, .13, [0xffc53a, 0xff6a1f]) } }
    for (const b of state.blasts) {
      const age = 1 - Math.max(0, Math.min(1, (b.until - t) / BLAST_MS)), size = reduced ? 1.05 : age < .22 ? .6 + age / .22 * .75 : 1.35 * (1 - (age - .22) / .78 * .75)
      bursts.put(cellX(b.cell), cellZ(b.cell), 0xffffff, size, 1, (hash(3, b.cell) % 63) / 10 + (reduced ? 0 : age * .5)); marks.put(cellX(b.cell), cellZ(b.cell), 0xff8a2a, 1.02, 1 - age * .5)
    }
    // Upgrades spin over a pool of their own colour.
    for (const [cell, p] of pickups) if (!state.pickups.some(q => q.cell === cell && q.kind === p.kind && q.readyAt <= t)) { scene.remove(p.root); pickups.delete(cell) }
    for (const p of state.pickups) {
      if (p.readyAt > t) continue
      let it = pickups.get(p.cell)
      if (!it) {
        const look = token(p.kind), root = new THREE.Group(), tilt = new THREE.Group(), body = new THREE.Mesh(look.body.geometry, materials.toon), icon = new THREE.Mesh(new THREE.CircleGeometry(.32, 24), new THREE.MeshBasicMaterial({ map: look.icon, toneMapped: false }))
        body.castShadow = true; icon.rotation.x = -Math.PI / 2; icon.position.y = .062; tilt.add(body, new THREE.Mesh(look.body.hull, materials.ink), icon); tilt.rotation.x = .5; root.add(tilt); root.rotation.y = yaw; root.position.set(cellX(p.cell), .3, cellZ(p.cell)); scene.add(root)
        it = { root, kind: p.kind, born: now }; pickups.set(p.cell, it)
      }
      const pop = reduced ? 1 : Math.min(1, (now - it.born) / 200), hover = reduced ? 0 : Math.sin(now / 260 + p.cell)
      it.root.scale.setScalar(pop); it.root.position.y = .34 + hover * .05; it.root.rotation.y = yaw + hover * .25; glowPads.put(cellX(p.cell), cellZ(p.cell), PICKUP_COLORS[p.kind], 1.35, .8)
    }

    people.forEach((who, id) => {
      const p = state.players[id], shown = p.alive || Boolean(p.ghost), gap = Math.abs(who.x - p.x) + Math.abs(who.y - p.y)
      who.tag.sprite.visible = shown && now >= presentUntil
      if (!shown) {
        // Thrown out: the body spins up and away instead of blinking off.
        who.gone += dt; const k = who.gone / 700; who.actor.root.visible = !reduced && k < 1
        if (k < 1) { who.actor.root.position.set(px(who.x), Math.sin(k * Math.PI * .6) * 2.2, pz(who.y)); who.actor.root.rotation.y += dt / 60; who.actor.root.scale.setScalar(1 - k * .7) }
        return
      }
      if (who.gone) { who.gone = 0; who.x = p.x; who.y = p.y; stage.puff(px(p.x), .6, pz(p.y), COLORS[id], 2.2) }
      who.actor.root.visible = true
      if (reduced || !playing || gap > 2.5) { who.x = p.x; who.y = p.y }
      else {
        // Even stride: speed follows the gap, so steps link into a run without lagging behind the rules.
        const step = dt / 1000 * Math.max(6.5, gap * 11), dx = p.x - who.x, dy = p.y - who.y
        who.x += Math.sign(dx) * Math.min(Math.abs(dx), step); who.y += Math.sign(dy) * Math.min(Math.abs(dy), step)
      }
      const moving = playing && gap > .02, introduced = id === 1 && now < presentUntil, dance = (win === id || introduced) && !reduced ? DANCE[id] : -1
      if (moving) who.walk += dt / 62
      const aim = win === id || introduced ? yaw : heading(p.facing ?? 'down'), diff = Math.atan2(Math.sin(aim - who.turn), Math.cos(aim - who.turn)); who.turn += diff * (reduced ? 1 : Math.min(1, dt / 60))
      const x = px(who.x), z = pz(who.y), root = who.actor.root, high = p.ghost ? .5 : 0
      root.position.set(x, high + (!moving && !reduced && playing ? Math.abs(Math.sin(now / 230 + id)) * .025 : 0), z); root.rotation.y = who.turn; root.scale.setScalar((p.ghost ? .85 : 1.12) * (id === 1 && look.boss ? 1.24 : 1))
      who.actor.pose({ walk: who.walk, moving: moving && !reduced, time: now, dance, reach: state.bombs.some(b => b.owner === id && t - (b.due - (b.remote ? REMOTE_MS : FUSE_MS)) < 160) ? 1.1 : 0 })
      if (!p.ghost) { rings.put(x, z, COLORS[id], .98); glowPads.put(x, z, COLORS[id], 1.7, .8) } else glowPads.put(x, z, COLORS[id], 2.2, .8)
      if (p.curse) rings.put(x, z, 0x7fdc6a, 1.15 + wave * .2)
      if (p.speed && moving && Math.random() < dt / 90) stage.puff(x, .15, z, COLORS[id], .5, 260)
      who.tag.set(p.ghost ? `GRADA ${Math.max(0, Math.ceil(((p.ghostUntil ?? 0) - t) / 1000))}` : id === 0 ? 'P1' : id >= 2 ? `CREW ${id + 1}` : look.boss ? BOSSES[look.boss].short : solo ? 'CREW' : 'P2', solo ? .32 : .36)
      who.tag.flip(turned && !solo && id === 1); // On the row next to the top edge the name goes under the feet, where it still fits.
      const above = turned || who.y > 1.4; who.tag.sprite.position.set(x + (turned ? .62 : 0), above ? high + 1.3 : .2, z + (turned ? 0 : above ? -.62 : .55))
      if (win === id && !reduced && Math.random() < dt / 120) stage.papers.burst(x, 1.4, z, 1, 1.4, .24, [0xffffff])
    })
    belts.end(); marks.end(); rings.end(); bursts.end(); glowPads.end()
    venue!.tick(now, Math.min(1, t / 60_000) * .6 + (over ? .4 : 0))

    // The frame closes in with the cleaning crew: ring by ring, only the floor that is still open.
    if (open.tiles !== state.tiles) {
      let hx = 1.2, hz = 1.2
      state.tiles.forEach((tile, cell) => { const x = cell % ARENA_COLS, y = Math.floor(cell / ARENA_COLS); if (tile !== 3 && !onRing(x, y)) { hx = Math.max(hx, Math.abs(px(x)) + .75); hz = Math.max(hz, Math.abs(pz(y)) + .75) } })
      open = { tiles: state.tiles, hx, hz }
    }
    const tight = open.hx < 4.7 || open.hz < 3.7
    const ghost = state.players.some(p => p.ghost), star = win >= 0 && now < finaleUntil ? people[win] : null
    const chief = now < presentUntil ? people[1] : null
    const shot: Shot = replay ? { box: { x: cellX(replay.cell) * .85, z: cellZ(replay.cell) * .85, hx: 2.3, hz: 2.3 }, tilt: .75, headroom: 1.2 } : chief ? { box: { x: px(chief.x), z: pz(chief.y), hx: 1.5, hz: 1.5 }, tilt: .95, headroom: 1.5 } : star ? { box: { x: px(star.x), z: pz(star.y), hx: 1.7, hz: 1.7 }, tilt: .85, headroom: 1.3 }
      : { box: { x: 0, z: 0, hx: ghost ? 5.5 : open.hx, hz: ghost ? 4.5 : open.hz }, tilt: solo ? .56 : .42, headroom: turned ? .5 : 1.05, ...(solo && !ghost && !tight ? { zoom: 1.22, follow: { x: px(people[0].x), z: pz(people[0].y) } } : {}) }
    stage.setShot(preview ? { box: { x: 0, z: -.2, hx: 5.1, hz: 4.1 }, tilt: .72, headroom: .8 } : shot); previous = state
    if (!booted) { booted = true; queueMicrotask(ready) }
  }
  try { stage.start() } catch (error) { stage.destroy(); throw error }
  return { wake: stage.wake, software: stage.software,
    replay() {
      if (reduced) return 0
      tape.record(read()); const cut = tape.cut()
      if (!cut) return 0
      replay = { ...cut, born: performance.now(), told: false }; tiles = null; previous = null; people.forEach((p, id) => { const at = tape.at(cut, 0).players[id]; p.gone = 0; p.x = at.x; p.y = at.y }); stage.snap()
      return cut.ms
    },
    skip() { replay = null; stage.snap() },
    /** Close-up of the boss before the clock starts. */ present(ms: number) { presentUntil = performance.now() + ms; stage.snap() }, destroy() {
    // Shared looks that may not be hanging from the scene at this moment.
    for (const t of tokens.values()) { t.body.geometry.dispose(); t.body.hull.dispose(); t.icon.dispose() }
    for (const m of discLooks) { m.geometry.dispose(); m.hull.dispose() }
    arc.dispose(); stage.destroy()
  } }
}
