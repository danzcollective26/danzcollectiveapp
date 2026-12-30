/** After losing the same gig or level many times you may leave it for later: the next one opens and this one waits without stars. */
export const TRIES = 6
export const TRIED = 'danz-maleta-saltos-v1'
export type Way = 'gira' | 'bola'
/** Times lost in a row, and what has been left for later. */
export type Skips = { lost: Readonly<Record<string, number>>; gira: readonly number[]; bola: readonly number[] }
export function parseSkips(raw: string | null): Skips {
  let v: Partial<Record<keyof Skips, unknown>> | null = null; try { v = JSON.parse(raw ?? 'null') } catch { /* Broken storage starts again. */ }
  const list = (o: unknown) => Array.isArray(o) ? o.filter((n): n is number => Number.isInteger(n) && n >= 0 && n < 100) : [], lost = v?.lost && typeof v.lost === 'object' ? Object.fromEntries(Object.entries(v.lost).filter(([, n]) => Number.isInteger(n) && Number(n) > 0)) as Record<string, number> : {}
  return { lost, gira: list(v?.gira), bola: list(v?.bola) }
}
export const triesOf = (s: Skips, way: Way, i: number) => s.lost[`${way}:${i}`] ?? 0
/** Counts a loss, or forgets them all with a win. */
export function tried(s: Skips, way: Way, i: number, won: boolean): Skips { const lost = { ...s.lost }, key = `${way}:${i}`; if (won) delete lost[key]; else lost[key] = (lost[key] ?? 0) + 1; return { ...s, lost } }
export const leave = (s: Skips, way: Way, i: number): Skips => ({ ...s, [way]: [...new Set([...s[way], i])] })
/** The last one open: everything before it is won or left for later. */
export const openTill = (stars: readonly number[], left: readonly number[] = []) => { const i = stars.findIndex((n, k) => !n && !left.includes(k)); return i < 0 ? stars.length - 1 : i }
/** The one to play now: the first not won, going back to the ones left for later only when nothing else is waiting. */
export const upNext = (stars: readonly number[], left: readonly number[] = []) => { const i = openTill(stars, left); if (!stars[i]) return i; const back = stars.indexOf(0); return back < 0 ? i : back }
/** Best stars in order: nothing counts after the first one neither won nor left. */
export function inOrder(raw: string | null, length: number, left: readonly number[] = []): number[] {
  let saved: unknown = null; try { saved = JSON.parse(raw ?? 'null') } catch { /* Broken storage starts again. */ }
  const list = Array.isArray(saved) ? saved : []; let open = true
  return Array.from({ length }, (_, i) => { const n = open && Number.isInteger(list[i]) ? Math.min(3, Math.max(0, list[i] as number)) : 0; open = open && (n > 0 || left.includes(i)); return n })
}
