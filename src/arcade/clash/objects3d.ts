/**
 * TEKNO K.O. — the things the fighters throw, swing and drop, in 3D: projectiles, the prop of each
 * special and the DROP shows. Every kind is one instanced mesh plus its ink, made the first time it
 * is needed. Light and air (waves, steam, flashes) stay in `fx.ts`, drawn over the scene.
 */
import * as THREE from 'three'
import { STAGE, defOf, moveOf, type ClashState, type Fighter } from './engine'
import type { MoveSlot } from './fighters'
import { inkMaterial, slice } from './figure3d'
import { PROPS } from './fx'
import { sculptOf } from './sculpt3d'
import { Sculpt } from './venue3d'

type Kind = 'needle' | 'match' | 'bill' | 'missile' | 'axe' | 'pixel' | 'tape' | 'truss' | 'shield' | 'comb' | 'case' | 'dossier' | 'coin' | 'umbrella' | 'vinyl' | 'gold' | 'poke' | 'dog' | 'yarn' | 'fist' | 'amp' | 'film' | 'clapper' | 'slab' | 'flake'
const INK = '#17121f', P = Math.PI
/** Everything points towards +x and is seen from +z. */
const MODEL: Record<Kind, (s: Sculpt) => Sculpt> = {
  needle: s => s.tube('#e6ebf4', 2.2, 62, 0, 0, 0, 0, -P / 2, 0.8, 8).ball('#5fd4ff', 7, -31, 0, 0),
  match: s => s.box('#e9c98f', 46, 6, 6, 0, 0, 0, 1.5).ball('#e8213a', 6.5, 24, 0, 0).add(new THREE.ConeGeometry(9, 26, 10), '#ff9a2e', 32, 8, 0, 0, 0, -0.5).add(new THREE.ConeGeometry(5, 16, 8), '#fff2a8', 31, 6, 4, 0, 0, -0.5),
  bill: s => s.box('#2f9e57', 46, 24, 3, 0, 0, 0, 1).box('#bdf5cd', 38, 17, 4, 0, 0, 0, 1).tube('#2f9e57', 6.5, 5, 0, 0, 0, P / 2).box('#ffd23f', 7, 25, 4.4, -12, 0, 0, 1),
  missile: s => {
    s.tube('#e4e8f0', 10, 40, 0, 0, 0, 0, -P / 2).add(new THREE.ConeGeometry(10, 20, 16), '#e8213a', 30, 0, 0, 0, 0, -P / 2).tube('#ff4fa8', 10.6, 6, 8, 0, 0, 0, -P / 2).tube('#3a3a44', 8, 8, -23, 0, 0, 0, -P / 2, 10)
    for (let i = 0; i < 4; i++) { const a = i * P / 2 + 0.6; s.box('#ff4fa8', 15, 13, 3, -15, Math.sin(a) * 13, Math.cos(a) * 13, 1, a + P / 2) }
    return s.add(new THREE.ConeGeometry(8, 34, 10), '#ffb020', -43, 0, 0, 0, 0, P / 2).add(new THREE.ConeGeometry(5, 20, 8), '#fff2a8', -36, 0, 5, 0, 0, P / 2)
  },
  axe: s => { s.tube('#a9743a', 4.5, 100, 0, 0, 0).box('#6b4520', 10, 24, 10, 0, -38, 0, 2).box('#4a5464', 18, 24, 14, 0, 36, 0, 3); for (const d of [-1, 1]) s.box('#6f7c90', 18, 28, 10, d * 15, 36, 0, 3).box('#6f7c90', 12, 44, 7, d * 26, 36, 0, 3).box('#e6ebf4', 8, 58, 4, d * 34, 36, 0, 3); return s },
  pixel: s => s.box('#ffffff', 34, 34, 34, 0, 0, 0, 3),
  tape: s => s.box('#ffd23f', 26, 15, 4, 0, 0, 0, 0).box(INK, 2.4, 8, 5, -7, 3.5, 0, 0).box(INK, 2.4, 5, 5, 6, 5, 0, 0),
  truss: s => {
    for (const y of [-14, 14]) for (const z of [-14, 14]) s.tube('#d5dae4', 4, 60, 0, y, z, 0, P / 2, 4, 8)
    for (const z of [-14, 14]) s.tube('#99a0b0', 2.4, 41, -15, 0, z, 0, P / 4, 2.4, 6).tube('#99a0b0', 2.4, 41, 15, 0, z, 0, -P / 4, 2.4, 6)
    return s
  },
  shield: s => s.tube('#8a5a20', 66, 10, 0, 0, 0, P / 2, 0, 60, 30).ring('#e0b04a', 60, 6, 0, 0, 5).tube('#a8202f', 52, 9, 0, 0, 4, P / 2, 0, 46, 28).ball('#f0c060', 16, 0, 0, 10).box('#f0c060', 8, 84, 6, 0, 0, 9, 2).box('#f0c060', 84, 8, 6, 0, 0, 9, 2),
  comb: s => {
    for (let q = -1; q <= 1; q++) for (let r = -1; r <= 1; r++) if (Math.abs(q + r) < 2) s.tube(q + r ? '#ff9d3f' : '#ffc078', 27, 12, q * 43, (r + q / 2) * 50, 0, P / 2, 0, 23, 6)
    return s
  },
  case: s => { s.box('#878e9b', 100, 78, 40, 0, 0, 0, 4).box('#c9cfda', 104, 5, 44, 0, 8, 0, 1).tube('#3f434d', 4, 30, 0, 50, 0, 0, P / 2).box('#3f434d', 5, 12, 6, -14, 44, 0, 1).box('#3f434d', 5, 12, 6, 14, 44, 0, 1); for (const x of [-1, 1]) { s.box('#c9cfda', 7, 82, 44, x * 48, 0, 0, 2).box('#3f434d', 9, 13, 44, x * 26, 8, 1, 2); for (const y of [-1, 1]) s.box('#e6ebf4', 15, 15, 47, x * 46, y * 35, 0, 4) } return s },
  dossier: s => s.box('#d9b27a', 78, 56, 8, 0, 0, 0, 2).box('#f7f3ea', 72, 50, 10, 3, 3, 0, 1).box('#c69a5c', 78, 52, 5, 0, -3, 6, 2).box('#e8213a', 40, 12, 3, 4, 2, 9, 1).box('#c69a5c', 26, 10, 8, -22, 30, 0, 2),
  coin: s => s.tube('#e0a01c', 15, 6, 0, 0, 0, P / 2).tube('#ffdc5e', 11, 7.4, 0, 0, 0, P / 2).box('#e0a01c', 3.6, 13, 8.4, 0, 0, 0, 1),
  umbrella: s => {
    s.add(new THREE.SphereGeometry(100, 8, 5, 0, P * 2, 0, P / 2), '#26385e', 0, 0, 0).tube('#c9ced8', 3, 150, 0, 20, 0).ball('#2f6bff', 7, 0, 102, 0).ring('#8a5a2a', 12, 4, 12, -56, 0)
    for (let i = 0; i < 8; i++) { const a = i / 8 * P * 2; s.ball('#2f6bff', 6, Math.cos(a) * 99, 0, Math.sin(a) * 99) }
    return s
  },
  vinyl: s => s.tube('#1b1822', 48, 5, 0, 0, 0, P / 2, 0, 48, 30).ring('#4a4456', 40, 1.2, 0, 0, 2.6).ring('#4a4456', 32, 1.2, 0, 0, 2.6).ring('#4a4456', 24, 1.2, 0, 0, 2.6).tube('#ffffff', 17, 6.4, 0, 0, 0, P / 2).tube(INK, 3, 7.4, 0, 0, 0, P / 2).box('#8a8398', 20, 2, 6, 34, 0, 0, 0),
  gold: s => s.tube('#e8a820', 48, 6, 0, 0, 0, P / 2, 0, 48, 34).ring('#fff0a8', 46, 2.4, 0, 0, 2).ring('#b87a10', 38, 1.3, 0, 0, 3.2).ring('#b87a10', 31, 1.3, 0, 0, 3.2).ring('#b87a10', 24, 1.3, 0, 0, 3.2).tube('#c81e30', 17, 7.4, 0, 0, 0, P / 2).tube(INK, 3, 8.4, 0, 0, 0, P / 2).box('#fff6cc', 22, 4, 7, 31, 9, 0, 1, 0, 0, 0.3).box('#fff6cc', 22, 4, 7, -31, -9, 0, 1, 0, 0, 0.3),
  poke: s => s.box('#edbd95', 24, 22, 22, 0, 0, 0, 8).tube('#edbd95', 5, 22, 20, 5, 0, 0, -P / 2, 4.2, 10).ball('#edbd95', 4.6, 31, 5, 0).box('#201f27', 20, 18, 18, -20, 0, 0, 5),
  dog: s => {
    const grey = '#8f93a5', white = '#f4f0e6'
    s.box(grey, 70, 60, 58, 0, 0, 0, 22).box(white, 40, 30, 30, 6, -12, 26, 11).box(white, 12, 34, 10, 0, 10, 27, 4).box(INK, 15, 10, 9, 7, -2, 41, 4).box('#7c2f2a', 22, 5, 6, 6, -20, 40, 2).box('#ffffff', 5, 7, 5, -1, -22, 41, 1).box('#ffffff', 5, 7, 5, 13, -22, 41, 1)
    for (const x of [-1, 1]) s.add(new THREE.ConeGeometry(13, 32, 5), grey, x * 22, 40, 0, 0, 0, x * -0.16).add(new THREE.ConeGeometry(7, 20, 5), '#f0a9b8', x * 22, 37, 7, 0, 0, x * -0.16).ball('#ffffff', 9, x * 15, 9, 25).ball('#3fc2ff', 6.6, x * 15 + 1, 9, 30).ball(INK, 3.4, x * 15 + 1.5, 9, 35)
    return s.tube('#ff4f8f', 27, 9, 0, -34, -4)
  },
  yarn: s => { s.ball('#3fb8f0', 60); for (let i = 0; i < 9; i++) s.ring(i % 2 ? '#8fdcff' : '#1f7fc0', 57, 5, 0, 0, 0, i * 0.7, i * 1.1); return s },
  fist: s => {
    s.box('#ff8a1f', 170, 120, 150, 0, 60, 0, 28).box('#d96a0c', 60, 44, 40, -68, 50, 70, 14).tube('#ff8a1f', 62, 90, 0, 160, 0).box(INK, 170, 5, 152, 0, 122, 0, 2)
    for (let i = 0; i < 4; i++) s.box('#ffa347', 39, 54, 46, -62 + i * 41, 32, 66, 12)
    for (let i = 0; i < 6; i++) s.ring(i % 2 ? '#d96a0c' : '#ffb566', 62, 4, 0, 126 + i * 15, 0, P / 2)
    return s
  },
  amp: s => s.box('#24202e', 90, 150, 70, 0, 75, 0, 6).box('#3a3448', 80, 140, 4, 0, 75, 35, 3).ring('#ff4f8f', 30, 4, 0, 50, 38).tube('#15121a', 28, 6, 0, 50, 37, P / 2).ball('#8a8398', 11, 0, 50, 38).ring('#3fd0ff', 17, 3, 0, 112, 38).tube('#15121a', 15, 6, 0, 112, 37, P / 2),
  film: s => { s.box(INK, 100, 70, 8, 0, 0, 0, 2).box('#ffcf6b', 78, 44, 10, 0, 0, 0, 1).ball('#8a4a2a', 11, -8, -2, 5).box('#8a4a2a', 26, 14, 11, -8, -16, 0.4, 3); for (let i = 0; i < 5; i++) for (const y of [-29, 29]) s.box('#f4f0e6', 10, 6, 10, -40 + i * 20, y, 0, 1); return s },
  clapper: s => { s.box('#24202e', 150, 90, 12, 0, 0, 0, 4).box('#f4f0e6', 130, 4, 14, 0, 14, 0, 0).box('#f4f0e6', 130, 4, 14, 0, -16, 0, 0).box('#24202e', 154, 22, 14, 4, 66, 0, 3, 0, 0, 0.18); for (let i = 0; i < 4; i++) s.box('#f4f0e6', 18, 22, 15, -54 + i * 38, 57 + i * 6.8, 0, 1, 0, 0, -0.4); return s },
  slab: s => s.box('#ffffff', 1, 34, 14, 0.5, 0, 0, 0),
  flake: s => s.box('#ffffff', 12, 16, 2, 0, 0, 0, 0),
}
const MAX = 32
// The giant fist and the gold record are as wide as both fighters: they land behind them, never over a face.
interface Pool { body: THREE.InstancedMesh; ink: THREE.InstancedMesh; used: number }

export class Objects {
  private pools = new Map<Kind, Pool>()
  private toon: THREE.MeshToonMaterial
  private ink = inkMaterial(2.4)
  private m = new THREE.Matrix4()
  private q = new THREE.Quaternion()
  private e = new THREE.Euler()
  private at = new THREE.Vector3()
  private size = new THREE.Vector3()
  private tint = new THREE.Color()
  constructor(private scene: THREE.Object3D, steps: THREE.Texture, private shadow: boolean, private reduced: boolean) {
    this.toon = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: steps, transparent: true, fog: false })
  }
  private pool(kind: Kind): Pool {
    const old = this.pools.get(kind); if (old) return old
    const geometry = MODEL[kind](new Sculpt()).build()
    geometry.setAttribute('ink', new THREE.BufferAttribute(new Float32Array(geometry.attributes.position.count).fill(1), 1))
    const [ink, body] = [this.ink, this.toon].map((material, i) => {
      const mesh = new THREE.InstancedMesh(geometry, material, MAX); mesh.frustumCulled = false; const rear = kind === 'fist' || kind === 'gold'; mesh.renderOrder = (rear ? 9 : 15) + i * 0.1; slice(mesh, rear ? 0.3 : 0, rear ? 0.4 : 0.1); this.scene.add(mesh); return mesh
    })
    body.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3).fill(1), 3); body.castShadow = this.shadow
    ink.instanceMatrix = body.instanceMatrix
    const pool = { body, ink, used: 0 }; this.pools.set(kind, pool); return pool
  }
  /** x and y in fight units; z towards the camera. */
  private put(kind: Kind, x: number, y: number, z: number, size: number | [number, number, number] = 1, rx = 0, ry = 0, rz = 0, color?: string) {
    const p = this.pool(kind); if (p.used >= MAX) return
    if (typeof size === 'number') this.size.setScalar(size); else this.size.set(...size)
    if (Math.min(Math.abs(this.size.x), Math.abs(this.size.y)) < 0.02) return
    p.body.setMatrixAt(p.used, this.m.compose(this.at.set(x - STAGE.width / 2, y, z), this.q.setFromEuler(this.e.set(rx, ry, rz)), this.size))
    p.body.setColorAt(p.used++, this.tint.set(color ?? '#ffffff'))
  }

  /** Models everything these two can throw, so nothing is built in the middle of the fight. */
  warm(state: ClashState) {
    const [a, b] = state.fighters
    for (const [f, rival] of [[a, b], [b, a]]) {
      const def = defOf(f), shot = def.moves.special.projectile
      if (shot) this.shot({ owner: 0, x: 0, y: shot.y, vx: 1, w: shot.w, h: shot.h, life: 1, onBeat: false, rep: 0, power: 1 }, def, 0)
      for (const move of Object.keys(def.moves) as MoveSlot[]) {
        const m = def.moves[move], fake = { ...f, state: 'attack' as const, move }
        if (move === 'super') for (const t of [0.2, 0.5, 0.85, 1]) this.drop({ ...fake, frame: (m.startup + m.active) * t }, rival, 0)
        else this.prop({ ...fake, frame: m.startup + 2 })
      }
    }
    for (const p of this.pools.values()) { p.used = 0; p.body.visible = p.ink.visible = false }
  }

  frame(state: ClashState, time: number) {
    for (const p of this.pools.values()) p.used = 0
    for (const p of state.projectiles) this.shot(p, defOf(state.fighters[p.owner]), time)
    state.fighters.forEach((f, i) => { if (f.state !== 'attack') return; if (f.move === 'super') this.drop(f, state.fighters[i ? 0 : 1], time); else this.prop(f) })
    for (const p of this.pools.values()) { p.body.count = p.ink.count = p.used; p.body.visible = p.ink.visible = p.used > 0; if (p.used) { p.body.instanceMatrix.needsUpdate = true; p.body.instanceColor!.needsUpdate = true } }
  }

  private shot(p: ClashState['projectiles'][number], owner: ReturnType<typeof defOf>, time: number) {
    const t = this.reduced ? 0 : time / 1000, turn = p.vx < 0 ? P : 0, dir = Math.sign(p.vx) || 1, { x, y } = p
    switch (owner.moves.special.projectile?.look) {
      case 'pins': for (const i of [-1, 0, 1]) this.put('needle', x - Math.abs(i) * 12 * dir, y + i * 16, 30 + i * 8, 1.15, 0, turn, i * 0.1 * dir); break
      case 'match': this.put('match', x, y, 30, 1.25, t * 9, turn, Math.sin(t * 20) * 0.08); break
      case 'bills': for (let i = 0; i < 4; i++) this.put('bill', x - dir * (i * 20 - 20), y + Math.sin(t * 12 + i * 2) * 14 + (i % 2) * 10, 24 + i * 10, 1.05, t * 7 + i, t * 5 + i, 0.3 * i); break
      case 'missile': this.put('missile', x, y, 30, 1.35, t * 6, turn, Math.sin(t * 16) * 0.06); break
      case 'axe': this.put('axe', x, y, 30, 1.15, 0, turn, -t * 22 + 0.6); break
      case 'pixel': this.put('pixel', x, Math.max(20, y), 24, 1 + Math.sin(t * 16) * 0.12, 0, t * 3, 0, ['#ff2f6d', '#3fff8f', '#3fd0ff'][Math.floor(time / 90) % 3]); break
      default: this.put('vinyl', x, y, 30, Math.max(0.6, p.h / 96), 0, 0, -t * 14 * dir, owner.accent)
    }
  }

  /** The object of a special, over its real hit box. */
  private prop(f: Fighter) {
    const move = moveOf(f), prop = f.move ? PROPS[f.def]?.[f.move] : undefined; if (!move || !prop) return
    const into = f.frame - move.startup; if (into < 0 || into > move.active + 6) return
    const out = into > move.active ? 1 - (into - move.active) / 6 : Math.min(1, 0.55 + into * 0.2), t = Math.min(1, into / Math.max(1, move.active)), d = f.facing, turn = d < 0 ? P : 0
    const [ahead, bottom, w, h] = move.box, far = ahead + w, midY = bottom + h / 2, X = (u: number) => f.x + d * u, spin = this.reduced ? 0 : f.frame * 0.5, color = defOf(f).color
    switch (prop) {
      case 'tape': { const end = (60 + (far - 60) * Math.min(1, t * 2)) * (into > move.active ? out : 1), y = f.y + midY + 24; for (let u = 73; u < end; u += 26) this.put('tape', X(u), y + Math.sin(u / 30 + spin) * 3, 30, 1); this.put('slab', X(end), y, 30, [7, 0.8, 1], 0, 0, 0, '#d8dde8'); break }
      case 'truss': for (let u = ahead + 20; u < far; u += 60) this.put('truss', X(u), f.y + 26, 34, out); break
      case 'shield': if (f.def === 'jokannon') this.put('comb', X(ahead + w * 0.6), f.y + midY, 50, out * 1.05, 0, d * 0.5, 0); else this.put('shield', X(ahead + w * (f.move === 'antiair' ? 0.7 : 0.8)), f.y + midY + (f.move === 'antiair' ? 24 : 20), 40, out, f.move === 'antiair' ? -0.7 : 0, d * 0.7, spin * 0.3); break
      case 'case': if (f.def === 'roncero') this.put('dossier', X(far - 40), f.y + Math.max(44, 230 - 190 * t), 40, out * 1.1, 0, turn, spin * d * -0.5); else if (!sculptOf(f.def)) this.put('case', X(far - 46), f.y + midY, 34, out, 0, d * 0.35, Math.sin(spin) * 0.1); break
      case 'coins': for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + spin * 0.4; this.put('coin', X(ahead + w * 0.45 + Math.cos(a) * w * 0.55), f.y + midY + Math.sin(a) * h * 0.42, 36 + Math.sin(a) * 26, out * 1.1, 0, spin + i, 0) } break
      case 'umbrella': this.put('umbrella', X(62), f.y + 214, 44, out * Math.min(1, 0.5 + t * 2), 0.16, spin * 0.5, -d * 0.35); break
      case 'vinyl': this.put('vinyl', X(ahead + w * 0.62), f.y + midY, 40, out * 1.05, 0, d * 0.45, -spin * d, color); break
      case 'yolks': for (let i = 0; i < 5; i++) { const k = (t * 4 + i / 5) % 1; this.put('poke', X(70 + k * (w - 10)), f.y + midY + Math.sin(i * 2.4) * h * 0.4, 30 + i * 6, out * 0.95, 0, turn) } break
      default: // light and air: drawn over the scene
    }
  }

  /** DROP shows: big things falling on the rival. */
  private drop(f: Fighter, r: Fighter, time: number) {
    const move = moveOf(f); if (!move) return
    const t = Math.min(1, f.frame / (move.startup + move.active)), s = this.reduced ? 0 : time / 1000, { x, y } = r, d = f.facing
    /** Height of something that falls from the ceiling and lands with a little bounce. */
    const fall = (from: number, land: number, when: number) => { const k = Math.min(1, t / when); return k < 1 ? from + (land - from) * k * k : land + Math.max(0, Math.sin((t - when) * 22) * 22 * (1 - (t - when) * 5)) }
    switch (f.def) {
      case 'juanfranela': {
        const bite = Math.abs(Math.sin(s * 9)); this.put('dog', x - d * (74 - bite * 34), y + 170 + Math.sin(s * 5) * 46, 60, 1.15, 0, d * 0.75, Math.sin(s * 9) * 0.16)
        for (let u = 60; u < Math.abs(x - f.x) - 50; u += 26) this.put('tape', f.x + d * u, f.y + 190 + Math.sin(u / 40 + s * 8) * 8, 40)
        if (t > 0.55) this.put('yarn', x, fall(900, y + 230, 0.86), 50, 1.25, s * 3, 0, s * 4); break
      }
      case 'chicharro': for (const side of [-1, 1]) { const beat = 1 + Math.abs(Math.sin(s * 12.57)) * 0.12; this.put('amp', x + side * 135, fall(800, 0, 0.3), -20, [beat * 1.25, 1.35 * (2 - beat), 1.25], 0, -side * 0.5, 0) } break
      case 'jokannon': { const after = Math.max(0, f.frame - move.startup - move.active - 6); if (after < 34) this.put('fist', x, fall(820, y + 40, 0.86) + after * after * 1.1, 30, 1, 0, -0.25 * d, 0); break }
      case 'luismisil': if (t < 0.6) { const k = t / 0.6; this.put('missile', x - d * (1 - k) * 260, y + 900 * (1 - k) + 130, 40, 3.2, s * 5, d < 0 ? P : 0, -1.25) } break
      case 'roncero': this.put('umbrella', f.x + d * 34, f.y + 352 + Math.sin(s * 3) * 8, 40, 0.9, 0.2, s * 2, -d * 0.3); this.flakes(x, y, t, s); break
      case 'cosanostra':
        for (let i = 0; i < 6; i++) { const a = s * 2.4 + i * 1.047; this.put('film', x + Math.cos(a) * 190, y + 165 + Math.sin(a) * 26, Math.sin(a) * 150 + 20, 1, 0, -a + P / 2, 0) }
        if (t > 0.72) this.put('clapper', x, fall(760, y + 330, 0.86), 60, 1.15, 0, 0, t > 0.9 ? -0.06 : 0.06); break
      case 'leonidas': this.put('gold', x, fall(900, y + 170, 0.62), 50, 2.7, -0.25, t < 0.62 ? s * 5 : Math.sin(s * 3) * 0.35, s * 2); break
      case 'bauldozer': for (let i = 0; i < 7; i++) { const yy = 760 - ((t * 1500 + i * 130) % 760), xx = x + (i - 3) * 52; if (i % 2) this.put('truss', xx, y + yy, 30 + i * 8, 1.5, s, 0, s * 2 + i); else this.put('case', xx, y + yy, 20 + i * 8, 0.95, s * 2 + i, i, s) } break
      case 'tomyhawk': for (let i = 0; i < 14; i++) this.put('axe', x + Math.sin(i * 5.1) * 200, y + 700 - ((t * 1500 + i * 83) % 700), Math.cos(i * 3.3) * 80 + 30, 1.05, 0, i, -s * 14 + i); break
      case 'mesm': for (let i = 0; i < 26; i++) this.put('bill', x + Math.sin(i * 7.3) * 210, y + 640 - ((t * 1100 + i * 53) % 640), Math.cos(i * 4.7) * 90 + 30, 1.25, s * 6 + i, s * 4 + i * 2, i); for (let i = 0; i < 12; i++) this.put('coin', x + Math.sin(i * 3.9) * 170, y + 600 - ((t * 1500 + i * 97) % 600), Math.cos(i * 2.7) * 90 + 40, 1.3, 0, s * 9 + i); break
      case 'alpixel': { const full = Math.min(1, t * 1.2); this.put('slab', x - 166, y + 372, 40, [332, 1.35, 0.8], 0, 0, 0, '#1b1822'); this.put('slab', x - 156, y + 372, 48, [312 * full, 0.8, 1], 0, 0, 0, full < 1 ? '#30e6ff' : '#3fff8f'); if (full === 1) for (let i = 0; i < 16; i++) { const k = (t - 0.83) * 5.8, a = i * 2.4; this.put('pixel', x + Math.cos(a) * 240 * k, y + 150 + Math.sin(a) * 180 * k, Math.sin(i * 4) * 120 + 40, Math.max(0, 1.1 - k * 0.6), a, k * 5, 0, ['#ff2fd6', '#30e6ff', '#3fff8f', '#ffd23f'][i % 4]) } break }
      default:
    }
  }
  private flakes(x: number, y: number, t: number, s: number) {
    for (let i = 0; i < 30; i++) this.put('flake', x + Math.sin(i * 12.9) * 230, y + 560 - ((i * 37 + t * 900) % 560), Math.cos(i * 7.7) * 110 + 30, 1, s * 5 + i, s * 4 + i, i, ['#ff2f6d', '#3fd0ff', '#ffd23f', '#c8ff3f'][i % 4])
  }
  dispose() { for (const { body, ink } of this.pools.values()) { body.removeFromParent(); ink.removeFromParent(); body.geometry.dispose(); body.dispose(); ink.dispose() } this.toon.dispose(); this.ink.dispose() }
}
