/** How Collecta is drawn: the 3D club (default) or the original flat board, kept as a retro arcade mode. Same rules. */
export type CollectaStyle = '3d' | 'retro'
const KEY = 'danz-collecta-style-v1'
export const parseStyle = (raw: string | null): CollectaStyle => raw === 'retro' ? 'retro' : '3d'
export function readStyle(): CollectaStyle { try { return parseStyle(localStorage.getItem(KEY)) } catch { return '3d' } }
export function saveStyle(style: CollectaStyle) { try { localStorage.setItem(KEY, style) } catch { /* only for this visit */ } }
