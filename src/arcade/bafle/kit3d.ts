/** OPERACIÓN BAFLE · what every scenery of missions 3 and 4 needs: solid pieces, light pieces, signs, posters and the light of each stretch. */
import * as THREE from 'three'
import { Body } from '../clash/cast3d'
import { posters, worn, type Lamps } from './paint3d'
import { equaliser, sign, type Scenery } from './street3d'
import { thing } from './things3d'

/** x, y, width, height, text, background, ink, neon. */
export type SignAt = readonly [number, number, number, number, string, string, string, boolean?]
export function sceneKit(steps: THREE.Texture, ink: THREE.Material, shadows: boolean, lamps: Lamps, dark: string, power: number) {
  const group = new THREE.Group(), trash: { dispose(): void }[] = [], keep = <T extends { dispose(): void }>(o: T) => { trash.push(o); return o }
  const toon = keep(worn(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: steps }), lamps)), light = keep(new THREE.MeshBasicMaterial({ vertexColors: true })), eq = equaliser(dark, power); keep(eq.material)
  const body = () => { const b = new Body(); b.on('hips'); return b }
  const add = (g: THREE.BufferGeometry, m: THREE.Material, line = false) => { keep(g); const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = shadows && m === toon; group.add(mesh); if (line) { group.add(new THREE.Mesh(g, ink)); mesh.castShadow = shadows } return mesh }
  return {
    group, keep, toon, light, eq, body,
    solid: (draw: (s: Body) => void, line = false) => add(thing(draw), toon, line),
    /** Pieces that shine by themselves, or the panes of the equaliser. */
    glow: (b: Body, m: THREE.Material = light) => { const g = b.build(); g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); g.scale(.01, .01, .01); return add(g, m) },
    signs(list: readonly SignAt[], z: number) { for (const [x, y, w, h, text, back, front, neon] of list) { const m = sign(text, w, h, back, front, { neon }), look = m.material as THREE.MeshBasicMaterial; keep(m.geometry); keep(look); keep(look.map!); m.position.set(x, y, z); group.add(m) } },
    paste(at: Parameters<typeof posters>[0], z: number) { const m = posters(at, z), look = m.material as THREE.MeshBasicMaterial; keep(m.geometry); keep(look); keep(look.map!); group.add(m) },
    dispose() { for (const t of trash) t.dispose() },
  }
}
export type Kit = ReturnType<typeof sceneKit>
/** Colour of a pane: r says its column, g its row. */
export const pane = (column: number, row: number) => new THREE.Color().setRGB((column % 64 + 64) % 64 / 64, row / 8, 0, THREE.LinearSRGBColorSpace)

type Light = Record<'sky' | 'ground' | 'sun' | 'fog', string>
/** The light of the stretch the camera is in, melting into the next one around the border. */
export function lightOf(parts: readonly (Light & { to: number })[]): Scenery['follow'] {
  const now = { sky: new THREE.Color(), ground: new THREE.Color(), sun: new THREE.Color(), fog: new THREE.Color() }, other = new THREE.Color()
  return cam => {
    const i = Math.max(0, parts.findIndex(p => cam < p.to)), a = parts[i], next = parts[Math.min(parts.length - 1, i + 1)], prev = parts[Math.max(0, i - 1)], t = Math.max(0, 1 - (a.to - cam) / 5) * .5, u = i ? Math.max(0, 1 - (cam - prev.to) / 5) * .5 : 0
    for (const k of ['sky', 'ground', 'sun', 'fog'] as const) now[k].set(a[k]).lerp(other.set(t ? next[k] : prev[k]), t || u)
    return now
  }
}
/** Pieces of floor between the holes, split where the stretch changes. */
export function floors<P extends { to: number }>(length: number, holes: readonly (readonly [number, number])[], parts: readonly P[], draw: (part: P, from: number, to: number) => void) {
  const cuts = [-20, ...holes.flat(), length + 14]
  for (let i = 0; i < cuts.length; i += 2) parts.forEach((part, n) => { const from = Math.max(cuts[i], parts[n - 1]?.to ?? -99), to = Math.min(cuts[i + 1], part.to); if (to > from) draw(part, from, to) })
}
