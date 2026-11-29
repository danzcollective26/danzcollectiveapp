/** Pure helpers shared by the results card and first-run guides (testable without a DOM). */
export type GuideStep = { icon: string; title: string; text: string }
export type ResultStat = { label: string; value: string | number }

/** Stars earned from ascending score thresholds (0–3). */
export function starsFor(score: number, thresholds: readonly [number, number, number]) {
  return thresholds.reduce((stars, need) => (score >= need ? stars + 1 : stars), 0)
}

/** True when this run beats the record held before it started. */
export function isNewRecord(score: number, previousBest: number) {
  return score > 0 && score > previousBest
}

const guideKey = (id: string) => `danz-guide-${id}-v1`

/** True when the guide for this game should open: first visit, or forced with ?guia=1. */
export function shouldShowGuide(id: string, storage: Pick<Storage, 'getItem'> | null = typeof localStorage === 'undefined' ? null : localStorage, search = typeof location === 'undefined' ? '' : location.search) {
  if (new URLSearchParams(search).get('guia') === '1') return true
  try { return !storage?.getItem(guideKey(id)) } catch { return false }
}

export function markGuideSeen(id: string) {
  try { localStorage.setItem(guideKey(id), '1') } catch { /* optional */ }
}
