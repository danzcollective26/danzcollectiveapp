/** A whole number that came from storage, or 0. */
export const count = (v: unknown) => Number.isFinite(v) && Number(v) > 0 ? Math.floor(Number(v)) : 0
export const num = (n: number) => n.toLocaleString('es-ES', { useGrouping: true })
export const sum = (list: readonly number[]) => list.reduce((a, b) => a + b, 0)
