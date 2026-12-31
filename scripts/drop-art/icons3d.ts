/**
 * Renders the small pictures of the 3D look (picker, tower sheet, wave preview, lobby) from the very
 * same models the board uses. Served by the dev server and driven by scripts/drop-art/icons3d.mjs.
 */
import * as THREE from 'three'
import { BALLOON, BALLOONS, CROWD, MIKE, build, buildTower, stickerMaterials } from '../../src/arcade/drop/models3d.ts'
import type { DefenseBranch, DefenseLevel, DefenseType, EnemyType } from '../../src/arcade/drop/engine.ts'

export function icons(size = 224) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); renderer.setPixelRatio(1); renderer.setSize(size, size)
  const paint = stickerMaterials(), scene = new THREE.Scene(), sun = new THREE.DirectionalLight(0xfff1dd, 2.2), camera = new THREE.PerspectiveCamera(17, 1, 1, 60)
  sun.position.set(-7, 16, 8); scene.add(new THREE.HemisphereLight(0xffffff, 0x8a6ab0, 1.9), sun)
  const out: Record<string, string> = {}
  const shot = (name: string, object: THREE.Object3D, tilt: number) => {
    scene.add(object); object.updateMatrixWorld(true)
    const ball = new THREE.Box3().setFromObject(object).getBoundingSphere(new THREE.Sphere()), d = ball.radius * 1.02 / Math.sin(17 / 2 * Math.PI / 180)
    camera.position.set(ball.center.x, ball.center.y + Math.sin(tilt) * d, ball.center.z + Math.cos(tilt) * d); camera.lookAt(ball.center); renderer.render(scene, camera)
    out[name] = renderer.domElement.toDataURL('image/webp', .86); scene.remove(object)
  }
  // His balloons are drawn apart on the board; the picture carries them.
  const held = (type: EnemyType) => type !== 'globero' ? [] : BALLOONS.flatMap(b => BALLOON.map(([shape, tone, size, at, turn, edge]) => [shape, tone === '#ffffff' ? b.tone : tone, size, [b.at[0] + at[0], b.at[1] + at[1], b.at[2] + at[2]], turn, edge]))
  for (const type of Object.keys(CROWD) as EnemyType[]) { const m = build([...CROWD[type].parts, ...held(type), ...(CROWD[type].step ? [-1, 1].map(s => ['box', CROWD[type].shoe, [.2, .15, .32], [s * .17, .08, .04]] as const) : [])] as Parameters<typeof build>[0]), g = new THREE.Group(); g.add(new THREE.Mesh(m.body, paint.body), new THREE.Mesh(m.edge, paint.edge)); g.rotation.y = type === 'patinetero' ? .7 : .25; shot(type, g, .32) }
  for (const type of ['altavoz', 'luz', 'barrera', 'laser', 'taquilla'] as DefenseType[]) for (const [level, branch] of [[1, undefined], ...[2, 3, 4].flatMap(l => [[l, 'a'], [l, 'b']])] as [DefenseLevel, DefenseBranch | undefined][]) {
    const m = buildTower(type, level, branch), g = new THREE.Group(), head = new THREE.Group(); head.position.y = m.headY; head.rotation.y = m.kind === 'aim' ? .55 : 0
    g.add(new THREE.Mesh(m.base.body, paint.body), new THREE.Mesh(m.base.edge, paint.edge), head); head.add(new THREE.Mesh(m.head.body, paint.body), new THREE.Mesh(m.head.edge, paint.edge)); shot(`${type}${branch ? `-${level}${branch}` : ''}`, g, .55)
  }
  renderer.dispose(); return out
}

/** Lobby art: Mike and the defenses against everybody who wants in, 1080x1440. The title goes on top and the buttons over the lower third. */
export function cover() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); renderer.setPixelRatio(1); renderer.setSize(1080, 1440); renderer.shadowMap.enabled = true
  const paint = stickerMaterials(), scene = new THREE.Scene(), sun = new THREE.DirectionalLight(0xfff1dd, 2.2), camera = new THREE.PerspectiveCamera(30, .75, .1, 90)
  scene.background = new THREE.Color(0x12061f); sun.position.set(-5, 12, 9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12 }); scene.add(new THREE.HemisphereLight(0xffffff, 0x8a6ab0, 1.9), sun)
  const flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), tones = ['#8b27b5', '#741c9c', '#ff2fb0', '#2fa8ff', '#d04bff']
  for (let x = -9; x <= 9; x++) for (let z = -14; z <= 8; z++) { const n = Math.abs(Math.sin(x * 12.9 + z * 78.2) * 43758.5) % 1, o = new THREE.Mesh(flat, new THREE.MeshLambertMaterial({ color: tones[n > .86 ? 2 + Math.floor(n * 97) % 3 : (x + z) & 1] })); o.scale.set(.95, 1, .95); o.position.set(x, 0, z); o.receiveShadow = true; scene.add(o) }
  for (const [w, color, y] of [[3.5, '#0b0716', .005], [3.2, '#ffd23f', .01], [2.8, '#ff2f55', .015]] as const) { const o = new THREE.Mesh(flat, new THREE.MeshLambertMaterial({ color })); o.scale.set(w, 1, 40); o.position.set(0, y, -6); o.receiveShadow = true; scene.add(o) }
  for (let i = 0; i < 22; i++) for (let k = 0; k < 3 + Math.floor(Math.abs(Math.sin(i * 1.7) * Math.cos(i * .6)) * 15); k++) { const o = new THREE.Mesh(new THREE.PlaneGeometry(.62, .24), new THREE.MeshBasicMaterial({ color: ['#ff2fb0', '#2fa8ff', '#d04bff', '#ff4f6b'][Math.floor(i / 5.5)] })); o.position.set((i - 10.5) * .8, .4 + k * .36, -15); scene.add(o) }
  const put = (parts: Parameters<typeof build>[0], x: number, z: number, size: number, yaw: number, lean = -.2) => { const m = build(parts), g = new THREE.Group(), body = new THREE.Mesh(m.body, paint.body); body.castShadow = true; g.add(body, new THREE.Mesh(m.edge, paint.edge)); g.position.set(x, 0, z); g.rotation.set(lean, yaw, 0, 'XYZ'); g.scale.setScalar(size); scene.add(g) }
  const guest = (t: EnemyType, x: number, z: number, size: number, yaw: number) => put([...CROWD[t].parts, ...(CROWD[t].step ? [-1, 1].map(s => ['box', CROWD[t].shoe, [.2, .15, .32], [s * .17, .08, s * .12 + .04]]) : [])] as Parameters<typeof build>[0], x, z, size * CROWD[t].scale, yaw)
  guest('segurata', 0, -9.5, 1.9, 0); guest('tentacion', -.95, -6.4, 1.5, .1); guest('hippies', .95, -6.6, 1.6, -.1); guest('multipasao', .1, -7.4, 1.4, 0); guest('patinetero', .75, -4.3, 1.35, -.25); guest('waterparty', -.7, -3.6, 1.35, .2); guest('guysong', .3, -5.2, 1.3, .05)
  const rig = (type: DefenseType, level: DefenseLevel, branch: DefenseBranch, x: number, z: number, size: number, yaw: number) => { const m = buildTower(type, level, branch), g = new THREE.Group(), head = new THREE.Group(); head.position.y = m.headY; head.rotation.y = m.kind === 'aim' ? yaw : 0; for (const [part, to] of [[m.base, g], [m.head, head]] as const) { const b = new THREE.Mesh(part.body, paint.body); b.castShadow = true; to.add(b, new THREE.Mesh(part.edge, paint.edge)) } g.add(head); g.position.set(x, 0, z); g.scale.setScalar(size); scene.add(g) }
  rig('altavoz', 4, 'a', -2.35, -1.2, 1.4, 1); rig('luz', 4, 'b', 2.5, -3.6, 1.3, 0); rig('barrera', 3, 'b', -2.6, -5.4, 1.3, 0); rig('altavoz', 4, 'b', 2.7, -7.4, 1.3, -.9)
  put(MIKE, .95, .2, 1.7, -.3, -.25)
  scene.traverse(o => { if (o instanceof THREE.Mesh && o.geometry === flat) { o.material.depthWrite = false; o.renderOrder = -9 + o.position.y * 100 } })
  camera.position.set(0, 9.6, 14.5); camera.lookAt(0, -.6, -2.6); renderer.render(scene, camera)
  const data = renderer.domElement.toDataURL('image/webp', .84); renderer.dispose(); return data
}
