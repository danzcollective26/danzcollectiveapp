/**
 * Pictures of the crowd for the stages of TEKNO K.O.: public/arcade/tekno-ko/publico.webp (eight people in a row, five poses)
 * and dj.webp (four poses). First bake the bodies: OUT=/tmp/gente node scripts/tekno-sculpt/bake.mjs gente:ana, and so on.
 *   npm run dev -- --port 4173, and then   node scripts/tekno-sculpt/crowd.mjs /tmp/gente http://127.0.0.1:4173
 */
import { createRequire } from 'node:module'
import { readFileSync, writeFileSync } from 'node:fs'
import { people } from './gente.mjs'
const [, , from = '/tmp/gente', site = 'http://127.0.0.1:4173'] = process.argv, ids = Object.keys(people).filter(id => id !== 'dj')
const rig = (hx, hy, lean, yaw, look, nod, p, q, a = [24, 0, -10], b = [-24, 0, 12]) => ({ hx, hy, lean, yaw, look, nod, ax: a[0], ay: a[1], az: a[2], bx: b[0], by: b[1], bz: b[2], px: p[0], py: p[1], pz: p[2], qx: q[0], qy: q[1], qz: q[2], at: 0, bt: 0 })
// Pose and cell of the sheet of faces: 0 calm, 3 shouting, 5 laughing.
const DANCE = [
  [rig(-4, 138, 3, 14, 26, 4, [62, 172, 48], [-46, 164, 44]), 0], [rig(5, 141, -3, 30, 24, -8, [52, 176, 46], [-30, 322, 16]), 5], [rig(0, 143, -4, 12, 18, -12, [66, 312, 8], [-64, 306, 14]), 3],
  [rig(6, 139, 6, 4, 28, -4, [64, 304, 22], [-44, 176, 46]), 5], [rig(-3, 140, 4, 20, 30, 0, [20, 226, 62], [6, 222, 66]), 5],
]
const DECKS = [[rig(0, 140, 10, 4, -8, 16, [58, 172, 52], [-58, 172, 52]), 0], [rig(5, 141, 4, 14, 14, -2, [60, 172, 52], [-44, 322, 20]), 5], [rig(-4, 140, 8, -10, 16, 10, [48, 262, 12], [-58, 172, 54]), 0], [rig(0, 144, -4, 6, 6, -12, [70, 314, 6], [-70, 314, 10]), 3]]
const browser = await createRequire(import.meta.url)('playwright').chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH }), page = await browser.newPage()
page.on('pageerror', e => { console.log(String(e.stack ?? e).slice(0, 600)); process.exit(1) })
await page.route('**/gente.html', r => r.fulfill({ contentType: 'text/html', body: '<body></body>' })); await page.goto(`${site}/gente.html`)
const sheet = async (list, poses, cell, view, file, across) => {
  const bodies = list.map(id => ({ file: readFileSync(`${from}/${id}.bin`).toString('base64'), faces: `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="512">${people[id].cells.map((c, i) => `<svg x="${i % 4 * 256}" y="${Math.floor(i / 4) * 256}" width="256" height="256" viewBox="-24 -50 48 48"><g transform="scale(1,-1)" stroke-linecap="round" stroke-linejoin="round">${c}</g></svg>`).join('')}</svg>` }))
  const url = await page.evaluate(async ({ bodies, poses, cell: [w, h], view: [left, right, low, high], across }) => {
    const THREE = await import('/@id/three'), { SculptPose, readSculpt, sculptMaterial } = await import('/src/arcade/clash/sculpt3d.ts'), { inkMaterial } = await import('/src/arcade/clash/figure3d.ts')
    const BIG = 3, r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(w * BIG, h * BIG); r.setClearColor(0, 0)
    const out = document.createElement('canvas'), n = bodies.length * poses.length; out.width = w * across; out.height = h * Math.ceil(n / across); const c = out.getContext('2d'); c.imageSmoothingQuality = 'high'
    const camera = new THREE.OrthographicCamera(left, right, high, low, 1, 3000); camera.position.set(0, 0, 1200)
    for (const [at, { file, faces }] of bodies.entries()) {
      const img = new Image(); img.src = 'data:image/svg+xml,' + encodeURIComponent(faces); await img.decode(); const f = document.createElement('canvas'); f.width = 1024; f.height = 512; f.getContext('2d').drawImage(img, 0, 0)
      const face = new THREE.CanvasTexture(f), body = readSculpt(Uint8Array.from(atob(file), x => x.charCodeAt(0)).buffer), cell = { value: new THREE.Vector2() }
      const toon = sculptMaterial(face, { uLeft: { value: new THREE.Color(0xff8ac0) }, uRight: { value: new THREE.Color(0x8ad8ff) }, uAdd: { value: new THREE.Color(0) }, uCell: cell }), ink = inkMaterial(2.6)
      for (const [i, [pose, mood]] of poses.entries()) {
        const scene = new THREE.Scene(); scene.add(new THREE.HemisphereLight(0xffffff, 0x554466, 1.6)); const sun = new THREE.DirectionalLight(0xffffff, 2); sun.position.set(-200, 700, 760); scene.add(sun)
        const skeleton = new THREE.Skeleton(body.bones.map(() => new THREE.Bone())); skeleton.update = () => {}; skeleton.computeBoneTexture()
        const write = new SculptPose(body, (b, m) => m.toArray(skeleton.boneMatrices, b * 16)); for (let k = 0; k < 30; k++) write.write(pose, { state: 'idle', def: 'mesm', y: 0, vy: 0, frame: 0 }, 'guard', 1, { ahead: 0.6 * (i % 2 ? 1 : -1), up: 0, time: 0, still: true, lying: false })
        skeleton.boneTexture.needsUpdate = true; body.geometry.setDrawRange(...body.shut); cell.value.set(mood % 4, 1 - Math.floor(mood / 4))
        for (const m of [ink, toon]) { const mesh = new THREE.SkinnedMesh(body.geometry, m); mesh.bind(skeleton, new THREE.Matrix4()); mesh.frustumCulled = false; mesh.renderOrder = m === ink ? 0 : 1; scene.add(mesh) }
        r.render(scene, camera); const k = across === bodies.length ? i * across + at : at * poses.length + i; c.drawImage(r.domElement, k % across * w, Math.floor(k / across) * h, w, h)
      }
    }
    return out.toDataURL('image/webp', 0.86)
  }, { bodies, poses, cell, view, across })
  const data = Buffer.from(url.split(',')[1], 'base64'); writeFileSync(new URL(`../../public/arcade/tekno-ko/${file}`, import.meta.url), data); console.log(file, Math.round(data.length / 1024), 'KB')
}
await sheet(ids, DANCE, [192, 384], [-92, 92, -6, 362], 'publico.webp', ids.length)
await sheet(['dj'], DECKS, [320, 384], [-105, 105, 118, 370], 'dj.webp', 4)
await browser.close()
