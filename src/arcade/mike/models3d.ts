import * as THREE from 'three'
import { unzlibSync } from 'three/addons/libs/fflate.module.js'

/**
 * MIKE&MONEY · the 3D models of the diorama, written by scripts/mike-money-3d/export_diorama.py.
 * One compressed file holds every building, zombi and prop: vertices with baked ambient occlusion and,
 * for the characters, one matrix per bone and frame that the vertex shader blends.
 */
export const DIORAMA_URL = '/arcade/mike-money/diorama-v3.bin'
/** Bones per row of the matrix texture (three RGBA texels each). */
export const MAX_BONES = 12
export type Clip = [first: number, frames: number]
export type Model = { geometry: THREE.BufferGeometry; clips: Record<string, Clip>; bones: number; rows: Float32Array; tris: number; height: number }
type Head = Record<string, { at: number; v: number; i: number; q: number; bones: number; clips: Record<string, Clip>; rows: number }>

export function parseModels(packed: Uint8Array): Map<string, Model> {
  const raw = unzlibSync(packed), buf = raw.buffer as ArrayBuffer, base = raw.byteOffset
  const len = new DataView(buf, base).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + len))) as Head, out = new Map<string, Model>()
  for (const [name, h] of Object.entries(head)) {
    // Copied, not viewed: the planes are not aligned for every array type.
    let p = base + 4 + len + h.at
    const take = (bytes: number) => { const part = buf.slice(p, p + bytes); p += bytes; return part }
    const q = new Int16Array(take(h.v * 8)), n = new Int8Array(take(h.v * 4)), c = new Uint8Array(take(h.v * 4)), s = new Int8Array(take(h.v * 4)), index = new Uint16Array(take(h.i * 2))
    if (h.i % 2) p += 2
    const rows = new Float32Array(take(h.rows * h.bones * 48))
    // The outline flag travels with the smooth normal, where the ink shader can read it.
    const pos = new Float32Array(h.v * 3), bone = new Float32Array(h.v); let height = 0
    for (let i = 0; i < h.v; i++) { for (let k = 0; k < 3; k++) pos[i * 3 + k] = q[i * 4 + k] * h.q; bone[i] = q[i * 4 + 3]; s[i * 4 + 3] = n[i * 4 + 3] ? 127 : 0; const b = bone[i] * 12; height = Math.max(height, h.rows ? rows[b + 4] * pos[i * 3] + rows[b + 5] * pos[i * 3 + 1] + rows[b + 6] * pos[i * 3 + 2] + rows[b + 7] : pos[i * 3 + 1]) }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 4, true)); g.setAttribute('aCol', new THREE.BufferAttribute(c, 4, true))
    g.setAttribute('aHull', new THREE.BufferAttribute(s, 4, true)); g.setAttribute('aBone', new THREE.BufferAttribute(bone, 1)); g.setIndex(new THREE.BufferAttribute(index, 1))
    out.set(name, { geometry: g, clips: h.clips, bones: h.bones, rows, tris: h.i / 3, height })
  }
  return out
}

let pending: Promise<Map<string, Model>> | null = null
/** Downloads the models once; the lobby calls it early so the first game starts at once. A failure can be retried. */
export function loadModels() {
  return pending ??= fetch(DIORAMA_URL, { signal: AbortSignal.timeout?.(45_000) }).then(async r => { if (!r.ok) throw new Error(`diorama ${r.status}`); return parseModels(new Uint8Array(await r.arrayBuffer())) }).catch(e => { pending = null; throw e })
}

/** Every animated model's frames stacked in one float texture. Returns the first row of each model. */
export function boneTexture(models: Map<string, Model>, names: string[]) {
  const total = names.reduce((n, k) => n + models.get(k)!.rows.length / (models.get(k)!.bones * 12), 0), w = MAX_BONES * 3, data = new Float32Array(w * total * 4), first: Record<string, number> = {}
  let row = 0
  for (const name of names) {
    const m = models.get(name)!, stride = m.bones * 12, n = m.rows.length / stride; first[name] = row
    for (let f = 0; f < n; f++) data.set(m.rows.subarray(f * stride, (f + 1) * stride), (row + f) * w * 4)
    row += n
  }
  const texture = new THREE.DataTexture(data, w, total, THREE.RGBAFormat, THREE.FloatType); texture.needsUpdate = true
  return { texture, first }
}
