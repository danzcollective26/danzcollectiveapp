import { IDLE_CONFIG, stationById, type IdleConfig } from "../idle-config.ts"
import { levelCost, type IdleState } from "../idle-engine.ts"
import { PACK_SIZE, SHELF_LIMIT, unlockedOperators } from "../products.ts"

/** Nivel de Música con el que se puede salir de gira (igual que TOUR_LEVEL en meta). */
const TOUR_AT = 60

/** Lo único que el jugador tiene que hacer ahora, en palabras sencillas. */
export type StudioGoal = {
  /** Frase corta con un verbo: «Graba en Música». */
  title: string
  /** Una frase que explica por qué o qué pasa después. */
  detail: string
  /** Espacio donde se hace: la flecha del estudio apunta ahí. */
  zoneId: string
  /** Tipo de paso, para el icono. */
  kind: "fix" | "shelf" | "first" | "upgrade" | "cash" | "make" | "grow" | "tour" | "done"
  /** Progreso opcional (have de need). */
  have?: number
  need?: number
  /** Cómo se lee el progreso: niveles, Loops o piezas. */
  unit?: "nv" | "loops" | "items"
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
    return { title: `Arregla ${name}`, detail: "La rata lo ha roto · cuesta 20", zoneId: broken, kind: "fix" }
  }
  const goods = state.goods?.length ?? 0
  if (goods >= SHELF_LIMIT) {
    return { title: "Vacía el estante en Envíos", detail: "Lleno: nadie fabrica hasta que lo vacíes", zoneId: "envios", have: goods, need: SHELF_LIMIT, kind: "shelf", unit: "items" }
  }
  const music = state.stations.music
  if ((music?.level ?? 0) >= TOUR_AT) {
    const closed = config.stations.filter((st) => st.playable && !state.stations[st.id]?.unlocked)
    const detail = closed.length ? `Toca aquí para irte, o quédate y abre ${closed.map((st) => st.name).join(" y ")} antes` : "Toca aquí: otro local y todo vende más"
    return { title: "¡Gira lista!", detail, zoneId: "music", kind: "tour" }
  }
  if ((music?.jobsCompleted ?? 0) === 0 && goods === 0 && state.currency === 0) {
    return { title: "Graba tu primer USB", detail: "Pulsa «Ir a grabar» abajo", zoneId: "music", have: 0, need: 1, kind: "first", unit: "items" }
  }
  const door = nextDoor(state, config)
  const hostLevel = door ? state.stations[door.host.id]?.level ?? 1 : 0
  if (door && state.currency >= levelCost(door.host, hostLevel)) {
    // hasta dónde llegas con lo que tienes, sin pasarte del nivel que abre la puerta
    let to = hostLevel
    let spent = 0
    while (to < door.level && spent + levelCost(door.host, to) <= state.currency) spent += levelCost(door.host, to++)
    return {
      title: to >= door.level ? `Sube ${door.host.name} a Nv ${to} y abre ${door.station.name}` : `Sube ${door.host.name} a Nv ${to}`,
      detail: `Al Nv ${door.level} se abre ${door.station.name}.`,
      zoneId: door.host.id,
      have: hostLevel,
      need: door.level,
      kind: "upgrade",
      unit: "nv",
    }
  }
  // con Repartidor las cajas salen solas: el paso es fabricar y mejorar
  const packer = unlockedOperators(state.stations).some((op) => op.role === "pack")
  if (goods >= PACK_SIZE && !packer) {
    const boxes = Math.floor(goods / PACK_SIZE)
    return { title: "Cobra en Envíos", detail: `${boxes} ${boxes === 1 ? "caja lista" : "cajas listas"} (${PACK_SIZE} productos = 1 caja) · toca para ir`, zoneId: "envios", kind: "cash" }
  }
  if (door) {
    const cost = levelCost(door.host, hostLevel)
    return {
      title: goods > 0 && !packer ? `Fabrica ${PACK_SIZE - goods} más y cobra` : "Sigue fabricando",
      detail: `Ahorra para subir ${door.host.name} · al Nv ${door.level} se abre ${door.station.name}`,
      zoneId: "music",
      have: Math.min(state.currency, cost),
      need: cost,
      kind: "make",
      unit: "loops",
    }
  }
  if (music?.unlocked) {
    const level = music.level
    const left = TOUR_AT - level
    const title = left <= 10 ? `A ${left} ${left === 1 ? "nivel" : "niveles"} de la gira` : `Sube Música a Nv ${TOUR_AT}`
    return { title, detail: "Música Nv 60: te vas de gira y todo vende más para siempre", zoneId: "music", have: level, need: TOUR_AT, kind: "grow", unit: "nv" }
  }
  const growing = config.stations.find((station) => {
    const progress = state.stations[station.id]
    return progress?.unlocked && progress.level < station.maxLevel
  })
  if (growing) {
    return { title: `Sube ${growing.name}`, detail: "Más rápido, muebles nuevos y gente al Nv 15 y 60", zoneId: growing.id, kind: "grow" }
  }
  return { title: "Estudio completo", detail: "Todo al máximo", zoneId: "sala", kind: "done" }
}
