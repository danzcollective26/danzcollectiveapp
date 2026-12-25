// Prints the three nights' lanes and pads as JSON for drop_floors.py, so the rendered floors
// always match the rounded paths the engine walks. Usage: node scripts/drop-art/export-maps.ts
import { MAPS } from '../../src/arcade/drop/engine.ts'
const out = Object.fromEntries(Object.entries({ terraza: MAPS.tranquila, club: MAPS.normal, nave: MAPS.lleno }).map(([k, m]) => [k, { lanes: m.lanes.map(l => l.map(p => [p.x, p.y])), pads: m.pads.map(p => [p.x, p.y]) }]))
console.log(JSON.stringify(out))
