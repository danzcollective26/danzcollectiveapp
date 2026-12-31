import { RIVALS, raceOrder, racerName, withCrew, type ItemKind, type Race } from './engine.ts'

const ITEM: Record<ItemKind, string> = { turbo: 'TURBO', charco: 'CHARCO', escudo: 'ESCUDO', onda: 'ONDA' }
/**
 * v8 CALLOUTS: one short line for P1 when something happens between two physics states: an item in
 * hand, a CHARCO (yours or theirs) and, against the crew, who passed whom with that rival's catchphrase.
 */
export function raceCallout(prev: Race, next: Race): string | null {
  if (next.phase !== 'playing' || prev.phase !== 'playing') return null
  const me = next.cars[0], was = prev.cars[0]
  if (me.spun !== undefined && me.spun !== was.spun) return me.spunBy === 0 ? '¡TU PROPIO CHARCO!' : `CHARCO DE ${racerName(next.mode, me.spunBy ?? 1)}`
  const victim = next.cars.find((c, i) => c.id !== 0 && c.spunBy === 0 && c.spun !== undefined && c.spun !== prev.cars[i]?.spun)
  if (victim) return `¡${racerName(next.mode, victim.id)} PISA TU CHARCO!`
  if (me.waved !== undefined && me.waved !== was.waved) return `¡ONDA DE ${racerName(next.mode, me.wavedBy ?? 1)}!`
  const hit = next.cars.find((c, i) => c.id !== 0 && c.wavedBy === 0 && c.waved !== undefined && c.waved !== prev.cars[i]?.waved)
  if (hit) return `TU ONDA ALCANZA A ${racerName(next.mode, hit.id)}`
  if (me.item && !was.item) return `TIENES ${ITEM[me.item]}`
  if (!withCrew(next.mode) || next.elapsed < 5000 || me.finishedAt !== null) return null
  const before = raceOrder(prev).findIndex(c => c.id === 0), after = raceOrder(next).findIndex(c => c.id === 0)
  // v14: each rival has several lines and picks one by the moment, so the same phrase is not heard all race.
  const pick = (lines: readonly string[]) => lines[Math.floor(next.elapsed/1000) % lines.length]
  if (after > before) { const rival = raceOrder(next)[after-1]; if (rival.id > 0) { const r = RIVALS[(rival.id-1) % RIVALS.length]; return `${r.name} TE PASA · «${pick(r.pass)}»` } }
  if (after < before) { const rival = raceOrder(next)[after+1]; if (rival && rival.id > 0) { const r = RIVALS[(rival.id-1) % RIVALS.length]; return `ADELANTAS A ${r.name} · «${pick(r.passed)}»` } }
  return null
}

/** v8 first race: four short coach lines in the first 16 s, once per device (TUTORIAL_KEY). */
export const TUTORIAL_KEY = 'danzporter-tutorial-v1', TUTORIAL_MS = 16000
export function tutorialHint(elapsed: number, opts: { items: boolean; relative: boolean; auto: boolean }): string | null {
  const steps: [number, string][] = [
    [0, opts.relative ? 'JOYSTICK A IZQUIERDA O DERECHA PARA GIRAR' : 'APUNTA EL JOYSTICK HACIA DONDE QUIERES IR'],
    [4000, opts.auto ? 'EL GAS VA SOLO · FRENO PARA LAS CURVAS CERRADAS' : 'MANTÉN GAS · FRENO PARA LAS CURVAS CERRADAS'],
    [8000, 'MANTÉN DERRAPE EN LA CURVA Y SUELTA: TURBO'],
    [12000, opts.items ? 'VINILOS: MÁS VELOCIDAD · CAJAS DANZ: OBJETO' : 'TOCAR LOS MUROS DAÑA EL KART · BOXES REPARA'],
  ]
  if (elapsed < 0 || elapsed >= TUTORIAL_MS) return null
  return [...steps].reverse().find(([at]) => elapsed >= at)![1]
}
