import * as THREE from 'three'
import { CHASE_HEIGHT as H, CHASE_WIDTH as W, ITEM_NAMES, chaseMapOf, doorShut, type Chase, type ChaseItemKind } from '../chase/engine'
import type { CollectaLook, CollectaSkin } from '../arena/crew'
import { canvasTexture, css, matrixAt, model, paintFlower, Sculpt, Stamp, type Model } from './kit'
import { burstTexture, Decals, ringTexture, tileTexture } from './decals'
import { Actor, bakeBody } from './people'
import { chasePiece, coneModel } from './pieces'
import { shouldTurn } from './framing'
import { createStage, Tag, type Shot } from './stage'
import { buildVenue, chaseGround, CHASE_MOODS, type Venue } from './venue'

/** 60 map units are one floor unit, the same size as an Arena cell. */
const U = 60, FW = W / U, FH = H / U
const wx = (x: number) => (x - W / 2) / U, wz = (y: number) => (y - H / 2) / U
const ITEM_COLORS: Record<ChaseItemKind, number> = { cono: 0xff7a2f, vip: 0xd79bff, foco: 0xfff0a0 }
const itemIcon = (kind: ChaseItemKind) => canvasTexture(128, 128, c => {
  c.fillStyle = css(ITEM_COLORS[kind]); c.beginPath(); c.arc(64, 64, 62, 0, 7); c.fill(); c.strokeStyle = '#0b0812'; c.lineWidth = 9; c.beginPath(); c.arc(64, 64, 58, 0, 7); c.stroke(); c.fillStyle = '#17121f'
  if (kind === 'cono') { c.beginPath(); c.moveTo(64, 24); c.lineTo(92, 92); c.lineTo(36, 92); c.fill(); c.fillStyle = '#fff'; c.fillRect(49, 62, 30, 11) }
  else if (kind === 'vip') { c.font = '900 44px system-ui, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('VIP', 64, 67) }
  else { c.beginPath(); c.moveTo(48, 34); c.lineTo(80, 34); c.lineTo(100, 96); c.lineTo(28, 96); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(64, 92, 32, 9, 0, 0, 7); c.fill() }
})
/** The bill nobody wants: big enough to know at a glance who carries it. */
const invoiceTexture = () => canvasTexture(192, 240, c => {
  c.fillStyle = '#0b0812'; c.beginPath(); c.roundRect(4, 4, 184, 232, 16); c.fill(); c.fillStyle = '#fff6e0'; c.beginPath(); c.roundRect(14, 14, 164, 212, 8); c.fill()
  c.fillStyle = '#e8452f'; c.fillRect(14, 30, 164, 36); c.fillStyle = '#fff6e0'; c.font = '900 28px system-ui, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('FACTURA', 96, 50)
  c.fillStyle = '#6b5f7a'; for (let n = 0; n < 4; n++) c.fillRect(32, 84 + n * 20, n % 2 ? 90 : 128, 9)
  c.strokeStyle = '#e8452f'; c.lineWidth = 7; c.strokeRect(30, 172, 88, 38); paintFlower(c, 148, 190, 22, '#ff5fa8', '#fff6e0')
})

/** Persecución in 3D: the room fills the screen and the camera keeps both players in frame. */
export function createChaseStage(parent: HTMLElement, read: () => Chase, advance: (dt: number) => void, ready: () => void, look?: CollectaLook, onTurn: (turned: boolean) => void = () => {}, lost: () => void = () => {}, /** Menu preview: the whole room from a slowly swaying camera. */ preview = false) {
  const COLORS = look ? look.colors : [0xffd36e, 0x86e4dc], SKINS: CollectaSkin[] = look ? look.skins : ['security', 'yeppo'], DANCE: readonly number[] = look?.dance ?? [0, 1]
  const map = chaseMapOf(read()), mood = CHASE_MOODS[map.id], hot = read().config?.mode === 'hot', solo = Boolean(read().config?.cpu)
  let turned = false, yaw = 0, booted = false, finaleUntil = 0, dressed = '', previous: Chase | null = null, venue: Venue | null = null
  const stage = createStage(parent, mood, { w: FW, d: FH }, {
    frame, lost, idle: () => booted && read().phase !== 'playing' && performance.now() >= finaleUntil,
    resized() {
      if (read().phase === 'playing' && booted) return
      const next = shouldTurn(parent.clientWidth, parent.clientHeight, FW, FH)
      if (next !== turned || !booted) { turned = next; yaw = turned ? -Math.PI / 2 : 0; stage.setYaw(yaw); onTurn(turned) }
    },
  })
  const { scene, materials, reduced } = stage
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(FW, FH), new THREE.MeshLambertMaterial({ map: chaseGround(map.id) }))
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground)
  const solid = (m: Model, x: number, z: number) => { const g = new THREE.Group(), body = new THREE.Mesh(m.geometry, materials.toon); body.castShadow = body.receiveShadow = true; g.add(body, new THREE.Mesh(m.hull, materials.ink)); g.position.set(x, 0, z); scene.add(g); return g }
  const doors = map.obstacles.flatMap((r, i) => {
    const x = wx(r.x + r.w / 2), z = wz(r.y + r.h / 2), w = r.w / U, d = r.h / U
    if (r.kind !== 'door') { solid(chasePiece(r.kind, w, d, i), x, z); return [] }
    // A curtain in the cloakroom, a swing panel in the kitchen: it sinks into its rail when open.
    const cloth = map.id === 'ropero' ? '#c23a5a' : '#ff8a3a', s = new Sculpt().box(cloth, w, .86, d, 0, .43, 0, .04), long = Math.max(w, d), wide = w > d
    for (let n = 0; n < Math.round(long / .3); n++) { const at = -long / 2 + .15 + n * .3; s.box(map.id === 'ropero' ? '#e0607a' : '#ffd9a0', wide ? .1 : d ? w + .04 : .1, .8, wide ? d + .04 : .1, wide ? at : 0, .42, wide ? 0 : at, .02) }
    const rail = new THREE.Mesh(new THREE.PlaneGeometry(w + .1, d + .1), new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: .55, depthWrite: false })); rail.rotation.x = -Math.PI / 2; rail.position.set(x, .012, z); scene.add(rail)
    return [{ r, node: solid(model(s, .025), x, z), open: doorShut(r, 0) ? 0 : 1 }]
  })
  // Low edge around the room, with each player's colour at their end and the tunnel mouths of the car park.
  const edge = new Sculpt(), wall = css(mood.beams[2]), base = '#241c36'
  for (const s of [-1, 1]) {
    edge.box(base, FW + .5, .36, .24, 0, .18, s * (FH / 2 + .13), .05).box(wall, FW + .5, .07, .26, 0, .38, s * (FH / 2 + .13), .02)
    for (const t of [-1, 1]) edge.box(base, .24, .36, FH / 2 - .75, s * (FW / 2 + .13), .18, t * (FH / 4 + .38), .05).box(wall, .26, .07, FH / 2 - .75, s * (FW / 2 + .13), .38, t * (FH / 4 + .38), .02)
    if (map.tunnel) edge.box('#ffcf1f', .3, .7, .2, s * (FW / 2 + .13), .35, -.82, .03).box('#ffcf1f', .3, .7, .2, s * (FW / 2 + .13), .35, .82, .03).box('#0b0812', .1, .5, 1.5, s * (FW / 2 + .22), .25, 0, .01)
    else edge.box(css(COLORS[s < 0 ? 0 : 1]), .28, .46, 1.5, s * (FW / 2 + .13), .23, 0, .06)
  }
  solid(model(edge, .03), 0, 0)

  const trail = new Decals(scene, tileTexture(), 30, .02, 2), rings = new Decals(scene, ringTexture(), 24, .03, 4), pools = new Decals(scene, stage.dot, 24, .024, 3, true), booms = new Decals(scene, burstTexture(), 4, .6, 12)
  const cones = new Stamp(scene, coneModel(), materials, 16)
  const people = [0, 1].map(id => { const p = read().players[id]; return { actor: new Actor(scene, bakeBody(SKINS[id]), materials), tag: new Tag(stage, COLORS[id]), turn: Math.atan2(p.facing.x, p.facing.y), walk: 0, x: p.x, y: p.y } })
  const bill = new THREE.Sprite(new THREE.SpriteMaterial({ map: invoiceTexture(), depthTest: false, depthWrite: false, transparent: true })); bill.scale.set(.62, .78, 1); bill.renderOrder = 22; scene.add(bill)
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.18, .95, 6, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: .1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); beam.position.y = 3; scene.add(beam)
  const fuse = new THREE.Mesh(new THREE.RingGeometry(.72, .86, 48, 1, Math.PI / 2, Math.PI * 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); fuse.rotation.x = -Math.PI / 2; fuse.position.y = .036; fuse.renderOrder = 5; scene.add(fuse)
  const count = new Tag(stage, 0xffd36e)
  const coin = (kind: ChaseItemKind) => {
    const m = model(new Sculpt().tube(ITEM_COLORS[kind], .36, .1, 0, 0, 0, 0, 0, 24), .03), root = new THREE.Group(), tilt = new THREE.Group(), icon = new THREE.Mesh(new THREE.CircleGeometry(.35, 24), new THREE.MeshBasicMaterial({ map: itemIcon(kind), toneMapped: false })), body = new THREE.Mesh(m.geometry, materials.toon)
    body.castShadow = true; icon.rotation.x = -Math.PI / 2; icon.position.y = .062; tilt.rotation.x = .5; tilt.add(body, new THREE.Mesh(m.hull, materials.ink), icon); root.add(tilt); root.visible = false; scene.add(root); return root
  }
  const items = { cono: [coin('cono'), coin('cono'), coin('cono')], vip: [coin('vip'), coin('vip'), coin('vip')], foco: [coin('foco'), coin('foco'), coin('foco')] }
  let steps: { x: number; z: number; at: number; id: number }[] = []
  let blast: { x: number; z: number; at: number } | null = null

  function frame(now: number, dt: number) {
    advance(dt)
    const s = read(), t = s.elapsed, playing = s.phase === 'playing', old = previous
    if (dressed !== String(turned)) { dressed = String(turned); if (venue) scene.remove(venue.root); venue = buildVenue(scene, materials, mood, turned ? FH : FW, turned ? FW : FH, yaw, map.name, reduced) }
    if (old && t < old.elapsed) { steps = []; blast = null; stage.sweep(); stage.snap() }
    if (old?.phase === 'playing' && s.phase === 'over' && !reduced) finaleUntil = now + 1100
    if (playing && old?.phase !== 'playing') finaleUntil = 0
    const wave = reduced ? .5 : .5 + .5 * Math.sin(now / 90), win = s.phase === 'over' && typeof s.winner === 'number' ? s.winner : null
    if (old && s.tags > old.tags) { const p = s.players[s.hunter], x = wx(p.x), z = wz(p.y); stage.shout('¡TRAMITADO!', COLORS[s.lastCatcher ?? 0], x, z, true); stage.papers.burst(x, .8, z, 18, 2.8, .28, [0xffffff]); stage.shake(1); stage.flash(x, z, 0xfff0c0, 45); stage.puff(x, .7, z, COLORS[s.lastCatcher ?? 0], 2.6) }
    if (old && (s.booms ?? 0) > (old.booms ?? 0)) { const p = old.players[old.hunter]; blast = { x: wx(p.x), z: wz(p.y), at: now }; stage.shout('¡BOOM!', 0xffc53a, blast.x, blast.z, true); stage.shake(1.6); stage.flash(blast.x, blast.z, 0xff8a2a, 80); stage.papers.burst(blast.x, .6, blast.z, 26, 3.6, .3, [0xffffff]); stage.shards.burst(blast.x, .5, blast.z, 16, 3.4, .16, [0xffc53a, 0xff6a1f]) }
    for (const e of s.events ?? []) if (e.kind === 'item' && !old?.events?.some(o => o.id === e.id) && t - e.at < 300) { const p = s.players[e.player]; stage.shout(ITEM_NAMES[e.detail as ChaseItemKind], ITEM_COLORS[e.detail as ChaseItemKind], wx(p.x), wz(p.y)); stage.puff(wx(p.x), .6, wz(p.y), ITEM_COLORS[e.detail as ChaseItemKind], 2) }

    trail.begin(); rings.begin(); pools.begin(); booms.begin()
    // Floor tiles light up under each player and fade behind them.
    s.players.forEach((p, id) => { const x = Math.floor((p.x + 10) / 60) * 60 + 20, y = Math.floor(p.y / 60) * 60 + 30, last = steps.filter(o => o.id === id).at(-1); if (!last || last.x !== wx(x) || last.z !== wz(y)) steps.push({ x: wx(x), z: wz(y), at: t, id }); else last.at = t })
    steps = steps.filter(o => t - o.at < (reduced ? 1 : 900)); for (const o of steps) trail.put(o.x, o.z, COLORS[o.id], .96, .85 * (1 - (t - o.at) / 900))
    for (const d of doors) { const goal = doorShut(d.r, t) ? 0 : 1; d.open += (goal - d.open) * (reduced ? 1 : Math.min(1, dt / 80)); d.node.position.y = -d.open * .95; d.node.visible = d.open < .97 }
    cones.place((s.cones ?? []).filter(c => c.until > t).map(c => matrixAt(wx(c.x), 0, wz(c.y), yaw, 1.15)))
    const used = { cono: 0, vip: 0, foco: 0 }
    for (const item of s.items ?? []) { const node = items[item.kind][used[item.kind]++]; if (!node) continue; const hover = reduced ? 0 : Math.sin(now / 240 + item.id); node.visible = true; node.position.set(wx(item.x), .4 + hover * .06, wz(item.y)); node.rotation.y = yaw + hover * .3; pools.put(node.position.x, node.position.z, ITEM_COLORS[item.kind], 1.8) }
    for (const kind of ['cono', 'vip', 'foco'] as const) items[kind].forEach((node, i) => { if (i >= used[kind]) node.visible = false })
    if (blast) { const k = (now - blast.at) / 620; if (k < 1) booms.put(blast.x, blast.z, 0xffffff, reduced ? 2.6 : 1.4 + Math.sin(Math.min(1, k * 1.6) * Math.PI / 2) * 2.4 * (1 - k * .4), 1, k * .6); else blast = null }

    s.players.forEach((p, id) => {
      const who = people[id], hunter = id === s.hunter, dashing = p.dashUntil > t, hidden = (p.hiddenUntil ?? 0) > t, running = playing && (p.moving || dashing), x = wx(p.x), z = wz(p.y), root = who.actor.root
      who.walk += Math.hypot(p.x - who.x, p.y - who.y) / (dashing ? 13 : 10.5); who.x = p.x; who.y = p.y
      const aim = win === id ? yaw : Math.atan2(p.facing.x, p.facing.y), diff = Math.atan2(Math.sin(aim - who.turn), Math.cos(aim - who.turn)); who.turn += diff * (reduced ? 1 : Math.min(1, dt / 55))
      root.position.set(x, 0, z); root.rotation.set(0, who.turn, 0); root.scale.setScalar(1.08)
      // The VIP pass really hides you: only your own ground ring stays, faint.
      root.visible = !hidden || (hunter && Math.floor(now / 90) % 2 === 0)
      who.actor.pose({ walk: who.walk, moving: running && !reduced, time: now, dance: win === id && !reduced ? DANCE[id] : -1, reach: hunter && running ? .9 : 0 })
      rings.put(x, z, COLORS[id], hunter ? 1.18 + wave * .08 : 1.02, hidden ? .3 : 1); if (!hidden) pools.put(x, z, COLORS[id], hunter ? 2.4 : 1.9, .75)
      if (t < s.protectedUntil && !hunter) rings.put(x, z, 0xffffff, 1.32, .8)
      if ((p.slowUntil ?? 0) > t) { pools.put(x, z, 0xfff0a0, 3, 1); rings.put(x, z, 0xfff0a0, 1.45, .6 + wave * .4) }
      if (dashing && !reduced && Math.random() < dt / 24) stage.puff(x, .3, z, COLORS[id], 1.1, 320)
      who.tag.sprite.visible = !hidden; who.tag.flip(turned && id === 1 && !solo)
      who.tag.set(`${id === 1 && solo ? 'CREW' : `P${id + 1}`} · ${hot ? (hunter ? 'MARRÓN' : 'HUYE') : hunter ? 'COBRA' : 'ESCAPA'}`, .36); who.tag.sprite.position.set(x + (turned ? .75 : 0), 1.35, z - (turned ? 0 : .75))
      if (win === id && !reduced && Math.random() < dt / 120) stage.papers.burst(x, 1.4, z, 1, 1.5, .26, [0xffffff])
    })
    // The bill floats beside whoever holds it and flies across right after a tag.
    const holder = s.players[s.hunter], from = s.players[s.lastCatcher ?? s.hunter], fly = !reduced && s.lastCatcher !== null && t - s.lastTagAt < 450 ? (t - s.lastTagAt) / 450 : 1
    const side = turned ? [0, .62] : [.62, 0]
    bill.visible = playing || s.phase === 'paused'; bill.position.set(wx(from.x + (holder.x - from.x) * fly) + side[0], 1.1 + Math.sin(fly * Math.PI) * 1.5 + (reduced ? 0 : Math.sin(now / 190) * .05), wz(from.y + (holder.y - from.y) * fly) + side[1]); bill.material.rotation = reduced ? 0 : Math.sin(now / 240) * .12
    const runner = s.players[s.hunter === 0 ? 1 : 0], seen = (playing || s.phase === 'paused') && (runner.hiddenUntil ?? 0) <= t
    beam.visible = seen; beam.position.set(wx(runner.x), 3, wz(runner.y)); if (seen) pools.put(wx(runner.x), wz(runner.y), 0xfff0c0, 3.2, .7)
    const left = hot && s.hotUntil !== undefined ? Math.max(0, s.hotUntil - t) : -1
    fuse.visible = count.sprite.visible = left >= 0 && s.phase !== 'over' && s.phase !== 'ready'
    if (fuse.visible) { const x = wx(holder.x), z = wz(holder.y); fuse.position.set(x, .036, z); fuse.rotation.z = yaw; fuse.geometry.setDrawRange(0, Math.ceil(48 * Math.min(1, left / 18_000)) * 6); fuse.material.color.set(left < 3000 ? 0xff3a2a : 0xffd36e); fuse.scale.setScalar(left < 3000 ? 1 + wave * .15 : 1); count.set(`${Math.ceil(left / 1000)} s`, .42); count.sprite.position.set(x - (turned ? .8 : 0), .3, z + (turned ? 0 : .8)) }
    trail.end(); rings.end(); pools.end(); booms.end(); venue!.tick(now, t / 60_000)

    const [a, b] = s.players, star = win !== null && now < finaleUntil ? s.players[win] : null
    // Frame both players with air around them; the box never leaves the room.
    const hx = Math.min(FW / 2 + .2, Math.max(turned ? 4.3 : 4.6, Math.abs(wx(a.x) - wx(b.x)) / 2 + 1.5)), hz = Math.min(FH / 2 + .2, Math.max(turned ? 3.3 : 2.9, Math.abs(wz(a.y) - wz(b.y)) / 2 + 1.4))
    const inside = (v: number, h: number, room: number) => THREE.MathUtils.clamp(v, -Math.max(0, room - h), Math.max(0, room - h))
    const shot: Shot = star ? { box: { x: wx(star.x), z: wz(star.y), hx: 1.8, hz: 1.8 }, tilt: .85, headroom: 1.3 }
      : { box: { x: inside((wx(a.x) + wx(b.x)) / 2, hx, FW / 2 + .2), z: inside((wz(a.y) + wz(b.y)) / 2, hz, FH / 2 + .2), hx, hz }, tilt: .5, headroom: .9 }
    if (preview && !reduced && !stage.software) stage.setYaw(yaw + Math.sin(now / 2400) * .16)
    stage.setShot(preview ? { box: { x: 0, z: -.2, hx: FW / 2, hz: FH / 2 }, tilt: .72, headroom: .8 } : shot); previous = s
    if (!booted) { booted = true; queueMicrotask(ready) }
  }
  try { stage.start() } catch (error) { stage.destroy(); throw error }
  return { wake: stage.wake, software: stage.software, destroy: stage.destroy }
}
