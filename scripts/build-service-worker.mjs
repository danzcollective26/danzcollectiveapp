import { createHash } from 'node:crypto'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import content from '../src/content/collective.json' with { type: 'json' }
import { collectiveAssets, parseCollective } from '../src/content/collective.ts'

import { FIGHTER_IDS, fighterArt, fighterFace } from '../src/arcade/clash/fighters.ts'

const root = resolve('dist')
const runtime = await readFile(new URL('./service-worker.js', import.meta.url), 'utf8')
const assets = (await readdir(resolve(root, 'assets'))).filter(name => /\.(?:js|css)$/.test(name)).map(name => `/assets/${name}`)
const artwork = collectiveAssets(parseCollective(content))
for (const path of artwork) {
  const bytes = await readFile(resolve(root, `.${path}`))
  const valid = /\.png$/.test(path) ? bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
    : /\.jpe?g$/.test(path) ? bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
    : bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP'
  if (!valid || bytes.length > 512 * 1024) throw new Error(`Invalid or oversized public collective image: ${path}`)
}
<<<<<<< HEAD
const paths = ['/index.html', '/manifest.webmanifest', '/icons/danz-flower-black-180.png', '/icons/danz-flower-black-192.png', '/icons/danz-flower-black-512.png', '/icons/danz-flower-black-maskable-512.png', '/brand/danz-flower.svg', '/brand/danz-collective-wordmark.png', '/brand/arcadanz-wordmark-v2-720.webp', '/brand/arcadanz-wordmark-v2-1086.webp', '/arcade/idle-studio-industrial.webp', '/arcade/arena-danz.svg', '/arcade/kart-mini.svg', '/arcade/danzporter-cover-v1.webp', '/arcade/kart/asphalt.webp', '/arcade/kart/asphalt-normal.webp', '/arcade/chase/yeppo-face.svg', '/arcade/collecta/stage-arena.webp', '/arcade/collecta/stage-cpu.webp', '/arcade/collecta/stage-chase.webp', '/arcade/drop/floor.webp', '/arcade/drop/altavoz.webp', '/arcade/drop/estrobo.webp', '/arcade/drop/barrera.webp', '/arcade/drop/waterparty.webp', '/arcade/drop/guysong.webp', '/arcade/drop/tentacion.webp', '/arcade/drop/hippies.webp', '/arcade/drop/multipasao.webp', '/arcade/collecta-mobile-v1.webp', '/arcade/jack-approved-mobile.webp', '/arcade/groove-ninja-approved-mobile.webp', '/arcade/groove/destruction-stage.webp', '/arcade/groove/dojo-board.webp', '/arcade/groove/weapons/blaster.webp', '/arcade/groove/weapons/scatter.webp', '/arcade/groove/weapons/laser.webp', '/arcade/groove/weapons/paint.webp', '/arcade/groove/weapons/cannon.webp', '/arcade/groove/weapons/boomerang.webp', '/arcade/groove/weapons/flower.webp', '/arcade/groove/weapons/yeppo.webp', '/arcade/groove/cut/blade-katana.webp', '/arcade/groove/cut/blade-twin.webp', '/arcade/groove/cut/blade-needle.webp', '/arcade/groove/cut/vinyl-v0.webp', '/arcade/groove/cut/vinyl-v1.webp', '/arcade/groove/cut/vinyl-v2.webp', '/arcade/groove/cut/vinyl-v3.webp', '/arcade/groove/cut/vinyl-gold.webp', '/arcade/groove/cut/vinyl-ice.webp', '/arcade/groove/vinyl-body.webp', '/arcade/seis-mark.svg', '/arcade/seis/felt.webp', '/arcade/seis/av-agresiva.webp', '/arcade/seis/av-conservadora.webp', '/arcade/seis/av-caotica.webp', '/arcade/groove/booth-3d.webp', '/arcade/mike-money/cast-3d-v4.webp', '/arcade/mike-money/bosses-3d-v2.webp', '/arcade/mike-money/props-3d-v4.webp', '/arcade/mike-money/ground-3d-v2.webp', '/arcade/mike-money/lobby-madrid-v1.webp', '/arcade/mike-money/thumb-madrid-v1.webp', '/arcade/mike-money/thumb-pekin-v1.webp', '/arcade/tekno-ko/mesm-cara.webp', ...assets, ...artwork].sort()
=======
const fighters = FIGHTER_IDS.flatMap(id => [fighterArt(id), fighterFace(id), `/arcade/tekno-ko/motion/${id}.webp`])
const paths = ['/index.html', '/manifest.webmanifest', '/icons/danz-flower-black-180.png', '/icons/danz-flower-black-192.png', '/icons/danz-flower-black-512.png', '/icons/danz-flower-black-maskable-512.png', '/brand/danz-flower.svg', '/brand/danz-collective-wordmark.png', '/brand/arcadanz-wordmark-v2-720.webp', '/brand/arcadanz-wordmark-v2-1086.webp', '/arcade/idle-studio-industrial.webp', '/arcade/arena-danz.svg', '/arcade/pinball/el-antro-print.webp', '/arcade/kart-mini.svg', '/arcade/danzporter-cover-v1.webp', '/arcade/kart/asphalt.webp', '/arcade/kart/asphalt-normal.webp', '/arcade/chase/yeppo-face.svg', '/arcade/collecta/stage-arena.webp', '/arcade/collecta/stage-cpu.webp', '/arcade/collecta/stage-chase.webp', '/arcade/drop/floor.webp', '/arcade/drop/altavoz.webp', '/arcade/drop/estrobo.webp', '/arcade/drop/barrera.webp', '/arcade/drop/waterparty.webp', '/arcade/drop/guysong.webp', '/arcade/drop/tentacion.webp', '/arcade/drop/hippies.webp', '/arcade/drop/multipasao.webp', '/arcade/collecta-mobile-v1.webp', '/arcade/jack-approved-mobile.webp', '/arcade/groove-ninja-approved-mobile.webp', '/arcade/groove/booth-3d.webp', '/arcade/groove/vinyl-body.webp', '/arcade/seis-mark.svg', '/arcade/seis/felt.webp', '/arcade/seis/av-agresiva.webp', '/arcade/seis/av-conservadora.webp', '/arcade/seis/av-caotica.webp', ...assets, ...fighters, ...artwork].sort()
>>>>>>> origin/feature/arcade-arte-movimiento
const digest = createHash('sha256').update(runtime)
for (const path of paths) {
  const bytes = await readFile(resolve(root, `.${path}`))
  if (path === '/index.html' && !bytes.toString().includes('name="danz-shell"')) throw new Error('Missing DANZ application shell marker')
  digest.update(path).update(bytes)
}
const version = digest.digest('hex').slice(0, 16)
await writeFile(resolve(root, 'sw.js'), `const BUILD = ${JSON.stringify({ version, paths })};\n${runtime}`)
console.log(`DANZ offline shell: ${paths.length} static files, version ${version}`)
