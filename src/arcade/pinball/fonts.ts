import '@fontsource/monoton/latin-400.css'
import '@fontsource/bebas-neue/latin-400.css'
import '@fontsource/luckiest-guy/latin-400.css'
import '@fontsource/fredoka/latin-600.css'
import '@fontsource/bungee/latin-400.css'
import '@fontsource/oswald/latin-600.css'
import type { TableId } from './tables'

/**
 * Each venue prints its own lettering (free fonts bundled with the app, so they work offline):
 * El Antro uses a neon-tube display face and a condensed club poster face; Amazonia a chunky tropical
 * display face and a rounded label face; Shangó a blocky signage face and a tall condensed label face. Draft tables keep the plain fallback.
 */
export type TableFonts = { display: string; label: string; displayWeight: string; labelWeight: string }
const FALLBACK: TableFonts = { display: 'Impact, "Arial Black", Arial, sans-serif', label: '"Arial Black", Arial, sans-serif', displayWeight: '900', labelWeight: 'bold' }
const FONTS: Partial<Record<TableId, TableFonts>> = {
  antro: { display: 'Monoton, Impact, sans-serif', label: '"Bebas Neue", Impact, sans-serif', displayWeight: '400', labelWeight: '400' },
  amazonia: { display: '"Luckiest Guy", Impact, sans-serif', label: 'Fredoka, "Arial Black", sans-serif', displayWeight: '400', labelWeight: '600' },
  shango: { display: 'Bungee, Impact, sans-serif', label: 'Oswald, Impact, sans-serif', displayWeight: '400', labelWeight: '600' },
}
export const fontsFor = (id: TableId): TableFonts => FONTS[id] ?? FALLBACK

/** Wait (at most 2 s) for the table's fonts, so the painted playfield and 3D prints use them. */
export async function loadTableFonts(id: TableId) {
  const f = FONTS[id]; if (!f || typeof document === 'undefined' || !document.fonts) return
  await Promise.race([
    Promise.all([document.fonts.load(`${f.displayWeight} 40px ${f.display}`), document.fonts.load(`${f.labelWeight} 20px ${f.label}`)]).catch(() => undefined),
    new Promise(r => setTimeout(r, 2000)),
  ])
}
