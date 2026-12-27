/** Qué juego abre cada recreativa. Todos reciben onBack y ocupan la pantalla; la sala sigue conectada detrás. */
import { lazy, type ComponentType, type LazyExoticComponent } from "react"

type Game = ComponentType<{ onBack: () => void }>
export type Machine = { name: string; line: string; load?: LazyExoticComponent<Game> }
export const MACHINE_GAMES: Record<string, Machine> = {
  pinball: { name: "TwoHandsJokano", line: "Pinball", load: lazy(() => import("../pinball/PinballGame")) },
  witzmi: { name: "¿Y las llaves?", line: "Plataformas", load: lazy(() => import("../butano/ButanoGame")) },
  tekno: { name: "Tekno K.O.", line: "Lucha", load: lazy(() => import("../clash/DanzClash")) },
  mike: { name: "Mike&Money", line: "Repartir billetes", load: lazy(() => import("../mike/MikeMoney")) },
  drop: { name: "Drop Defense", line: "Defender la sala", load: lazy(() => import("../drop/DropDefense")) },
  bafle: { name: "Operación Bafle", line: "Correr y disparar, en píxel", load: lazy(async () => { const { default: Bafle } = await import("../bafle/BafleGame"); return { default: ({ onBack }: { onBack: () => void }) => <Bafle cabinet onBack={onBack}/> } }) },
}
