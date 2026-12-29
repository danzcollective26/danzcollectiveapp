/**
 * OPERACIÓN BAFLE · bakes the KayKit animations (CC0, Kay Lousberg) into src/arcade/bafle/moves.ts.
 * Usage: node scripts/bafle-moves.mjs <folder with rig_medium_*.glb>
 * The files come from the npm package @v12-engine/assets 0.5.0, groups/animations. The game does not load them:
 * only where hips, hands and feet go is kept, measured in lengths of limb, so any of our bodies can use it.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

globalThis.self ??= globalThis
const dir = process.argv[2], FRAMES = 16
// name in the game: [file, clip, loop, from, to] (from and to as fractions of the clip)
const WANT = {
  rifle: ['movement_advanced', 'Running_HoldingRifle', 1], run: ['movement_basic', 'Running_A', 1], dash: ['movement_basic', 'Running_B', 1],
  walk: ['movement_basic', 'Walking_A', 1], stroll: ['movement_basic', 'Walking_B', 1], shuffle: ['movement_basic', 'Walking_C', 1], sleepy: ['special', 'Skeletons_Walking', 1],
  rise: ['movement_basic', 'Jump_Start', 0], air: ['movement_basic', 'Jump_Idle', 1], hit: ['general', 'Hit_A', 0], idle: ['general', 'Idle_A', 1], rest: ['general', 'Idle_B', 1],
  chop: ['combat_melee', 'Melee_1H_Attack_Chop', 0], sweep: ['combat_melee', 'Melee_2H_Attack_Chop', 0], ram: ['combat_melee', 'Melee_Block_Attack', 0], swing: ['combat_melee', 'Melee_2H_Attack_Slice', 0],
  throw: ['general', 'Throw', 0], cheer: ['simulation', 'Cheering', 1], wave: ['simulation', 'Waving', 1], sit: ['simulation', 'Sit_Floor_Idle', 1],
}
const files = new Map()
const load = async part => {
  if (!files.has(part)) { const b = readFileSync(join(dir, `rig_medium_${part}.glb`)); files.set(part, await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '')) }
  return files.get(part)
}
const at = (scene, name) => scene.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(name)).getWorldPosition(new THREE.Vector3())
const quat = (scene, name) => scene.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(name)).getWorldQuaternion(new THREE.Quaternion())
const out = {}, table = []
for (const [move, [part, clipName, loop]] of Object.entries(WANT)) {
  const { scene, animations } = await load(part), mixer = new THREE.AnimationMixer(scene)
  const pose = (name, t) => { mixer.stopAllAction(); const clip = animations.find(a => a.name === name), a = mixer.clipAction(clip); a.reset(); a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; a.play(); mixer.setTime(Math.min(t * clip.duration, clip.duration - 1e-4)); scene.updateMatrixWorld(true); return clip.duration }
  pose('T-Pose', 0)
  const arm = at(scene, 'upperarm.l').distanceTo(at(scene, 'lowerarm.l')) + at(scene, 'lowerarm.l').distanceTo(at(scene, 'hand.l')), leg = at(scene, 'upperleg.l').distanceTo(at(scene, 'lowerleg.l')) + at(scene, 'lowerleg.l').distanceTo(at(scene, 'foot.l'))
  const ankle = at(scene, 'foot.l').y, rest = { chest: quat(scene, 'chest').invert(), head: quat(scene, 'head').invert(), foot: { l: quat(scene, 'foot.l').invert(), r: quat(scene, 'foot.r').invert() } }
  const rows = []; let seconds = 0
  for (let i = 0; i < FRAMES; i++) {
    seconds = pose(clipName, loop ? i / FRAMES : i / (FRAMES - 1))
    // The model looks towards +z with its left at +x: here x is forward, y up and z towards its right.
    const dirOf = q => { const f = new THREE.Vector3(0, 0, 1).applyQuaternion(q), u = new THREE.Vector3(0, 1, 0).applyQuaternion(q); return { twist: Math.atan2(f.x, f.z), lean: Math.atan2(u.z * Math.cos(Math.atan2(f.x, f.z)) + u.x * Math.sin(Math.atan2(f.x, f.z)), u.y), roll: Math.asin(Math.max(-1, Math.min(1, u.x))) } }
    const c = dirOf(quat(scene, 'chest').multiply(rest.chest)), h = dirOf(quat(scene, 'head').multiply(rest.head)), hips = at(scene, 'upperleg.l').add(at(scene, 'upperleg.r')).multiplyScalar(.5)
    const row = [(hips.y - ankle) / leg, hips.z / leg, c.lean, c.twist, h.lean]
    for (const s of ['l', 'r']) { const from = at(scene, `upperarm.${s}`), to = at(scene, `hand.${s}`).sub(from).divideScalar(arm); row.push(to.z, to.y, -to.x) }
    for (const s of ['l', 'r']) { const from = at(scene, `upperleg.${s}`), foot = at(scene, `foot.${s}`), q = quat(scene, `foot.${s}`).multiply(rest.foot[s]), f = new THREE.Vector3(0, 0, 1).applyQuaternion(q); row.push((foot.z - from.z) / leg, (foot.y - ankle) / leg, -(foot.x - from.x) / leg, Math.asin(Math.max(-1, Math.min(1, -f.y)))) }
    rows.push(row.map(v => Math.round(v * 100)))
  }
  // When the blow lands: the fastest moment of the right hand going down or forward.
  let hit = 0, best = 0; if (!loop) for (let i = 1; i < FRAMES; i++) { const v = Math.hypot(rows[i][8] - rows[i - 1][8], rows[i][9] - rows[i - 1][9], rows[i][10] - rows[i - 1][10]); if (v > best) { best = v; hit = i / (FRAMES - 1) } }
  out[move] = rows; table.push(`${move} ${clipName} ${seconds.toFixed(2)} s hit ${hit.toFixed(2)} hip ${Math.min(...rows.map(r => r[0]))}..${Math.max(...rows.map(r => r[0]))} foot ${Math.min(...rows.map(r => r[11]))}..${Math.max(...rows.map(r => r[11]))}`)
  out[move].meta = [loop, +hit.toFixed(2)]
}
console.log(table.join('\n'))
writeFileSync(new URL('../src/arcade/bafle/moves.ts', import.meta.url), `/**
 * OPERACIÓN BAFLE · professional movement. Baked by scripts/bafle-moves.mjs from «KayKit Character Animations 1.1»,
 * by Kay Lousberg (kaylousberg.com), CC0. Not by hand. Sixteen moments a clip, in hundredths: hips up and forward, lean, twist and
 * nod; then left and right hand from the shoulder (in arms), and left and right foot from the hip (in legs) with the toe.
 */
const M = {
${Object.entries(out).map(([k, r]) => `  ${k}: { loop: ${Boolean(r.meta[0])}, hit: ${r.meta[1]}, rows: '${r.map(x => x.join(' ')).join('|')}' },`).join('\n')}
} as const
export type Move = keyof typeof M
const cache = new Map<Move, number[][]>()
/** The clip at a moment, 0 to 1, blended between frames, in units (not hundredths). */
export function sample(move: Move, t: number, into: number[] = []): number[] {
  let rows = cache.get(move); if (!rows) { rows = M[move].rows.split('|').map(r => r.split(' ').map(v => Number(v) / 100)); cache.set(move, rows) }
  const n = rows.length, at = M[move].loop ? (t - Math.floor(t)) * n : Math.max(0, Math.min(1, t)) * (n - 1), i = Math.floor(at) % n, j = M[move].loop ? (i + 1) % n : Math.min(n - 1, i + 1), k = at - Math.floor(at)
  for (let v = 0; v < rows[i].length; v++) into[v] = rows[i][v] + (rows[j][v] - rows[i][v]) * k
  return into
}
/** A blow told by the engine as 0–1, landing at \`lands\`, on the clip's own moment of contact. */
export const blowAt = (move: Move, swing: number, lands: number) => { const hit = M[move].hit; return swing < lands ? swing / lands * hit : hit + (swing - lands) / (1 - lands) * (1 - hit) }
`)
