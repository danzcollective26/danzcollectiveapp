/* Icono pixel del estudio (SVG nítido a partir de las rejillas de ui-data). */
import type { ReactElement } from "react"
import { ICONS, PAL, type IconName } from "./ui-data.ts"

export { fmt, noteFrom, secs, type IconName, type Note, type NoteKind } from "./ui-data.ts"

export function PixelIcon({ name, size = 18, className }: { name: IconName; size?: number; className?: string }) {
  const rows = ICONS[name]
  const cells: ReactElement[] = []
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const fill = PAL[row[x]!]
      if (fill) cells.push(<rect key={`${x}-${y}`} x={x} y={y} width={1.02} height={1.02} fill={fill} />)
    }
  })
  return (
    <svg className={className ?? "hs-px"} viewBox={`0 0 ${rows[0]!.length} ${rows.length}`} width={size} height={size} shapeRendering="crispEdges" aria-hidden="true">
      {cells}
    </svg>
  )
}

