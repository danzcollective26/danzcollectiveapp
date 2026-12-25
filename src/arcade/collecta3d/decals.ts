import * as THREE from 'three'
import { canvasTexture } from './kit'

const FLAT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2)
/** Flat markers on the ground: one quad per cell, coloured and scaled per instance. */
export class Decals {
  readonly mesh: THREE.InstancedMesh
  private n = 0; private m = new THREE.Matrix4(); private p = new THREE.Vector3(); private s = new THREE.Vector3(); private q = new THREE.Quaternion(); private spin = new THREE.Quaternion(); private c = new THREE.Color()
  private static UP = new THREE.Vector3(0, 0, 1)
  constructor(parent: THREE.Object3D, map: THREE.Texture, max: number, private y: number, order: number, add = false) {
    this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending }), max)
    this.mesh.setColorAt(0, this.c.set(0xffffff)); this.mesh.frustumCulled = false; this.mesh.renderOrder = order; this.mesh.count = 0; parent.add(this.mesh)
  }
  begin() { this.n = 0 }
  put(x: number, z: number, color: number, size = 1, strength = 1, turn = 0) {
    if (this.n >= this.mesh.instanceMatrix.count) return
    this.q.copy(FLAT); if (turn) this.q.multiply(this.spin.setFromAxisAngle(Decals.UP, turn))
    this.mesh.setMatrixAt(this.n, this.m.compose(this.p.set(x, this.y, z), this.q, this.s.set(size, size, 1)))
    this.mesh.setColorAt(this.n++, this.c.set(color).multiplyScalar(strength))
  }
  end() { this.mesh.count = this.n; this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor!.needsUpdate = true }
}
export const tileTexture = () => canvasTexture(96, 96, c => { c.fillStyle = 'rgba(255,255,255,.42)'; c.beginPath(); c.roundRect(7, 7, 82, 82, 14); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 7; c.stroke() })
export const ringTexture = () => canvasTexture(128, 128, c => { c.strokeStyle = '#fff'; c.lineWidth = 13; c.beginPath(); c.arc(64, 64, 52, 0, Math.PI * 2); c.stroke(); c.fillStyle = 'rgba(255,255,255,.28)'; c.fill() })
/** Comic explosion: an ink star with a hot core, drawn once and spun per cell. */
export const burstTexture = () => canvasTexture(192, 192, c => {
  const star = (r: number, inner: number, fill: string) => { c.beginPath(); for (let n = 0; n < 20; n++) { const a = n / 20 * Math.PI * 2, d = n % 2 ? inner : r * (n % 4 ? 1 : .84); c.lineTo(96 + Math.cos(a) * d, 96 + Math.sin(a) * d) } c.closePath(); c.fillStyle = fill; c.fill() }
  star(95, 62, '#0b0812'); star(86, 56, '#ff6a1f'); star(66, 43, '#ffc53a'); star(44, 29, '#fff8dc')
})
