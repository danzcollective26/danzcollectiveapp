import { createHash } from 'node:crypto'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import content from '../src/content/collective.json' with { type: 'json' }
import { collectiveAssets, parseCollective } from '../src/content/collective.ts'

import { FIGHTER_IDS, fighterArt, fighterFace } from '../src/arcade/clash/fighters.ts'

const root = resolve('dist')
const runtime = await readFile(new URL('./service-worker.js', import.meta.url), 'utf8')
// Jolt is left out: it is large, only one game uses it and that game also works without it.
const assets = (await readdir(resolve(root, 'assets'))).filter(name => /\.(?:js|css)$/.test(name) && !/^jolt-physics/.test(name)).map(name => `/assets/${name}`)
const artwork = collectiveAssets(parseCollective(content))
for (const path of artwork) {
  const bytes = await readFile(resolve(root, `.${path}`))
  const valid = /\.png$/.test(path) ? bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
    : /\.jpe?g$/.test(path) ? bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
    : bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP'
  if (!valid || bytes.length > 512 * 1024) throw new Error(`Invalid or oversized public collective image: ${path}`)
}
const fighters = FIGHTER_IDS.flatMap(id => [fighterArt(id), fighterFace(id), `/arcade/tekno-ko/motion/${id}.webp`])
// Pictures of DROP DEFENSE's 3D look (rendered by scripts/drop-art/icons3d.mjs).
const drop3d = (await readdir(resolve(root, 'arcade/drop/3d'))).filter(name => name.endsWith('.webp')).map(name => `/arcade/drop/3d/${name}`)
// Small copies of the covers for the library: what a phone actually shows there.
const thumbs = (await readdir(resolve(root, 'arcade/thumbs'))).filter(name => name.endsWith('.webp')).map(name => `/arcade/thumbs/${name}`)
// A scene of every way to play, for the posters of each game's menu.
const scenes = (await readdir(resolve(root, 'arcade/modos'))).filter(name => name.endsWith('.webp') && !/^(merendola|cano|letra)-/.test(name)).map(name => `/arcade/modos/${name}`)
const paths = ['/index.html', '/manifest.webmanifest', '/icons/danz-flower-black-180.png', '/icons/danz-flower-black-192.png', '/icons/danz-flower-black-512.png', '/icons/danz-flower-black-maskable-512.png', '/brand/danz-flower.svg', '/brand/danz-collective-wordmark.png', '/brand/arcadanz-wordmark-v2-720.webp', '/brand/arcadanz-wordmark-v2-1086.webp', '/arcade/maleta/portada-alpi-v1.webp', '/arcade/maleta/piezas-v1.webp', '/arcade/idle-local/el-local-cover-v1.webp', '/arcade/tekno-ko/portada-v3.webp', '/arcade/tekno-ko/publico.webp', '/arcade/tekno-ko/dj.webp', '/arcade/arena-danz.svg', '/arcade/kart-mini.svg', '/arcade/danzporter-cover-v1.webp', '/arcade/kart/asphalt.webp', '/arcade/kart/asphalt-normal.webp', '/arcade/chase/yeppo-face.svg', '/arcade/collecta/stage-arena.webp', '/arcade/collecta/stage-cpu.webp', '/arcade/collecta/stage-chase.webp', '/arcade/drop/floor.webp', '/arcade/drop/altavoz.webp', '/arcade/drop/estrobo.webp', '/arcade/drop/barrera.webp', '/arcade/drop/waterparty.webp', '/arcade/drop/guysong.webp', '/arcade/drop/tentacion.webp', '/arcade/drop/hippies.webp', '/arcade/drop/multipasao.webp', '/arcade/drop/patinetero.webp', '/arcade/drop/segurata.webp', '/arcade/drop/cover.webp', '/arcade/drop/floor-terraza.webp', '/arcade/drop/floor-nave.webp', '/arcade/drop/mike.webp', '/arcade/drop/altavoz-2a.webp', '/arcade/drop/altavoz-2b.webp', '/arcade/drop/altavoz-3a.webp', '/arcade/drop/altavoz-3b.webp', '/arcade/drop/estrobo-2a.webp', '/arcade/drop/estrobo-2b.webp', '/arcade/drop/estrobo-3a.webp', '/arcade/drop/estrobo-3b.webp', '/arcade/drop/barrera-2a.webp', '/arcade/drop/barrera-2b.webp', '/arcade/drop/barrera-3a.webp', '/arcade/drop/barrera-3b.webp', '/fonts/anton/anton-latin-400.woff2', '/arcade/collecta-mobile-v1.webp', '/arcade/jack-approved-mobile.webp', '/arcade/groove-ninja-approved-mobile.webp', '/arcade/groove/vinyl-body.webp', '/arcade/groove/night-thumb.webp', '/arcade/seis-cover-v1.webp', '/arcade/seis/felt.webp', '/arcade/seis/av-agresiva.webp', '/arcade/seis/av-conservadora.webp', '/arcade/seis/av-caotica.webp', '/arcade/groove/destruction-stage-warm.webp', '/arcade/groove/destruccion-noche.webp', '/arcade/groove/dojo-board-flat.webp', '/arcade/groove/weapons/blaster.webp', '/arcade/groove/weapons/scatter.webp', '/arcade/groove/weapons/laser.webp', '/arcade/groove/weapons/paint.webp', '/arcade/groove/weapons/cannon.webp', '/arcade/groove/weapons/boomerang.webp', '/arcade/groove/weapons/flower.webp', '/arcade/groove/weapons/yeppo.webp', '/arcade/groove/cut/blade-katana.webp', '/arcade/groove/cut/blade-twin.webp', '/arcade/groove/cut/blade-needle.webp', '/arcade/groove/cut/vinyl-v0.webp', '/arcade/groove/cut/vinyl-v1.webp', '/arcade/groove/cut/vinyl-v2.webp', '/arcade/groove/cut/vinyl-v3.webp', '/arcade/groove/cut/vinyl-gold.webp', '/arcade/groove/cut/vinyl-ice.webp', '/arcade/jack/tecnico-head.webp', '/arcade/jack/mode-classic-3d.webp', '/arcade/jack/mode-maze-3d.webp', '/arcade/jack/mode-daily-3d.webp', '/arcade/jack/mode-retro.webp', '/arcade/mike-money/cast-3d-v9.webp', '/arcade/mike-money/bosses-3d-v4.webp', '/arcade/mike-money/props-3d-v8.webp', '/arcade/mike-money/ground-3d-v3.webp', '/arcade/mike-money/diorama-v3.bin', '/arcade/mike-money/lobby-madrid-v6.webp', '/arcade/mike-money/face-v1.webp', '/arcade/mike-money/face-v3.webp', '/arcade/tekno-ko/mesm-cara.webp', '/arcade/butano/portada-y-las-llaves-v1.webp', '/fonts/press-start-2p/press-start-2p-latin-400.woff2', '/fonts/lilita-one-latin-400.woff2', '/fonts/nunito-latin-800-normal.woff2', ...drop3d, ...thumbs, ...assets, ...artwork].sort()
// Sculpted bodies of TEKNO K.O. and their faces (scripts/tekno-sculpt).
const bodies = (await readdir(resolve(root, 'arcade/tekno-ko/cuerpos'))).map(name => `/arcade/tekno-ko/cuerpos/${name}`)
paths.push(...fighters, ...scenes, ...bodies); paths.sort()
// Letra pequeña weighs almost 3 MB: saved for offline play the first time someone opens it, not on install.
const letra = '/arcade/letra-pequena'
const mesa = '/arcade/merendola'
const list = async (dir, keep) => (await readdir(resolve(root, `.${dir}`))).filter(name => keep.test(name)).map(name => `${dir}/${name}`).sort()
const games = { 'letra-pequena': [`${letra}/index.html`, ...await list(letra, /\.(?:js|webp|woff2)$/), ...await list(`${letra}/gente`, /\.(?:bin|webp)$/), '/arcade/comun/portada.css', '/arcade/comun/portada.js', ...await list('/arcade/modos', /^letra-.*\.webp$/)],
  merendola: [`${mesa}/index.html`, ...await list(mesa, /\.(?:js|webp|png)$/), ...await list(`${mesa}/caras`, /\.webp$/), '/arcade/comun/portada.css', '/arcade/comun/portada.js', ...await list('/arcade/modos', /^merendola-.*\.webp$/)] }
const heads = await list(`${mesa}/gente`, /\.js$/)
const digest = createHash('sha256').update(runtime)
for (const path of paths) {
  const bytes = await readFile(resolve(root, `.${path}`))
  if (path === '/index.html' && !bytes.toString().includes('name="danz-shell"')) throw new Error('Missing DANZ application shell marker')
  digest.update(path).update(bytes)
}
for (const path of Object.values(games).flat()) digest.update(path).update(await readFile(resolve(root, `.${path}`)))
const version = digest.digest('hex').slice(0, 16)
await writeFile(resolve(root, 'sw.js'), `const BUILD = ${JSON.stringify({ version, paths, games, heads })};\n${runtime}`)
console.log(`DANZ offline shell: ${paths.length} static files, version ${version}`)
