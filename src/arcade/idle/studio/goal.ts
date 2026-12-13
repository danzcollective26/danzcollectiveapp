import { IDLE_CONFIG, stationById, type IdleConfig } from "../idle-config.ts"
import { levelCost, type IdleState } from "../idle-engine.ts"
import { PACK_SIZE, SHELF_LIMIT } from "../products.ts"

/** Lo único que el jugador tiene que hacer ahora, en palabras sencillas. */
export type StudioGoal = {
  /** Frase corta con un verbo: «Graba en Música». */
  title: string
  /** Una frase que explica por qué o qué pasa después. */
  detail: string
  /** Espacio donde se hace: la flecha del estudio apunta ahí. */
  zoneId: string
  /** Progreso opcional (have de need). */
  have?: number
  need?: number
}

/** Siguiente puesto que se abre y quién lo abre. */
export function nextDoor(state: IdleState, config: IdleConfig = IDLE_CONFIG) {
  for (const station of config.stations) {
    if (!station.playable || station.startsUnlocked || state.stations[station.id]?.unlocked) continue
    const rule = station.unlock[0]
    if (!rule) continue
    const host = stationById(config, rule.stationId)
    if (!host || !state.stations[host.id]?.unlocked) continue
    return { station, host, level: rule.level }
  }
  return null
}

export function studioGoal(state: IdleState, config: IdleConfig = IDLE_CONFIG): StudioGoal {
  const broken = state.smashed?.[0]
  if (broken) {
    const name = stationById(config, broken)?.name ?? "El puesto"
    return { title: `Arregla ${name}`, detail: "La rata lo ha roto. Cuesta 20 Loops y vuelve a funcionar.", zoneId: broken }
  }
  const goods = state.goods?.length ?? 0
  if (goods >= SHELF_LIMIT) {
    return { title: "Vacía el estante en Envíos", detail: "Está lleno: hasta que no empaquetes nadie puede fabricar.", zoneId: "envios", have: goods, need: SHELF_LIMIT }
  }
  const music = state.stations.music
  if ((music?.jobsCompleted ?? 0) === 0 && goods === 0 && state.currency === 0) {
    return { title: "Graba tu primer USB", detail: "Toca la mesa que marca la flecha o pulsa «Ir a grabar».", zoneId: "music", have: 0, need: 1 }
  }
  const door = nextDoor(state, config)
  const hostLevel = door ? state.stations[door.host.id]?.level ?? 1 : 0
  if (door && state.currency >= levelCost(door.host, hostLevel)) {
    return {
      title: `Mejora ${door.host.name} a Nv ${hostLevel + 1}`,
      detail: `Al Nv ${door.level} se abre ${door.station.name}.`,
      zoneId: door.host.id,
      have: hostLevel,
      need: door.level,
    }
  }
  if (goods >= PACK_SIZE) {
    return { title: "Cobra en Envíos", detail: `Tienes ${goods} en el estante. Cada ${PACK_SIZE} hacen una caja que se cambia por Loops.`, zoneId: "envios" }
  }
  if (door) {
    const cost = levelCost(door.host, hostLevel)
    return {
      title: goods > 0 ? `Fabrica ${PACK_SIZE - goods} más y cobra` : "Sigue fabricando",
      detail: `Necesitas ${cost} Loops para mejorar ${door.host.name}. Al Nv ${door.level} se abre ${door.station.name}.`,
      zoneId: "music",
      have: Math.min(state.currency, cost),
      need: cost,
    }
  }
  const growing = config.stations.find((station) => {
    const progress = state.stations[station.id]
    return progress?.unlocked && progress.level < station.maxLevel
  })
  if (growing) {
    return { title: `Sube ${growing.name}`, detail: "Cada nivel trae mueble nuevo y, al 30 y al 60, alguien del colectivo.", zoneId: growing.id }
  }
  return { title: "Estudio completo", detail: "Todo está al máximo. Pásate cuando quieras.", zoneId: "sala" }
}
