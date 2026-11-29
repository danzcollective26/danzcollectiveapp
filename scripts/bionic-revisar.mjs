#!/usr/bin/env node
/**
 * Revisa una entrega de Bionic antes de integrarla.
 * Uso: node scripts/bionic-revisar.mjs docs/bionic/entregas/01-frases-cola-nnc.json
 * Comprueba: JSON válido, grupos y cantidades exactas, límite de caracteres,
 * duplicados internos y frases ya existentes en el juego.
 */
import { readFile } from 'node:fs/promises'

const file = process.argv[2] ?? 'docs/bionic/entregas/01-frases-cola-nnc.json'
const EXPECTED = {
  porTipo: { normal: 8, crew: 4, escondite: 4, vvip: 4, influencer: 4, hater: 4 },
  porMotivo: { 'sin-entrada': 3, 'botella-exterior': 3, 'energia-negativa': 3, menor: 3 },
}
const MAX = 70
const problems = []
const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ ]/g, '').replace(/\s+/g, ' ').trim()

let data
try { data = JSON.parse(await readFile(file, 'utf8')) } catch (e) { console.error(`✘ No se puede leer ${file}: ${e.message}`); process.exit(1) }

const existingSource = await readFile('src/arcade/collecta/nomenoconeso/data/lines.ts', 'utf8').catch(() => '')
const existing = new Set([...existingSource.matchAll(/'((?:[^'\\]|\\.)+)'/g)].map(m => norm(m[1])))
const seen = new Map()
let total = 0
for (const [section, groups] of Object.entries(EXPECTED)) {
  for (const [group, count] of Object.entries(groups)) {
    const lines = data?.[section]?.[group]
    if (!Array.isArray(lines)) { problems.push(`${section}.${group}: falta el grupo`); continue }
    if (lines.length !== count) problems.push(`${section}.${group}: ${lines.length} frases, se esperaban ${count}`)
    for (const line of lines) {
      total++
      if (typeof line !== 'string' || !line.trim()) { problems.push(`${section}.${group}: frase vacía`); continue }
      if (line.length > MAX) problems.push(`${section}.${group}: ${line.length} caracteres (máx ${MAX}): «${line}»`)
      const key = norm(line)
      if (existing.has(key)) problems.push(`${section}.${group}: ya existe en el juego: «${line}»`)
      if (seen.has(key)) problems.push(`${section}.${group}: repetida con ${seen.get(key)}: «${line}»`)
      seen.set(key, `${section}.${group}`)
    }
  }
}
console.log(`${file}: ${total} frases revisadas`)
if (data?.notas) console.log(`Notas de Bionic: ${data.notas}`)
if (problems.length) { console.log(`✘ ${problems.length} problemas:\n- ${problems.join('\n- ')}`); process.exit(1) }
console.log('✓ Formato correcto. Falta la revisión de calidad y tono (la hace Claude).')
